import { NextResponse } from 'next/server';
import { prisma } from '@/app/lib/prisma';
import { hashOwnerToken } from '@/app/lib/owner-token';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-Owner-Token',
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(request: Request) {
  try {
    const ownerToken = request.headers.get('X-Owner-Token') || '';
    if (!ownerToken) return NextResponse.json({ error: 'Authorization required' }, { status: 401 });
    const ownerTokenHash = hashOwnerToken(ownerToken);

    const url = new URL(request.url);
    const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10));
    const pageSize = Math.min(100, Math.max(1, parseInt(url.searchParams.get('pageSize') || '25', 10)));
    const skip = (page - 1) * pageSize;

    const [captureItems, conversationItems, counts] = await Promise.all([
      prisma.capture.findMany({
        where: { ownerTokenHash },
        select: { publicId: true, sourceUrl: true, createdAt: true, meta: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      }),
      prisma.conversation.findMany({
        where: { ownerTokenHash },
        select: { publicId: true, sourceUrl: true, createdAt: true, accessLevel: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      }),
      Promise.all([
        prisma.capture.count({ where: { ownerTokenHash } }),
        prisma.conversation.count({ where: { ownerTokenHash } }),
      ]),
    ]);

    return NextResponse.json({
      captures: captureItems,
      conversations: conversationItems,
      counts: { captures: counts[0], conversations: counts[1] },
      page,
      pageSize,
    }, { headers: CORS_HEADERS });
  } catch (error) {
    console.error('Owner items error:', error);
    return NextResponse.json({ error: 'Failed to list items' }, { status: 500, headers: CORS_HEADERS });
  }
}


