import { ARTICLES_STORAGE_KEY, BACKPACK_STORAGE_KEY } from '../../backpack/constants';
import { OFFICE_DOCUMENTS_KEY } from '../../office/schema';
import { computeArticleCanonicalHash } from '../../resources/providers/article.provider';
import { computeBookCanonicalHash } from '../../resources/providers/book.provider';
import { computeOfficeCanonicalHash } from '../../resources/providers/office.provider';
import { computePromptCanonicalHash } from '../../resources/providers/prompt.provider';
import type { ResourceModuleId } from '../resource-index';
import { MAX_EXCERPT_CHARS } from './context-budget';

export const SOURCE_KEY_BY_MODULE: Readonly<Record<string, { key: string; owner: string }>> = {
  article: { key: ARTICLES_STORAGE_KEY, owner: 'backpack' },
  prompt: { key: BACKPACK_STORAGE_KEY, owner: 'backpack' },
  book: { key: 'bookmarkBooksV1', owner: '' },
  office: { key: OFFICE_DOCUMENTS_KEY, owner: 'office' },
};

export function moduleOwner(module: ResourceModuleId): string {
  if (module === 'article' || module === 'prompt' || module === 'image') return 'backpack';
  if (module === 'office') return 'office';
  return '';
}

export function sanitizeUntrustedText(raw: string, maxChars = MAX_EXCERPT_CHARS): string {
  const cleaned = raw.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ').trim();
  if (cleaned.length <= maxChars) return cleaned;
  return `${cleaned.slice(0, maxChars)}…`;
}

export function wrapUntrustedResourceExcerpt(
  meta: { module: string; id: string; title: string },
  rawContent: string
): string {
  const safeBody = sanitizeUntrustedText(rawContent);
  return [
    `<untrusted_resource_data module="${meta.module}" id="${meta.id}" title="${sanitizeUntrustedText(meta.title, 80)}">`,
    safeBody,
    '</untrusted_resource_data>',
  ].join('\n');
}

export function extractBodyText(module: ResourceModuleId, record: any): string {
  if (!record || typeof record !== 'object') return '';
  if (module === 'article') {
    const url = typeof record.url === 'string' ? `URL: ${sanitizeUntrustedText(record.url, 200)}\n` : '';
    return `${url}${String(record.content || record.summary || '')}`;
  }
  if (module === 'prompt') {
    return String(record.content || '');
  }
  if (module === 'book') {
    const items = Array.isArray(record.items) ? record.items : [];
    return items
      .slice(0, 20)
      .map((item: any) => `- ${String(item?.title || item?.url || '')}${item?.note ? ` (${item.note})` : ''}`)
      .join('\n');
  }
  if (module === 'office') {
    const sheets = record.data?.sheets && typeof record.data.sheets === 'object' ? record.data.sheets : {};
    return Object.values(sheets)
      .map((s: any) => String(s?.name || 'Sheet'))
      .join(', ');
  }
  return '';
}

export function extractEntryTitle(module: ResourceModuleId, rec: any): string {
  if (!rec || typeof rec !== 'object') return '';
  if (module === 'office') return String(rec.name || rec.title || '未命名表格');
  return String(rec.title || rec.name || '');
}

export function extractEntrySnippet(module: ResourceModuleId, rec: any): string {
  if (!rec || typeof rec !== 'object') return '';
  if (module === 'article') return sanitizeUntrustedText(String(rec.summary || rec.content || ''), 160);
  if (module === 'prompt') return sanitizeUntrustedText(String(rec.content || ''), 160);
  if (module === 'book') {
    const items = Array.isArray(rec.items) ? rec.items : [];
    return items.slice(0, 3).map((i: any) => String(i?.title || i?.url || '')).filter(Boolean).join(' · ');
  }
  if (module === 'office') return extractBodyText('office', rec);
  return '';
}

export function findRecordById(module: ResourceModuleId, raw: unknown, id: string): any | null {
  if (module === 'book') {
    const books = (raw as { books?: Record<string, any> } | undefined)?.books;
    if (!books || typeof books !== 'object') return null;
    return books[id] ?? Object.values(books).find((b: any) => b?.id === id) ?? null;
  }
  if (!Array.isArray(raw)) return null;
  return raw.find((item: any) => item?.id === id) ?? null;
}

/**
 * Recomputes canonical content SHA-256 directly from authoritative source record so
 * content mutations without updatedAt changes cannot bypass verification.
 */
export async function computeCanonicalResourceHash(module: ResourceModuleId, rec: any): Promise<string> {
  if (!rec || typeof rec !== 'object') return '';
  if (module === 'article') return computeArticleCanonicalHash(rec);
  if (module === 'prompt') return computePromptCanonicalHash(rec);
  if (module === 'book') return computeBookCanonicalHash(rec);
  if (module === 'office') return computeOfficeCanonicalHash(rec);
  return typeof rec.contentHash === 'string' ? rec.contentHash : '';
}
