export const BRAND = {
  PINK: '#e72278',
  PINK_DARK: '#c21b65',
  PINK_LIGHT: '#fbe7f1',
  // Extended brand palette inspired by the geometric brand image
  BLUE: '#4A90E2',
  ORANGE: '#F5A623',
  GREEN: '#7ED321',
  PURPLE: '#9013FE',
  YELLOW: '#F8E71C',
  TEAL: '#50E3C2',
  // Gradients for funky effects
  GRADIENT_PRIMARY: 'linear-gradient(135deg, #e72278, #9013FE)',
  GRADIENT_SUCCESS: 'linear-gradient(135deg, #7ED321, #50E3C2)',
  GRADIENT_WARNING: 'linear-gradient(135deg, #F5A623, #F8E71C)',
  GRADIENT_ERROR: 'linear-gradient(135deg, #FF6B6B, #e72278)',
};

export const siteConfigs = {
  chatGPT: {
    header: { targetSelector: '#conversation-header-actions' },
    turn: {
      targetSelector: '[data-testid="copy-turn-action-button"]',
      isAITurn: (el: Element) => (el as HTMLElement).getAttribute('data-turn') === 'assistant',
      getTurnId: (el: Element) => (el as HTMLElement).getAttribute('data-turn-id'),
    },
    turnContainerSelector: '[data-testid^="conversation-turn-"]',
  },
  claude: {
    header: { targetSelector: 'header .right-3 > div' },
    turn: {
      targetSelector: '.text-text-300.flex.items-stretch.justify-between',
      isAITurn: (el: Element) =>
        (el as HTMLElement).matches('div[class*="font-claude-response"]') ||
        !!(el as HTMLElement).querySelector('.font-claude-response'),
      getTurnId: (el: Element): string | null => {
        // 1) Try stable data-* attributes first
        try {
          const direct = (el as HTMLElement).getAttribute('data-message-id')
            || (el as HTMLElement).getAttribute('data-uuid')
            || (el as HTMLElement).getAttribute('data-id');
          if (direct && direct.length > 10) return direct;
          const attrNode = (el as HTMLElement).querySelector('[data-message-id], [data-uuid], [data-id]') as HTMLElement | null;
          const attrVal = attrNode?.getAttribute('data-message-id') || attrNode?.getAttribute('data-uuid') || attrNode?.getAttribute('data-id');
          if (attrVal && attrVal.length > 10) return attrVal;
        } catch {}

        const reactKey = Object.keys(el).find(key => key.startsWith('__reactFiber$'));
        if (!reactKey) return null;

        let fiber = (el as any)[reactKey];

        // Traverse up the component tree. Based on inspection, the relevant props
        // are consistently found 2-3 levels up from the turn container.
        for (let i = 0; i < 5; i++) {
          if (fiber) {
            const props = fiber.memoizedProps;
            const uuid = findUuidInObject(props);
            if (uuid) return uuid;
            fiber = fiber.return;
          } else {
            break;
          }
        }
        return null;
      },
    },
    turnContainerSelector: 'div[data-testid="user-message"], div[class*="font-claude-response"]',
  },
  gemini: {
    header: { targetSelector: '[data-test-id="chat-history-container"]' },
    turn: {
      targetSelector: 'message-actions .buttons-container-v2',
      isAITurn: (el: Element) => (el as HTMLElement).matches('model-response'),
      getTurnId: (el: Element): string | null => {
        try {
          const root = (el as HTMLElement).matches('model-response') ? el : (el as HTMLElement).querySelector('model-response');
          const msg = root?.querySelector('message-content[id^="message-content-id-"]') as HTMLElement | null;
          const id = msg?.getAttribute('id');
          if (id && id.startsWith('message-content-id-')) return id.slice('message-content-id-'.length);
          const tts = root?.querySelector('[data-test-draft-id]') as HTMLElement | null;
          const draftId = tts?.getAttribute('data-test-draft-id');
          if (draftId) return draftId;
          const cc = (el as HTMLElement).closest('.conversation-container') as HTMLElement | null;
          const ccId = cc?.getAttribute('id');
          if (ccId) return `r_${ccId}`;
          return null;
        } catch {
          return null;
        }
      },
    },
    turnContainerSelector: '[data-test-id="chat-history-container"] user-query, [data-test-id="chat-history-container"] model-response',
  },
} as const;

/**
 * Performs a non-recursive, depth-limited search for a 'uuid' property.
 * This is safer than a recursive search for potentially circular objects.
 */
function findUuidInObject(obj: any, maxDepth = 5): string | null {
  if (!obj || typeof obj !== 'object') return null;

  const queue: Array<{ node: any; depth: number }> = [{ node: obj, depth: 0 }];
  const visited = new Set();

  while (queue.length > 0) {
    const { node, depth } = queue.shift()!;

    if (!node || typeof node !== 'object' || depth > maxDepth || visited.has(node)) {
      continue;
    }
    visited.add(node);

    if (Object.prototype.hasOwnProperty.call(node, 'uuid') && typeof node.uuid === 'string' && node.uuid.length > 30) {
      return node.uuid;
    }

    for (const key in node) {
      if (Object.prototype.hasOwnProperty.call(node, key)) {
        queue.push({ node: node[key], depth: depth + 1 });
      }
    }
  }

  return null;
}

export type SiteConfig = typeof siteConfigs[keyof typeof siteConfigs];

export function getCurrentSiteConfig(): SiteConfig | null {
  const host = window.location.hostname;
  if (host.includes('chatgpt.com')) return siteConfigs.chatGPT;
  if (host.includes('claude.ai')) return siteConfigs.claude;
  if (host.includes('gemini.google.com') || host.includes('bard.google.com')) return siteConfigs.gemini;
  return null;
}

export function getCanonicalUrl(href: string): string | null {
  try {
    const u = new URL(href);
    return `${u.protocol}//${u.hostname}${u.pathname}`;
  } catch {
    return null;
  }
}


