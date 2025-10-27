export type SaveMode = 'full' | 'up_to_here' | 'only_this';

// Canonical list of capsule annotation types sent after contribution
export const ANNOTATION_TYPES = [
  'like',
  'flawed',
  'biased',
  'surprising',
] as const;
export type AnnotationType = typeof ANNOTATION_TYPES[number];

/**
 * Resolves the extension API object in content scripts where `browser`/`chrome`
 * may exist as globals not attached to window. This avoids timing/VM-scope
 * differences across browsers that can cause "runtime not ready".
 */
export function getBrowserInstance() {
  // In content scripts, `browser`/`chrome` may be globals not attached to window
  try {
    // @ts-ignore
    if (typeof browser !== 'undefined') return browser as any;
  } catch {}
  try {
    // @ts-ignore
    if (typeof chrome !== 'undefined') return chrome as any;
  } catch {}
  const g = (typeof globalThis !== 'undefined' ? (globalThis as any) : (window as any));
  return g.browser || g.chrome || (window as any)?.browser || (window as any)?.chrome;
}

const messageCache = new Map<number, any>();

function sendMessage(action: string, payload: any) {
    const b = getBrowserInstance();
    if (!b || !b.runtime || !b.runtime.sendMessage) {
        throw new Error('Browser runtime not available.');
    }
    return b.runtime.sendMessage({ action, payload });
}

/**
 * Waits briefly for the background/runtime to initialize before messaging.
 * Prevents transient "runtime not ready" errors on page load. Bounded polling.
 */
export async function waitForBrowserRuntime(maxWaitMs = 3000, pollMs = 50) {
  const start = Date.now();
  while (Date.now() - start < maxWaitMs) {
    const b = getBrowserInstance();
    if (b && b.runtime && typeof b.runtime.sendMessage === 'function') return b;
    await new Promise(r => setTimeout(r, pollMs));
  }
  return undefined;
}

export function vlog(debug: boolean, ...args: any[]) {
  try { if (debug) console.log(...args); } catch {}
}

export async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = 5000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

/**
 * Status lookups always go through the background script to bypass page CSP.
 * Do not add direct fetches from content scripts.
 */
export async function getIngressStatus(sourceUrl: string, debug = false) {
  // Always go through background to avoid page CSP
  try {
    const b = await waitForBrowserRuntime();
    if (!b) throw new Error('runtime not ready');
    const bgRes: any = await b.runtime.sendMessage({ action: 'get-ingress-status', payload: { sourceUrl } });
    if (bgRes && bgRes.success) return bgRes;
  } catch (e) {
    console.warn('Captures: bg status failed', e);
  }
  return { success: false, found: false, savedOrders: [] };
}

export async function sendToCaptures(saveMode: SaveMode, targetTurnIndex?: number, debug = false) {
    if (debug) console.log(`Chat Commons: Sending to Captures with mode: ${saveMode}`, { targetTurnIndex });
    // Background listeners expect the action name 'send-to-captures'
    const res: any = await sendMessage('send-to-captures', { saveMode, targetTurnIndex, debug });
    if (res && res.status === 'success' && res.messages) {
        res.messages.forEach((msg: any) => {
            messageCache.set(msg.order, msg);
        });
    }
    return res;
}

export function getMessageForTurn(turnIndex: number) {
    return messageCache.get(turnIndex);
}

/** Lookup conversationUrl for a given sourceUrl via background (CSP-safe). */
export async function lookupConversationUrl(sourceUrl: string, debug = false): Promise<string | null> {
  try {
    const b = await waitForBrowserRuntime();
    if (!b) throw new Error('runtime not ready');
    const res: any = await b.runtime.sendMessage({ action: 'lookup-conversation', payload: { sourceUrl } });
    if (res && res.success && typeof res.conversationUrl === 'string') {
      return res.conversationUrl;
    }
    return null;
  } catch (e: any) {
    console.warn('Captures: lookupConversationUrl failed', e?.message || e);
    return null;
  }
}

export function sendReaction(messageId: string, value: 'like' | 'dislike', debug = false) {
    return sendMessage('sendReaction', { messageId, value, debug });
}

export function sendFeedback(messageId: string, value: AnnotationType, debug = false) {
    return sendMessage('sendFeedback', { messageId, value, debug });
}


