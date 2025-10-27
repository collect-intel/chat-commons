import { renderLiveReactions } from '../src/ui/live-reactions';

describe('renderLiveReactions', () => {
  let host: HTMLElement;

  beforeEach(() => {
    document.body.innerHTML = '';
    host = document.createElement('div');
    document.body.appendChild(host);
  });

  test('renders nothing when all counts are zero', () => {
    renderLiveReactions(host, { heart: 0, issue: 0 });
    expect(host.shadowRoot?.innerHTML || '').toBe('');
  });

  test('renders heart with correct count', () => {
    renderLiveReactions(host, { heart: 3 });
    const html = host.shadowRoot?.innerHTML || '';
    expect(html).toContain('db-live-reactions');
    expect(html).toContain('db-heart');
    expect(html).toContain('>3<');
  });

  test('renders heart and issue when both > 0', () => {
    renderLiveReactions(host, { heart: 2, issue: 1 });
    const html = host.shadowRoot?.innerHTML || '';
    expect(html).toContain('db-heart');
    expect(html).toContain('>2<');
    expect(html).toContain('db-issue');
    expect(html).toContain('>1<');
  });

  test('updates count and keeps previous types intact', () => {
    renderLiveReactions(host, { heart: 1, issue: 1 });
    renderLiveReactions(host, { heart: 4, issue: 1 });
    const html = host.shadowRoot?.innerHTML || '';
    expect(html).toContain('db-heart');
    expect(html).toContain('>4<');
    expect(html).toContain('db-issue');
    expect(html).toContain('>1<');
  });
});


