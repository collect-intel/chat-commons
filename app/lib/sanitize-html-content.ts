import sanitizeHtml from 'sanitize-html';

/**
 * Sanitizes HTML content from AI chat platforms.
 *
 * Removes:
 * - All class names, style attributes, and data-* attributes
 * - Dangerous tags (script, iframe, object, embed, etc.)
 * - Event handlers and javascript: URLs
 *
 * Preserves:
 * - Safe structural tags (p, h1-h6, ul, ol, li, div, etc.)
 * - Images with src and alt
 * - Links with href
 * - Basic formatting (strong, em, code, pre, etc.)
 */
export function sanitizeHtmlContent(dirtyHtml: string): string {
  return sanitizeHtml(dirtyHtml, {
    allowedTags: [
      // Structure
      'p', 'div', 'span', 'br',
      // Headings
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      // Lists
      'ul', 'ol', 'li',
      // Formatting
      'strong', 'b', 'em', 'i', 'u', 's', 'del', 'ins',
      // Code
      'code', 'pre',
      // Quotes
      'blockquote',
      // Tables
      'table', 'thead', 'tbody', 'tr', 'th', 'td',
      // Media
      'img',
      // Links
      'a',
      // Buttons (from ChatGPT grid layouts, but we'll remove event handlers)
      'button',
    ],
    allowedAttributes: {
      // Images: only src and alt
      'img': ['src', 'alt'],
      // Links: only href and target (for external links)
      'a': ['href', 'target', 'rel'],
    },
    // Remove all class names
    allowedClasses: {},
    // Remove all styles
    allowedStyles: {},
    // Disallow data attributes
    allowedSchemes: ['http', 'https', 'mailto'],
    allowedSchemesByTag: {
      img: ['http', 'https', 'data'], // Allow data URIs for images
    },
    // Transform relative URLs to absolute if needed
    transformTags: {
      'a': (tagName, attribs) => {
        return {
          tagName,
          attribs: {
            ...attribs,
            // Force external links to open in new tab
            target: attribs.href?.startsWith('http') ? '_blank' : attribs.target,
            rel: attribs.href?.startsWith('http') ? 'noopener noreferrer' : attribs.rel,
          },
        };
      },
    },
  });
}
