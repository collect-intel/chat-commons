// Minimal browser shim for extension tests
// @ts-ignore
global.browser = {
  runtime: { sendMessage: jest.fn(() => Promise.resolve({ success: false })) },
  storage: { local: { get: jest.fn(() => Promise.resolve({})), set: jest.fn(() => Promise.resolve()), onChanged: { addListener: jest.fn() } } },
};

// Deterministic fetch mock: rejects when AbortController aborts the signal
// @ts-ignore
global.fetch = jest.fn((url: string, init: any = {}) => {
  return new Promise((resolve, reject) => {
    const signal = init?.signal;
    if (signal && typeof signal.addEventListener === 'function') {
      signal.addEventListener('abort', () => reject(new Error('aborted')));
    }
    // Intentionally never resolve; tests drive abortion via timers
  });
});

// Minimal AbortController polyfill for tests
if (!(global as any).AbortController) {
  class AC {
    signal: any;
    private _listeners: Array<() => void> = [];
    constructor() {
      this.signal = {
        aborted: false,
        addEventListener: (_: string, cb: () => void) => this._listeners.push(cb),
      };
    }
    abort() {
      this.signal.aborted = true;
      this._listeners.forEach((cb) => cb());
    }
  }
  // @ts-ignore
  global.AbortController = AC as any;
}


