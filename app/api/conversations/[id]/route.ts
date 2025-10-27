import { NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import { getSession } from '@/app/lib/session';
import { hashOwnerToken } from '@/app/lib/owner-token';

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id:string }> }
) {
  const session = await getSession();
  try {
    const { id } = await params; // This is publicId

    if (!session && !request.headers.get('X-Owner-Token')) {
      return NextResponse.json(
        { error: "Authorization required." },
        { status: 401 }
      );
    }

    const conversation = await (prisma as any).conversation.findUnique({
      where: { publicId: id },
      select: { id: true, sessionId: true, publicId: true, ownerTokenHash: true },
    });

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found." },
        { status: 404 }
      );
    }

    const ownerToken = request.headers.get('X-Owner-Token') || undefined;
    const ownerTokenHash = ownerToken ? hashOwnerToken(ownerToken) : undefined;
    const isSessionOwner = !!session && conversation.sessionId === session.id;
    const isOwnerToken = !!ownerTokenHash && ownerTokenHash === conversation.ownerTokenHash;
    if (!isSessionOwner && !isOwnerToken) return NextResponse.json({ error: "Unauthorized." }, { status: 403 });

    // Cascade delete annotations and messages before deleting the conversation
    await prisma.$transaction(async (tx) => {
      const messageIds = (await tx.message.findMany({ where: { conversationId: conversation.id }, select: { id: true } })).map(m => m.id);
      if (messageIds.length > 0) {
        await tx.annotation.deleteMany({ where: { messageId: { in: messageIds } } });
        await tx.message.deleteMany({ where: { id: { in: messageIds } } });
      }
      await tx.conversation.delete({ where: { id: conversation.id } });
    });

    return NextResponse.json({ message: "Conversation deleted successfully." });
  } catch (error) {
    console.error("Error deleting conversation:", error);
    return NextResponse.json(
      { error: "Failed to delete conversation." },
      { status: 500 }
    );
  }
}
