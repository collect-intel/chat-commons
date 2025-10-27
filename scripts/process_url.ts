#!/usr/bin/env tsx
import { extractFromUrl } from '@/app/lib/transcript-sources';
import { Turn } from '@/app/lib/transcript-sources/types';
import { promises as fs } from 'fs';

function parseArgs(argv: string[]) {
  const args = argv.slice(2);
  const flags = new Set(args.filter(a => a.startsWith('-')));
  const url = args.find(a => !a.startsWith('-'));
  // Find value for --debug-raw-out
  let debugRawOut: string | undefined;
  const idx = args.findIndex(a => a === '--debug-raw-out' || a === '-D');
  if (idx >= 0 && args[idx + 1] && !args[idx + 1].startsWith('-')) {
    debugRawOut = args[idx + 1];
  }
  return {
    url,
    justLog: flags.has('--log') || flags.has('--messages-only') || flags.has('-l'),
    debugRawOut,
  };
}

async function main() {
  const { url, justLog, debugRawOut } = parseArgs(process.argv);
  if (!url) {
    console.error('Usage: pnpm process_url <url> [--log] [--debug-raw-out <file>]');
    process.exit(1);
  }
  try {
    if (debugRawOut) {
      process.env.SCRAPER_DEBUG_RAW_OUT = debugRawOut;
    }
    const turns: Turn[] = await extractFromUrl(url);
    if (!turns || turns.length === 0) {
      console.error("Failed to extract from URL.");
      process.exit(1);
    }
    const rawTranscript = turns.map(m => `${m.role}: ${m.content}`).join('\n\n---\n\n');

    if (justLog) {
      for (const m of turns) {
        const who = m.role === 'ai' ? 'AI' : 'User';
        console.log(`${who}:`);
        console.log(m.content);
        console.log('');
      }
      if (debugRawOut) {
        await fs.writeFile(debugRawOut, rawTranscript, 'utf-8');
        console.error(`(wrote reconstructed raw transcript to ${debugRawOut})`);
      }
      return;
    }

    console.log('=== Messages (normalized) ===');
    for (const [i, m] of turns.entries()) {
      console.log(`[${i}] ${m.role.toUpperCase()}:`);
      console.log(m.content);
      console.log('');
    }
    console.log(`=== Raw transcript length: ${rawTranscript.length} chars`);
  } catch (err: any) {
    console.error('Error:', err?.message || err);
    process.exit(2);
  }
}

main();


