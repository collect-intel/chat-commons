import { lookupCapturesByTurns } from '../src/net/lookup';

describe('lookupCapturesByTurns', () => {
  test('skips when empty list', async () => {
    const res = await lookupCapturesByTurns([], 'http://x', jest.fn() as any);
    expect(res.success).toBe(true);
    expect(res.results).toEqual({});
  });

  test('posts to endpoint and returns results', async () => {
    const captureIds = ['a', 'b'];
    const fakeFetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ a: { messageId: 'm1', counts: { heart: 2 } } }),
    });
    const res = await lookupCapturesByTurns(captureIds, 'http://localhost:8886', fakeFetch as any);
    expect(fakeFetch).toHaveBeenCalledWith(
      'http://localhost:8886/api/captures/lookup-by-turns',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ captureIds }),
      }),
    );
    expect(res.success).toBe(true);
    expect(res.results).toEqual({ a: { messageId: 'm1', counts: { heart: 2 } } });
  });

  test('handles non-ok response', async () => {
    const fakeFetch = jest.fn().mockResolvedValue({ ok: false });
    const res = await lookupCapturesByTurns(['a'], 'http://localhost:8886', fakeFetch as any);
    expect(res.success).toBe(false);
  });
});


