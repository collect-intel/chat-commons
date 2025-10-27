import { themeRegistry } from '../themes/registry';
import { generateThemeCSS } from '../themes/css-generator';
import { getBrowserInstance } from '../net/api';

function generateModalCSS(): string {
  const currentTheme = themeRegistry.getTheme(themeRegistry.getCurrentTheme());
  const themeCSS = generateThemeCSS(currentTheme);

  return `
    ${themeCSS}
    :host {
      all: initial;
      font-family: var(--theme-font-primary);
    }
    .backdrop {
      position: fixed;
      top: 0; left: 0; right: 0; bottom: 0;
      background: rgba(0,0,0,0.5);
      z-index: 2147483646;
      opacity: 0;
      transition: opacity 0.2s ease;
      pointer-events: none;
    }
    .modal {
      position: fixed;
      top: 40px;
      right: 40px;
      transform: scale(0.95);
      transform-origin: top right;
      background: var(--theme-surface);
      color: var(--theme-text-primary);
      border-radius: var(--theme-radius-large);
      box-shadow: var(--theme-shadow-large);
      width: 90%;
      max-width: 320px;
      z-index: 2147483647;
      opacity: 0;
      transition: opacity 0.2s ease, transform 0.2s ease;
      padding: 16px;
      pointer-events: none;
    }
    .modal.open {
      opacity: 1;
      transform: scale(1);
      pointer-events: all;
    }
    .backdrop.open {
      opacity: 1;
      pointer-events: all;
    }
    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
    }
    .modal-header h2 {
      font-size: 16px;
      font-weight: 600;
      margin: 0;
      color: var(--theme-text-primary);
    }
    .close-button {
      background: none;
      border: none;
      cursor: pointer;
      font-size: 24px;
      line-height: 1;
      padding: 0 4px;
      color: var(--theme-text-secondary);
    }
    .sync-block { margin-bottom: 12px; }
    .sync-block h3 {
      font-size: 14px;
      font-weight: 600;
      margin: 0 0 8px 0;
      color: var(--theme-text-secondary);
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    ul {
      list-style: none;
      padding: 0;
      margin: 0;
      font-size: 13px;
    }
    li {
      padding: 4px 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      color: var(--theme-text-secondary);
    }
    li a {
      color: var(--theme-text-primary);
      text-decoration: none;
      font-weight: 500;
    }
    li a:hover {
      text-decoration: underline;
    }
    li .status-icon {
      margin: 0 4px;
    }
  `;
}

let modalRoot: { portal: HTMLElement, shadow: ShadowRoot } | null = null;
let syncInterval: any = null;

function ensureModalRoot() {
  if (modalRoot) return modalRoot;

  const portal = document.createElement('div');
  portal.id = 'captures-modal-root';
  document.body.appendChild(portal);
  const shadow = portal.attachShadow({ mode: 'open' });
  
  const style = document.createElement('style');
  shadow.appendChild(style);

  const backdrop = document.createElement('div');
  backdrop.className = 'backdrop';
  shadow.appendChild(backdrop);
  
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.innerHTML = `
    <div class="modal-header">
      <h2>Auto-share Status</h2>
      <button class="close-button">&times;</button>
    </div>
    <div id="sync-active" class="sync-block hidden">
      <h3>Syncing Now</h3>
      <ul id="sync-active-list"></ul>
    </div>
    <div id="sync-recent" class="sync-block">
      <h3>Recent Activity</h3>
      <ul id="sync-recent-list"></ul>
    </div>
  `;
  shadow.appendChild(modal);

  const close = () => {
    backdrop.classList.remove('open');
    modal.classList.remove('open');
    clearInterval(syncInterval);
    syncInterval = null;
  };

  backdrop.addEventListener('click', close);
  shadow.querySelector('.close-button')?.addEventListener('click', close);

  modalRoot = { portal, shadow };
  return modalRoot;
}

function updateSyncLists(shadow: ShadowRoot, data: any) {
  const syncActive = shadow.querySelector('#sync-active');
  const syncActiveList = shadow.querySelector('#sync-active-list');
  const syncRecent = shadow.querySelector('#sync-recent');
  const syncRecentList = shadow.querySelector('#sync-recent-list');

  try {
    const active = Array.isArray(data?.active) ? data.active : [];
    const recent = Array.isArray(data?.recent) ? data.recent : [];

    syncActive?.classList.toggle('hidden', active.length === 0);
    syncRecent?.classList.toggle('hidden', recent.length === 0);

    if (syncActiveList) {
      syncActiveList.innerHTML = '';
      active.slice(0, 5).forEach((item: any) => {
        const li = document.createElement('li');
        const startedAgo = Math.max(0, Math.floor((Date.now() - (item.startedAt || Date.now())) / 1000));
        li.textContent = `${new URL(item.url).pathname} • ${startedAgo}s ago`;
        syncActiveList.appendChild(li);
      });
    }

    if (syncRecentList) {
      syncRecentList.innerHTML = '';
      if (recent.length === 0) {
        syncRecentList.innerHTML = '<li>No recent activity.</li>';
      } else {
        recent.slice(0, 5).forEach((item: any) => {
          const finishedAgo = Math.max(0, Math.floor((Date.now() - (item.finishedAt || Date.now())) / 1000));
          const status = item.success ? '<span class="status-icon">✓</span>' : '<span class="status-icon">×</span>';
          const li = document.createElement('li');
          if (item.conversationUrl) {
            li.innerHTML = `${status} <a href="${item.conversationUrl}" target="_blank" rel="noopener noreferrer">${new URL(item.url).pathname}</a> • ${finishedAgo}s ago`;
          } else {
            li.innerHTML = `${status} ${new URL(item.url).pathname} • ${finishedAgo}s ago`;
          }
          syncRecentList.appendChild(li);
        });
      }
    }
  } catch (e) {
    console.error('[Captures] Error rendering sync lists', e);
  }
}

async function refreshSyncStatus(shadow: ShadowRoot) {
  try {
    const browser = getBrowserInstance();
    if (!browser?.runtime) return;
    const res = await browser.runtime.sendMessage({ action: 'get-sync-status' });
    updateSyncLists(shadow, res || {});
  } catch {}
}

export function showStatusModal() {
  const { shadow } = ensureModalRoot();
  shadow.querySelector('style')!.textContent = generateModalCSS();

  const backdrop = shadow.querySelector('.backdrop');
  const modal = shadow.querySelector('.modal');
  backdrop?.classList.add('open');
  modal?.classList.add('open');
  
  void refreshSyncStatus(shadow);
  if (syncInterval) clearInterval(syncInterval);
  syncInterval = setInterval(() => { void refreshSyncStatus(shadow); }, 2000);
}
