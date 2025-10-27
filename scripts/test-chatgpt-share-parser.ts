import { readFileSync } from 'fs';
import { resolve } from 'path';
import { parseHtml } from '../app/lib/html-parsers';

function testParser() {
  const filePath = resolve(process.cwd(), 'examples/chatgpt_share.html');
  console.log(`Reading file from: ${filePath}`);

  try {
    const html = readFileSync(filePath, 'utf-8');
    const sourceUrl = 'https://chatgpt.com/share/some-conversation-id';
    
    console.log('--- Running ChatGPT Share Link Parser Test ---');
    const messages = parseHtml(html, sourceUrl);

    if (messages && messages.length > 0) {
      console.log(`Successfully parsed ${messages.length} messages.`);
      messages.forEach((msg, index) => {
        console.log(`\n--- Message ${index + 1} (Role: ${msg.role}) ---`);
        const contentCapture = msg.content.substring(0, 250).replace(/\n/g, ' ');
        console.log(`${contentCapture}...`);
      });
      console.log('\n✅ Parser test completed successfully.');
    } else {
      console.error('❌ Parser returned no messages.');
    }
  } catch (error) {
    console.error('❌ An error occurred during the test:', error);
  }
}

testParser();
