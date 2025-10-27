import { NextResponse } from 'next/server';
import { prisma } from '@/app/lib/prisma';
import { getSession } from '@/app/lib/session';
import { hashOwnerToken } from '@/app/lib/owner-token';

type CaptureRouteContext = {
  params: {
    captureId: string;
  };
};

export async function GET(
  request: Request,
  { params }: { params: Promise<{ captureId: string }> }
) {
  try {
    const { captureId } = await params;

    if (!captureId) {
      return NextResponse.json({ error: 'Capture ID is required' }, { status: 400 });
    }

    // NOTE: We use findFirst here because captureId is not a globally unique key,
    // but it is unique enough for this optimistic lookup.
    const capture = await (prisma as any).capture.findFirst({
      where: {
        OR: [
          { captureId: captureId },
          { publicId: captureId },
        ],
      },
      select: {
        publicId: true,
        sourceUrl: true,
        meta: true,
        createdAt: true,
        messages: {
          select: {
            id: true,
            role: true,
            content: true,
            order: true,
            annotations: true,
          },
          orderBy: {
            order: 'asc',
          },
        },
      }
    });

    if (!capture) {
      return NextResponse.json({ error: 'Capture not found' }, { status: 404, headers: { 'Cache-Control': 'public, max-age=5, s-maxage=30, stale-while-revalidate=60' } });
    }

    return NextResponse.json(capture, { headers: { 'Cache-Control': 'public, max-age=5, s-maxage=30, stale-while-revalidate=60' } });

  } catch (error: any) {
    // We can't access params here safely if it failed, so remove it from the log.
    console.error(`Error fetching capture:`, error);
    return NextResponse.json({ error: 'An error occurred while fetching the capture.' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ captureId: string }> }
) {
  try {
    const session = await getSession();
    const { captureId } = await params;
    if (!captureId) return NextResponse.json({ error: 'Capture ID is required' }, { status: 400 });

    const ownerToken = request.headers.get('X-Owner-Token') || undefined;
    const ownerTokenHash = ownerToken ? hashOwnerToken(ownerToken) : undefined;

    const capture = await prisma.capture.findFirst({
      where: {
        OR: [
          { captureId: captureId },
          { publicId: captureId },
        ],
      },
      select: { id: true, publicId: true, sessionId: true, ownerTokenHash: true },
    });

    if (!capture) return NextResponse.json({ error: 'Capture not found' }, { status: 404 });

    const isSessionOwner = !!session && capture.sessionId === session.id;
    const isOwnerToken = !!ownerTokenHash && ownerTokenHash === capture.ownerTokenHash;
    if (!isSessionOwner && !isOwnerToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    // Cascade delete messages and annotations
    await prisma.$transaction(async (tx) => {
      const msgs = await tx.message.findMany({ where: { captureId: capture.id }, select: { id: true } });
      const msgIds = msgs.map(m => m.id);
      if (msgIds.length > 0) {
        await tx.annotation.deleteMany({ where: { messageId: { in: msgIds } } });
        await tx.message.deleteMany({ where: { id: { in: msgIds } } });
      }
      await tx.capture.delete({ where: { id: capture.id } });
    });

    return NextResponse.json({ message: 'Capture deleted successfully.' });
  } catch (error) {
    console.error('Error deleting capture:', error);
    return NextResponse.json({ error: 'Failed to delete capture.' }, { status: 500 });
  }
}
