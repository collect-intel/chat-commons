import { readFileSync } from 'fs';
import { resolve } from 'path';
import { parseHtml } from '../app/lib/html-parsers';

function testParser() {
  const filePath = resolve(process.cwd(), 'examples/chatgpt.html');
  console.log(`Reading file from: ${filePath}`);

  try {
    const html = readFileSync(filePath, 'utf-8');
    const sourceUrl = 'https://chatgpt.com/c/some-conversation-id';
    
    console.log('--- Running ChatGPT Parser ---');
    const messages = parseHtml(html, sourceUrl);

    if (messages && messages.length > 0) {
      console.log(`Successfully parsed ${messages.length} messages.`);
      messages.forEach((msg, index) => {
        console.log(`[${index}] ${msg.role}: ${msg.content.substring(0, 100)}...`);
        if (msg.meta) {
          const meta = msg.meta as { imageUrl?: string };
          if (meta.imageUrl) {
            console.log(`  🖼️ Image Found: ${meta.imageUrl}`);
          }
        }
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
