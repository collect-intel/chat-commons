import { NextResponse } from 'next/server';
import { getSession } from '@/app/lib/session';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'No active session' }, { status: 401 });
    }
    return NextResponse.json({ id: session.id });
  } catch (error) {
    console.error('Error getting session:', error);
    return NextResponse.json({ error: 'An error occurred while fetching the session.' }, { status: 500 });
  }
}
