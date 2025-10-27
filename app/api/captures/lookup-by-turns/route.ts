import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/app/lib/prisma';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-The-Transcripts-Ingress-Secret',
};

const lookupSchema = z.object({
  captureIds: z.array(z.string()),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const validation = lookupSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ error: 'Invalid request body', details: validation.error.flatten() }, { status: 400, headers: CORS_HEADERS });
    }

    const { captureIds } = validation.data;

    if (captureIds.length === 0) {
      return NextResponse.json({}, { headers: CORS_HEADERS });
    }

    const captures = await prisma.capture.findMany({
      where: {
        captureId: { in: captureIds },
      },
      select: {
        captureId: true,
        messages: {
          where: { role: 'ai' },
          select: {
            id: true, // The actual message ID
            annotations: {
              select: {
                data: true,
              },
            },
          },
        },
      },
    });

    const results = captures.reduce((acc, capture) => {
      // Assuming one AI message per capture for this context
      const aiMessage = capture.messages[0];
      if (aiMessage) {
        const counts: Record<string, number> = {};
        for (const ann of aiMessage.annotations as any[]) {
          const t = ann?.data?.type;
          if (typeof t === 'string') {
            counts[t] = (counts[t] || 0) + 1;
          }
        }
        acc[capture.captureId] = {
          messageId: aiMessage.id,
          counts,
          // Back-compat: keep heartCount for older clients
          heartCount: counts['heart'] || 0,
        } as any;
      }
      return acc;
    }, {} as Record<string, { messageId: string; counts: Record<string, number>; heartCount?: number }>);

    return NextResponse.json(results, { headers: CORS_HEADERS });

  } catch (error) {
    console.error('Error looking up captures by turns:', error);
    return NextResponse.json({ error: 'An error occurred while processing the request.' }, { status: 500, headers: CORS_HEADERS });
  }
}

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}
