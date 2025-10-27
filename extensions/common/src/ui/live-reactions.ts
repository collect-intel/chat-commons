function generateLiveReactionsCSS(): string {
  return `
    .db-live-reactions {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 12px;
      color: #666;
      background-color: #f0f0f0;
      padding: 2px 6px;
      border-radius: 10px;
      margin-left: 8px;
      font-family: sans-serif;
      transition: all 0.3s ease;
    }
    .db-live-reactions svg {
      width: 14px;
      height: 14px;
      fill: #e11d48; /* rose-600 */
    }
    .db-live-reactions.animate-pop {
        animation: pop-in 0.5s cubic-bezier(0.68, -0.55, 0.27, 1.55);
    }
    @keyframes pop-in {
        0% { transform: scale(0.5); opacity: 0; }
        100% { transform: scale(1); opacity: 1; }
    }
  `;
}

function createShadowRoot(container: HTMLElement): ShadowRoot {
    if (container.shadowRoot) return container.shadowRoot;
    const shadowRoot = container.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = generateLiveReactionsCSS();
    shadowRoot.appendChild(style);
    return shadowRoot;
}

export function renderLiveReactions(
  container: HTMLElement,
  counts: Record<string, number>
) {
  const total = Object.values(counts || {}).reduce((a, b) => a + (b || 0), 0);
  if (!total) {
    if (container.shadowRoot) {
      container.shadowRoot.innerHTML = '';
    }
    return;
  }

  const shadowRoot = createShadowRoot(container);

  let reactionsEl = shadowRoot.querySelector('.db-live-reactions') as HTMLElement | null;

  if (!reactionsEl) {
    reactionsEl = document.createElement('div');
    reactionsEl.className = 'db-live-reactions';
    shadowRoot.appendChild(reactionsEl);
  }

  const oldHeartCount = parseInt(reactionsEl.getAttribute('data-heart-count') || '0', 10);
  const heartCount = counts['heart'] || 0;

  const parts: string[] = [];
  if (heartCount > 0) {
    parts.push(`
      <span class="db-reaction db-heart" style="display:inline-flex;align-items:center;gap:4px;">
        ${HEART_SVG}
        <span>${heartCount}</span>
      </span>
    `);
  }
  const issueCount = counts['issue'] || 0;
  if (issueCount > 0) {
    parts.push(`
      <span class="db-reaction db-issue" style="display:inline-flex;align-items:center;gap:4px;">
        ${ISSUE_SVG}
        <span>${issueCount}</span>
      </span>
    `);
  }

  reactionsEl.innerHTML = parts.join('');

  if (heartCount > oldHeartCount) {
    reactionsEl.classList.add('animate-pop');
    reactionsEl.addEventListener('animationend', () => {
      reactionsEl?.classList.remove('animate-pop');
    }, { once: true });
  }

  reactionsEl.setAttribute('data-heart-count', String(heartCount));
}

const HEART_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="14" height="14">
  <path d="M12 21s-6.716-4.35-9.333-7C.5 11.667 1.333 7.333 5 6c2.333-.833 4 1 5 2 1-1 2.667-2.833 5-2 3.667 1.333 4.5 5.667 2.333 8-2.617 2.65-9.333 7-9.333 7z"/>
</svg>`;

const ISSUE_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="14" height="14">
  <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/>
</svg>`;
