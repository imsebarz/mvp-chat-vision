import { NextRequest } from 'next/server';
import { prisma } from '../../../lib/prisma';

export async function GET() {
  const conversations = await prisma.conversation.findMany({ orderBy: { updatedAt: 'desc' }, select: { id: true, title: true } });
  return new Response(JSON.stringify({ conversations }), { status: 200, headers: { 'Content-Type': 'application/json' } });
}

export async function POST(req: NextRequest) {
  let body: any; try { body = await req.json(); } catch { return new Response('Bad JSON', { status: 400 }); }
  const title = (body.title || 'Nueva conversación').toString().slice(0, 120);
  const conv = await prisma.conversation.create({ data: { title } });
  return new Response(JSON.stringify({ conversation: { id: conv.id, title: conv.title } }), { status: 201, headers: { 'Content-Type': 'application/json' } });
}
