import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/app/lib/prisma';
import { createHash } from 'crypto';
import { getSession } from '@/app/lib/session';
import { hashOwnerToken } from '@/app/lib/owner-token';
import { sanitizeHtmlContent } from '@/app/lib/sanitize-html-content';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-The-Transcripts-Ingress-Secret, X-Owner-Token',
};

export async function OPTIONS(request: Request) {
  return new Response(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}

const messageSchema = z.object({
  role: z.enum(['user', 'ai']),
  content: z.string(),
  order: z.number().int(),
});

const captureCreateSchema = z.object({
  captureId: z.string(),
  sourceUrl: z.string().url(),
  messages: z.array(messageSchema).min(1),
  meta: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(request: Request) {
  try {
    const session = await getSession();
    const body = await request.json();
    const validation = captureCreateSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ error: 'Invalid request body', details: validation.error.flatten() }, { status: 400 });
    }

    const { captureId, sourceUrl, messages: rawMessages, meta } = validation.data;
    const ownerToken = request.headers.get('X-Owner-Token') || undefined;
    const ownerTokenHash = ownerToken ? hashOwnerToken(ownerToken) : undefined;

    // Sanitize message content (remove classes, styles, dangerous elements)
    const messages = rawMessages.map(msg => ({
      ...msg,
      content: sanitizeHtmlContent(msg.content),
    }));

    // Normalize known meta fields
    const normalizedMeta = {
      ...(meta ?? {}),
      provider: typeof (meta as any)?.provider === 'string' ? (meta as any).provider : undefined,
      modelSlug: typeof (meta as any)?.modelSlug === 'string' ? (meta as any).modelSlug : undefined,
    } as Record<string, unknown>;

    // Private lineage fields for downstream analytics (not exposed via public read API)
    const canonicalizeUrl = (url: string) => {
      try {
        const u = new URL(url);
        return `${u.protocol}//${u.hostname}${u.pathname}`;
      } catch {
        return sourceUrl;
      }
    };
    const normalizeText = (t: string) =>
      t
        .normalize('NFKC')
        .replace(/[\u200B-\u200D\uFEFF]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

    const canonicalSourceUrl = canonicalizeUrl(sourceUrl);
    const sourceUrlHash = sha256(canonicalSourceUrl);
    const messageHashes = messages
      .sort((a, b) => a.order - b.order)
      .map((m) => sha256(normalizeText(m.content)));
    const captureContentHash = sha256(messageHashes.join('|'));
    const lineage = {
      sourceUrlHash,
      messageHashes,
      captureContentHash,
      hashVersion: 1,
      parseVersion: 1,
    };

    // Try interactive transaction first (with generous timeouts); on timeout fallback to non-transactional flow
    let capture: any;
    try {
      capture = await prisma.$transaction(async (tx) => {
        const upsertedCapture = await (tx as any).capture.upsert({
          where: {
            sourceUrl_captureId: {
              sourceUrl,
              captureId,
            },
          },
          update: {
            meta: ({ ...normalizedMeta, _lineage: lineage } as any),
            sessionId: session.id,
          },
          create: {
            captureId,
            sourceUrl,
            meta: ({ ...normalizedMeta, _lineage: lineage } as any),
            sessionId: session.id,
            ownerTokenHash: ownerTokenHash,
          },
        });

        await (tx as any).message.deleteMany({ where: { captureId: upsertedCapture.id } });
        await (tx as any).message.createMany({
          data: messages.map((msg: any) => ({ ...msg, captureId: upsertedCapture.id })),
        });

        return upsertedCapture;
      }, { timeout: 15000, maxWait: 15000 });
    } catch (txErr: any) {
      // Fallback if transaction cannot start (e.g., P2028) or times out
      try {
        const upsertedCapture = await (prisma as any).capture.upsert({
          where: { sourceUrl_captureId: { sourceUrl, captureId } },
          update: { meta: ({ ...normalizedMeta, _lineage: lineage } as any), sessionId: session.id },
          create: { captureId, sourceUrl, meta: ({ ...normalizedMeta, _lineage: lineage } as any), sessionId: session.id },
        });

        await (prisma as any).message.deleteMany({ where: { captureId: upsertedCapture.id } });
        await (prisma as any).message.createMany({
          data: messages.map((msg: any) => ({ ...msg, captureId: upsertedCapture.id })),
        });

        capture = upsertedCapture;
      } catch (fallbackErr) {
        // Re-throw original error with context including fallback error
        console.error('Capture create fallback failed:', fallbackErr);
        throw txErr;
      }
    }

    return NextResponse.json({
      message: 'Capture saved successfully.',
      capturePublicId: capture.publicId,
    }, { status: 201, headers: CORS_HEADERS });

  } catch (error) {
    console.error('Error creating capture:', error);
    // A generic error to avoid leaking implementation details.
    return NextResponse.json({ error: 'An error occurred while processing the request.' }, { status: 500, headers: CORS_HEADERS });
  }
}
