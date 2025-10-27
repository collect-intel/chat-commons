import { siteConfigs } from '../src/config/selectors';
import { getAiIndices } from '../src/state/status';

describe('selectors', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('detects AI turns on ChatGPT', () => {
    const cfg = siteConfigs.chatGPT;
    // Build 4 turns: user, ai, user, ai
    for (let i = 0; i < 4; i++) {
      const turn = document.createElement('div');
      turn.setAttribute('data-testid', `conversation-turn-${i}`);
      if (i % 2 === 1) turn.setAttribute('data-turn', 'assistant');
      document.body.appendChild(turn);
    }
    const ai = getAiIndices(cfg.turnContainerSelector, cfg.turn.isAITurn);
    expect(ai).toEqual([1,3]);
  });

  it('detects AI/user turns on Claude', () => {
    const cfg = siteConfigs.claude;
    // user
    const u1 = document.createElement('div'); u1.setAttribute('data-testid', 'user-message'); document.body.appendChild(u1);
    // ai
    const a1 = document.createElement('div'); a1.className = 'font-claude-response'; document.body.appendChild(a1);
    // user
    const u2 = document.createElement('div'); u2.setAttribute('data-testid', 'user-message'); document.body.appendChild(u2);
    // ai
    const a2 = document.createElement('div'); a2.className = 'font-claude-response'; document.body.appendChild(a2);

    const ai = getAiIndices(cfg.turnContainerSelector, cfg.turn.isAITurn);
    expect(ai).toEqual([1,3]);
  });
});


