import type { CheerioAPI } from 'cheerio';
import * as cheerio from 'cheerio';
import { Prisma } from '@prisma/client';
import { sanitizeHtmlContent } from '../sanitize-html-content';

export type ParsedMessage = {
  role: 'user' | 'ai';
  content: string;
  order: number;
  meta: Prisma.JsonValue;
}

export type ParsedConversation = ParsedMessage[];

export function chatgptParser($: CheerioAPI): ParsedConversation {
  console.log('Using ChatGPT parser...');
  
  const messages: ParsedConversation = [];
  
  $('[data-testid^="conversation-turn-"]').each((index, turnElement) => {
    const turn = $(turnElement);

    // First, try to find the role from a child element
    const authorContainer = turn.find('[data-message-author-role]');
    let role = authorContainer.attr('data-message-author-role');

    // If not found, check the turn container itself (for AI image messages)
    if (!role) {
      role = turn.attr('data-turn');
    }

    if (!role) {
      return; // Skip this turn if no role can be determined
    }
    
    // Find the content container within the turn
    let contentContainer = turn.find('div.markdown');
    if (contentContainer.length === 0) {
      contentContainer = turn.find('div.whitespace-pre-wrap');
    }

    // Find an image within the turn and extract model slug
    const meta: Prisma.JsonObject = {};
    const modelSlug = authorContainer.attr('data-message-model-slug');
    if (modelSlug) {
      meta.modelSlug = modelSlug;
    }
    
    let img = turn.find('div[id^="image-"] img');
    if (img.length === 0) {
      img = turn.find('img');
    }
    
    if (img.length > 0) {
      const imageUrl = img.attr('src');
      if (imageUrl) {
        meta.imageUrl = imageUrl;
      }
    }

    // A message is valid if it has content or an image.
    if (contentContainer.length > 0 || img.length > 0) {
      const rawContent = contentContainer.html() || '';
      // Sanitize HTML: remove classes, styles, data-* attributes, and dangerous content
      const content = sanitizeHtmlContent(rawContent);

      messages.push({
        role: role === 'assistant' ? 'ai' : 'user',
        content,
        order: messages.length, // Use array length to ensure correct order
        meta,
      });
    }
  });

  return messages;
}
