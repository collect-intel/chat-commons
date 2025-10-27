import { fetchWithTimeout } from '../src/net/api';

describe('fetchWithTimeout', () => {
  beforeEach(() => {
    // fetch is mocked in jest.setup.ext.ts to reject on abort
  });
  afterEach(() => {});

  it('aborts after timeout', async () => {
    await expect(fetchWithTimeout('http://example.com', {}, 5)).rejects.toBeTruthy();
  });
});


