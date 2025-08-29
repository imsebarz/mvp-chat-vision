import { NextRequest } from 'next/server';
import { prisma } from '../../../../lib/prisma';

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const { id } = params;
  let body: any; try { body = await req.json(); } catch { return new Response('Bad JSON', { status: 400 }); }
  const title = (body.title || '').toString().slice(0, 120);
  if (!title) return new Response(JSON.stringify({ error: 'title required' }), { status: 400 });
  await prisma.conversation.update({ where: { id }, data: { title } });
  return new Response(JSON.stringify({ ok: true }), { status: 200 });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const { id } = params;
  await prisma.conversation.delete({ where: { id } });
  return new Response(JSON.stringify({ ok: true }), { status: 200 });
}
