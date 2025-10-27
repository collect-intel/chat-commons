'use server';

import { NextResponse } from 'next/server';
import { prisma } from '@/app/lib/prisma';
import { Prisma } from '@prisma/client';
import { parseHtml } from '@/app/lib/html-parsers';
import { revalidatePath } from 'next/cache';
import { ParsedMessage } from '@/app/lib/html-parsers/chatgpt-parser';

export async function reparseConversation(publicId: string) {
  if (process.env.NODE_ENV !== 'development') {
    return { error: 'This feature is only available in development.' };
  }

  try {
    const conversation = await prisma.conversation.findUnique({
      where: { publicId },
    });

    if (!conversation || !conversation.ingressHtml || !conversation.sourceUrl) {
      return { error: 'Conversation not found or missing required data for re-parsing.' };
    }

    const newMessages = parseHtml(conversation.ingressHtml, conversation.sourceUrl);

    if (!newMessages || newMessages.length === 0) {
      return { error: 'Parsing did not yield any messages.' };
    }

    // Using a transaction to ensure atomicity
    await prisma.$transaction(async (tx) => {
      // Delete existing messages
      await tx.message.deleteMany({
        where: { conversationId: conversation.id },
      });

      // Create new messages
      await tx.message.createMany({
        data: newMessages.map(msg => ({
          ...msg,
          meta: msg.meta || Prisma.JsonNull,
          conversationId: conversation.id,
        })),
      });
    });

    // Revalidate the conversation page to show the new messages
    revalidatePath(`/conversation/${publicId}`);

    return { success: true, messageCount: newMessages.length };
  } catch (error) {
    console.error('Failed to re-parse conversation:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
    return { error: `Failed to re-parse: ${errorMessage}` };
  }
}
