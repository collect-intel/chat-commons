import { refreshStatus, scheduleStatusRefresh, resetStatusBackoffState } from '../src/state/status';

jest.mock('../src/net/api', () => ({
  getIngressStatus: jest.fn(async () => ({ success: true, found: true, savedOrders: [1,3] })),
}));

describe('status/backoff', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    resetStatusBackoffState();
  });
  afterEach(() => {});

  function mountChatGptTurns() {
    for (let i = 0; i < 4; i++) {
      const turn = document.createElement('div');
      turn.setAttribute('data-testid', `conversation-turn-${i}`);
      if (i % 2 === 1) turn.setAttribute('data-turn', 'assistant');
      document.body.appendChild(turn);
    }
  }

  it('refreshStatus renders saved/unsaved correctly', async () => {
    mountChatGptTurns();
    const rendered: Record<number,string> = {};
    await refreshStatus(
      '[data-testid^="conversation-turn-"]',
      (el) => (el as HTMLElement).getAttribute('data-turn') === 'assistant',
      (idx, status) => { rendered[idx] = status; },
      false,
    );
    expect(rendered[1]).toBe('saved');
    expect(rendered[3]).toBe('saved');
  });

  it('scheduleStatusRefresh triggers callback when not all saved', () => {
    mountChatGptTurns();
    const cb = jest.fn(async () => {});
    const immediate = (fn: ()=>void) => fn();
    scheduleStatusRefresh('[data-testid^="conversation-turn-"]', (el) => (el as HTMLElement).getAttribute('data-turn') === 'assistant', cb, 'test', true, immediate as any);
    expect(cb).toHaveBeenCalled();
  });
});


