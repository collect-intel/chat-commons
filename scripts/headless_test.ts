#!/usr/bin/env tsx
import { chromium, Browser } from 'playwright';

type Turn = {
  role: 'user' | 'ai';
  content: string;
};

async function runCase(browser: Browser, label: string, url: string, expected: number): Promise<boolean> {
  const context = await browser.newContext({
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
  });
  const page = await context.newPage();

  try {
    await page.goto(url, { waitUntil: 'networkidle' });

    const turns = await page.evaluate((): Turn[] => {
      return Array.from(document.querySelectorAll('article')).map(article => {
        const authorContainer = article.children[0] as HTMLElement;
        const role = authorContainer?.innerText.toLowerCase().includes('chatgpt') ? 'ai' : 'user';

        const contentContainer = article.querySelector(
          'div[class*="message-bubble"], .markdown'
        ) as HTMLElement;
        const content = contentContainer?.innerHTML ?? '';

        return { role, content };
      });
    });

    await page.close();
    await context.close();

    const ok = turns.length === expected;
    console.log(`${ok ? '✅' : '❌'} ${label}: ${turns.length} === ${expected}`);

    if (!ok) {
      console.log(`\n--- Debug ${label} (showing extracted turns) ---`);
      turns.forEach((turn, idx) => {
        const preview = (turn.content || '').replace(/<[^>]*>/g, ' ').slice(0, 100);
        console.log(`#${idx + 1} [${turn.role}]: ${preview}...`);
      });
    }
    return ok;
  } catch (error) {
    console.error(`Error processing ${label} (${url}):`, error);
    await page.close();
    await context.close();
    return false;
  }
}

async function main() {
  const testCases = [
    { label: '4-turn chat', url: 'https://chatgpt.com/share/68c40fbc-4058-8000-bc86-9b7772a9b577', expected: 4 },
    { label: '24-turn chat', url: 'https://chatgpt.com/share/68c456f4-e0dc-8009-a54f-0c825404f67e', expected: 24 },
    { label: '2-turn chat', url: 'https://chatgpt.com/share/68c43e02-0ec4-8009-bd89-f64e9ef4e8e0', expected: 2 },
    { label: '2-turn chat (b)', url: 'https://chatgpt.com/share/68c29918-1f3c-8007-a709-e79c62ea4d64', expected: 2 },
    { label: '2-turn chat (c)', url: 'https://chatgpt.com/share/68c32378-da28-800f-a683-18f7a19e86bb', expected: 2 },
    { label: '16-turn chat', url: 'https://chatgpt.com/share/68c0b0fc-5d3c-800a-9f18-64b959107884', expected: 16 },
  ];

  console.log('Running headless extractor tests...');
  const browser = await chromium.launch({ headless: true });

  let failedCount = 0;
  for (const testCase of testCases) {
    if (!(await runCase(browser, testCase.label, testCase.url, testCase.expected))) {
      failedCount++;
    }
  }

  await browser.close();

  if (failedCount > 0) {
    console.log(`\n${failedCount} test(s) failed.`);
    process.exitCode = 1;
  } else {
    console.log('\nAll tests passed! ✅');
  }
}

main();
