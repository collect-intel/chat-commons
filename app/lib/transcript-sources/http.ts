import { writeFileSync } from 'fs';
export async function fetchHtmlWithRetry(url: string, { timeoutMs = 15000, headers = {} } = {}): Promise<string> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  const userAgent = 'Captures/1.0 (+https://example.com)';

  const attempt = async (): Promise<Response> => {
    return await fetch(url, {
      headers: {
        'User-Agent': userAgent,
        'Accept-Language': 'en-US,en;q=0.8',
        ...headers,
      },
      redirect: 'follow',
      signal: controller.signal,
      cache: 'no-store',
    });
  };

  try {
    let resp = await attempt();
    if (!resp.ok && resp.status >= 500) {
      // one retry on 5xx
      resp = await attempt();
    }
    if (!resp.ok) {
      throw new Error(`Failed to fetch (${resp.status})`);
    }
    return await resp.text();
  } finally {
    clearTimeout(id);
  }
}

function buildScraperApiUrl(
  url: string,
  params?: { render?: boolean; waitForSelector?: string; ultraPremium?: boolean },
): string {
  const apiKey = process.env.SCRAPER_API_KEY || '';
  const base = 'https://api.scraperapi.com/';
  const u = new URL(base);
  u.searchParams.set('api_key', apiKey);
  u.searchParams.set('url', url);
  if (params?.render) u.searchParams.set('render', 'true');
  if (params?.waitForSelector) u.searchParams.set('wait_for_selector', params.waitForSelector);
  if (params?.ultraPremium) u.searchParams.set('ultra_premium', 'true');
  return u.toString();
}

export async function fetchHtmlScraper(
  url: string,
  {
    timeoutMs = 20000,
    render,
    waitForSelector,
  }: { timeoutMs?: number; render?: boolean; waitForSelector?: string } = {},
): Promise<string> {
  let html = '';
  const apiKey = process.env.SCRAPER_API_KEY;

  if (apiKey) {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeoutMs);
    try {
      // First attempt
      let endpoint = buildScraperApiUrl(url, { render, waitForSelector });
      let resp = await fetch(endpoint, {
        redirect: 'follow',
        signal: controller.signal,
      });

      if (resp.ok) {
        html = await resp.text();
      } else {
        const respText = await resp.text();
        const failureHint = 'Protected domains may require adding premium=true OR ultra_premium=true';
        if (respText.includes(failureHint)) {
          console.warn('Scraper failed, retrying with ultra_premium...');
          // Second attempt with ultra_premium
          endpoint = buildScraperApiUrl(url, { render, waitForSelector, ultraPremium: true });
          resp = await fetch(endpoint, {
            redirect: 'follow',
            signal: controller.signal,
          });
          if (resp.ok) {
            html = await resp.text();
          }
        }
      }
    } catch {
      // ignore, will fallback
    } finally {
      clearTimeout(id);
    }
  }

  // Fallback if scraper failed or wasn't used
  if (!html) {
    html = await fetchHtmlWithRetry(url, { timeoutMs });
  }

  const debugFile = process.env.SCRAPER_DEBUG_RAW_OUT;
  if (debugFile) {
    try {
      writeFileSync(debugFile, html, 'utf8');
    } catch (e: any) {
      console.warn(`Could not write debug file to ${debugFile}: ${e.message}`);
    }
  }

  return html;
}

export async function fetchHtmlPreferScraper(
  url: string,
  { timeoutMs = 20000 }: { timeoutMs?: number } = {},
): Promise<string> {
  const apiKey = process.env.SCRAPER_API_KEY;
  if (!apiKey) {
    return fetchHtmlWithRetry(url, { timeoutMs });
  }
  // Default prefer render with a minimal wait for SSR/streamed content to appear.
  return fetchHtmlScraper(url, { timeoutMs, render: true });
}


