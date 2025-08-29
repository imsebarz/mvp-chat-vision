import { NextRequest } from 'next/server';
import { openai, ensureOpenAIKey } from '../../../../lib/openai';
import { consumeUpload } from '../../../../lib/uploads';
import { prisma } from '../../../../lib/prisma';
import { violatesPolicy } from '../../../../lib/policy';
import { rateLimit } from '../../../../lib/rateLimit';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  ensureOpenAIKey();
  const ip = req.headers.get('x-forwarded-for') || 'local';
  const rl = rateLimit(ip);
  if (!rl.allowed) return new Response(JSON.stringify({ error: 'Rate limit exceeded' }), { status: 429 });

  let body: any; try { body = await req.json(); } catch { return new Response('Bad JSON', { status: 400 }); }
  const { message, uploadId, conversationId } = body;
  if (!message || !uploadId) return new Response(JSON.stringify({ error: 'message & uploadId required' }), { status: 400 });
  const violation = violatesPolicy(message);
  if (violation) return new Response(JSON.stringify({ error: 'Content violates policy'}), { status: 400 });
  const fileData = consumeUpload(uploadId);
  if (!fileData) return new Response(JSON.stringify({ error: 'Upload not found'}), { status: 404 });
  const b64 = fileData.bytes.toString('base64');
  let convId = conversationId as string | undefined;
  if (!convId) {
    const conv = await prisma.conversation.create({ data: { title: message.slice(0,40) || 'Nueva conversación' } });
    convId = conv.id;
  }
  await prisma.message.create({ data: { conversationId: convId, role: 'user', content: message + '\n[Imagen adjunta]' } });
  try {
    const response = await openai.responses.create({
      model: body.model || 'gpt-4o-mini',
      input: [
        {
          role: 'user',
          content: [
            { type: 'input_text', text: message },
            { type: 'input_image', image: { base64: b64, media_type: 'image/png' } }
          ]
        }
      ],
      max_output_tokens: 512
    } as any);
    const outputTexts: string[] = [];
    for (const item of (response as any).output || []) {
      if (item.type === 'output_text') outputTexts.push(item.text);
    }
    const answer = outputTexts.join('\n');
    await prisma.message.create({ data: { conversationId: convId!, role: 'assistant', content: answer } });
    return new Response(JSON.stringify({ conversationId: convId, answer }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message }), { status: 500 });
  }
}
