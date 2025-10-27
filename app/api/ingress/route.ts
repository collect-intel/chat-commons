import { NextResponse } from 'next/server';
import { prisma } from '@/app/lib/prisma';
import { parseHtml } from '@/app/lib/html-parsers';
import { cookies } from 'next/headers';
import { randomBytes } from 'crypto';
import * as cheerio from 'cheerio';
import { ParsedMessage } from '@/app/lib/html-parsers/chatgpt-parser';
import { IngressBody, SaveMode, AccessLevel } from '@/app/types/schemas';
import { hashOwnerToken } from '@/app/lib/owner-token';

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

type SaveMode = 'full' | 'up_to_here' | 'only_this';

function getCanonicalUrl(url: string): string {
  try {
    const parsedUrl = new URL(url);
    return `${parsedUrl.protocol}//${parsedUrl.hostname}${parsedUrl.pathname}`;
  } catch (error) {
    console.warn(`[Ingress API] Invalid URL provided: ${url}. Using as is.`);
    return url;
  }
}

async function getOrCreateSession(request: Request) {
  if (process.env.NODE_ENV === 'test') {
    // In test environment, cookieStore is not available.
    // We'll mock session creation/retrieval as needed.
    const session = await prisma.session.findFirst();
    if (session) return session.id;
    const newSession = await prisma.session.create({ data: {} });
    return newSession.id;
  }

  const cookieStore = await cookies();
  let sessionId = cookieStore.get("sessionId")?.value as string | undefined;

  if (sessionId) {
    const existing = await prisma.session.findUnique({ where: { id: sessionId } });
    if (!existing) {
      sessionId = (await prisma.session.create({ data: {} })).id;
      cookieStore.set("sessionId", sessionId, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" });
    }
  } else {
    sessionId = (await prisma.session.create({ data: {} })).id;
    cookieStore.set("sessionId", sessionId, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" });
  }
  return sessionId;
}

export async function POST(request: Request) {
  const ingressSecret = process.env.INGRESS_SECRET;
  const requestSecret = request.headers.get('X-The-Transcripts-Ingress-Secret');
  const ownerToken = request.headers.get('X-Owner-Token') || undefined;
  const ownerTokenHash = ownerToken ? hashOwnerToken(ownerToken) : undefined;

  if (!ingressSecret || requestSecret !== ingressSecret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: CORS_HEADERS });
  }

  const parsed = IngressBody.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request body', details: parsed.error.flatten() }, { status: 400, headers: CORS_HEADERS });
  }
  const { html, sourceUrl, saveMode, targetTurnIndex, accessLevel } = parsed.data;

  if ((saveMode === 'up_to_here' || saveMode === 'only_this') && targetTurnIndex === undefined) {
    return NextResponse.json({ error: 'targetTurnIndex is required for granular saves' }, { status: 400, headers: CORS_HEADERS });
  }
  
  const canonicalUrl = getCanonicalUrl(sourceUrl);

  const $ = cheerio.load(html);
  const conversationNode = $('div[class*="react-scroll-to-bottom"] > div > div');
  let ingressHtml = conversationNode.length > 0 ? conversationNode.parent().html() || html : html;

  console.log(`[Ingress API] Received submission for ${canonicalUrl} with mode: ${saveMode}`);

  let parsedMessages: ParsedMessage[] | null = null;
  let parseStatus: 'ok' | 'parse_error' = 'ok';
  
  try {
    parsedMessages = parseHtml(html, sourceUrl);
    if (!parsedMessages || parsedMessages.length === 0) {
      parseStatus = 'parse_error';
    }
  } catch (error) {
    console.error(`[Ingress API] Error parsing HTML for ${canonicalUrl}:`, error);
    parseStatus = 'parse_error';
  }

  if (!parsedMessages) {
    return NextResponse.json({ error: 'Failed to parse conversation turns from HTML.' }, { status: 500 });
  }

  try {
    const sessionId = await getOrCreateSession(request);
    const totalTurns = parsedMessages.length;
    let messagesToSave: ParsedMessage[] = [];

    if (saveMode === 'full') {
      messagesToSave = parsedMessages;
    } else if (targetTurnIndex !== undefined) {
      messagesToSave = Array.from({ length: totalTurns }, (_, i) => ({
        role: parsedMessages![i].role,
        content: '',
        order: i,
        meta: {},
      }));

      if (saveMode === 'up_to_here') {
        for (let i = 0; i <= targetTurnIndex; i++) {
          messagesToSave[i] = parsedMessages[i];
        }
      } else if (saveMode === 'only_this') {
        const userMessageIndex = targetTurnIndex - 1;
        if (userMessageIndex >= 0) {
          messagesToSave[userMessageIndex] = parsedMessages[userMessageIndex];
          messagesToSave[targetTurnIndex] = parsedMessages[targetTurnIndex];
        } else {
          messagesToSave[targetTurnIndex] = parsedMessages[targetTurnIndex];
        }
      }
    }

    // Ensure session exists OUTSIDE of transaction to avoid HTTP side-effects inside DB txn
    /*
    let sessionId = cookieStore.get("sessionId")?.value;
    if (sessionId) {
      // If cookie exists but session not found, create one and reset cookie
      const existing = await prisma.session.findUnique({ where: { id: sessionId } });
      if (!existing) {
        const session = await prisma.session.create({ data: {} });
        sessionId = session.id;
        cookieStore.set("sessionId", sessionId, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
        });
      }
    } else {
      const session = await prisma.session.create({ data: {} });
      sessionId = session.id;
      cookieStore.set("sessionId", sessionId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
      });
    }
    */

    const conversation = await prisma.$transaction(async (tx) => {

      const existingConversation = await tx.conversation.findFirst({
        where: { sourceUrl: canonicalUrl },
        include: { messages: true },
      });

      if (existingConversation) {
        console.log(`[Ingress API] Updating existing conversation ${existingConversation.publicId}`);

        // In-place upserts by (conversationId, order) to preserve message IDs (and annotations)
        // Build a quick lookup of existing messages by order
        const byOrder = new Map<number, typeof existingConversation.messages[number]>();
        for (const m of existingConversation.messages) {
          byOrder.set(m.order, m);
        }

        // Update conversation attributes first (including latest ingressHtml and accessLevel)
        await tx.conversation.update({
          where: { id: existingConversation.id },
          data: {
            ingressHtml,
            accessLevel: (accessLevel as any) ?? undefined,
          },
        });

        for (const msg of messagesToSave) {
          const existing = byOrder.get(msg.order);
          if (existing) {
            // Only update if new content is non-empty and differs. Never clear content to empty.
            const shouldUpdate = (msg.content && msg.content.length > 0 && msg.content !== existing.content)
              || (msg.meta && JSON.stringify(msg.meta) !== JSON.stringify(existing.meta));
            if (shouldUpdate) {
              await tx.message.update({
                where: { id: existing.id },
                data: {
                  role: msg.role,
                  content: msg.content && msg.content.length > 0 ? msg.content : existing.content,
                  order: msg.order,
                  meta: msg.meta || undefined,
                },
              });
            }
          } else {
            // Create missing turn
            await tx.message.create({
              data: {
                role: msg.role,
                content: msg.content,
                order: msg.order,
                meta: msg.meta || undefined,
                conversationId: existingConversation.id,
              },
            });
          }
        }

        // Optionally, leave surplus old messages (orders not present in new list) untouched to preserve history

        return tx.conversation.findFirst({ where: { id: existingConversation.id }, include: { messages: true }});
      } else {
        console.log(`[Ingress API] Creating new conversation for ${canonicalUrl}`);
        return (tx as any).conversation.create({
          data: {
            sessionId: sessionId,
            publicId: randomBytes(8).toString('hex'),
            sourceUrl: canonicalUrl,
            ingressHtml: ingressHtml,
            originalTranscript: '',
            accessLevel: (accessLevel as any) ?? undefined,
            ownerTokenHash: ownerTokenHash,
            messages: {
              create: messagesToSave.map(msg => ({
                role: msg.role,
                content: msg.content,
                order: msg.order,
                meta: msg.meta || undefined,
              })),
            },
          },
          include: {
            messages: true,
          },
        });
      }
    }, { maxWait: 10000, timeout: 60000 });

    if (!conversation) {
      throw new Error("Conversation could not be created or updated.");
    }

    const conversationUrl = new URL(`/conversation/${conversation.publicId}`, request.url).href;

    return NextResponse.json({
      message: 'Data received and processed.',
      conversationId: conversation.publicId,
      conversationUrl: conversationUrl,
      messages: (conversation as any).messages,
      parseStatus,
    }, { headers: CORS_HEADERS });

  } catch (error) {
    console.error('[Ingress API] Error in transaction:', error);
    return NextResponse.json({ error: 'Failed to save conversation.' }, { status: 500, headers: CORS_HEADERS });
  }
}
