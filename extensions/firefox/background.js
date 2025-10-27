/**
 * Chat Commons - Background Script (Firefox)
 *
 * This script handles:
 * 1. Owner token generation and storage (for self-service deletion)
 * 2. API communication with chatcommons.org (content scripts have CSP restrictions)
 * 3. Page HTML extraction via scripting API
 * 4. Sync status tracking (active and recent operations)
 *
 * Security:
 * - Owner tokens generated locally (32 random bytes, base64url encoded)
 * - Tokens SHA-256 hashed on server before storage
 * - INGRESS_SECRET authenticates extension → server requests (injected at build time)
 */

// =============================================================================
// Owner Token Management
// =============================================================================

async function getOwnerToken() {
  try {
    const res = await browser.storage.local.get('ownerToken');
    if (res && typeof res.ownerToken === 'string' && res.ownerToken.length > 0) return res.ownerToken;
  } catch {}
  const token = await generateToken();
  try { await browser.storage.local.set({ ownerToken: token }); } catch {}
  return token;
}

async function generateToken() {
  try {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    return base64url(bytes);
  } catch {
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
  }
}

function base64url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  let str = btoa(binary);
  return str.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

// ======================================================================================
// Sync tracking (active + recent) for auto-ingress
// ======================================================================================
const activeSyncs = new Map(); // key: canonicalUrl → { tabId, url, startedAt }
const recentSyncs = []; // [{ url, conversationUrl, finishedAt, success }]

function canonicalize(sourceUrl) {
  try {
    const u = new URL(sourceUrl);
    return `${u.protocol}//${u.hostname}${u.pathname}`;
  } catch {
    return sourceUrl;
  }
}

function markSyncStart(tabId, url) {
  const key = canonicalize(url);
  activeSyncs.set(key, { tabId, url, startedAt: Date.now() });
}

function markSyncEnd(url, result) {
  const key = canonicalize(url);
  const existing = activeSyncs.get(key);
  if (existing) {
    activeSyncs.delete(key);
  }
  const entry = {
    url: existing?.url || url,
    conversationUrl: result?.conversationUrl || null,
    finishedAt: Date.now(),
    success: !!result?.success,
  };
  recentSyncs.unshift(entry);
  if (recentSyncs.length > 10) recentSyncs.pop();
}

function sendDebug(message, data, tabId) {
  try {
    if (typeof tabId === 'number') {
      try { browser.tabs.sendMessage(tabId, { action: 'debug-log', message, data }); } catch {}
      return;
    }
    browser.tabs.query({ active: true, currentWindow: true }).then((tabs) => {
      const active = (tabs && tabs[0] && tabs[0].id) || undefined;
      if (typeof active === 'number') {
        try { browser.tabs.sendMessage(active, { action: 'debug-log', message, data }); } catch {}
      }
    });
  } catch {}
}

browser.runtime.onMessage.addListener((request, sender) => {
  if (request.action === "send-to-captures") {
    const tabId = sender.tab?.id;
    if (!tabId) {
      return Promise.resolve({ status: 'error', message: 'Could not get tab ID.' });
    }

    // The payload now comes from the content script
    const { payload } = request;

    sendDebug('BG: SYNC INITIATED (send-to-captures)', { tabId }, tabId);
    return browser.scripting.executeScript({
      target: { tabId: tabId },
      func: getPageHTML,
    }).then(injectionResults => {
      if (browser.runtime.lastError) {
        console.error("Error executing script:", browser.runtime.lastError);
        sendDebug('BG: executeScript error', { error: browser.runtime.lastError?.message }, tabId);
        return { status: 'error', message: browser.runtime.lastError.message };
      }

      if (injectionResults && injectionResults.length > 0 && injectionResults[0].result) {
        const { html, url } = injectionResults[0].result;
        sendDebug('BG: extracted page HTML', { url }, tabId);
        try { markSyncStart(tabId, url); } catch {}
        // Pass the payload along to the API sending function
        return sendToCaptures(html, url, payload).then(result => {
          sendDebug('BG: sendToCaptures result', result, tabId);
          try { markSyncEnd(url, { success: !!result?.success, conversationUrl: result?.conversationUrl }); } catch {}
          if (result.success) {
            return { status: 'success', conversationUrl: result.conversationUrl };
          } else {
            return { status: 'error', message: result.message };
          }
        });
      } else {
        sendDebug('BG: getPageHTML returned no result', undefined, tabId);
        return { status: 'error', message: 'Could not extract page content.' };
      }
    }).catch(error => {
      console.error("Error executing script promise:", error);
      sendDebug('BG: executeScript catch', { error: error?.message }, tabId);
      try { if (sender?.tab?.url) markSyncEnd(sender.tab.url, { success: false }); } catch {}
      return { status: 'error', message: error.message };
    });
  }
  if (request.action === 'get-sync-status') {
    try {
      const active = Array.from(activeSyncs.values()).map(v => ({ url: v.url, startedAt: v.startedAt }));
      const recent = recentSyncs.slice(0, 10);
      return Promise.resolve({ active, recent });
    } catch (e) {
      return Promise.resolve({ active: [], recent: [] });
    }
  }
  if (request.action === 'get-ingress-status') {
    const { sourceUrl } = request.payload || {};
    console.log('Chat Commons(bg): get-ingress-status', { sourceUrl });
    sendDebug('BG: get-ingress-status', { sourceUrl }, sender?.tab?.id);
    // Fetch status and conversation lookup concurrently
    return getIngressStatus(sourceUrl).then(statusRes => {
      sendDebug('BG: ingress-status result', statusRes, sender?.tab?.id);
      return {
        success: !!statusRes?.success,
        found: !!statusRes?.found,
        savedOrders: statusRes?.savedOrders || [],
        conversationUrl: statusRes?.conversationUrl || null,
      };
    }).catch(err => {
      console.error('Chat Commons(bg): status error', err);
      sendDebug('BG: ingress-status error', { error: err?.message }, sender?.tab?.id);
      return { success: false, found: false, savedOrders: [], conversationUrl: null };
    });
  }
  if (request.action === 'lookup-conversation') {
    const { sourceUrl } = request.payload || {};
    console.log('Chat Commons(bg): lookup-conversation', { sourceUrl });
    return lookupConversation(sourceUrl);
  }
  if (request.action === 'lookup-captures-by-turns') {
    const { captureIds } = request.payload || {};
    console.log('Chat Commons(bg): lookup-captures-by-turns', { count: Array.isArray(captureIds) ? captureIds.length : 0 });
    return lookupCapturesByTurns(captureIds);
  }
  if (request.action === "sendReaction") {
      const { messageId, value } = request.payload;
      sendReaction(messageId, value)
          .then(res => sendResponse({ success: res.success }))
          .catch(err => sendResponse({ success: false, message: err.message }));
      return true;
  }
  if (request.action === "sendFeedback") {
      const { messageId, value } = request.payload;
      sendFeedback(messageId, value)
          .then(res => sendResponse({ success: res.success }))
          .catch(err => sendResponse({ success: false, message: err.message }));
      return true;
  }
  if (request.action === 'create-capture') {
    console.log('Chat Commons(bg): create-capture', request.payload);
    sendDebug('BG: create-capture', { payload: request.payload }, sender?.tab?.id);
    return createCapture(request.payload);
  }
});

async function createCapture(payload) {
  const endpoint = `${APP_ORIGIN}/api/captures/create`;
  try {
    const ownerToken = await getOwnerToken();
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Owner-Token': ownerToken },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      const data = await res.json();
      console.log('Chat Commons(bg): createCapture ok', data);
      // Attempt to update any optimistic tabs pointing at /c/{captureId}
      try {
        const captureId = payload?.captureId;
        const publicId = data?.capturePublicId;
        if (typeof captureId === 'string' && typeof publicId === 'string') {
          await updateOptimisticCaptureTabs(captureId, publicId);
        }
      } catch (e) {
        console.warn('Chat Commons(bg): tab update after create failed (non-fatal)', e);
      }
      return { success: true, capturePublicId: data.capturePublicId };
    } else {
      const errorText = await res.text();
      console.error('Chat Commons(bg): Failed to create capture:', res.status, errorText);
      return { success: false, message: `Server error: ${res.status}` };
    }
  } catch (e) {
    console.error('Chat Commons(bg): capture creation network error', e);
    return { success: false, message: 'Network error creating capture' };
  }
}

async function sendReaction(messageId, value) {
    const endpoint = `${APP_ORIGIN}/api/messages/${messageId}`;
    try {
        const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ value }),
        });
        return { success: res.ok };
    } catch (e) {
        console.error('Chat Commons(bg): reaction error', e);
        return { success: false, message: 'Network error sending reaction' };
    }
}

async function sendFeedback(messageId, value) {
    const endpoint = `${APP_ORIGIN}/api/messages/${messageId}/feedback`;
    try {
        const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ value }),
        });
        return { success: res.ok };
    } catch (e) {
        console.error('Chat Commons(bg): feedback error', e);
        return { success: false, message: 'Network error sending feedback' };
    }
}

async function updateOptimisticCaptureTabs(captureId, publicId) {
  try {
    const pattern = `${APP_ORIGIN}/c/*`;
    const tabs = await browser.tabs.query({ url: pattern });
    const targetPath = `/c/${captureId}`;
    const newUrl = `${APP_ORIGIN}/c/${publicId}`;
    for (const tab of tabs || []) {
      const url = tab?.url || '';
      try {
        const u = new URL(url);
        if (u.origin + u.pathname === APP_ORIGIN + targetPath) {
          if (typeof tab.id === 'number') {
            await browser.tabs.update(tab.id, { url: newUrl });
          }
        }
      } catch {}
    }
  } catch (e) {
    console.warn('Chat Commons(bg): updateOptimisticCaptureTabs error', e);
  }
}

function getPageHTML() {
  return {
    html: document.documentElement.innerHTML,
    url: window.location.href,
  };
}

async function sendToCaptures(html, sourceUrl, payload) {
  const endpoint = `${APP_ORIGIN}/api/ingress`;
  // IMPORTANT: This secret should not be hardcoded in a real extension.
  // It should be injected at build time.
  const secret = 'SUPER_SECRET_VALUE';

  const body = {
    html,
    sourceUrl,
    saveMode: payload.saveMode,
    targetTurnIndex: payload.targetTurnIndex,
    accessLevel: payload.accessLevel,
  };

  try {
    const ownerToken = await getOwnerToken();
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-The-Transcripts-Ingress-Secret': secret,
        'X-Owner-Token': ownerToken,
      },
      body: JSON.stringify(body),
    });

    if (response.ok) {
      const data = await response.json();
      console.log('Chat Commons(bg): sendToCaptures ok', { conversationUrl: data.conversationUrl });
      return { success: true, conversationUrl: data.conversationUrl };
    } else {
      const errorText = await response.text();
      console.error('Chat Commons(bg): Failed to send data:', response.status, errorText);
      return { success: false, message: `Server error: ${response.status}` };
    }
  } catch (error) {
    console.error('Chat Commons(bg): Error sending data to Captures:', error);
    return { success: false, message: 'Network error. Is the server running?' };
  }
}

async function getIngressStatus(sourceUrl) {
  if (!sourceUrl) return { success: false, message: 'Missing sourceUrl' };
  const endpoint = `${APP_ORIGIN}/api/ingress/status?sourceUrl=${encodeURIComponent(sourceUrl)}`;
  try {
    const res = await fetch(endpoint, { method: 'GET' });
    if (!res.ok) {
      console.error('Chat Commons(bg): status fetch not ok', res.status);
      return { success: false, message: `Status error: ${res.status}` };
    }
    const data = await res.json();
    console.log('Chat Commons(bg): status fetched', data);
    return { success: true, found: !!data.found, savedOrders: data.savedOrders || [], conversationUrl: data.conversationUrl || null };
  } catch (e) {
    console.error('Chat Commons(bg): status fetch error', e);
    return { success: false, message: 'Network error fetching status' };
  }
}

async function lookupConversation(sourceUrl) {
  if (!sourceUrl) return { success: false, message: 'Missing sourceUrl' };
  const endpoint = `${APP_ORIGIN}/api/conversations/lookup?sourceUrl=${encodeURIComponent(sourceUrl)}`;
  try {
    const res = await fetch(endpoint, { method: 'GET' });
    if (res.status === 404) {
      return { success: false };
    }
    if (!res.ok) {
      console.error('Chat Commons(bg): lookup not ok', res.status);
      return { success: false, message: `Lookup error: ${res.status}` };
    }
    const data = await res.json();
    return { success: !!data?.found, conversationUrl: data?.conversationUrl || null };
  } catch (e) {
    console.error('Chat Commons(bg): lookup error', e);
    return { success: false, message: 'Network error during lookup' };
  }
}

async function lookupCapturesByTurns(captureIds) {
  if (!Array.isArray(captureIds) || captureIds.length === 0) {
    return { success: true, results: {} };
  }
  const endpoint = `${APP_ORIGIN}/api/captures/lookup-by-turns`;
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ captureIds }),
    });
    if (!res.ok) {
      console.error('Chat Commons(bg): capture lookup not ok', res.status);
      return { success: false };
    }
    const data = await res.json();
    return { success: true, results: data };
  } catch (e) {
    console.error('Chat Commons(bg): capture lookup error', e);
    return { success: false };
  }
}
