export type CaptureLookupItem = { messageId: string; counts?: Record<string, number>; heartCount?: number };
export type CaptureLookupResults = Record<string, CaptureLookupItem>;

/**
 * Performs a POST to /api/captures/lookup-by-turns with the given captureIds.
 * Accepts a custom fetch impl for easy testing.
 */
export async function lookupCapturesByTurns(
  captureIds: string[],
  origin: string,
  fetchImpl: typeof fetch = fetch,
): Promise<{ success: boolean; results?: CaptureLookupResults }> {
  if (!Array.isArray(captureIds) || captureIds.length === 0) return { success: true, results: {} };
  const endpoint = `${origin}/api/captures/lookup-by-turns`;
  const res = await fetchImpl(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ captureIds }),
  });
  if (!res.ok) return { success: false };
  const data = (await res.json()) as CaptureLookupResults;
  return { success: true, results: data };
}


