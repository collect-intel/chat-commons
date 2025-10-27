import { BRAND } from '../config/selectors';
import { themeRegistry } from '../themes/registry';
import { generateThemeCSS, generatePopoverCSS } from '../themes/css-generator';

export type CapsuleStatus = 'unsaved'|'pending'|'saved'|'error';
export type SaveMode = 'full' | 'up_to_here' | 'only_this';

export type CapsuleCallbacks = {
  onTriggerSave: (mode: SaveMode) => Promise<any>;
  onPublish: (turnIndex: number, annotation: string) => void;
  getMessageForTurn?: (turnIndex: number) => { id: string } | undefined;
  sendReaction?: (messageId: string, value: 'like' | 'dislike') => void;
  sendFeedback?: (messageId: string, value: 'like' | 'flawed' | 'biased' | 'surprising') => void;
};

const SVG_SPINNER = '<svg class="spinner-icon" ...';
const SVG_CHECK = '<svg class="check-icon" ...';

function generateCapsuleCSS(): string {
  const currentTheme = themeRegistry.getTheme(themeRegistry.getCurrentTheme());
  const themeCSS = generateThemeCSS(currentTheme);
  const popoverCSS = generatePopoverCSS(currentTheme);
  
  return `
  ${themeCSS}
  
  :host {
    all: initial;
    display: inline-flex;
    align-items: center;
    position: relative;
    --capsule-size: 32px;
    --icon-size: 20px;
    --popover-width: 280px;
    /* Keep host box fixed so internal changes don't shift layout */
    width: var(--capsule-size);
    height: var(--capsule-size);
    /* Allow popover to overflow beyond the host */
    overflow: visible;
    
    /* Use theme variables */
    font-family: var(--theme-font-primary);
  }

  .capsule-button {
    width: var(--capsule-size);
    height: var(--capsule-size);
    border: none;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    outline: none;
    padding: 0;
    position: relative;
    overflow: hidden;
    
    /* Use theme variables for base styling */
    border-radius: var(--theme-radius-capsule-unsaved);
    background: var(--theme-gradient-primary);
    box-shadow: var(--theme-shadow-small);
    
    /* Use theme transitions */
    transition: all var(--theme-duration) var(--theme-easing);
    transform-origin: center;
  }
  
  .capsule-button::before {
    content: '';
    position: absolute;
    top: -2px;
    left: -2px;
    right: -2px;
    bottom: -2px;
    background: var(--theme-gradient-primary);
    border-radius: inherit;
    z-index: -1;
    opacity: 0;
    transition: opacity calc(var(--theme-duration) * 0.75) ease;
  }
  
  .capsule-button:hover {
    /* Conditional hover effects based on theme */
    transform: scale(1.15) rotate(calc(5deg * var(--theme-morphing, 1)));
    border-radius: var(--theme-radius-medium);
    box-shadow: var(--theme-shadow-medium);
  }
  
  .capsule-button:hover::before {
    opacity: calc(1 * var(--theme-morphing, 1));
    animation: geometric-pulse 2s ease-in-out infinite;
  }

  .capsule-button svg {
    width: var(--icon-size);
    height: var(--icon-size);
    stroke-width: 2.5;
    stroke: white;
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
    filter: drop-shadow(0 1px 2px rgba(0,0,0,0.2));
    transition: all 0.3s ease;
    z-index: 2;
    position: relative;
  }
  
  .brand-icon-overlay {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: calc(var(--icon-size) * 0.7);
    height: calc(var(--icon-size) * 0.7);
    background-image: url('chrome-extension://EXTENSION_ID/icons/icon32.png');
    background-size: contain;
    background-repeat: no-repeat;
    background-position: center;
    opacity: 0.3;
    mix-blend-mode: overlay;
    transition: all 0.3s ease;
    z-index: 1;
  }
  
  .capsule-button[data-status="saved"] .brand-icon-overlay {
    opacity: 0.6;
    transform: translate(-50%, -50%) scale(1.1);
  }

  /* State-specific styling using theme variables */
  .capsule-button[data-status="unsaved"] {
    border-radius: var(--theme-radius-capsule-unsaved);
    background: var(--theme-capsule-unsaved);
    animation: gentle-morph calc(4s * var(--theme-morphing, 1)) ease-in-out infinite;
  }

  .capsule-button[data-status="pending"] {
    cursor: default;
    border-radius: var(--theme-radius-capsule-pending);
    background: var(--theme-capsule-pending);
    animation: pending-spin 2s linear infinite;
  }

  .capsule-button[data-status="saved"] {
    border-radius: var(--theme-radius-capsule-saved);
    background: var(--theme-capsule-saved);
    animation: success-pulse calc(3s * var(--theme-morphing, 1)) ease-in-out infinite;
  }
  
  .capsule-button[data-status="error"] {
    border-radius: var(--theme-radius-capsule-error);
    background: var(--theme-capsule-error);
    animation: error-shake calc(0.5s * var(--theme-morphing, 1)) ease-in-out 3;
  }

  .capsule-button[data-status="saved"] .plus-icon { display: none; }
  .capsule-button[data-status="saved"] .check-icon { display: block; }


  .plus-icon, .check-icon, .spinner-icon {
    transition: opacity 0.3s ease;
  }

  .check-icon { display: none; }
  .spinner-icon { display: none; stroke-dasharray: 56; stroke-dashoffset: 42; transform-origin: 12px 12px; }
  .error-icon { display: none; }

  /* Icon visibility rules per state */
  .capsule-button[data-status="unsaved"] .plus-icon { display: block; }
  .capsule-button[data-status="pending"] .plus-icon { display: none; }
  .capsule-button[data-status="pending"] .spinner-icon { display: block; animation: spin 1s linear infinite; }
  .capsule-button[data-status="saved"] .spinner-icon { display: none; }
  .capsule-button[data-status="saved"] .error-icon { display: none; }
  .capsule-button[data-status="error"] .plus-icon { display: none; }
  .capsule-button[data-status="error"] .spinner-icon { display: none; }
  .capsule-button[data-status="error"] .check-icon { display: none; }
  .capsule-button[data-status="error"] .error-icon { display: block; stroke: #d14343; }

  .publish-popover {
    display: none;
    position: absolute;
    bottom: calc(var(--capsule-size) + 12px);
    left: 50%;
    transform: translateX(-50%);
    width: var(--popover-width);
    
    /* Default popover styling - can be overridden by theme */
    background: linear-gradient(135deg, var(--theme-surface) 0%, var(--theme-background) 100%);
    border-radius: var(--theme-radius-large);
    box-shadow: var(--theme-shadow-large);
    border: 2px solid transparent;
    background-clip: padding-box;
    
    position: relative;
    padding: 20px;
    z-index: 9999;
    font-family: var(--theme-font-primary);
    text-align: left;
    color: var(--theme-text-primary);
    opacity: 0;
    transform: translate(-50%, 15px) scale(0.95);
    transition: all var(--theme-duration) var(--theme-easing);
  }
  
  .publish-popover::before {
    content: '';
    position: absolute;
    top: -2px;
    left: -2px;
    right: -2px;
    bottom: -2px;
    background: var(--theme-gradient-primary);
    border-radius: calc(var(--theme-radius-large) + 2px);
    z-index: -1;
  }

  .publish-popover.visible {
    display: block;
    opacity: 1;
    transform: translate(-50%, 0) scale(1);
  }

  .popover-header h3 {
    margin: 0 0 4px;
    font-size: 16px;
    font-weight: 600;
  }
  .popover-header p {
    margin: 0 0 16px;
    font-size: 14px;
    color: var(--theme-text-secondary);
  }

  .annotation-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin-bottom: 16px;
  }

  .annotation-btn {
    width: 100%;
    padding: 12px 10px;
    font-size: 13px;
    font-weight: 500;
    color: var(--theme-text-primary);
    background: linear-gradient(135deg, #f9f9f9 0%, #f0f0f0 100%);
    border: 2px solid transparent;
    cursor: pointer;
    text-align: left;
    position: relative;
    overflow: hidden;
    
    /* Geometric button shapes */
    transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  }
  
  /* Individual geometric shapes for each annotation */
  .annotation-btn:nth-child(1) { border-radius: 12px 4px 12px 4px; } /* Insightful */
  .annotation-btn:nth-child(2) { border-radius: 4px 12px 4px 12px; } /* Surprising */
  .annotation-btn:nth-child(3) { border-radius: 8px 8px 16px 2px; }  /* Flawed */
  .annotation-btn:nth-child(4) { border-radius: 2px 16px 8px 8px; }  /* Biased */

  .annotation-btn:hover {
    transform: translateY(-2px) scale(1.02);
    background: linear-gradient(135deg, #ffffff 0%, #f5f5f5 100%);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  }

  .annotation-btn.selected {
    background: var(--gradient-primary);
    color: white;
    font-weight: 600;
    transform: scale(1.05);
    box-shadow: 0 6px 16px rgba(231, 34, 120, 0.3);
  }
  
  .annotation-btn.selected::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: linear-gradient(45deg, transparent 30%, rgba(255,255,255,0.2) 50%, transparent 70%);
    animation: shimmer 2s ease-in-out infinite;
  }
  
  @keyframes shimmer {
    0% { transform: translateX(-100%); }
    100% { transform: translateX(100%); }
  }

  .popover-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-top: 12px;
    border-top: 1px solid #eee;
  }

  .disclaimer {
    font-size: 12px;
    color: var(--theme-text-secondary);
  }

  .confirm-btn {
    padding: 10px 16px;
    font-size: 13px;
    font-weight: 600;
    border-radius: 8px 16px 8px 16px;
    background: var(--gradient-primary);
    color: white;
    border: none;
    cursor: pointer;
    position: relative;
    overflow: hidden;
    transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  }
  
  .confirm-btn::before {
    content: '';
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent);
    transition: left 0.5s ease;
  }
  
  .confirm-btn:disabled {
    background: linear-gradient(135deg, #ccc, #bbb);
    cursor: not-allowed;
    transform: none;
  }
  
  .confirm-btn:not(:disabled):hover {
    transform: translateY(-2px) scale(1.05);
    box-shadow: 0 6px 20px rgba(231, 34, 120, 0.4);
  }
  
  .confirm-btn:not(:disabled):hover::before {
    left: 100%;
  }

  /* Funky geometric animations */
  @keyframes gentle-morph {
    0%, 100% { border-radius: 20% 50% 30% 40%; }
    25% { border-radius: 40% 30% 50% 20%; }
    50% { border-radius: 30% 40% 20% 50%; }
    75% { border-radius: 50% 20% 40% 30%; }
  }
  
  @keyframes pending-spin {
    0% { transform: rotate(0deg) scale(1); }
    50% { transform: rotate(180deg) scale(1.05); }
    100% { transform: rotate(360deg) scale(1); }
  }
  
  @keyframes success-pulse {
    0%, 100% { transform: scale(1); box-shadow: 0 2px 8px rgba(126, 211, 33, 0.3); }
    50% { transform: scale(1.05); box-shadow: 0 4px 16px rgba(126, 211, 33, 0.5); }
  }
  
  @keyframes error-shake {
    0%, 100% { transform: translateX(0); }
    25% { transform: translateX(-2px); }
    75% { transform: translateX(2px); }
  }
  
  @keyframes geometric-pulse {
    0%, 100% { opacity: 0.3; transform: scale(1); }
    50% { opacity: 0.6; transform: scale(1.1); }
  }
  
  @keyframes particle-burst {
    0% { opacity: 1; transform: scale(0) rotate(0deg); }
    50% { opacity: 0.8; transform: scale(1.2) rotate(180deg); }
    100% { opacity: 0; transform: scale(0.5) rotate(360deg); }
  }
  
  /* Legacy spin for compatibility */
  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
  
  ${popoverCSS}
  `;
}

const ANNOTATIONS = [
  { label: '💡 Insightful', value: 'like' },
  { label: '🎉 Surprising', value: 'surprising' },
  { label: '🐞 Flawed', value: 'flawed' },
  { label: '⚖️ Biased', value: 'biased' }
];

let activePopover: { turnIndex: number, close: () => void } | null = null;

// Cache maps turn container to its immediate injection container
const containerCache = new WeakMap<Element, Element>();

function createShadowRoot(container: HTMLElement): ShadowRoot {
  if (container.shadowRoot) return container.shadowRoot;
  const shadowRoot = container.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  // NOTE: This will be injected by the main render function
  shadowRoot.appendChild(style);
  return shadowRoot;
}

// Exports are now handled by ui/index.ts

export function renderCapsule(
  container: HTMLElement,
  turnIndex: number,
  status: CapsuleStatus,
  urlToRender: string | null,
  callbacks: CapsuleCallbacks
) {
  const shadowRoot = createShadowRoot(container);
  
  // Update CSS with current theme
  const updateTheme = () => {
    shadowRoot.querySelector('style')!.textContent = generateCapsuleCSS();
  };
  updateTheme();
  
  // Listen for theme changes
  const unsubscribe = themeRegistry.onThemeChange(() => {
    updateTheme();
  });
  
  // Store unsubscribe function for cleanup (if needed)
  (container as any)._themeUnsubscribe = unsubscribe;
  
  let capsuleButton = shadowRoot.querySelector('.capsule-button') as HTMLButtonElement | null;
  let popover = shadowRoot.querySelector('.publish-popover') as HTMLDivElement | null;
  // Global portal for popover to avoid ancestor clipping; created on demand
  let portal: { root: HTMLDivElement, shadow: ShadowRoot, popover: HTMLDivElement, updatePosition: ()=>void, destroy: ()=>void } | null = null;

  if (!capsuleButton) {
    const wrapper = document.createElement('div');
    wrapper.style.position = 'relative';
    wrapper.style.display = 'inline-block';
    // Fix wrapper box to the capsule size and allow overflow for popover
    wrapper.style.width = 'var(--capsule-size)';
    wrapper.style.height = 'var(--capsule-size)';
    wrapper.style.overflow = 'visible';

    capsuleButton = document.createElement('button');
    capsuleButton.className = 'capsule-button';
    capsuleButton.title = 'Add to Library';
    capsuleButton.innerHTML = `
      <svg viewBox="0 0 24 24" class="capsule-icon">
        <path class="plus-icon" d="M12 5v14m-7-7h14" />
        <path class="check-icon" d="M20 6L9 17l-5-5" />
        <path class="spinner-icon" d="M12 3a9 9 0 1 0 9 9" />
        <path class="error-icon" d="M12 8v5m0 3h.01" />
      </svg>
      <div class="brand-icon-overlay"></div>
    `;
    wrapper.appendChild(capsuleButton);

    // Note: Popover is now portaled to document.body; no inline popover here
    shadowRoot.appendChild(wrapper);
  }
  
  capsuleButton.setAttribute('data-status', status);

  capsuleButton.onclick = (e) => {
    e.stopPropagation();
    const currentStatus = capsuleButton.getAttribute('data-status');
    if (currentStatus === 'saved' && urlToRender) {
      window.open(urlToRender, '_blank');
    } else if (currentStatus !== 'pending') {
      // Use portal state; popover may be null before portal is created
      if (portal) closePopover(); else openPopover();
    }
  };

  // Title + disabled behavior per spec
  switch (status) {
    case 'pending':
      capsuleButton.title = 'Adding...';
      break;
    case 'saved':
      capsuleButton.title = 'View in Library';
      break;
    case 'error':
      capsuleButton.title = 'Contribution failed. Click to retry.';
      break;
    default:
      capsuleButton.title = 'Add to Library';
  }
  capsuleButton.disabled = status === 'pending';

  const closePopover = () => {
    try {
      if (portal) portal.destroy();
    } catch {}
    portal = null;
    document.removeEventListener('click', closePopover, true);
    window.removeEventListener('scroll', handleReposition, true);
    window.removeEventListener('resize', handleReposition, true);
    activePopover = null;
  };

  const handleReposition = () => { try { portal?.updatePosition(); } catch {} };

  function openPortalPopover() {
    const currentTheme = themeRegistry.getTheme(themeRegistry.getCurrentTheme());
    const root = document.createElement('div');
    Object.assign(root.style, {
      position: 'fixed',
      left: '0px',
      top: '0px',
      zIndex: '2147483647',
      pointerEvents: 'none',
    } as CSSStyleDeclaration);
    root.id = 'captures-popover-portal';
    document.body.appendChild(root);
    const sh = root.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    const themeCSS = generateThemeCSS(currentTheme);
    const themedPopoverCSS = generatePopoverCSS(currentTheme);
    // Minimal popover CSS for portal context (position handled on host)
    style.textContent = `
      ${themeCSS}
      :host{ color-scheme: light dark; }
      .publish-popover {
        background: linear-gradient(135deg, var(--theme-surface) 0%, var(--theme-background) 100%);
        border-radius: var(--theme-radius-large);
        box-shadow: var(--theme-shadow-large);
        border: 2px solid transparent;
        background-clip: padding-box;
        position: relative;
        padding: 20px;
        font-family: var(--theme-font-primary);
        text-align: left;
        color: var(--theme-text-primary);
        opacity: 0;
        transform: translateY(15px) scale(0.95);
        transition: all var(--theme-duration) var(--theme-easing);
        width: var(--popover-width);
        pointer-events: auto;
      }
      @media (prefers-color-scheme: dark) {
        :host {
          /* Fallback dark palette if current theme is light */
          --theme-background: #0b0b0d;
          --theme-surface: #141416;
          --theme-text-primary: #e5e7eb;
          --theme-text-secondary: #9ca3af;
          --theme-shadow-large: 0 16px 40px rgba(0,0,0,0.5);
        }
        .publish-popover { border-color: rgba(255,255,255,0.06); }
      }
      .publish-popover.visible { opacity: 1; transform: translateY(0) scale(1); }
      .popover-header h3 { margin: 0 0 4px; font-size: 16px; font-weight: 600; }
      .popover-header p { margin: 0 0 16px; font-size: 14px; color: var(--theme-text-secondary); }
      .annotation-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 16px; }
      .annotation-btn { width: 100%; padding: 12px 10px; font-size: 13px; font-weight: 500; background: var(--theme-surface); border: 1px solid var(--theme-border); color: var(--theme-text-primary); cursor: pointer; text-align: left; position: relative; overflow: hidden; transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1); -webkit-appearance: none; appearance: none; }
      .annotation-btn:not(.selected) { color: var(--theme-text-primary) !important; }
      .annotation-btn:nth-child(1) { border-radius: 12px 4px 12px 4px; }
      .annotation-btn:nth-child(2) { border-radius: 4px 12px 4px 12px; }
      .annotation-btn:nth-child(3) { border-radius: 8px 8px 16px 2px; }
      .annotation-btn:nth-child(4) { border-radius: 2px 16px 8px 8px; }
      .annotation-btn:hover { transform: translateY(-2px) scale(1.02); background: var(--theme-background); box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1); }
      .annotation-btn.selected { background: var(--gradient-primary); color: #ffffff !important; font-weight: 600; transform: scale(1.05); box-shadow: 0 6px 16px rgba(231, 34, 120, 0.3); }
      .annotation-btn.selected::before { content: ''; position: absolute; top: 0; left: 0; right: 0; bottom: 0; background: linear-gradient(45deg, transparent 30%, rgba(255,255,255,0.2) 50%, transparent 70%); animation: shimmer 2s ease-in-out infinite; }
      @keyframes shimmer { 0% { transform: translateX(-100%); } 100% { transform: translateX(100%); } }
      .popover-footer { display: flex; justify-content: space-between; align-items: center; padding-top: 12px; border-top: 1px solid #eee; }
      .disclaimer { font-size: 12px; color: var(--theme-text-secondary); }
      .confirm-btn { padding: 10px 16px; font-size: 13px; font-weight: 600; border-radius: 8px 16px 8px 16px; background: var(--gradient-primary); color: white; border: none; cursor: pointer; position: relative; overflow: hidden; transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1); }
      .confirm-btn::before { content: ''; position: absolute; top: 0; left: -100%; width: 100%; height: 100%; background: linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent); transition: left 0.5s ease; }
      .confirm-btn:disabled { background: linear-gradient(135deg, #ccc, #bbb); cursor: not-allowed; transform: none; }
      .confirm-btn:not(:disabled):hover { transform: translateY(-2px) scale(1.05); box-shadow: 0 6px 20px rgba(231, 34, 120, 0.4); }
      .confirm-btn:not(:disabled):hover::before { left: 100%; }
      ${themedPopoverCSS}
    `;
    sh.appendChild(style);
    const pop = document.createElement('div');
    pop.className = 'publish-popover';
    sh.appendChild(pop);

    const updatePosition = () => {
      try {
        const rect = capsuleButton!.getBoundingClientRect();
        // Ensure content measured
        const w = pop.offsetWidth || 280;
        const h = pop.offsetHeight || 180;
        let left = Math.round(rect.left + rect.width / 2 - w / 2);
        left = Math.max(8, Math.min(left, window.innerWidth - w - 8));
        let top = Math.round(rect.top - 12 - h);
        if (top < 8) top = Math.round(rect.bottom + 12);
        root.style.left = `${left}px`;
        root.style.top = `${top}px`;
      } catch {}
    };

    const destroy = () => {
      try { root.remove(); } catch {}
    };

    portal = { root, shadow: sh, popover: pop, updatePosition, destroy };
    // Make it visible after first position
    requestAnimationFrame(() => {
      updatePosition();
      pop.classList.add('visible');
    });
  }

  const openPopover = () => {
    if (activePopover && activePopover.turnIndex !== turnIndex) {
      activePopover.close();
    }
    if (!portal) openPortalPopover();
    popover = portal!.popover;
    renderPopoverContent();
    // Use a timeout to ensure the click event that opened the popover doesn't immediately close it
    setTimeout(() => {
        document.addEventListener('click', closePopover, true);
        window.addEventListener('scroll', handleReposition, true);
        window.addEventListener('resize', handleReposition, true);
    }, 0);
    activePopover = { turnIndex, close: closePopover };
  };

  const renderPopoverContent = () => {
    let selectedAnnotation: string | null = null;

    popover!.innerHTML = `
      <div class="popover-header">
        <h3>Add to the Public Library</h3>
        <p>Select a reason to share this turn.</p>
      </div>
      <div class="annotation-grid">
        ${ANNOTATIONS.map(a => `<button class="annotation-btn" data-value="${a.value}">${a.label}</button>`).join('')}
      </div>
      <div class="popover-footer">
        <span class="disclaimer">🔓 Publicly shared</span>
        <button class="confirm-btn" disabled>Add to Library</button>
      </div>
    `;

    popover!.addEventListener('click', e => e.stopPropagation());

    const confirmBtn = popover!.querySelector('.confirm-btn') as HTMLButtonElement;
    const annotationBtns = popover!.querySelectorAll('.annotation-btn');

    annotationBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        annotationBtns.forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        selectedAnnotation = (btn as HTMLButtonElement).dataset.value!;
        confirmBtn.disabled = false;
      });
    });

    confirmBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (selectedAnnotation) {
        callbacks.onPublish(turnIndex, selectedAnnotation);
        closePopover();
      }
    });
  };
}


