import { chromium, Browser } from 'playwright';
import type { Turn } from '../types';

export async function scrape(url: string): Promise<Turn[]> {
  console.log(`[ChatGPT Provider] Scraping URL: ${url}`);
  let browser: Browser | null = null;
  try {
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
    });
    const page = await context.newPage();
    await page.goto(url, { waitUntil: 'networkidle' });

    const turns = await page.evaluate((): Turn[] => {
      // This is the Turn type from ../types.ts, redefined for the browser context
      type BrowserTurn = {
        role: 'user' | 'ai';
        content: string;
        meta?: {
          imgUrl?: string;
          rawHtml?: string;
        };
      };

      return Array.from(document.querySelectorAll('article')).map(article => {
        const authorContainer = article.children[0] as HTMLElement;
        const role = authorContainer?.innerText.toLowerCase().includes('chatgpt') ? 'ai' : 'user';

        const contentContainer = article.querySelector(
          'div[class*="message-bubble"], .markdown'
        ) as HTMLElement;
        const content = contentContainer?.innerHTML ?? '';

        const img = article.querySelector('img');
        const imgUrl = img?.src;

        const turn: BrowserTurn = { role, content };
        const meta: BrowserTurn['meta'] = {};

        if (imgUrl) {
          meta.imgUrl = imgUrl;
        }

        meta.rawHtml = article.innerHTML;

        if (meta.imgUrl || meta.rawHtml) {
          turn.meta = meta;
        }

        return turn;
      });
    });

    await context.close();
    console.log(`[ChatGPT Provider] Extracted ${turns.length} turns.`);
    return turns;
  } catch (error) {
    console.error(`[ChatGPT Provider] Error extracting turns from ${url}:`, error);
    // In case of an error, return an empty array or re-throw
    return [];
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}


