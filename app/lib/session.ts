import { cookies } from 'next/headers';
import { prisma } from './prisma';
import { Session } from '@prisma/client';

export const getSession = async (): Promise<Session> => {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get('sessionId')?.value;

  if (sessionId) {
    const session = await prisma.session.findUnique({ where: { id: sessionId } });
    if (session) {
      return session;
    }
  }

  // If no session ID in cookie, or session not found in DB, create a new one.
  const newSession = await prisma.session.create({ data: {} });
  cookieStore.set('sessionId', newSession.id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  });
  return newSession;
};
