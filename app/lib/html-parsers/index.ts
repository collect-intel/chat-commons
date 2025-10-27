// TODO: pnpm install cheerio @types/cheerio
import * as cheerio from 'cheerio';
import { chatgptParser, ParsedConversation } from './chatgpt-parser';
import { claudeParser } from './claude-parser';

const providers = [
  {
    hostname: 'chatgpt.com',
    parser: chatgptParser,
  },
  {
    hostname: 'claude.ai',
    parser: claudeParser,
  },
];

export function parseHtml(html: string, sourceUrl: string): ParsedConversation | null {
  const url = new URL(sourceUrl);
  const provider = providers.find((p) => url.hostname.includes(p.hostname));

  if (!provider) {
    console.warn(`No parser found for hostname: ${url.hostname}`);
    return null;
  }

  try {
    const $ = cheerio.load(html);
    return provider.parser($);
  } catch (error) {
    console.error(`Error parsing HTML for ${sourceUrl}:`, error);
    return null;
  }
}
