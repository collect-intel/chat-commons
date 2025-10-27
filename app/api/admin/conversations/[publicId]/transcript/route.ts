import { NextResponse } from 'next/server';
import { prisma } from '@/app/lib/prisma';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ publicId: string }> }
) {
  const { publicId } = await params;
  const adminKey = process.env.ADMIN_KEY;

  const authHeader = request.headers.get('Authorization');
  if (!adminKey || authHeader !== `Bearer ${adminKey}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!publicId) {
    return NextResponse.json({ error: 'Missing conversation ID' }, { status: 400 });
  }

  try {
    const conversation = await prisma.conversation.findUnique({
      where: { publicId },
      include: {
        messages: {
          orderBy: {
            order: 'asc',
          },
        },
      },
    });

    if (!conversation) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
    }

    let transcriptContent = '';
    const fileName = `captures_${conversation.publicId}.txt`;

    if (conversation.originalTranscript && conversation.originalTranscript.trim().length > 0) {
      transcriptContent = conversation.originalTranscript;
    } else {
      // Reconstruct from messages if original transcript is not available
      transcriptContent = conversation.messages
        .map(msg => `[${msg.role.toUpperCase()}]\n${msg.content}\n`)
        .join('\n---\n\n');
    }

    return new Response(transcriptContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Content-Disposition': `attachment; filename="${fileName}"`,
      },
    });

  } catch (error) {
    console.error(`[Admin GET Transcript] Error for conversation ${publicId}:`, error);
    return NextResponse.json({ error: 'Failed to retrieve transcript.' }, { status: 500 });
  }
}
