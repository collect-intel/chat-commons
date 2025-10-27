import * as cheerio from 'cheerio';
import type { Turn } from '../types';
import fs from 'fs/promises';
import path from 'path';

async function fetchHtmlWithProxy(url: string): Promise<string> {
  console.log('[Claude Provider] Fetching HTML with proxy...');
  const apiKey = process.env.SCRAPINGBEE_API_KEY;
  if (!apiKey) {
    throw new Error('SCRAPINGBEE_API_KEY is not defined in environment variables.');
  }

  const selector = 'div[data-testid="user-message"], div[class*="font-claude-response"]';
  const params = new URLSearchParams({
    api_key: apiKey,
    url: url,
    stealth_proxy: 'true',
    country_code: 'us',
    wait_for: selector,
  });

  const scrapingBeeUrl = `https://app.scrapingbee.com/api/v1?${params.toString()}`;
  console.log(`[Claude Provider] Requesting ScrapingBee URL: ${scrapingBeeUrl.replace(apiKey, 'REDACTED')}`);

  const response = await fetch(scrapingBeeUrl);
  console.log(`[Claude Provider] ScrapingBee response status: ${response.status}`);


  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to fetch from ScrapingBee: ${response.status} ${response.statusText} - ${errorText}`);
  }

  const html = await response.text();
  const debugPath = path.join(process.cwd(), 'claude_debug_output.html');
  await fs.writeFile(debugPath, html);
  console.log(`[Claude Provider] Debug HTML written to ${debugPath}`);
  return html;
}

function extractTurns(html: string): Turn[] {
  console.log('[Claude Provider] Extracting turns from HTML...');
  const $ = cheerio.load(html);
  const turns: Turn[] = [];

  const messageContainers = $('div[data-testid="user-message"], div[class*="font-claude-response"]');
  console.log(`[Claude Provider] Found ${messageContainers.length} message containers.`);


  messageContainers.each((_, element) => {
    const el = $(element);
    const isUser = el.attr('data-testid') === 'user-message';

    const turn: Turn = {
      role: isUser ? 'user' : 'ai',
      content: el.html() || '',
      meta: {
        rawHtml: el.html() || '',
      },
    };

    turns.push(turn);
  });

  console.log(`[Claude Provider] Extracted ${turns.length} turns.`);
  return turns;
}

export async function scrape(url: string): Promise<Turn[]> {
  console.log(`[Claude Provider] Scraping URL: ${url}`);
  try {
    const html = await fetchHtmlWithProxy(url);
    const turns = extractTurns(html);
    return turns;
  } catch (error) {
    console.error(`Error scraping Claude URL ${url}:`, error);
    return [];
  }
}
