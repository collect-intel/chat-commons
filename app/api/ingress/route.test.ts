import { JSDOM } from 'jsdom';
import { parseHtml } from '@/app/lib/html-parsers';
import { ParsedMessage } from '@/app/lib/html-parsers/chatgpt-parser';
import { prisma } from '@/app/lib/prisma';

jest.mock('@/app/lib/html-parsers');

afterAll(async () => {
  await prisma.$disconnect();
});

describe('/api/ingress', () => {
  const INGRESS_SECRET = 'test-secret';
  process.env.INGRESS_SECRET = INGRESS_SECRET;

  const mockHtml = '<html><body><div class="react-scroll-to-bottom"><div><div><p>Hello</p></div></div></div></body></html>';
  const mockParsedMessages: ParsedMessage[] = [{ role: 'user', content: 'Hello', order: 0, meta: {} }];

  beforeEach(() => {
    (parseHtml as jest.Mock).mockReturnValue(mockParsedMessages);
  });

  it('should return 401 Unauthorized without the correct secret', async () => {
    const { POST } = await import('./route');
    const request = new Request('http://localhost/api/ingress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ html: mockHtml, sourceUrl: 'https://example.com' }),
    });
    const response = await POST(request);
    expect(response.status).toBe(401);
  });

  it('should return 200 OK with the correct secret', async () => {
    const { POST } = await import('./route');
    const request = new Request('http://localhost/api/ingress', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'X-The-Transcripts-Ingress-Secret': INGRESS_SECRET,
      },
      body: JSON.stringify({ html: mockHtml, sourceUrl: 'https://example.com', saveMode: 'full' }),
    });

    const response = await POST(request);
    expect(response.status).toBe(200);
  }, 20000);

});
