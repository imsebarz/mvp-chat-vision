import { NextRequest } from 'next/server';
import { openai, ensureOpenAIKey } from '../../../../lib/openai';
import { prisma } from '../../../../lib/prisma';
import { rateLimit } from '../../../../lib/rateLimit';
import { violatesPolicy } from '../../../../lib/policy';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  ensureOpenAIKey();
  const ip = req.headers.get('x-forwarded-for') || 'local';
  const rl = rateLimit(ip);
  if (!rl.allowed) return new Response(JSON.stringify({ error: 'Rate limit exceeded' }), { status: 429 });

  let body: any;
  try { body = await req.json(); } catch { return new Response('Bad JSON', { status: 400 }); }
  const { messages, conversationId } = body;
  if (!Array.isArray(messages)) return new Response('messages required', { status: 400 });
  const lastUser = messages[messages.length - 1];
  if (!lastUser || lastUser.role !== 'user') return new Response('last message must be user', { status: 400 });
  const violation = violatesPolicy(lastUser.content || '');
  if (violation) return new Response(JSON.stringify({ error: 'Content violates policy' }), { status: 400 });

  let convId = conversationId as string | null | undefined;
  if (!convId) {
    const title = (lastUser.content as string).slice(0, 40) || 'Nueva conversación';
    const conv = await prisma.conversation.create({ data: { title } });
    convId = conv.id;
  }
  await prisma.message.create({ data: { conversationId: convId!, role: 'user', content: lastUser.content } });

  const encoder = new TextEncoder();
  let assistantBuffer = '';

  const stream = new ReadableStream({
    async start(controller) {
      function send(obj: any) { controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`)); }
      send({ conversationId: convId });
      try {
        const response = await openai.responses.stream({
          model: body.model || 'gpt-4o-mini',
          input: messages.map((m: any) => ({ role: m.role, content: m.content })),
          temperature: body.temperature ?? 0.7,
          max_output_tokens: body.maxTokens ?? 512,
        });
        for await (const event of response) {
          if (event.type === 'response.output_text.delta') {
            assistantBuffer += event.delta;
            send({ delta: event.delta });
          } else if (event.type === 'response.completed') {
            break;
          }
        }
        send({ done: true });
      } catch (e: any) {
        send({ error: e.message });
      } finally {
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        controller.close();
        if (assistantBuffer) {
          await prisma.message.create({ data: { conversationId: convId!, role: 'assistant', content: assistantBuffer } });
        }
      }
    }
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive'
    }
  });
}
