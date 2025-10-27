/**
 * Chat Commons - Main Content Script
 *
 * This script runs on AI chat sites (ChatGPT, Claude, Gemini) and provides the core
 * functionality of the Chat Commons browser extension:
 *
 * 1. Injects capture UI (buttons, indicators) next to AI responses
 * 2. Extracts conversation HTML from the page for archival
 * 3. Communicates with chatcommons.org to save captures
 * 4. Manages real-time status updates and sync indicators
 *
 * The script uses Shadow DOM for UI isolation and site-specific selectors
 * to handle different chat platform layouts.
 */

import { siteConfigs, getCurrentSiteConfig, getCanonicalUrl } from './config/selectors';
import { updateStatusIndicator } from './ui/indicator';
import { renderTurnStatusDot } from './ui/turnDots';
import { renderCaptureLink } from './ui/capture-link';
import { renderLiveReactions } from './ui/live-reactions';
import { getBrowserInstance, lookupConversationUrl, getIngressStatus } from './net/api';
import { lookupCapturesByTurns } from './net/lookup';
import { APP_ORIGIN } from './config/origin';
import { ENABLE_CONVERSATION_FEATURES, ENABLE_CONTRIBUTE_WHOLE } from './config/features';
import { log as debugLog, setDebugViewVisibility } from './ui/debug-view';

// =================================================================================================
// State & Configuration
// =================================================================================================

// DEBUG mode shows a debug overlay in the page (LOCAL ONLY, no data transmitted)
// Can be enabled by setting debug=true in extension storage or adding ?___debug_cc___ to URL
let DEBUG = false;
// Show debug view only if DEBUG is enabled
if (DEBUG) {
  try {
    const showDebug = () => { try { setDebugViewVisibility(true); } catch {} };
    if (document.readyState === 'complete') {
      showDebug();
    } else {
      window.addEventListener('load', showDebug, { once: true });
    }
    // Re-affirm the debug view presence every 5s (handles client-side routing wipes)
    setInterval(() => { try { setDebugViewVisibility(true); } catch {} }, 5000);
  } catch {}
}
let eventSource: EventSource | null = null;
const capturedTurnToMessageId = new Map<number, string>();
const capturedTurnCounts = new Map<number, Record<string, number>>();
let isRefreshing = false;
let refreshDebounceTimer: any;
let showContributeWholeOption = false;
let lastTurnTextHash: number | null = null;
let lastHashChangeAt = 0;
let lastAiTextLength = 0;
let lastAiLenChangeAt = 0;
let autoResyncInFlight = false;
let lastAutoResyncAt = 0;
const AUTO_RESYNC_COOLDOWN_MS = 30000; // 30s cooldown between background saves
const POLL_INTERVAL_MS = 10000; // 10s backup polling
const STABILIZE_MS = 4000; // require stable content for 4s before syncing
const MIN_LAST_AI_CHARS = 30; // avoid syncing tiny partials unless stabilized long enough
let pollTimer: any = null;
let mainObserver: MutationObserver | null = null;
let visibilityBackoffTimer: any = null;
const HIDDEN_BACKOFF_MS = 15000; // after hidden this long, stop observation

function computeTurnSnapshot(): { hash: number | null; lastAiLen: number; toolbarLikelyPresent: boolean } {
  try {
    const cfg = getCurrentSiteConfig();
    if (!cfg) return { hash: null, lastAiLen: 0, toolbarLikelyPresent: false };
    const turns = Array.from(document.querySelectorAll(cfg.turnContainerSelector));
    let texts: string[] = [];
    let lastAiLenLocal = 0;
    let toolbarPresent = false;
    let foundLastAi = false;
    for (let i = 0; i < turns.length; i++) {
      const el = turns[i];
      const role: 'user' | 'ai' | null = cfg.turn.isAITurn(el) ? 'ai' : (!cfg.turn.isAITurn(el) ? 'user' : null);
      if (!role) continue;
      const content = extractTurnText(el, cfg, role) || '';
      texts.push(`${role}:${content}`);
      if (role === 'ai') {
        // track last AI len and toolbar presence
        lastAiLenLocal = content.length;
        toolbarPresent = toolbarPresent || isAiToolbarPresent(el as HTMLElement, cfg);
        foundLastAi = true;
      }
    }
    const joined = texts.join('\n---\n');
    return { hash: hashString(joined), lastAiLen: foundLastAi ? lastAiLenLocal : 0, toolbarLikelyPresent: toolbarPresent };
  } catch {
    return { hash: null, lastAiLen: 0, toolbarLikelyPresent: false };
  }
}

function isAiToolbarPresent(turnEl: HTMLElement, cfg: any): boolean {
  try {
    // Heuristics per provider; presence of common action buttons suggests finalization
    const host = location.hostname;
    // Generic buttons
    const generic = turnEl.querySelector('button[aria-label*="copy" i], [data-testid*="copy" i], button[aria-label*="like" i], button[aria-label*="dislike" i]');
    if (generic) return true;
    // Gemini heuristics
    if (host.includes('gemini.google.com') || host.includes('bard.google.com')) {
      const g = turnEl.querySelector('[data-test-id="copy-button"], [data-test-id="more-menu-button"]');
      if (g) return true;
    }
    // Claude heuristics
    if (host.includes('claude.ai')) {
      const c = turnEl.querySelector('[data-testid*="copy" i], button[aria-label*="copy" i]');
      if (c) return true;
    }
    // ChatGPT heuristics: look for buttons around assistant message
    if (host.includes('chatgpt.com')) {
      const a = turnEl.querySelector('button[aria-label*="Copy" i], button[aria-label*="Regenerate" i]');
      if (a) return true;
    }
  } catch {}
  return false;
}

// =================================================================================================
// Utility Functions
// =================================================================================================

const vlog = (...args: any[]) => { try { if (DEBUG) console.log('[Captures]', ...args); } catch {} };
const hashString = (str: string) => { let h = 0; for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h = ((h << 5) - h) + c; h |= 0; } return h; };

async function storageGet(keys: string | string[]): Promise<any> {
    try {
        const b = getBrowserInstance();
    const getter = b?.storage?.local?.get;
    if (typeof getter !== 'function') return {};
    // If the API returns a promise, await it; otherwise wrap callback
    try {
      const maybePromise = getter.call(b.storage.local, keys);
      if (maybePromise && typeof maybePromise.then === 'function') {
        return await maybePromise;
      }
    } catch {}
    return await new Promise((resolve) => {
      try { getter.call(b.storage.local, keys, (items: any) => resolve(items || {})); } catch { resolve({}); }
    });
  } catch {
    return {};
  }
}

async function getSetting(name: 'debug' | 'liveReactions' | 'autoShare'): Promise<boolean> {
    try {
        const result = await storageGet(name);
        if (typeof result?.[name] === 'boolean') {
            return result[name];
        }
    } catch (e) {
        vlog(`Error getting setting: ${name}`, e);
    }
    // Default values: all features OFF by default
    return false;
}


// =================================================================================================
// Content Extraction Helpers
// =================================================================================================

function cleanChatGptPrefixes(text: string): string {
    try {
        // Remove leading screen-reader labels like "ChatGPT said:" or "You said:" if present
        const lines = (text || '').split(/\r?\n/);
        if (lines.length > 0) {
            const first = lines[0].trim();
            if (/^(chatgpt|assistant)\s+said:?$/i.test(first) || /^(you)\s+said:?$/i.test(first)) {
                lines.shift();
            }
        }
        const cleaned = lines.join('\n');
        // Normalize excess blank lines/whitespace
        return cleaned
            .replace(/\n{3,}/g, '\n\n')
            .trim();
    } catch {
        return text;
    }
}

function extractTurnText(turnEl: Element, cfg: any, role: 'user' | 'ai'): string {
    try {
        // ChatGPT: prefer the markdown payload within the role-specific container to avoid toolbar/sr-only labels
        if (cfg === siteConfigs.chatGPT) {
            const root = turnEl as HTMLElement;
            const roleSelector = role === 'ai' ? '[data-message-author-role="assistant"]' : '[data-message-author-role="user"]';
            const roleContainer = root.querySelector(roleSelector) as HTMLElement | null;
            const markdown = roleContainer?.querySelector('.markdown') as HTMLElement | null
                || root.querySelector('.markdown');
            const raw = (markdown?.innerText || (turnEl as HTMLElement).innerText || '').trim();
            return cleanChatGptPrefixes(raw);
        }

        // Claude: target the dedicated markdown container to avoid toolbar text
        if (cfg === siteConfigs.claude) {
            const root = turnEl as HTMLElement;
            if (role === 'ai') {
                const aiRoot = root.matches('.font-claude-response') ? root : (root.querySelector('.font-claude-response') as HTMLElement | null);
                const markdown = (aiRoot?.querySelector('.standard-markdown') as HTMLElement | null)
                    || (root.querySelector('.standard-markdown') as HTMLElement | null);
                const text = (markdown?.innerText || aiRoot?.innerText || root.innerText || '').trim();
                return text;
            } else {
                const userMsg = root.querySelector('[data-testid="user-message"]') as HTMLElement | null;
                const text = (userMsg?.innerText || root.innerText || '').trim();
                return text;
            }
        }

        // Gemini: rely on semantic custom elements and data-test ids
        if (cfg === siteConfigs.gemini) {
            const root = turnEl as HTMLElement;
            if (role === 'ai') {
                // message-content holds the rendered markdown
                const msg = root.matches('model-response') ? root : (root.querySelector('model-response') as HTMLElement | null);
                const markdown = msg?.querySelector('message-content .markdown') as HTMLElement | null;
                const text = (markdown?.innerText || msg?.innerText || root.innerText || '').trim();
                return text;
            } else {
                // user-query content is under [id^="user-query-content-"]
                const user = root.matches('user-query') ? root : (root.querySelector('user-query') as HTMLElement | null);
                const content = user?.querySelector('[id^="user-query-content-"]') as HTMLElement | null;
                const text = (content?.innerText || user?.innerText || root.innerText || '').trim();
                return text;
            }
        }

        // Fallback: plain text
        return ((turnEl as HTMLElement).innerText || '').trim();
    } catch {
        return ((turnEl as HTMLElement).innerText || '').trim();
    }
}

function extractTurnHtml(turnEl: Element, cfg: any, role: 'user' | 'ai'): string {
    try {
        // ChatGPT: prefer the markdown payload within the role-specific container to preserve images/formatting
        if (cfg === siteConfigs.chatGPT) {
            const root = turnEl as HTMLElement;
            const roleSelector = role === 'ai' ? '[data-message-author-role="assistant"]' : '[data-message-author-role="user"]';
            const roleContainer = root.querySelector(roleSelector) as HTMLElement | null;
            const markdown = roleContainer?.querySelector('.markdown') as HTMLElement | null
                || root.querySelector('.markdown');
            const raw = (markdown?.innerHTML || (turnEl as HTMLElement).innerHTML || '').trim();
            return raw;
        }

        // Claude: target the dedicated markdown container
        if (cfg === siteConfigs.claude) {
            const root = turnEl as HTMLElement;
            if (role === 'ai') {
                const aiRoot = root.matches('.font-claude-response') ? root : (root.querySelector('.font-claude-response') as HTMLElement | null);
                const markdown = (aiRoot?.querySelector('.standard-markdown') as HTMLElement | null)
                    || (root.querySelector('.standard-markdown') as HTMLElement | null);
                const html = (markdown?.innerHTML || aiRoot?.innerHTML || root.innerHTML || '').trim();
                return html;
            } else {
                const userMsg = root.querySelector('[data-testid="user-message"]') as HTMLElement | null;
                const html = (userMsg?.innerHTML || root.innerHTML || '').trim();
                return html;
            }
        }

        // Gemini: rely on semantic custom elements and data-test ids
        if (cfg === siteConfigs.gemini) {
            const root = turnEl as HTMLElement;
            if (role === 'ai') {
                const msg = root.matches('model-response') ? root : (root.querySelector('model-response') as HTMLElement | null);
                const markdown = msg?.querySelector('message-content .markdown') as HTMLElement | null;
                const html = (markdown?.innerHTML || msg?.innerHTML || root.innerHTML || '').trim();
                return html;
            } else {
                const user = root.matches('user-query') ? root : (root.querySelector('user-query') as HTMLElement | null);
                const content = user?.querySelector('[id^="user-query-content-"]') as HTMLElement | null;
                const html = (content?.innerHTML || user?.innerHTML || root.innerHTML || '').trim();
                return html;
            }
        }

        // Fallback: HTML
        return ((turnEl as HTMLElement).innerHTML || '').trim();
    } catch {
        return ((turnEl as HTMLElement).innerHTML || '').trim();
    }
}

function detectProviderFromLocation(): 'chatgpt' | 'claude' | 'gemini' | 'unknown' {
    try {
        const host = window.location.hostname;
        if (host.includes('chatgpt.com')) return 'chatgpt';
        if (host.includes('claude.ai')) return 'claude';
        if (host.includes('gemini.google.com') || host.includes('bard.google.com')) return 'gemini';
        return 'unknown';
    } catch {
        return 'unknown';
    }
}

function extractModelSlug(turnEl: Element, cfg: any, role: 'user' | 'ai'): string | undefined {
    try {
        if (cfg === siteConfigs.chatGPT && role === 'ai') {
            const root = turnEl as HTMLElement;
            const roleContainer = root.querySelector('[data-message-author-role="assistant"]') as HTMLElement | null;
            const slug = roleContainer?.getAttribute('data-message-model-slug');
            if (slug && slug.length > 0) return slug;
        }
        // Claude: grab label from the model selector dropdown in the same turn
        if (cfg === siteConfigs.claude && role === 'ai') {
            const root = turnEl as HTMLElement;
            const btn = root.querySelector('[data-testid="model-selector-dropdown"]') as HTMLElement | null;
            const label = (btn?.innerText || '').trim();
            if (label) return label;
        }
        return undefined;
    } catch {
        return undefined;
    }
}


// =================================================================================================
// Core Logic: The Refresh Loop
// =================================================================================================

async function refreshUI() {
    if (isRefreshing) {
        vlog('Refresh already in progress. Skipping.');
        debugLog('Skipping refresh: already in progress.');
        return;
    }
    isRefreshing = true;
    vlog('----------------- Starting UI Refresh -----------------');
    debugLog('>>> Starting UI Refresh', undefined, 'info');

    try {
        const cfg = getCurrentSiteConfig();
        if (!cfg) {
            vlog('No site config found. Aborting.');
            return;
        }

        let turns = Array.from(document.querySelectorAll(cfg.turnContainerSelector));
        // Claude sometimes reuses response class names inside header/buttons; filter those out
        if (cfg === siteConfigs.claude) {
            turns = turns.filter(el => !((el as HTMLElement).closest('button,[role="button"]')));
        }
        if (turns.length === 0) {
            vlog('No turns found on page. Aborting refresh.');
            return;
        }
        vlog(`Found ${turns.length} turns.`);

        // Step 1: Fetch all necessary data in parallel
        const [liveReactionsEnabled] = await Promise.all([
            getSetting('liveReactions'),
            populateInitialCaptureState(cfg, turns) // This populates `capturedTurnToMessageId`
        ]);

        // Step 2: Initialize SSE connection if needed
        if (liveReactionsEnabled) {
            initializeLiveReactions();
        } else if (eventSource) {
            try { eventSource.close(); } catch {}
            eventSource = null;
        }

        // Step 3: Render all UI elements with the now-populated state
        turns.forEach((turnEl, idx) => {
            const isAITurn = cfg.turn.isAITurn(turnEl);
            const isCaptured = capturedTurnToMessageId.has(idx);

            // Conversation features disabled: do not render status dots or capsule

            if (isAITurn) {
                let target = turnEl.querySelector(cfg.turn.targetSelector);
                if (target && cfg === siteConfigs.chatGPT) {
                    target = target.parentElement;
                }
                // Avoid attaching inside Claude's header or model selector buttons
                if (target && cfg === siteConfigs.claude && (target as HTMLElement).closest('button,[role="button"]')) {
                    target = null;
                }
                // Gemini: find the buttons container semantically via copy/share/more buttons
                if ((!target || !(target as HTMLElement)) && cfg === siteConfigs.gemini) {
                    try {
                        const copyBtn = turnEl.querySelector('[data-test-id="copy-button"]');
                        const moreBtn = turnEl.querySelector('[data-test-id="more-menu-button"]');
                        let candidate = (copyBtn as HTMLElement | null)?.closest('.buttons-container-v2') as Element | null
                          || (moreBtn as HTMLElement | null)?.closest('.buttons-container-v2') as Element | null
                          || turnEl.querySelector('message-actions .buttons-container-v2');
                        if (candidate) target = candidate as Element;
                    } catch {}
                }
                // Claude: heuristically locate the reaction/copy toolbar if initial selector failed
                if (!target && cfg === siteConfigs.claude) {
                    try {
                        const copyBtn = turnEl.querySelector('button[aria-label*="copy" i], [data-testid*="copy" i]');
                        const likeBtn = turnEl.querySelector('button[aria-label*="like" i]');
                        const dislikeBtn = turnEl.querySelector('button[aria-label*="dislike" i]');
                        let candidate = (copyBtn as HTMLElement | null)?.closest('div') as Element | null
                          || (likeBtn as HTMLElement | null)?.closest('div') as Element | null
                          || (dislikeBtn as HTMLElement | null)?.closest('div') as Element | null;
                        // Walk up a few levels to reach a stable toolbar row (avoid attaching to buttons)
                        let steps = 0;
                        while (candidate && steps < 4 && (candidate as HTMLElement).closest('button,[role="button"]')) {
                            candidate = candidate.parentElement;
                            steps++;
                        }
                        if (candidate && !(candidate as HTMLElement).closest('button,[role="button"]')) {
                            target = candidate as Element;
                        }
                    } catch {}
                }

                // For ChatGPT, require a toolbar target; never fallback to the turn container
                if (cfg === siteConfigs.chatGPT && (!target || !(target as HTMLElement))) {
                    try {
                        const orphanId = `captures-capture-container-${idx}`;
                        const existing = document.getElementById(orphanId) as HTMLElement | null;
                        if (existing) {
                            // Best-effort cleanup of attached listeners and body-level portal
                            try {
                                const sr = (existing as any).shadowRoot as ShadowRoot | null;
                                const removeDocClick = (sr as any)?._removeDocClick as (() => void) | undefined;
                                if (typeof removeDocClick === 'function') removeDocClick();
                                const portal = (existing as any)._menuPortal as HTMLElement | null;
                                if (portal && portal.parentElement) portal.remove();
                                (existing as any)._menuPortal = null;
                                (existing as any)._menuShadow = null;
                            } catch {}
                            const parent = existing.parentElement;
                            existing.remove();
                            try {
                                const liveReactionContainer = parent?.querySelector(`#${orphanId} + .captures-live-reactions-container`) as HTMLElement | null;
                                if (liveReactionContainer) {
                                    liveReactionContainer.remove();
                                }
                            } catch {}
                        }
                    } catch {}
                    return;
                }

                // Ensure only one capture container per article/turn. Prefer toolbar target when available.
                const captureContainerId = `captures-capture-container-${idx}`;
                const desiredParent = (target as HTMLElement) || (turnEl as HTMLElement);

                let captureContainer = document.getElementById(captureContainerId) as HTMLElement | null;

                if (captureContainer) {
                    // If the container exists but is not under the desired parent, move it
                    if (captureContainer.parentElement !== desiredParent) {
                        const oldParent = captureContainer.parentElement;
                        desiredParent.appendChild(captureContainer);
                        // Move live reactions sibling if present (must remain adjacent)
                        try {
                            const liveReactionContainer = oldParent?.querySelector(`#${captureContainerId} + .captures-live-reactions-container`) as HTMLElement | null;
                            if (liveReactionContainer) {
                                desiredParent.insertBefore(liveReactionContainer, captureContainer.nextSibling);
                            }
                        } catch {}
                    }
                } else {
                    // Create a new container in the desired location
                    captureContainer = document.createElement('div');
                    captureContainer.id = captureContainerId;
                    Object.assign((captureContainer as HTMLElement).style, { display: 'inline-flex', alignItems: 'center', marginLeft: '8px' });
                    desiredParent.appendChild(captureContainer);
                }

                renderCaptureLink(
                  captureContainer as HTMLElement,
                  {
                    onCapture: () => handleCapture(idx, turns, cfg),
                    onCaptureAll: () => handleCaptureAll(turns, cfg),
                    onContributeWhole: showContributeWholeOption ? () => handleContributeWhole(turns, cfg) : undefined,
                  }
                );

                // If we already know heart counts from initial lookup, render them now (ensure sibling lives next to capture container)
                if (capturedTurnCounts.has(idx)) {
                    let liveReactionContainer = captureContainer.parentElement?.querySelector(`#${captureContainerId} + .captures-live-reactions-container`) as HTMLElement | null;
                    if (!liveReactionContainer) {
                        liveReactionContainer = document.createElement('div');
                        liveReactionContainer.className = 'captures-live-reactions-container';
                        captureContainer.parentElement?.insertBefore(liveReactionContainer, captureContainer.nextSibling);
                    }
                    renderLiveReactions(liveReactionContainer as HTMLElement, capturedTurnCounts.get(idx) || {});
                }
            }
        });

    } catch (error) {
        console.error('[Captures] Error during UI refresh:', error);
        debugLog('!!! UI Refresh Error', { message: (error as Error)?.message }, 'error');
    } finally {
        isRefreshing = false;
        vlog('----------------- UI Refresh Completed -----------------');
        debugLog('<<< UI Refresh Completed', undefined, 'success');
    }
}

function scheduleRefresh() {
    clearTimeout(refreshDebounceTimer);
    debugLog('Mutation observed, scheduling refresh in 1s...', undefined, 'info');
    refreshDebounceTimer = setTimeout(refreshUI, 1000);
}

// =================================================================================================
// Data Fetching Functions
// =================================================================================================

async function populateInitialCaptureState(cfg: any, turns: Element[]) {
    // const liveReactionsEnabled = await getSetting('liveReactions');
    // if (!liveReactionsEnabled) {
    //     vlog('Live reactions disabled, skipping capture state population.');
    //     return;
    // }
    vlog('Populating initial capture state...');

    try {
        const sourceUrl = getCanonicalUrl(location.href);
        const potentialCaptures: { turnIndex: number; captureId: string }[] = [];

        turns.forEach((turnEl, turnIndex) => {
            if (cfg.turn.isAITurn(turnEl)) {
                const userTurnEl = turns[turnIndex - 1];
                if (userTurnEl && !cfg.turn.isAITurn(userTurnEl)) {
                    const promptContent = extractTurnText(userTurnEl, cfg, 'user');
                    const responseContent = extractTurnText(turnEl, cfg, 'ai');
                    const captureId = `hash_${hashString(`${sourceUrl}|${promptContent}|${responseContent}`)}`;
                    potentialCaptures.push({ turnIndex, captureId });
                }
            }
        });

        vlog(`Potential capture candidates: ${potentialCaptures.length}`);
        if (potentialCaptures.length === 0) {
            vlog('No potential captures found.');
            return;
        }

        // Prefer background proxy to avoid page CSP/CORS pitfalls
        let results: Record<string, any> | null = null;
        try {
            const b = getBrowserInstance();
            if (b?.runtime?.sendMessage) {
                const bgRes: any = await b.runtime.sendMessage({
                    action: 'lookup-captures-by-turns',
                    payload: { captureIds: potentialCaptures.map(p => p.captureId) },
                });
                if (bgRes && bgRes.success && bgRes.results) {
                    results = bgRes.results as typeof results;
                }
            }
        } catch (e) {
            vlog('Background capture lookup failed, falling back to direct fetch', e);
        }

        if (!results) {
            try {
                const lookup = await lookupCapturesByTurns(potentialCaptures.map(p => p.captureId), APP_ORIGIN);
                if (lookup.success) results = lookup.results || {};
                else console.warn('[Captures] Capture lookup via utility failed');
            } catch (err) {
                console.error('[Captures] Direct capture lookup failed', err);
            }
        }

        if (results) {
            vlog('Server lookup response:', results);
            capturedTurnToMessageId.clear(); // Clear previous state
            capturedTurnCounts.clear();
            for (const item of potentialCaptures) {
                const result = (results as any)[item.captureId];
                if (result) {
                    capturedTurnToMessageId.set(item.turnIndex, result.messageId);
                    const counts = (result.counts && typeof result.counts === 'object') ? result.counts : { heart: Number(result.heartCount || 0) };
                    capturedTurnCounts.set(item.turnIndex, counts);

                    // Opportunistically render if DOM for this turn already exists
                    try {
                        const turnEl = turns[item.turnIndex];
                        const captureContainer = turnEl.querySelector(`#captures-capture-container-${item.turnIndex}`);
                        const countsToRender = capturedTurnCounts.get(item.turnIndex) || {};
                        const hasAny = Object.values(countsToRender).some(v => (v || 0) > 0);
                        if (captureContainer && hasAny) {
                            let liveReactionContainer = (captureContainer as HTMLElement).parentElement?.querySelector(`#captures-capture-container-${item.turnIndex} + .captures-live-reactions-container`) as HTMLElement | null;
                            if (!liveReactionContainer) {
                                liveReactionContainer = document.createElement('div');
                                liveReactionContainer.className = 'captures-live-reactions-container';
                                (captureContainer as HTMLElement).parentElement?.insertBefore(liveReactionContainer, (captureContainer as HTMLElement).nextSibling);
                            }
                            renderLiveReactions(liveReactionContainer as HTMLElement, countsToRender);
                        }
                    } catch {}
                }
            }
        }
    } catch (error) {
        console.error('[Captures] Failed to populate initial capture state:', error);
    }
}


// =================================================================================================
// Event Handlers & Initializers
// =================================================================================================

async function handleCapture(turnIndex: number, allTurns: Element[], cfg: any) {
    const aiTurnEl = allTurns[turnIndex];
    const userTurnEl = allTurns[turnIndex-1];
    
    if (!aiTurnEl || !userTurnEl || cfg.turn.isAITurn(userTurnEl)) {
        console.error('Could not find valid user/AI pair for capturing.');
        return;
    }

    const sourceUrl = getCanonicalUrl(location.href);
    // Use text for hashing (consistent IDs regardless of formatting)
    const promptText = extractTurnText(userTurnEl, cfg, 'user');
    const responseText = extractTurnText(aiTurnEl, cfg, 'ai');
    const captureId = `hash_${hashString(`${sourceUrl}|${promptText}|${responseText}`)}`;
    // Use HTML for actual content (preserves images and formatting)
    const promptContent = extractTurnHtml(userTurnEl, cfg, 'user');
    const responseContent = extractTurnHtml(aiTurnEl, cfg, 'ai');
    const idType = 'CONTENT_HASH';

    vlog(`Capture created for turn ${turnIndex} with ID: ${captureId}`);
    debugLog('Capture created (single turn)', { turnIndex, captureId });

    capturedTurnToMessageId.set(turnIndex, captureId);
    // Live reactions are optional and off by default; do not auto-initialize here

    const newTab = window.open(`${APP_ORIGIN}/c/${captureId}`, '_blank');
    const provider = detectProviderFromLocation();
    const modelSlug = extractModelSlug(aiTurnEl, cfg, 'ai');

    getBrowserInstance()?.runtime?.sendMessage({
        action: 'create-capture',
        payload: {
            captureId,
            sourceUrl,
            messages: [
                { role: 'user', content: promptContent, order: 0 },
                { role: 'ai', content: responseContent, order: 1 },
            ],
            meta: { idType, provider, modelSlug },
        },
    }, async (res: any) => {
      try {
        debugLog('Create capture response', res);
        if (res && res.success && res.capturePublicId && newTab) {
          // Redirect optimistic tab to canonical publicId URL
          newTab.location.href = `${APP_ORIGIN}/c/${res.capturePublicId}`;
        }
        // After create, resolve messageId via lookup and start SSE if enabled
        try {
          const lookup = await lookupCapturesByTurns([captureId], APP_ORIGIN);
          if (lookup.success) {
            const result = (lookup.results as any)[captureId];
            if (result && result.messageId) {
              capturedTurnToMessageId.set(turnIndex, result.messageId);
              // opportunistically initialize SSE
              initializeLiveReactions();
            }
          }
        } catch {}
      } catch {}
    });
}

// Collect all user/ai turns on the page and create a full-thread capture
async function handleCaptureAll(allTurns: Element[], cfg: any) {
    try {
        const sourceUrl = getCanonicalUrl(location.href);

        // Build messages[] preserving order
        const messages: Array<{ role: 'user' | 'ai'; content: string; order: number }> = [];
        const textMessages: Array<{ role: 'user' | 'ai'; content: string; order: number }> = [];
        for (let i = 0; i < allTurns.length; i++) {
            const el = allTurns[i];
            const role: 'user' | 'ai' | null = cfg.turn.isAITurn(el) ? 'ai' : (!cfg.turn.isAITurn(el) ? 'user' : null);
            if (!role) continue;
            const htmlContent = extractTurnHtml(el, cfg, role);
            const textContent = extractTurnText(el, cfg, role);
            if (htmlContent && htmlContent.trim().length > 0) {
                messages.push({ role, content: htmlContent, order: messages.length });
                textMessages.push({ role, content: textContent, order: textMessages.length });
            }
        }

        // Safety caps (simple): cap at 200 messages / 80k chars total
        const MAX_MSG = 200;
        const MAX_CHARS = 80000;
        let total = 0;
        const capped: typeof messages = [];
        for (const m of messages.slice(0, MAX_MSG)) {
            if (total + m.content.length > MAX_CHARS) break;
            capped.push(m);
            total += m.content.length;
        }

        if (capped.length === 0) return;

        // Use text for hashing (consistent IDs)
        const joined = textMessages.slice(0, capped.length).map(m => `${m.role}:${m.content}`).join('\n---\n');
        const captureId = `hash_${hashString(`${sourceUrl}|${joined}`)}`;
        debugLog('Capture created (entire thread)', { captureId, messageCount: capped.length });

        const newTab = window.open(`${APP_ORIGIN}/c/${captureId}`, '_blank');
        const provider = detectProviderFromLocation();
        // Try to infer modelSlug from the last AI turn on page
        let lastAiModel: string | undefined;
        for (let i = allTurns.length - 1; i >= 0; i--) {
            if (cfg.turn.isAITurn(allTurns[i])) {
                lastAiModel = extractModelSlug(allTurns[i], cfg, 'ai');
                if (lastAiModel) break;
            }
        }

        getBrowserInstance()?.runtime?.sendMessage({
            action: 'create-capture',
            payload: {
                captureId,
                sourceUrl,
                messages: capped,
                meta: { idType: 'CONTENT_HASH', provider, modelSlug: lastAiModel, composition: 'all' },
            },
        }, async (res: any) => {
            try {
                if (res && res.success && res.capturePublicId && newTab) {
                    newTab.location.href = `${APP_ORIGIN}/c/${res.capturePublicId}`;
                }
                // After create, try to subscribe to the last AI message if present
                try {
                    const lookup = await lookupCapturesByTurns([captureId], APP_ORIGIN);
                    if (lookup.success) {
                        const result = (lookup.results as any)[captureId];
                        if (result && result.messageId) {
                            // Heuristic: map "last" AI index to the returned messageId for SSE
                            // (lookup returns first AI; for full-thread, any valid messageId bootstraps SSE)
                            capturedTurnToMessageId.set(-1, result.messageId);
                            initializeLiveReactions();
                        }
                    }
                } catch {}
            } catch {}
        });
    } catch (e) {
        console.error('[Captures] Capture all failed', e);
    }
}

// Contribute whole transcript (private ingress of full thread)
async function handleContributeWhole(allTurns: Element[], cfg: any) {
    try {
        const b = getBrowserInstance();
        // Read access level from storage (default 'cip')
        let accessLevel = 'cip';
        try {
            const res = await b?.storage?.local?.get('accessLevel');
            if (res && typeof res.accessLevel === 'string') accessLevel = res.accessLevel;
        } catch {}
        await new Promise<void>((resolve) => {
            b?.runtime?.sendMessage({
                action: 'send-to-captures',
                payload: { saveMode: 'full', accessLevel },
            }, () => resolve());
        });
    } catch (e) {
        console.error('[Captures] Contribute-whole failed', e);
    }
}

function initializeLiveReactions() {
    if (eventSource) {
        eventSource.close();
    }
    const idsToWatch = Array.from(capturedTurnToMessageId.values());
    // Only subscribe to valid message IDs (exclude capture IDs like 'hash_...' or provider UUIDs)
    const messageIds = idsToWatch.filter((id) => typeof id === 'string' && /^[a-z0-9]{25}$/i.test(id));
    if (messageIds.length === 0) return;

    const url = new URL(`${APP_ORIGIN}/api/messages/subscribe`);
    url.searchParams.set('messageIds', messageIds.join(','));

    eventSource = new EventSource(url.toString());
    vlog('SSE connection opened for message IDs:', idsToWatch);

    eventSource.onmessage = (event) => {
        try {
            const data = JSON.parse(event.data);
            const { messageId, annotations, counts: countsFromServer } = data;
            const turnIndex = Array.from(capturedTurnToMessageId.entries()).find(([, id]) => id === messageId)?.[0];

            if (turnIndex !== undefined) {
                const counts: Record<string, number> = countsFromServer && typeof countsFromServer === 'object'
                  ? countsFromServer
                  : (() => {
                      const agg: Record<string, number> = {};
                      try {
                          for (const ann of (annotations || [])) {
                              const t = ann?.data?.type;
                              if (typeof t === 'string') agg[t] = (agg[t] || 0) + 1;
                          }
                      } catch {}
                      return agg;
                    })();
                capturedTurnCounts.set(turnIndex, counts);

                const cfg = getCurrentSiteConfig();
                const turnEl = document.querySelectorAll(cfg!.turnContainerSelector)[turnIndex];
                if (turnEl) {
                    const captureContainer = turnEl.querySelector(`#captures-capture-container-${turnIndex}`) as HTMLElement | null;
                    if (captureContainer) {
                        let liveReactionContainer = captureContainer.parentElement?.querySelector(`#captures-capture-container-${turnIndex} + .captures-live-reactions-container`) as HTMLElement | null;
                        if (!liveReactionContainer) {
                            liveReactionContainer = document.createElement('div');
                            liveReactionContainer.className = 'captures-live-reactions-container';
                            captureContainer.parentElement?.insertBefore(liveReactionContainer, captureContainer.nextSibling);
                        }
                        renderLiveReactions(liveReactionContainer as HTMLElement, counts);
                    }
                }
            }
        } catch (e) {
            console.error('Error parsing SSE message:', e);
        }
    };

    eventSource.onerror = (err) => {
        console.error('SSE connection error:', err);
        eventSource?.close();
    };
}


async function bootstrap() {
    console.log('Captures Extension Initializing with APP_ORIGIN:', APP_ORIGIN);

    // Check for URL-based debug override (for production debugging)
    const urlParams = new URLSearchParams(window.location.search);
    const debugOverride = urlParams.has('___debug_cc___');

    // Check stored debug setting
    const storedDebug = await getSetting('debug');
    DEBUG = !!storedDebug || debugOverride;

    if (DEBUG) {
      setDebugViewVisibility(true);
      debugLog(`Initializing extension. Debug mode: ${DEBUG} (override: ${debugOverride}). Origin: ${APP_ORIGIN}`);
    }


    if (ENABLE_CONVERSATION_FEATURES) {
      // Gate menu item strictly by feature flag; do not read/write user storage
      showContributeWholeOption = !!ENABLE_CONTRIBUTE_WHOLE;
      const autoShare = await getSetting('autoShare');
      if (!autoShare) {
        // Do not show header indicator when disabled
        await updateStatusIndicator('hidden');
      } else {
        // Show indicator only when active
        await updateStatusIndicator('enabled');

        // Auto-ingress: opt-in only, invisible; debounce to avoid thrash
        try {
          const sourceUrl = getCanonicalUrl(location.href);
          await updateStatusIndicator('syncing', 'Checking saved state…');
          debugLog(`Checking ingress status for: ${sourceUrl}`, undefined, 'sync');
          const status = await getIngressStatus(sourceUrl || '');
          debugLog('Ingress status received', status, 'sync');
          if (status && status.success) {
            if (status.found) {
              // Already saved; show success with view link
              try {
                const indicator = document.getElementById('captures-status-indicator');
                if (indicator && typeof status.conversationUrl === 'string' && status.conversationUrl.length > 0) {
                  indicator.setAttribute('data-conversation-url', status.conversationUrl);
                }
              } catch {}
              await updateStatusIndicator('success', 'Saved');
              debugLog('Conversation already exists', { url: status.conversationUrl }, 'success');
            } else {
              // Not found: request background to extract page and POST to /api/ingress
              const b = getBrowserInstance();
              // Read accessLevel from storage; default 'cip'
              let accessLevel = 'cip';
              try {
                const res = await b?.storage?.local?.get('accessLevel');
                if (res && typeof res.accessLevel === 'string') accessLevel = res.accessLevel;
              } catch {}
              await updateStatusIndicator('syncing', 'Saving…');
              debugLog('SYNC INITIATED: Requesting background save (auto-ingress).', { accessLevel, sourceUrl }, 'sync');
              try {
                await new Promise<void>((resolve) => {
                  b?.runtime?.sendMessage({
                    action: 'send-to-captures',
                    payload: { saveMode: 'full', accessLevel },
                  }, async (resp: any) => {
                    try {
                      debugLog('Background sync response received.', resp, 'sync');
                      if (resp && resp.status === 'success' && typeof resp.conversationUrl === 'string') {
                        const indicator = document.getElementById('captures-status-indicator');
                        if (indicator) indicator.setAttribute('data-conversation-url', resp.conversationUrl);
                        await updateStatusIndicator('success', 'Saved');
                        debugLog('SYNC COMPLETED: Saved', { conversationUrl: resp.conversationUrl }, 'success');
                      } else {
                        await updateStatusIndicator('error', resp?.message || 'Save failed');
                        debugLog('SYNC FAILED', { message: resp?.message }, 'error');
                      }
                    } finally {
                      resolve();
                    }
                  });
                });
              } catch (e) {
                await updateStatusIndicator('error', 'Save failed');
                debugLog('!!! Background sync message failed', { message: (e as Error)?.message }, 'error');
              }
            }
          } else {
            await updateStatusIndicator('error', 'Status error');
            debugLog('!!! Ingress status check failed', status, 'error');
          }
        } catch (e) {
            debugLog('!!! Auto-ingress bootstrap logic failed.', { message: (e as Error)?.message }, 'error');
        }
      }
    }

    const isFromDebugOverlay = (node: any) => {
      try {
        if (!(node instanceof HTMLElement)) return false;
        if (node.id === 'captures-debug-view') return true;
        if (node.closest && node.closest('#captures-debug-view')) return true;
        // If inside a shadow root attached to the debug view (not used currently)
        const root = (node.getRootNode && node.getRootNode()) as any;
        if (root && root.host && root.host.id === 'captures-debug-view') return true;
        } catch {}
      return false;
    };
    const attachObserverAndWatch = () => {
      try { if (mainObserver) { mainObserver.disconnect(); mainObserver = null; } } catch {}
      mainObserver = new MutationObserver((mutations) => {
        const cfg = getCurrentSiteConfig();
        if (!cfg) return;
        const isUnderTurnContainer = (node: any) => {
          try {
            if (!(node instanceof HTMLElement)) return false;
            if (node.matches && node.matches(cfg.turnContainerSelector)) return true;
            const el = node.closest ? node.closest(cfg.turnContainerSelector) : null;
            return !!el;
          } catch { return false; }
        };
        for (const m of mutations) {
          const t = m.target as Node;
          if (isFromDebugOverlay(t)) continue;
          let relevant = isUnderTurnContainer(t);
          if (!relevant && m.addedNodes && m.addedNodes.length > 0) {
            for (const n of Array.from(m.addedNodes)) { if (isFromDebugOverlay(n)) { relevant = false; break; } if (isUnderTurnContainer(n)) { relevant = true; break; } }
          }
          if (!relevant) continue;
          try {
            const snap = computeTurnSnapshot();
            const newHash = snap.hash;
            if (lastTurnTextHash !== null && newHash === lastTurnTextHash) {
              debugLog('Mutation ignored: message turn text unchanged.', undefined, 'info');
              return;
            }
            lastTurnTextHash = newHash;
            lastHashChangeAt = Date.now();
            if (snap.lastAiLen !== lastAiTextLength) {
              lastAiLenChangeAt = Date.now();
              lastAiTextLength = snap.lastAiLen;
            }
            debugLog('Relevant mutation: message turn text changed. Scheduling refresh.', { hash: newHash, lastAiLen: snap.lastAiLen, toolbar: snap.toolbarLikelyPresent }, 'info');
            try { void maybeAutoResync(); } catch {}
          } catch {}
          scheduleRefresh();
          return;
        }
      });
      try { mainObserver.observe(document.body, { childList: true, subtree: true }); } catch {}
    };

    const startPolling = () => {
      try { clearInterval(pollTimer); } catch {}
      pollTimer = setInterval(() => {
        const snap = computeTurnSnapshot();
        const newHash = snap.hash;
        if (newHash === null) return;
        if (lastTurnTextHash === null) {
          lastTurnTextHash = newHash;
          lastHashChangeAt = Date.now();
          lastAiTextLength = snap.lastAiLen;
          lastAiLenChangeAt = Date.now();
          return;
        }
        if (newHash !== lastTurnTextHash) {
          debugLog('Polling detected change in turn text. Scheduling refresh.', { hash: newHash, lastAiLen: snap.lastAiLen, toolbar: snap.toolbarLikelyPresent }, 'info');
          lastTurnTextHash = newHash;
          lastHashChangeAt = Date.now();
          if (snap.lastAiLen !== lastAiTextLength) {
            lastAiLenChangeAt = Date.now();
            lastAiTextLength = snap.lastAiLen;
          }
          scheduleRefresh();
          try { void maybeAutoResync(); } catch {}
        } else {
          debugLog('Polling stabilization re-check', undefined, 'sync');
          try { void maybeAutoResync(); } catch {}
        }
      }, POLL_INTERVAL_MS);
    };

    const stopPolling = () => { try { clearInterval(pollTimer); } catch {}; pollTimer = null; };
    const detachObserver = () => { try { mainObserver?.disconnect(); } catch {}; mainObserver = null; };

    // Initial attach and start
    attachObserverAndWatch();
    startPolling();
    scheduleRefresh();

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        debugLog('Page hidden: entering backoff in 15s', undefined, 'info');
        try { clearTimeout(visibilityBackoffTimer); } catch {}
        visibilityBackoffTimer = setTimeout(() => {
          if (document.visibilityState !== 'visible') {
            detachObserver();
            stopPolling();
            debugLog('Observation disabled while page hidden', undefined, 'info');
          }
        }, HIDDEN_BACKOFF_MS);
      } else if (document.visibilityState === 'visible') {
        try { clearTimeout(visibilityBackoffTimer); } catch {}
        attachObserverAndWatch();
        startPolling();
            scheduleRefresh();
        debugLog('Page visible: observation resumed', undefined, 'info');
        }
    });

    // React to settings changes (e.g., liveReactions toggled in Options)
    try {
        const b = getBrowserInstance();
        b?.storage?.onChanged?.addListener((changes: any, area: string) => {
            if (area === 'local' && changes) {
                if (Object.prototype.hasOwnProperty.call(changes, 'liveReactions')) {
                const newVal = changes.liveReactions?.newValue === true;
                    debugLog('Live reactions setting changed', { enabled: newVal });
                if (!newVal && eventSource) {
                    try { eventSource.close(); } catch {}
                    eventSource = null;
                }
                scheduleRefresh();
                }
                if (Object.prototype.hasOwnProperty.call(changes, 'debug')) {
                    const newVal = changes.debug?.newValue === true;
                    DEBUG = newVal;
                    setDebugViewVisibility(newVal);
                    debugLog(`Debug mode toggled: ${newVal}`);
                }
            }
        });
      // Listen for background debug messages and pipe into overlay
      b?.runtime?.onMessage?.addListener((req: any) => {
          try {
              if (req && req.action === 'debug-log') {
                  debugLog(req.message || 'bg', req.data);
              }
          } catch {}
        });
    } catch {}
}

bootstrap();

async function maybeAutoResync() {
  try {
    const autoShare = await getSetting('autoShare');
    const now = Date.now();
    const elapsed = now - lastAutoResyncAt;
    debugLog('Auto-resync decision', { autoShare, inFlight: autoResyncInFlight, elapsedMs: elapsed, cooldownMs: AUTO_RESYNC_COOLDOWN_MS }, 'sync');

    if (!autoShare) {
      debugLog('Auto-resync skipped: autoShare is OFF', undefined, 'sync');
      return;
    }
    if (autoResyncInFlight || elapsed < AUTO_RESYNC_COOLDOWN_MS) {
      const remaining = Math.max(0, AUTO_RESYNC_COOLDOWN_MS - elapsed);
      debugLog('Auto-resync skipped: throttled or in-flight', { inFlight: autoResyncInFlight, remainingMs: remaining }, 'sync');
      return;
    }

    const cfg = getCurrentSiteConfig();
    if (!cfg) {
      debugLog('Auto-resync skipped: No site config available', undefined, 'sync');
      return;
    }
    const sourceUrl = getCanonicalUrl(location.href) || location.href;
    const b = getBrowserInstance();

    // Access level from storage; default 'cip'
    let accessLevel = 'cip';
    try {
      const res = await b?.storage?.local?.get('accessLevel');
      if (res && typeof res.accessLevel === 'string') accessLevel = res.accessLevel;
    } catch {}

    // Stabilization checks: ensure hash and last AI length are stable for STABILIZE_MS
    const stableSinceHash = now - lastHashChangeAt;
    const stableSinceLen = now - lastAiLenChangeAt;
    const meetsLenThreshold = lastAiTextLength >= MIN_LAST_AI_CHARS || stableSinceLen >= STABILIZE_MS;
    const toolbarPresentHint = computeTurnSnapshot().toolbarLikelyPresent;
    debugLog('Stabilization check', { stableSinceHash, stableSinceLen, lastAiTextLength, meetsLenThreshold, toolbarPresentHint, STABILIZE_MS }, 'sync');
    if (stableSinceHash < STABILIZE_MS || !meetsLenThreshold || !toolbarPresentHint) {
      debugLog('Auto-resync deferred: content not stabilized yet', { stableSinceHash, stableSinceLen, lastAiTextLength, toolbarPresentHint }, 'sync');
      return;
    }

    autoResyncInFlight = true;
    lastAutoResyncAt = now;
    debugLog('SYNC INITIATED: Auto re-sync due to message change', { sourceUrl, accessLevel, saveMode: 'full' }, 'sync');

    await new Promise<void>((resolve) => {
      const payload = { saveMode: 'full', accessLevel };
      debugLog('Dispatching background save request', { endpoint: '/api/ingress', payload }, 'sync');
      b?.runtime?.sendMessage({
        action: 'send-to-captures',
        payload,
      }, async (resp: any) => {
        try {
          if (resp && resp.status === 'success') {
            debugLog('SYNC COMPLETED: Auto re-sync saved', { conversationUrl: resp.conversationUrl }, 'success');
            await updateStatusIndicator('success', 'Saved');
          } else {
            debugLog('SYNC FAILED: Auto re-sync', { message: resp?.message }, 'error');
            await updateStatusIndicator('error', resp?.message || 'Save failed');
          }
        } finally {
          autoResyncInFlight = false;
          resolve();
        }
      });
    });
  } catch (e) {
    autoResyncInFlight = false;
    debugLog('SYNC FAILED: Auto re-sync exception', { message: (e as Error)?.message }, 'error');
  }
}




