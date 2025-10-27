import { scrape as scrapeChatGPT } from './providers/chatgpt';
import { scrape as scrapeClaude } from './providers/claude';
import type { Turn } from './types';

export async function extractFromUrl(url: string): Promise<Turn[]> {
  console.log(`[Dispatcher] Received URL: ${url}`);
  try {
    const urlObj = new URL(url);

    if (urlObj.hostname.includes('chatgpt.com') || urlObj.hostname.includes('openai.com')) {
      console.log('[Dispatcher] Routing to ChatGPT provider.');
      return await scrapeChatGPT(url);
    } else if (urlObj.hostname.includes('claude.ai')) {
      console.log('[Dispatcher] Routing to Claude provider.');
      return await scrapeClaude(url);
    } else {
      console.warn(`[Dispatcher] No provider found for URL: ${url}`);
      return [];
    }
  } catch (error) {
    console.error(`[Dispatcher] Error processing URL ${url}:`, error);
    return [];
  }
}


