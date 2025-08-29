import { NextRequest } from 'next/server';
import { openai, ensureOpenAIKey } from '../../../../lib/openai';
import { rateLimit } from '../../../../lib/rateLimit';
import { violatesPolicy } from '../../../../lib/policy';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  ensureOpenAIKey();
  const ip = req.headers.get('x-forwarded-for') || 'local';
  const rl = rateLimit(ip);
  if (!rl.allowed) return new Response(JSON.stringify({ error: 'Rate limit exceeded' }), { status: 429 });
  let body: any; try { body = await req.json(); } catch { return new Response('Bad JSON', { status: 400 }); }
  const { prompt, size = '512x512', n = 1, background } = body;
  if (!prompt) return new Response(JSON.stringify({ error: 'prompt required' }), { status: 400 });
  if (violatesPolicy(prompt)) return new Response(JSON.stringify({ error: 'Content violates policy'}), { status: 400 });
  try {
    const result = await openai.images.generate({
      model: body.model || 'gpt-image-1',
      prompt,
      size,
      n,
      background
    } as any);
    const images = (result.data || []).map((img: any, i: number) => ({ id: `${i}`, dataUrl: `data:image/png;base64,${img.b64_json}` }));
    return new Response(JSON.stringify({ images }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message }), { status: 500 });
  }
}
