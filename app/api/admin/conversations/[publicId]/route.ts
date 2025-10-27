import { NextResponse } from 'next/server';
import { prisma } from '@/app/lib/prisma';
import { checkAdminKey } from '@/app/lib/auth';
import { revalidatePath } from 'next/cache';

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ publicId: string }> }
) {
  const { publicId } = await params;
  const adminKey = request.headers.get('X-Admin-Key');
  if (!checkAdminKey(adminKey)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!publicId) {
    return NextResponse.json({ error: 'Missing conversation ID' }, { status: 400 });
  }

  try {
    const conversation = await prisma.conversation.findUnique({
      where: { publicId },
    });

    if (!conversation) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
    }

    // Manual cascade delete within a transaction for safety
    await prisma.$transaction(async (tx) => {
      // We need to delete annotations related to messages of this conversation first
      const messages = await tx.message.findMany({
        where: { conversationId: conversation.id },
        select: { id: true }
      });
      const messageIds = messages.map(m => m.id);

      if (messageIds.length > 0) {
        await tx.annotation.deleteMany({
          where: { messageId: { in: messageIds } },
        });
      }
      
      // Delete annotations directly linked to the conversation
      await tx.annotation.deleteMany({
        where: { conversationId: conversation.id },
      });

      // Delete messages
      await tx.message.deleteMany({
        where: { conversationId: conversation.id },
      });
      
      // Delete Weval runs if any
      await tx.wevalRun.deleteMany({
        where: { conversationId: conversation.id },
      });

      // Finally, delete the conversation
      await tx.conversation.delete({
        where: { id: conversation.id },
      });
    });

    // Revalidate the admin page to show the updated list
    if (adminKey) {
        revalidatePath(`/admin/${adminKey}`);
    }
    
    return new Response(null, { status: 204 });

  } catch (error) {
    console.error(`[Admin DELETE] Error deleting conversation ${publicId}:`, error);
    return NextResponse.json({ error: 'Failed to delete conversation.' }, { status: 500 });
  }
}
