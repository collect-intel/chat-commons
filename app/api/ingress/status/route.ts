import { NextResponse } from 'next/server';
import { prisma } from '@/app/lib/prisma';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const sourceUrl = searchParams.get('sourceUrl');
  if (!sourceUrl) {
    return NextResponse.json({ error: 'sourceUrl is required' }, { status: 400, headers: CORS_HEADERS });
  }

  try {
    // Canonicalize URL to match storage format used by ingress
    let canonicalUrl = sourceUrl;
    try {
      const u = new URL(sourceUrl);
      canonicalUrl = `${u.protocol}//${u.hostname}${u.pathname}`;
    } catch {}

    console.log('[Status API] Looking up conversation by sourceUrl:', canonicalUrl);
    const conversation = await prisma.conversation.findFirst({
      where: { sourceUrl: canonicalUrl },
      include: { messages: { orderBy: { order: 'asc' } } },
    });

    if (!conversation) {
      console.log('[Status API] No conversation found for sourceUrl');
      return NextResponse.json({ found: false, savedOrders: [], conversationUrl: null }, { headers: CORS_HEADERS });
    }

    console.log('[Status API] Found conversation:', {
      id: conversation.id,
      publicId: conversation.publicId,
      messagesCount: conversation.messages.length,
    });
    const savedOrders = conversation.messages
      .filter(m => {
        const hasContent = !!m.content && m.content.length > 0;
        let hasMetaContent = false;
        if (m.meta && typeof m.meta === 'object') {
          try {
            const metaObj = m.meta as any;
            hasMetaContent = Boolean(metaObj?.imageUrl || metaObj?.rawHtml);
          } catch {}
        }
        return hasContent || hasMetaContent;
      })
      .map(m => m.order);

    const conversationUrl = new URL(`/conversation/${conversation.publicId}`, request.url).href;
    console.log('[Status API] Computed savedOrders:', savedOrders);
    return NextResponse.json({ found: true, savedOrders, conversationUrl }, { headers: CORS_HEADERS });
  } catch (e) {
    console.error('[Status API] Error:', e);
    return NextResponse.json({ error: 'Failed to read status' }, { status: 500, headers: CORS_HEADERS });
  }
}


