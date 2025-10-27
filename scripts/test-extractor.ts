#!/usr/bin/env tsx
import { Command } from 'commander';
import { promises as fs } from 'fs';
import path from 'path';
import { parseHtml } from '@/app/lib/html-parsers/index';
// import { extractFromNextData } from '@/app/lib/transcript-sources/providers/chatgpt';

async function actionTestExtractor(options: { file: string }) {
  console.log(`Testing extractor on file: ${options.file}`);
  try {
    const filePath = path.resolve(options.file);
    const htmlContent = await fs.readFile(filePath, 'utf-8');
    const messages = parseHtml(htmlContent, 'https://claude.ai');

    if (messages && messages.length > 0) {
      console.log(`Successfully extracted ${messages.length} messages:`);
      console.log(JSON.stringify(messages, null, 2));
    } else {
      console.log('No messages were extracted.');
    }
  } catch (error: any) {
    console.error('An error occurred during extraction:', error.message);
    if (error.stack) {
      console.error(error.stack);
    }
    process.exit(1);
  }
}

const testChatgptExtractorCommand = new Command('test-chatgpt-extractor')
  .description('Tests the ChatGPT Next.js data extractor on a local HTML file.')
  .option('-f, --file <path>', 'Path to the HTML file to test.', '__debug_out.html')
  .action(actionTestExtractor);

testChatgptExtractorCommand.parseAsync(process.argv).catch(err => {
  console.error('CLI Error:', err);
  process.exit(1);
});
