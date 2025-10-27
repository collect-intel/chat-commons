import { getCanonicalUrl } from '../config/selectors';
import { getIngressStatus } from '../net/api';

let lastStatusFetchAt = 0;
let lastRenderedAllSaved = false;
let lastKnownAiIndices: number[] = [];
let lastKnownSavedOrders: number[] = [];
let lastKnownSourceUrl: string | null = null;

export function getAiIndices(turnContainerSelector: string, isAITurn: (el: Element)=>boolean) {
  const turns = Array.from(document.querySelectorAll(turnContainerSelector));
  const indices: number[] = [];
  turns.forEach((el, i) => { if (isAITurn(el)) indices.push(i); });
  return indices;
}

export async function refreshStatus(turnContainerSelector: string, isAITurn: (el: Element)=>boolean, render: (index: number, status: 'saved'|'unsaved')=>void, debug=false) {
  const turns = Array.from(document.querySelectorAll(turnContainerSelector));
  // Frontend canonicalizes to protocol+host+pathname; backend does the same.
  // Keep both in sync to ensure status lookups hit the same key.
  const sourceUrl = getCanonicalUrl(location.href);
  if (!sourceUrl) return;
  
  const aiIndices = getAiIndices(turnContainerSelector, isAITurn);
  
  // Check if we can use cached data (same URL, same AI indices, and we have recent successful data)
  if (lastKnownSourceUrl === sourceUrl && 
      lastKnownAiIndices.length === aiIndices.length &&
      lastKnownAiIndices.every((v, i) => v === aiIndices[i]) &&
      lastKnownSavedOrders.length > 0 &&
      Date.now() - lastStatusFetchAt < 60000) { // Cache for 60 seconds
    if (debug) console.log('Captures: Using cached status data', { savedOrders: lastKnownSavedOrders });
    aiIndices.forEach(idx => {
      const status = lastKnownSavedOrders.includes(idx) ? 'saved' : 'unsaved';
      render(idx, status);
    });
    return;
  }
  
  if (debug) console.log('Captures: refreshStatus canonical URL', { sourceUrl });
  const res = await getIngressStatus(sourceUrl, debug);
  // If background not ready or status fetch fails, exit early WITHOUT updating
  // rate-limit state so the next trigger can retry immediately.
  if (!res || !res.success) {
    consecutiveFailures++;
    if (debug) console.log('Captures: Status fetch failed or runtime not ready; will retry on next trigger', consecutiveFailures);
    return; // do not update lastStatusFetchAt so next trigger can retry immediately
  }
  
  // Reset failure counter on success
  consecutiveFailures = 0;
  // If background provided conversationUrl, set it on the header indicator immediately
  try {
    const indicator = document.getElementById('captures-status-indicator');
    if (indicator && res.conversationUrl) indicator.setAttribute('data-conversation-url', res.conversationUrl);
  } catch {}

  const savedOrders: number[] = res.savedOrders || [];
  if (debug) console.log('Captures: refreshStatus saved orders', { savedOrders, success: !!res?.success });
  if (debug) console.log('Captures: refreshStatus AI indices', { aiIndices, totalTurns: turns.length });
  aiIndices.forEach(idx => {
    const status = savedOrders.includes(idx) ? 'saved' : 'unsaved';
    if (debug) console.log('Captures: Turn status', { index: idx, status });
    render(idx, status);
  });
  
  // Update cache and state
  lastRenderedAllSaved = aiIndices.length > 0 ? aiIndices.every(i => savedOrders.includes(i)) : false;
  lastKnownAiIndices = aiIndices;
  lastKnownSavedOrders = savedOrders;
  lastKnownSourceUrl = sourceUrl;
  lastStatusFetchAt = Date.now();
}

// Track consecutive failures to avoid spam when background isn't ready
let consecutiveFailures = 0;
const MAX_CONSECUTIVE_FAILURES = 3;

export function scheduleStatusRefresh(
  turnContainerSelector: string,
  isAITurn: (el: Element)=>boolean,
  cb: ()=>Promise<void>|void,
  reason: string,
  debug=false,
  scheduler: (fn: ()=>void, delayMs: number)=>void = (fn, d) => setTimeout(fn, d),
) {
  const now = Date.now();
  const aiIndices = getAiIndices(turnContainerSelector, isAITurn);
  const changed = aiIndices.length !== lastKnownAiIndices.length || aiIndices.some((v, i) => v !== lastKnownAiIndices[i]);
  
  // Skip if we've had too many consecutive failures (background not ready)
  if (consecutiveFailures >= MAX_CONSECUTIVE_FAILURES && reason === 'mutation') {
    if (debug) console.log('Captures: Skip status refresh (too many failures)', { reason, consecutiveFailures });
    return;
  }
  
  // Skip if all turns are saved and nothing changed
  if (lastRenderedAllSaved && !changed) {
    if (debug) console.log('Captures: Skip status refresh (all saved, no change)', { reason });
    return;
  }
  
  // Skip if we have fresh cached data for the same URL and AI indices
  const sourceUrl = getCanonicalUrl(location.href);
  if (lastKnownSourceUrl === sourceUrl && 
      !changed &&
      lastKnownSavedOrders.length > 0 &&
      now - lastStatusFetchAt < 30000) { // 30 second cache for scheduling
    if (debug) console.log('Captures: Skip status refresh (cached data fresh)', { reason });
    return;
  }
  
  // Rate limit to prevent excessive requests
  const minInterval = reason === 'mutation' ? 10000 : 5000; // 10s for mutations, 5s for others
  if (lastStatusFetchAt !== 0 && now - lastStatusFetchAt < minInterval) {
    if (debug) console.log('Captures: Skip status refresh (rate limited)', { reason, minInterval });
    return;
  }
  
  const delay = debug ? 0 : 500;
  scheduler(() => { void cb(); }, delay);
  if (debug) console.log('Captures: Scheduled status refresh', { reason });
}

export function resetStatusBackoffState() {
  lastStatusFetchAt = 0;
  lastRenderedAllSaved = false;
  lastKnownAiIndices = [];
  lastKnownSavedOrders = [];
  lastKnownSourceUrl = null;
  consecutiveFailures = 0;
}


