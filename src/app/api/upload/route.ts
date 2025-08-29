import { NextRequest } from 'next/server';
import { rateLimit } from '../../../lib/rateLimit';
import { saveUpload } from '../../../lib/uploads';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') || 'local';
  const rl = rateLimit(ip);
  if (!rl.allowed) return new Response(JSON.stringify({ error: 'Rate limit exceeded' }), { status: 429 });
  const formData = await req.formData();
  const file = formData.get('file');
  if (!(file instanceof File)) return new Response(JSON.stringify({ error: 'file field required' }), { status: 400 });
  const mime = file.type;
  if (!['image/png','image/jpeg','image/webp'].includes(mime)) return new Response(JSON.stringify({ error: 'Invalid MIME' }), { status: 400 });
  const maxMb = parseInt(process.env.MAX_UPLOAD_MB || '8', 10);
  if (file.size > maxMb * 1024 * 1024) return new Response(JSON.stringify({ error: 'File too large'}), { status: 400 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const uploadId = await saveUpload(bytes);
  return new Response(JSON.stringify({ uploadId }), { status: 200, headers: { 'Content-Type': 'application/json' } });
}
