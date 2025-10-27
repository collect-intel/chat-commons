import { NextRequest, NextResponse } from 'next/server';
import * as createRoute from './route';
import { prisma } from '@/app/lib/prisma';

jest.mock('@/app/lib/prisma', () => {
  const messages: any[] = [];
  let capture: any | null = null;
  return {
    prisma: {
      $transaction: async (fn: any) => fn({
        capture: {
          upsert: async ({ where, update, create }: any) => {
            if (!capture) capture = { id: 'capture1', publicId: 'pub1', captureId: create.captureId, sourceUrl: create.sourceUrl };
            return capture;
          }
        },
        message: {
          deleteMany: async ({ where }: any) => {
            for (let i = messages.length - 1; i >= 0; i--) {
              if (messages[i].captureId === where.captureId) messages.splice(i, 1);
            }
          },
          createMany: async ({ data }: any) => {
            for (const m of data) messages.push({ ...m, id: `m${messages.length+1}` });
          }
        }
      }),
    }
  };
});

jest.mock('@/app/lib/session', () => ({ getSession: async () => ({ id: 's1' }) }));

describe('POST /api/captures/create (multi-message)', () => {
  it('accepts multi-message capture and returns capturePublicId', async () => {
    const body = {
      captureId: 'hash_abc',
      sourceUrl: 'https://chatgpt.com/c/xyz',
      messages: [
        { role: 'user', content: 'Hello', order: 0 },
        { role: 'ai', content: 'Hi there!', order: 1 },
        { role: 'user', content: 'Another', order: 2 },
        { role: 'ai', content: 'Ok', order: 3 },
      ],
      meta: { idType: 'CONTENT_HASH' },
    };
    const req = new (NextRequest as any)('http://localhost/api/captures/create', { method: 'POST', body: JSON.stringify(body) });
    const res = await (createRoute as any).POST(req);
    expect(res.ok).toBe(true);
    const data = await res.json();
    expect(data.capturePublicId).toBeDefined();
  });
});


