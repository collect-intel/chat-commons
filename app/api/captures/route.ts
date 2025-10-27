import { NextResponse } from 'next/server';
import { prisma } from '@/app/lib/prisma';

type LibraryItem = {
  id: string; // internal id for cursor
  publicId: string;
  createdAt: string;
  provider?: string;
  sourceHost?: string;
  prompt?: string;
  response?: string;
};

function truncate(input: string | undefined, max = 280): string | undefined {
  if (!input) return input;
  if (input.length <= max) return input;
  return input.slice(0, max - 1) + '…';
}

function providerFromMetaOrUrl(meta: any, sourceUrl: string | null | undefined): string | undefined {
  const fromMeta = typeof meta?.provider === 'string' ? meta.provider : undefined;
  if (fromMeta) return fromMeta;
  try {
    if (!sourceUrl) return undefined;
    const u = new URL(sourceUrl);
    if (u.hostname.includes('chatgpt.com')) return 'chatgpt';
    if (u.hostname.includes('claude.ai')) return 'claude';
    if (u.hostname.includes('gemini.google')) return 'gemini';
  } catch {}
  return undefined;
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const limitParam = url.searchParams.get('limit');
    const cursor = url.searchParams.get('cursor'); // internal id cursor
    const q = url.searchParams.get('q')?.trim();
    // provider filter is currently client-side only

    const take = Math.max(1, Math.min(parseInt(limitParam || '24', 10) || 24, 60));

    const where: any = {};
    if (q && q.length > 0) {
      where.messages = {
        some: {
          content: { contains: q, mode: 'insensitive' as const },
        },
      };
    }

    const captures = await (prisma as any).capture.findMany({
      where,
      orderBy: [{ id: 'desc' }],
      take,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      select: {
        id: true,
        publicId: true,
        sourceUrl: true,
        meta: true,
        createdAt: true,
        messages: {
          orderBy: { order: 'asc' },
          take: 2,
          select: { role: true, content: true, order: true },
        },
      },
    });

    const items: LibraryItem[] = (captures || []).map((a: any) => {
      const m0 = a.messages?.[0];
      const m1 = a.messages?.[1];
      const prompt = m0?.role === 'user' ? m0?.content : undefined;
      const response = m1?.role === 'ai' ? m1?.content : undefined;
      let sourceHost: string | undefined;
      try {
        sourceHost = a.sourceUrl ? new URL(a.sourceUrl).hostname : undefined;
      } catch {}
      return {
        id: a.id,
        publicId: a.publicId,
        createdAt: a.createdAt?.toISOString?.() || new Date(a.createdAt).toISOString(),
        provider: providerFromMetaOrUrl(a.meta, a.sourceUrl),
        sourceHost,
        prompt: truncate(prompt),
        response: truncate(response),
      } as LibraryItem;
    });

    const nextCursor = items.length === take ? items[items.length - 1]?.id : null;

    return NextResponse.json({ items, nextCursor, hasMore: Boolean(nextCursor) });
  } catch (error) {
    console.error('Error listing captures:', error);
    return NextResponse.json({ error: 'Failed to list captures' }, { status: 500 });
  }
}


