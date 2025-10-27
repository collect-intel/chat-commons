import { NextResponse } from 'next/server';
import { prisma } from '@/app/lib/prisma';
import { hashOwnerToken } from '@/app/lib/owner-token';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-Owner-Token',
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(request: Request) {
  try {
    const ownerToken = request.headers.get('X-Owner-Token') || '';
    if (!ownerToken) return NextResponse.json({ error: 'Authorization required' }, { status: 401 });
    const ownerTokenHash = hashOwnerToken(ownerToken);

    await prisma.$transaction(async (tx) => {
      // Delete by owner token across captures and conversations
      const captureIds = (await tx.capture.findMany({ where: { ownerTokenHash }, select: { id: true } })).map(a => a.id);
      const convIds = (await tx.conversation.findMany({ where: { ownerTokenHash }, select: { id: true } })).map(c => c.id);

      if (captureIds.length > 0) {
        const captureMsgIds = (await tx.message.findMany({ where: { captureId: { in: captureIds } }, select: { id: true } })).map(m => m.id);
        if (captureMsgIds.length > 0) await tx.annotation.deleteMany({ where: { messageId: { in: captureMsgIds } } });
        if (captureMsgIds.length > 0) await tx.message.deleteMany({ where: { id: { in: captureMsgIds } } });
        await tx.capture.deleteMany({ where: { id: { in: captureIds } } });
      }

      if (convIds.length > 0) {
        const convMsgIds = (await tx.message.findMany({ where: { conversationId: { in: convIds } }, select: { id: true } })).map(m => m.id);
        if (convMsgIds.length > 0) await tx.annotation.deleteMany({ where: { messageId: { in: convMsgIds } } });
        if (convMsgIds.length > 0) await tx.message.deleteMany({ where: { id: { in: convMsgIds } } });
        await tx.conversation.deleteMany({ where: { id: { in: convIds } } });
      }
    });

    return NextResponse.json({ message: 'All items deleted for owner token.' }, { headers: CORS_HEADERS });
  } catch (error) {
    console.error('Owner delete-all error:', error);
    return NextResponse.json({ error: 'Failed to delete all items' }, { status: 500, headers: CORS_HEADERS });
  }
}


