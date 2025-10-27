import { getBrowserInstance } from '../net/api';
import { themeRegistry } from '../themes/registry';
import { CAPTURE_ICON_PATH } from '../assets/capture-icon-path';
import { showStatusModal } from './status-modal';

function getIndicatorCSS(): string {
  const currentTheme = themeRegistry.getTheme(themeRegistry.getCurrentTheme());
  
  return `
    :host {
      all: initial;
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      padding: 0;
      margin-left: 6px;
      border-radius: 50%;
      border: 1px solid ${currentTheme.colors.border};
      background: ${currentTheme.colors.surface};
      cursor: pointer;
      transition: opacity ${currentTheme.styles.animations.duration} ${currentTheme.styles.animations.easing}, transform ${currentTheme.styles.animations.duration} ${currentTheme.styles.animations.easing};
      opacity: 0;
      transform: translateY(-10px);
      box-shadow: ${currentTheme.styles.shadows.small};
      flex-shrink: 0; /* Prevent the icon from being squished in a flex container */
    }

    .icon-svg {
      width: 16px;
      height: 16px;
      fill: ${currentTheme.colors.primary};
      transition: fill 0.2s ease;
    }
    .spinner {
      position: absolute;
      top: -2px; left: -2px; right: -2px; bottom: -2px;
      border-radius: 50%;
      border: 2px solid transparent;
      border-top-color: ${currentTheme.colors.primary};
      animation: captures-spin 1s linear infinite;
      opacity: 0;
      transition: opacity 0.2s ease;
    }
    &.syncing .spinner { opacity: 1; }
    &.success .icon-svg { fill: ${currentTheme.colors.success}; }
    &.error .icon-svg { fill: ${currentTheme.colors.error}; }

    @keyframes captures-spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `;
}

export async function updateStatusIndicator(
  state: 'initializing' | 'syncing' | 'success' | 'error' | 'enabled' | 'disabled' | 'hidden',
  message?: string
) {
  // Add logging to track all calls
  try {
    console.log('Chat Commons: updateStatusIndicator called with state:', state, 'message:', message);
  } catch {}

  const target = document.querySelector('#conversation-header-actions');
  if (!target) return;

  let indicator = document.getElementById('captures-status-indicator') as HTMLElement | null;

  if (state === 'hidden') {
    if (indicator) {
      indicator.style.opacity = '0';
      indicator.style.transform = 'translateY(-10px)';
      indicator.style.pointerEvents = 'none';
    }
    return;
  }

  if (!indicator) {
    indicator = document.createElement('div');
    indicator.id = 'captures-status-indicator';
    indicator.setAttribute('role', 'button');
    indicator.setAttribute('tabindex', '0');
    indicator.setAttribute('aria-live', 'polite');
    target.insertBefore(indicator, target.firstChild);

    const openModal = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      showStatusModal();
    };

    indicator.addEventListener('click', openModal);
    indicator.addEventListener('keydown', (e) => {
      if ((e as KeyboardEvent).key === 'Enter' || (e as KeyboardEvent).key === ' ') {
        openModal(e);
      }
    });
  }

  const shadow = indicator.shadowRoot || indicator.attachShadow({ mode: 'open' });

  shadow.innerHTML = `
    <style>${getIndicatorCSS()}</style>
    <div class="spinner"></div>
    <svg class="icon-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><path d="${CAPTURE_ICON_PATH}" transform="translate(287.1875,12.5625)"/></svg>
  `;

  // Set state class on the host element
  indicator.className = ''; // clear previous
  if (state === 'syncing' || state === 'initializing') {
    indicator.classList.add('syncing');
    message = message || 'Syncing…';
  } else if (state === 'success') {
    indicator.classList.add('success');
    message = message || 'Saved';
  } else if (state === 'error') {
    indicator.classList.add('error');
    message = message || 'Error';
  } else if (state === 'enabled') {
    indicator.classList.add('enabled');
    message = message || 'Auto-share enabled';
  } else if (state === 'disabled') {
    indicator.classList.add('disabled');
    message = message || 'Auto-share disabled';
  }

  // Accessible tooltip/title
  if (message) {
    try { indicator.setAttribute('title', message); } catch {}
    try { indicator.setAttribute('aria-label', message); } catch {}
  }

  indicator.style.opacity = '1';
  indicator.style.transform = 'translateY(0)';
  indicator.style.pointerEvents = 'auto';
}


