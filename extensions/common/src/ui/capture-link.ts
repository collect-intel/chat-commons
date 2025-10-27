import { themeRegistry } from '../themes/registry';
import { generateThemeCSS } from '../themes/css-generator';
import { ENABLE_CONVERSATION_FEATURES, ENABLE_CAPTURE_ALL, ENABLE_UP_TO_HERE, ENABLE_CONTRIBUTE_WHOLE } from '../config/features';
import { CAPTURE_ICON_PATH } from '../assets/capture-icon-path';

// Feature flag for exposing the caret menu (Capture entire thread)
// If conversation features are disabled, we still allow captures but hide extra menu by default
// prefer global flag from features.ts; fallback default true

export type CaptureLinkCallbacks = {
  onCapture: () => void;
  onCaptureAll?: () => void;
  onContributeWhole?: () => void;
};

function generateCaptureLinkCSS(): string {
  const currentTheme = themeRegistry.getTheme(themeRegistry.getCurrentTheme());
  const themeCSS = generateThemeCSS(currentTheme);

  return `
    ${themeCSS}
    :host {
      all: initial;
      display: inline-flex;
      align-items: center;
      position: relative;
      font-family: var(--theme-font-primary);
    }
    .capture-root {
      display: inline-flex;
      align-items: center;
      position: relative;
      gap: 4px;
    }
    .capture-button {
      background: var(--theme-capsule-unsaved);
      border: none;
      color: white;
      font-weight: 600;
      font-size: 14px;
      border-radius: var(--theme-radius-large);
      padding: 6px 12px;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 6px;
      transition: all var(--theme-duration) var(--theme-easing);
      box-shadow: var(--theme-shadow-small);
    }
    .capture-button:hover {
      transform: scale(1.05);
      box-shadow: var(--theme-shadow-medium);
      background: var(--theme-gradient-primary);
    }
    .capture-button svg {
      width: 16px;
      height: 16px;
      stroke: white;
      stroke-width: 2;
    }
    .caret-button {
      background: var(--theme-capsule-unsaved);
      border: none;
      color: white;
      border-radius: var(--theme-radius-large);
      padding: 6px 8px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      transition: all var(--theme-duration) var(--theme-easing);
      box-shadow: var(--theme-shadow-small);
    }
    .caret-button:hover {
      transform: scale(1.05);
      box-shadow: var(--theme-shadow-medium);
      background: var(--theme-gradient-primary);
    }
    .menu {
      position: fixed; /* body-level portal: escape stacking contexts */
      top: 0;
      left: 0;
      min-width: 180px;
      background: var(--theme-surface);
      color: var(--theme-text-primary);
      border: 1px solid var(--theme-border);
      border-radius: var(--theme-radius-large);
      box-shadow: var(--theme-shadow-medium);
      padding: 6px;
      display: none;
      z-index: 2147483647; /* ensure above site overlays */
    }
    .menu.open { display: block; }
    .menu-item {
      font-size: 13px;
      padding: 8px 10px;
      border-radius: 8px;
      cursor: pointer;
    }
    .menu-item:hover { background: var(--theme-surface-elevated); }
  `;
}


function createShadowRoot(container: HTMLElement): ShadowRoot {
  if (container.shadowRoot) return container.shadowRoot;
  const shadowRoot = container.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  shadowRoot.appendChild(style);
  return shadowRoot;
}

export function renderCaptureLink(
  container: HTMLElement,
  callbacks: CaptureLinkCallbacks
) {
  const shadowRoot = createShadowRoot(container);

  const updateTheme = () => {
    shadowRoot.querySelector('style')!.textContent = generateCaptureLinkCSS();
  };
  updateTheme();

  const unsubscribe = themeRegistry.onThemeChange(() => {
    updateTheme();
  });
  (container as any)._themeUnsubscribe = unsubscribe;

  let root = shadowRoot.querySelector('.capture-root') as HTMLDivElement | null;
  if (!root) {
    root = document.createElement('div');
    root.className = 'capture-root';
    shadowRoot.appendChild(root);
  }

  let captureButton = shadowRoot.querySelector('.capture-button') as HTMLButtonElement | null;

  if (!captureButton) {
    captureButton = document.createElement('button');
    captureButton.className = 'capture-button';
    captureButton.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 1000 1000" fill="currentColor" stroke="none"><path d="${CAPTURE_ICON_PATH}" transform="translate(287.1875,12.5625)"/></svg>
      <span>Capture</span>
    `;
    root.appendChild(captureButton);
  }

  captureButton.onclick = (e) => {
    e.stopPropagation();
    callbacks.onCapture();
  };

  // Optional caret menu for additional actions
  const allowMenu = (ENABLE_CAPTURE_ALL && !!callbacks.onCaptureAll) || (ENABLE_CONTRIBUTE_WHOLE && !!callbacks.onContributeWhole);
  let caretButton = shadowRoot.querySelector('.caret-button') as HTMLButtonElement | null;
  // Body-level portal for the popover menu to escape stacking contexts
  const ensurePortal = () => {
    let portal = (container as any)._menuPortal as HTMLElement | null;
    let portalShadow = (container as any)._menuShadow as ShadowRoot | null;
    if (!portal) {
      portal = document.createElement('div');
      portal.setAttribute('data-captures-portal', '');
      document.body.appendChild(portal);
      portalShadow = portal.attachShadow({ mode: 'open' });
      const style = document.createElement('style');
      portalShadow.appendChild(style);
      (container as any)._menuPortal = portal;
      (container as any)._menuShadow = portalShadow;
    }
    // Keep portal theme in sync
    const styleEl = (container as any)._menuShadow.querySelector('style') as HTMLStyleElement;
    styleEl.textContent = generateCaptureLinkCSS();
    return { portal, portalShadow: (container as any)._menuShadow as ShadowRoot };
  };
  let menu = null as HTMLDivElement | null;

  if (allowMenu) {
    if (!caretButton) {
      caretButton = document.createElement('button');
      caretButton.className = 'caret-button';
      caretButton.setAttribute('aria-label', 'More capture options');
      caretButton.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
      `;
      root.appendChild(caretButton);
    }

    if (!menu) {
      const { portalShadow } = ensurePortal();
      menu = document.createElement('div');
      menu.className = 'menu';
      menu.style.display = 'none';
      portalShadow.appendChild(menu);
      const items: string[] = [];
      items.push('<div class="menu-item" data-action="capture-this">Capture this turn</div>');
      if (ENABLE_CONTRIBUTE_WHOLE && callbacks.onContributeWhole) items.push('<div class="menu-item" data-action="contribute-whole">Contribute Whole Transcript</div>');
      if (ENABLE_CAPTURE_ALL && callbacks.onCaptureAll) items.push('<div class="menu-item" data-action="capture-all">Capture entire thread</div>');
      menu.innerHTML = items.join('');
    }

    const positionMenu = () => {
      try {
        if (!menu || !caretButton) return;
        const rect = caretButton.getBoundingClientRect();
        // Make visible to measure width
        menu.style.display = 'block';
        menu.style.visibility = 'hidden';
        const menuWidth = menu.offsetWidth || 200;
        const margin = 8;
        let left = Math.min(Math.max(rect.right - menuWidth, margin), window.innerWidth - menuWidth - margin);
        let top = rect.bottom + margin;
        // Prevent going off bottom edge
        const estimatedHeight = menu.offsetHeight || 80;
        if (top + estimatedHeight > window.innerHeight - margin) {
          top = Math.max(rect.top - estimatedHeight - margin, margin);
        }
        menu.style.left = `${left}px`;
        menu.style.top = `${top}px`;
        menu.style.visibility = 'visible';
      } catch {}
    };

    const toggleMenu = (open?: boolean) => {
      const isOpen = menu!.classList.contains('open');
      const shouldOpen = open === true || (!isOpen && open === undefined);
      const shouldClose = open === false || (isOpen && open === undefined);
      if (shouldOpen) {
        menu!.classList.add('open');
        positionMenu();
        window.addEventListener('scroll', positionMenu, true);
        window.addEventListener('resize', positionMenu, true);
      } else if (shouldClose) {
        menu!.classList.remove('open');
        menu!.style.display = 'none';
        window.removeEventListener('scroll', positionMenu, true);
        window.removeEventListener('resize', positionMenu, true);
      }
    };

    caretButton!.onclick = (e) => { e.stopPropagation(); toggleMenu(); };
    menu!.onclick = (e) => {
      e.stopPropagation();
      const target = e.target as HTMLElement;
      const action = target.getAttribute('data-action');
      if (action === 'capture-this') {
        toggleMenu(false);
        callbacks.onCapture();
      } else if (action === 'contribute-whole') {
        toggleMenu(false);
        callbacks.onContributeWhole && callbacks.onContributeWhole();
      } else if (action === 'capture-all') {
        toggleMenu(false);
        callbacks.onCaptureAll && callbacks.onCaptureAll();
      }
    };

    // Close the menu if user clicks outside the shadow root
    const onDocClick = () => toggleMenu(false);
    document.addEventListener('click', onDocClick);
    (shadowRoot as any)._removeDocClick = () => document.removeEventListener('click', onDocClick);
  } else {
    // Cleanup if previously rendered
    if (caretButton) caretButton.remove();
    if (menu) {
      try { menu.remove(); } catch {}
      menu = null;
    }
    const removeDocClick = (shadowRoot as any)._removeDocClick;
    if (removeDocClick) removeDocClick();
    const portal = (container as any)._menuPortal as HTMLElement | null;
    if (portal && portal.parentElement) {
      try { portal.remove(); } catch {}
      (container as any)._menuPortal = null;
      (container as any)._menuShadow = null;
    }
  }
}
