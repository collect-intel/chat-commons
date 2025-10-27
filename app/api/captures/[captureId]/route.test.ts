import { NextRequest } from 'next/server';
import * as readRoute from './route';

jest.mock('@/app/lib/prisma', () => ({
  prisma: {
    capture: {
      findFirst: async ({ where, select }: any) => ({
        publicId: 'pub1',
        sourceUrl: 'https://chatgpt.com/c/xyz',
        meta: { provider: 'chatgpt' },
        createdAt: new Date().toISOString(),
        messages: [
          { id: 'm1', role: 'user', content: 'Hello', order: 0, annotations: [] },
          { id: 'm2', role: 'ai', content: 'Hi', order: 1, annotations: [] },
        ],
      }),
    },
  },
}));

describe('GET /api/captures/[captureId]', () => {
  it('returns messages, sourceUrl, meta', async () => {
    const req = new (NextRequest as any)('http://localhost/api/captures/hash_abc');
    const res = await (readRoute as any).GET(req, { params: Promise.resolve({ captureId: 'hash_abc' }) });
    expect(res.ok).toBe(true);
    const data = await res.json();
    expect(data.sourceUrl).toContain('chatgpt.com');
    expect(Array.isArray(data.messages)).toBe(true);
    expect(data.meta.provider).toBe('chatgpt');
  });
});


