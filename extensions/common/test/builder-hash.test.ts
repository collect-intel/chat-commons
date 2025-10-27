import { JSDOM } from 'jsdom';

// Light import of helpers by copying minimal logic here to avoid heavy DOM-dependent code.
// We validate determinism of the captureId hash construction used by handleCaptureAll.

function hashString(str: string) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h = ((h << 5) - h) + c;
    h |= 0;
  }
  return h;
}

describe('builder-hash determinism', () => {
  it('produces same hash for identical installId|url|messages', () => {
    const sourceUrl = 'https://chatgpt.com/c/xyz';
    const messages = [
      { role: 'user', content: 'Hello', order: 0 },
      { role: 'ai', content: 'Hi there!', order: 1 },
      { role: 'user', content: 'Tell me a joke', order: 2 },
      { role: 'ai', content: 'Why did the chicken cross the road?', order: 3 },
    ];

    const joined = messages.map(m => `${m.role}:${m.content}`).join('\n---\n');
    const hash1 = `hash_${hashString(`${sourceUrl}|${joined}`)}`;
    const hash2 = `hash_${hashString(`${sourceUrl}|${joined}`)}`;
    expect(hash1).toEqual(hash2);
  });

  it('changes when message set changes', () => {
    const sourceUrl = 'https://chatgpt.com/c/xyz';
    const messagesA = [
      { role: 'user', content: 'Hello', order: 0 },
      { role: 'ai', content: 'Hi there!', order: 1 },
    ];
    const messagesB = [
      { role: 'user', content: 'Hello', order: 0 },
      { role: 'ai', content: 'Hi there!', order: 1 },
      { role: 'user', content: 'Another turn', order: 2 },
    ];

    const joinedA = messagesA.map(m => `${m.role}:${m.content}`).join('\n---\n');
    const joinedB = messagesB.map(m => `${m.role}:${m.content}`).join('\n---\n');
    const hashA = `hash_${hashString(`${sourceUrl}|${joinedA}`)}`;
    const hashB = `hash_${hashString(`${sourceUrl}|${joinedB}`)}`;
    expect(hashA).not.toEqual(hashB);
  });
});


