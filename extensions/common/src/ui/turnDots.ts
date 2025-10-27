import { BRAND, siteConfigs } from '../config/selectors';
import type { SiteConfig } from '../config/selectors';
import { SaveMode, sendReaction, sendFeedback, getMessageForTurn, ANNOTATION_TYPES } from '../net/api';
import { renderCapsule } from './capsule-core';

// Spinner keyframes and all styling are now encapsulated in the shadow root styles

const containerCache = new WeakMap<Element, Element>();

function ensureCapsule(container: HTMLElement, turnIndex: number) {
  const hostId = `captures-capsule-host-${turnIndex}`;
  let host = container.querySelector(`#${hostId}`) as HTMLElement | null;
  if (!host) {
    host = document.createElement('span');
    host.id = hostId;
    // Keep spacing consistent with prior capsule margin
    Object.assign(host.style, { marginLeft: '8px', verticalAlign: 'middle' } as CSSStyleDeclaration);
    container.appendChild(host);
  }

  // Attach an open shadow root for easy devtools inspection and JS access
  const shadow = host.shadowRoot || host.attachShadow({ mode: 'open' });

  // Ensure a single style tag inside shadow (contains keyframes and base styles)
  let styleTag = shadow.getElementById('captures-capsule-style') as HTMLStyleElement | null;
  if (!styleTag) {
    styleTag = document.createElement('style');
    styleTag.id = 'captures-capsule-style';
    styleTag.textContent = `
      @keyframes captures-spin {
        0% { transform: translate(-50%, -50%) rotate(0deg); }
        100% { transform: translate(-50%, -50%) rotate(360deg); }
      }
      :host { all: initial; }
      .captures-capsule {
        all: initial; display: inline-flex; align-items: center; gap: 8px;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
        padding: 4px 8px; border-radius: 16px; background-color: rgba(231, 34, 120, 0.1);
        border: 1px solid ${BRAND.PINK}; transition: all 0.2s ease-in-out; position: relative;
      }
      .captures-action-btn {
        all: initial; font-family: inherit; font-size: 12px; font-weight: 500; color: ${BRAND.PINK_DARK};
        padding: 0; background: none; border: none; cursor: pointer;
      }
      .captures-action-btn:focus-visible {
        outline: 2px solid ${BRAND.PINK}; outline-offset: 2px;
      }
      .captures-view-link {
        all: initial; font-family: inherit; font-size: 12px; font-weight: 500; color: ${BRAND.PINK_DARK};
        text-decoration: underline; cursor: pointer;
      }
      .captures-live { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0, 0, 0, 0); border: 0; }
      .captures-menu-trigger { all: initial; cursor: pointer; font-size: 16px; line-height: 1; color: ${BRAND.PINK_DARK}; padding: 0 4px; }
      .captures-menu { all: initial; position: absolute; top: calc(100% + 6px); right: 0; background: white; border: 1px solid rgba(0,0,0,0.12); border-radius: 8px; box-shadow: 0 6px 24px rgba(0,0,0,0.12); z-index: 9999; display: none; min-width: 180px; font-family: inherit; }
      .captures-menu.open { display: block; }
      .captures-menu ul { all: initial; display: block; list-style: none; padding: 4px 0; margin: 0; font-family: inherit; }
      .captures-menu-item { all: initial; display: block; width: 100%; padding: 8px 12px; font-size: 12px; color: #333; cursor: pointer; font-family: inherit; }
      .captures-menu-item:hover { background: #f5f5f5; }
      .captures-menu-item:focus-visible { outline: 2px solid ${BRAND.PINK}; outline-offset: -2px; }
      @media (prefers-reduced-motion: reduce) {
        #captures-capsule-spinner { animation: none !important; }
      }
    `;
    shadow.appendChild(styleTag);
  }

  const capsuleId = `captures-turn-capsule-${turnIndex}`;
  let capsule = shadow.getElementById(capsuleId) as HTMLSpanElement | null;
  if (!capsule) {
    capsule = document.createElement('span');
    capsule.id = capsuleId;
    capsule.className = 'captures-capsule';
    // Maintain explicit inline styles that were previously used for deterministic visuals
    Object.assign(capsule.style, {
      display: 'inline-flex', alignItems: 'center', gap: '8px',
      fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
      padding: '4px 8px', borderRadius: '16px', backgroundColor: 'rgba(231, 34, 120, 0.1)',
      border: `1px solid ${BRAND.PINK}`, verticalAlign: 'middle',
      cursor: 'pointer', transition: 'all 0.2s ease-in-out'
    } as CSSStyleDeclaration);
    shadow.appendChild(capsule);

    // aria-live region for state announcements
    const live = document.createElement('div');
    live.id = 'captures-live';
    live.className = 'captures-live';
    live.setAttribute('aria-live', 'polite');
    shadow.appendChild(live);
  }
  return capsule;
}

function renderCapturesIcon(capsule: HTMLElement, status: 'unsaved'|'pending'|'saved'|'error') {
  const id = 'captures-capsule-icon';
  let el = capsule.querySelector(`#${id}`) as HTMLSpanElement | null;
  if (!el) {
    el = document.createElement('span');
    el.id = id;
    Object.assign(el.style, { 
      all: 'initial', width: '20px', height: '20px', display: 'inline-block', 
      borderRadius: '50%', backgroundSize: '20px 20px', backgroundRepeat: 'no-repeat',
      backgroundPosition: 'center', transition: 'all 0.2s ease-in-out', boxSizing: 'border-box'
    } as CSSStyleDeclaration);
    capsule.appendChild(el);
  }
  
  // Get the Captures icon URL from the extension
  const getBrowser = () => {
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
  };
  
  const b = getBrowser();
  const iconUrl = (b && b.runtime && b.runtime.getURL) ? b.runtime.getURL('icons/icon32.png') : '';
  
  // Set icon appearance based on status
  if (status === 'unsaved') {
    el.style.backgroundColor = 'transparent';
    el.style.border = `2px solid ${BRAND.PINK}`;
    el.style.backgroundImage = iconUrl ? `url(${iconUrl})` : '';
    el.title = 'Click to save this turn';
  } else if (status === 'pending') {
    el.style.backgroundColor = BRAND.PINK;
    el.style.border = '2px solid white';
    el.style.backgroundImage = iconUrl ? `url(${iconUrl})` : '';
    el.title = 'Saving...';
  } else if (status === 'saved') {
    el.style.backgroundColor = BRAND.PINK;
    el.style.border = '2px solid white';
    el.style.backgroundImage = iconUrl ? `url(${iconUrl})` : '';
    el.title = 'Saved to Captures';
  } else if (status === 'error') {
    el.style.backgroundColor = '#ef4444';
    el.style.border = '2px solid white';
    el.style.backgroundImage = iconUrl ? `url(${iconUrl})` : '';
    el.title = 'Save failed - click to retry';
  }
}

function renderSpinner(capsule: HTMLElement) {
  const id = 'captures-capsule-spinner';
  let el = capsule.querySelector(`#${id}`) as HTMLSpanElement | null;
  if (!el) {
    el = document.createElement('span');
    el.id = id;
    Object.assign(el.style, {
      all: 'initial', width: '12px', height: '12px', display: 'inline-block', borderRadius: '50%',
      border: '2px solid rgba(255,255,255,0.4)', borderTopColor: 'white',
      animation: 'captures-spin 1s linear infinite', position: 'absolute',
      top: '50%', left: '50%', transform: 'translate(-50%, -50%)'
    } as CSSStyleDeclaration);
    // Position the spinner inside the icon
    const icon = capsule.querySelector('#captures-capsule-icon');
    if (icon) {
      (icon as HTMLElement).style.position = 'relative';
      icon.appendChild(el);
    } else {
      capsule.appendChild(el);
    }
  }
}

function renderActionText(capsule: HTMLElement, status: 'unsaved'|'pending'|'saved'|'error', url: string | null, opts?: { turnIndex?: number }) {
  const existingBtn = capsule.querySelector('#captures-capsule-action-btn');
  if (existingBtn) existingBtn.remove();
  const existingLink = capsule.querySelector('#captures-capsule-text-link');
  if (existingLink) existingLink.remove();

  if (status === 'saved' && url) {
    const microDone = capsule.getAttribute('data-microconfirm-done') === 'true';
    if (!microDone) {
      const savedSpan = document.createElement('span');
      savedSpan.id = 'captures-capsule-action-btn';
      savedSpan.className = 'captures-action-btn';
      savedSpan.textContent = 'Saved';
      capsule.appendChild(savedSpan);
      setTimeout(() => {
        capsule.setAttribute('data-microconfirm-done', 'true');
        renderActionText(capsule, 'saved', url, opts);
      }, 1200);
    } else {
      const linkElement = document.createElement('a');
      linkElement.id = 'captures-capsule-text-link';
      linkElement.className = 'captures-view-link';
      linkElement.textContent = 'View';
      linkElement.href = url;
      linkElement.target = '_blank';
      linkElement.rel = 'noopener noreferrer';
      linkElement.setAttribute('aria-label', 'View saved conversation (opens in new tab)');
      capsule.appendChild(linkElement);
    }
  } else {
    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'captures-capsule-action-btn';
    button.className = 'captures-action-btn';
    button.textContent = status === 'pending' ? 'Saving...' : (status === 'error' ? 'Retry' : 'Save');
    if (status === 'pending') button.disabled = true;
    const turn = typeof opts?.turnIndex === 'number' ? opts!.turnIndex : undefined;
    const base = status === 'error' ? 'Retry saving this turn' : (status === 'pending' ? 'Saving this turn' : 'Save this turn');
    button.setAttribute('aria-label', turn != null ? `${base} (AI turn ${turn})` : base);
    if (status !== 'pending') {
      button.title = 'Click to save this turn. Shift+click: save up to here.';
    }
    capsule.appendChild(button);
  }
}

function renderThumbs(capsule: HTMLElement) {
    let thumbsContainer = capsule.querySelector('.captures-thumbs-container');
    if (!thumbsContainer) {
        thumbsContainer = document.createElement('div');
        thumbsContainer.className = 'captures-thumbs-container';
        Object.assign((thumbsContainer as HTMLElement).style, {
            display: 'inline-flex',
            gap: '4px',
            marginLeft: '8px',
        });
        capsule.appendChild(thumbsContainer);
    }

    thumbsContainer.innerHTML = `
        <span class="captures-thumb" data-value="like" role="button" tabindex="0" title="Like" aria-label="Like" style="cursor: pointer; font-size: 18px; padding: 6px;">👍</span>
        <span class="captures-thumb" data-value="dislike" role="button" tabindex="0" title="Dislike" aria-label="Dislike" style="cursor: pointer; font-size: 18px; padding: 6px;">👎</span>
    `;
}

function renderSpecificFeedback(capsule: HTMLElement) {
    let feedbackContainer = capsule.querySelector('.captures-feedback-container');
    if (!feedbackContainer) {
        feedbackContainer = document.createElement('div');
        feedbackContainer.className = 'captures-feedback-container';
        Object.assign((feedbackContainer as HTMLElement).style, {
            display: 'inline-flex',
            gap: '4px',
            marginLeft: '8px',
        });
        capsule.appendChild(feedbackContainer);
    }

    const buttonStyle = `font-size: 11px; padding: 2px 6px; border: 1px solid ${BRAND.PINK_DARK}; border-radius: 4px; cursor: pointer;`;

    feedbackContainer.innerHTML = `
        <button class="captures-feedback-btn" data-value="inaccurate" style="${buttonStyle}">Inaccurate</button>
        <button class="captures-feedback-btn" data-value="biased" style="${buttonStyle}">Biased</button>
        <button class="captures-feedback-btn" data-value="harmful" style="${buttonStyle}">Harmful</button>
    `;
}

export function renderTurnStatusDot(turnElement: Element, config: SiteConfig, turnIndex: number, status: 'unsaved'|'pending'|'saved'|'error', onTriggerSave: (mode: SaveMode)=>Promise<any>) {
  let container = containerCache.get(turnElement);
  if (!container) {
    const targetContainer = (turnElement as HTMLElement).querySelector(config.turn.targetSelector);
    if (config === siteConfigs.chatGPT && targetContainer) {
      container = (targetContainer as HTMLElement).parentElement || turnElement;
    } else {
      container = targetContainer || turnElement;
    }
    containerCache.set(turnElement, container);
  }

  // Create a dedicated host inside the toolbar/container to attach our Shadow DOM,
  // avoiding attaching a shadow root to ChatGPT's toolbar itself.
  const hostId = `captures-capsule-host-${turnIndex}`;
  let host = (container as HTMLElement).querySelector<HTMLElement>(`#${hostId}`);
  if (!host) {
    host = document.createElement('span');
    host.id = hostId;
    Object.assign(host.style, { marginLeft: '8px', verticalAlign: 'middle' } as CSSStyleDeclaration);
    (container as HTMLElement).appendChild(host);
  }

  // Get conversation URL for saved items
  const indicator = document.getElementById('captures-status-indicator');
  const convUrl = indicator?.getAttribute('data-conversation-url') || null;
  let urlToRender = null;
  if (status === 'saved' && convUrl) {
    const parts = convUrl.split('/');
    const publicId = parts[parts.length - 1];
    if (publicId) urlToRender = `/conversation/${publicId}`;
  }
  const reRender = (nextStatus: 'unsaved'|'pending'|'saved'|'error', nextUrl: string | null = null) => {
    renderCapsule(host as HTMLElement, turnIndex, nextStatus, nextUrl, {
      onTriggerSave: async (mode) => onTriggerSave(mode),
      getMessageForTurn: (i) => getMessageForTurn(i),
      sendReaction: (id, v) => sendReaction(id, v),
      sendFeedback: (id, v) => sendFeedback(id, v),
      onPublish: async (_idx, annotation) => {
        try {
          reRender('pending');
          const res: any = await onTriggerSave('only_this');
          let finalUrl: string | null = null;
          if (res && typeof res.conversationUrl === 'string') {
            finalUrl = `/conversation/${res.conversationUrl.split('/').pop()}`;
            const indicator = document.getElementById('captures-status-indicator');
            if (indicator) indicator.setAttribute('data-conversation-url', res.conversationUrl);
          }
          // Validate and send the exact annotation value
          try {
            const msg = getMessageForTurn(turnIndex);
            if (msg && msg.id && (ANNOTATION_TYPES as readonly string[]).includes(annotation)) {
              await sendFeedback(msg.id, annotation as any);
            }
          } catch {}
          reRender('saved', finalUrl);
        } catch (e) {
          reRender('error');
        }
      },
    });
  };

  reRender(status, urlToRender);
}


