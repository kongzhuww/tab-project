import type { AuthorizedResourceResult } from './types';

export const MAX_EXCERPT_CHARS = 800;
export const MAX_RESULTS_LIMIT = 20;
export const MAX_SELECTED_CONTEXT_ITEMS = 12;
export const MAX_TOTAL_CONTEXT_CHARS = 9600;

export function estimateResourceContextTokens(items: readonly AuthorizedResourceResult[]): number {
  if (items.length === 0) return 0;
  let chars = 0;
  for (const item of items) {
    chars += (item.title || '').length + (item.snippet || '').length + (item.untrustedExcerpt || '').length + 32;
  }
  return Math.max(1, Math.ceil(chars / 3));
}
