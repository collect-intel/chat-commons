import { NextResponse } from 'next/server';
import { prisma } from '@/app/lib/prisma';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-The-Transcripts-Ingress-Secret',
};

export async function OPTIONS(request: Request) {
  return new Response(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}

function getCanonicalUrl(url: string): string {
  try {
    const parsedUrl = new URL(url);
    return `${parsedUrl.protocol}//${parsedUrl.hostname}${parsedUrl.pathname}`;
  } catch (error) {
    console.warn(`[Lookup API] Invalid URL provided: ${url}. Using as is.`);
    return url;
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const sourceUrl = searchParams.get('sourceUrl');

  if (!sourceUrl) {
    return NextResponse.json({ error: 'sourceUrl is required' }, { status: 400 });
  }

  const canonicalUrl = getCanonicalUrl(sourceUrl);

  try {
    const conversation = await prisma.conversation.findFirst({
      where: { sourceUrl: canonicalUrl },
      select: { publicId: true },
    });

    if (conversation) {
      const conversationUrl = new URL(`/conversation/${conversation.publicId}`, request.url).href;
      return NextResponse.json({
        found: true,
        publicId: conversation.publicId,
        conversationUrl: conversationUrl,
      }, { headers: CORS_HEADERS });
    } else {
      return NextResponse.json({ found: false }, { status: 404, headers: CORS_HEADERS });
    }
  } catch (error) {
    console.error('[Lookup API] Error fetching conversation:', error);
    return NextResponse.json({ error: 'Failed to fetch conversation.' }, { status: 500, headers: CORS_HEADERS });
  }
}
