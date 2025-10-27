import type { CheerioAPI } from 'cheerio';
import { ParsedConversation, ParsedMessage } from './chatgpt-parser';
import { Prisma } from '@prisma/client';
import { sanitizeHtmlContent } from '../sanitize-html-content';

export function claudeParser($: CheerioAPI): ParsedConversation {
  console.log('Using Claude parser...');
  
  const messages: ParsedConversation = [];
  
  // Claude doesn't seem to have a single "turn" container.
  // We find all message containers and determine their role.
  $('div[class*="font-claude-response"], div[class*="font-user-message"]').each((index, element) => {
    const el = $(element);
    const isUser = el.attr('class')?.includes('font-user-message');
    let rawContent = '';

    // Content is typically in paragraph tags within the message container.
    el.find('p').each((i, p) => {
      rawContent += $(p).html() + '\n';
    });
    rawContent = rawContent.trim();

    if (rawContent) {
      // Sanitize HTML: remove classes, styles, data-* attributes, and dangerous content
      const content = sanitizeHtmlContent(rawContent);

      messages.push({
        role: isUser ? 'user' : 'ai',
        content: content,
        order: messages.length,
        meta: {},
      });
    }
  });

  return messages;
}
