import { NextResponse } from 'next/server';
import { prisma } from '@/app/lib/prisma';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ publicId: string }> }
) {
  try {
    const { publicId } = await params;
    if (!publicId) {
      return NextResponse.json({ error: 'Public ID is required' }, { status: 400 });
    }

    const capture = await (prisma as any).capture.findUnique({
      where: { publicId },
      select: {
        // Parity with /api/captures/[captureId] route
        publicId: true,
        sourceUrl: true,
        meta: true,
        createdAt: true,
        messages: {
          select: { id: true, role: true, content: true, order: true, annotations: true },
          orderBy: { order: 'asc' },
        },
      },
    });

    if (!capture) {
      return NextResponse.json({ error: 'Capture not found' }, { status: 404, headers: { 'Cache-Control': 'public, max-age=5, s-maxage=30, stale-while-revalidate=60' } });
    }

    return NextResponse.json(capture, { headers: { 'Cache-Control': 'public, max-age=5, s-maxage=30, stale-while-revalidate=60' } });
  } catch (error) {
    console.error('Error fetching capture by publicId:', error);
    return NextResponse.json({ error: 'Failed to fetch capture.' }, { status: 500 });
  }
}


