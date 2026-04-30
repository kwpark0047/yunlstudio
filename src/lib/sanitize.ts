import DOMPurify from "dompurify";

/**
 * Sanitize user-generated text content, stripping all HTML tags.
 * Returns plain text safe for rendering.
 */
export function sanitizeText(input: string): string {
  return DOMPurify.sanitize(input, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] });
}
