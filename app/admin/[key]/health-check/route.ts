import { NextResponse } from 'next/server';
import { prisma } from '@/app/lib/prisma';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ key: string }> }
) {
  const resolvedParams = await params;
  const adminKey = process.env.ADMIN_KEY;
  if (!adminKey || resolvedParams.key !== adminKey) {
    return NextResponse.json({ ok: false, error: 'Not found' }, { status: 404 });
  }

  const startedAt = Date.now();
  let dbOk = false;
  let dbError: string | undefined;
  try {
    // Lightweight connectivity check
    await prisma.$queryRaw`SELECT 1 as ok`;
    dbOk = true;
  } catch (err: unknown) {
    dbOk = false;
    if (err instanceof Error) {
      dbError = err.message;
    } else {
      dbError = 'An unknown database error occurred';
    }
  }

  const latencyMs = Date.now() - startedAt;

  return NextResponse.json({
    ok: dbOk,
    db: { ok: dbOk, latencyMs, error: dbError },
    env: {
      hasDatabaseUrl: Boolean(process.env.DATABASE_URL),
      hasDirectUrl: Boolean(process.env.DIRECT_URL),
    },
    timestamp: new Date().toISOString(),
  }, { status: dbOk ? 200 : 503 });
}


