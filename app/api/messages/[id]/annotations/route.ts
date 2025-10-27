import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/app/lib/prisma';
import { getSession } from '@/app/lib/session';
import emitter from '@/app/lib/event-emitter';

const detailedFeedbackSchema = z.object({
  goodAspects: z.array(z.string()).optional(),
  customGood: z.string().optional(),
  badAspects: z.array(z.string()).optional(),
  customBad: z.string().optional(),
  generalComment: z.string().optional(),
  demographics: z.object({
    age: z.string().optional(),
    gender: z.string().optional(),
    ethnicity: z.string().optional(),
  }).optional(),
});

const annotationCreateSchema = z.object({
  type: z.enum(['heart', 'issue', 'detailed_feedback']),
  text: z.string().optional(),
  feedback: detailedFeedbackSchema.nullable().optional(),
});

type AnnotationRouteContext = {
  params: {
    id: string; // Changed from messageId to id
  };
};

export async function POST(request: Request, { params }: { params: Promise<AnnotationRouteContext['params']>}) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: messageId } = await params; // Await params
    if (!messageId) {
      return NextResponse.json({ error: 'Message ID is required' }, { status: 400 });
    }

    const body = await request.json();
    const validation = annotationCreateSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ error: 'Invalid request body', details: validation.error.flatten() }, { status: 400 });
    }

    const { type, text, feedback } = validation.data;

    // Handle 'heart' toggling
    if (type === 'heart') {
      const existingHeart = await prisma.annotation.findFirst({
        where: {
          messageId,
          sessionId: session.id,
          data: { path: ['type'], equals: 'heart' },
        },
      });

      if (existingHeart) {
        await prisma.annotation.delete({ where: { id: existingHeart.id } });
      } else {
        await prisma.annotation.create({
          data: {
            messageId,
            sessionId: session.id,
            data: { type: 'heart' },
          },
        });
      }
      
      // Compute counts only (smaller payloads, faster SSE)
      const [hearts, issues, detailed, updatedAnnotations] = await Promise.all([
        prisma.annotation.count({ where: { messageId, data: { path: ['type'], equals: 'heart' } } }),
        prisma.annotation.count({ where: { messageId, data: { path: ['type'], equals: 'issue' } } }),
        prisma.annotation.count({ where: { messageId, data: { path: ['type'], equals: 'detailed_feedback' } } }),
        prisma.annotation.findMany({ where: { messageId } }),
      ]);
      const counts = { heart: hearts, issue: issues, detailed_feedback: detailed } as Record<string, number>;
      emitter.emit('annotation:update', { messageId, counts });
      return NextResponse.json({ status: 'ok', counts, annotations: updatedAnnotations });
    }

    // Handle 'issue' upsert/delete
    if (type === 'issue') {
      await prisma.$transaction(async (tx) => {
        await tx.annotation.deleteMany({
          where: {
            messageId,
            sessionId: session.id,
            data: { path: ['type'], equals: 'issue' },
          },
        });

        if (text && text.trim().length > 0) {
          await tx.annotation.create({
            data: {
              messageId,
              sessionId: session.id,
              data: { type: 'issue', text },
            },
          });
        }
      });
      const [hearts, issues, detailed, updatedAnnotations] = await Promise.all([
        prisma.annotation.count({ where: { messageId, data: { path: ['type'], equals: 'heart' } } }),
        prisma.annotation.count({ where: { messageId, data: { path: ['type'], equals: 'issue' } } }),
        prisma.annotation.count({ where: { messageId, data: { path: ['type'], equals: 'detailed_feedback' } } }),
        prisma.annotation.findMany({ where: { messageId } }),
      ]);
      const counts = { heart: hearts, issue: issues, detailed_feedback: detailed } as Record<string, number>;
      emitter.emit('annotation:update', { messageId, counts });
      return NextResponse.json({ status: 'ok', counts, annotations: updatedAnnotations });
    }

    // Handle 'detailed_feedback' upsert/delete
    if (type === 'detailed_feedback') {
      await prisma.$transaction(async (tx) => {
        await tx.annotation.deleteMany({
          where: {
            messageId,
            sessionId: session.id,
            data: { path: ['type'], equals: 'detailed_feedback' },
          },
        });

        if (feedback && feedback !== null) {
          await tx.annotation.create({
            data: {
              messageId,
              sessionId: session.id,
              data: { type: 'detailed_feedback', feedback },
            },
          });
        }
      });
      
      const [hearts, issues, detailed, updatedAnnotations] = await Promise.all([
        prisma.annotation.count({ where: { messageId, data: { path: ['type'], equals: 'heart' } } }),
        prisma.annotation.count({ where: { messageId, data: { path: ['type'], equals: 'issue' } } }),
        prisma.annotation.count({ where: { messageId, data: { path: ['type'], equals: 'detailed_feedback' } } }),
        prisma.annotation.findMany({ where: { messageId } }),
      ]);
      const counts = { heart: hearts, issue: issues, detailed_feedback: detailed } as Record<string, number>;
      emitter.emit('annotation:update', { messageId, counts });
      return NextResponse.json({ status: 'ok', counts, annotations: updatedAnnotations });
    }

    // Should not be reached if validation is correct
    return NextResponse.json({ error: 'Invalid annotation type' }, { status: 400 });

  } catch (error) {
    console.error('Error creating/updating annotation:', error);
    return NextResponse.json({ error: 'An error occurred while processing the request.' }, { status: 500 });
  }
}
