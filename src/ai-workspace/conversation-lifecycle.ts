export const ACTIVE_CONVERSATION_LIMIT = 50;
export const ARCHIVED_CONVERSATION_LIMIT = 200;

export interface ConversationAnnotations {
  title?: string;
  starred?: boolean;
  pinned?: boolean;
  archived?: boolean;
  tags?: string[];
  sourceUrl?: string;
}

export interface ManagedConversationBase extends ConversationAnnotations {
  id: string;
  title: string;
  updatedAt: number;
  model?: string;
  cwd?: string;
}

export type ConversationFilterTab = 'active' | 'starred' | 'archived';

export interface ConversationQuotaStats {
  activeRegular: number;
  activeLimit: number;
  starredCount: number;
  archivedCount: number;
}

export function isConversationProtected(conv: Pick<ConversationAnnotations, 'starred' | 'pinned'> | null | undefined): boolean {
  return Boolean(conv?.starred || conv?.pinned);
}

export function sanitizeTags(tags: unknown): string[] | undefined {
  if (!Array.isArray(tags)) return undefined;
  const cleaned = [...new Set(
    tags
      .map(t => (typeof t === 'string' ? t.trim().slice(0, 32) : ''))
      .filter(Boolean)
  )].slice(0, 12);
  return cleaned.length ? cleaned : undefined;
}

export function sanitizeSourceUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim().slice(0, 500);
  return trimmed || undefined;
}

function clonePlainValue<T>(value: T): T {
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value.map((item) => clonePlainValue(item)) as unknown as T;
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (v !== undefined && typeof v !== 'function') {
      out[k] = clonePlainValue(v);
    }
  }
  return out as T;
}

/**
 * Upserts a conversation without ever blocking new conversations or silently
 * discarding active chats: excess regular active items beyond `activeLimit`
 * are transitioned to `archived: true` (oldest first), while starred/pinned
 * items are always exempt from active quotas and cleanup.
 */
export function upsertConversationWithLifecycle<T extends ManagedConversationBase>(
  list: readonly T[],
  incoming: T,
  options: { activeLimit?: number; archivedLimit?: number } = {}
): T[] {
  const activeLimit = Math.max(1, options.activeLimit ?? ACTIVE_CONVERSATION_LIMIT);
  const archivedLimit = Math.max(activeLimit, options.archivedLimit ?? ARCHIVED_CONVERSATION_LIMIT);
  const snapshot: T = clonePlainValue(incoming);
  const next = [snapshot, ...list.filter(item => item.id !== snapshot.id)];

  const regularActive = next.filter(item => !item.archived && !isConversationProtected(item));
  if (regularActive.length > activeLimit) {
    const overflowCount = regularActive.length - activeLimit;
    const candidates = regularActive
      .filter(item => item.id !== snapshot.id)
      .sort((a, b) => (Number(a.updatedAt) || 0) - (Number(b.updatedAt) || 0));
    const toArchive = new Set(candidates.slice(0, overflowCount).map(item => item.id));
    for (let i = 0; i < next.length; i++) {
      if (toArchive.has(next[i].id)) {
        next[i] = { ...next[i], archived: true };
      }
    }
  }

  const unprotectedArchived = next.filter(item => Boolean(item.archived) && !isConversationProtected(item));
  if (unprotectedArchived.length > archivedLimit) {
    const trimCount = unprotectedArchived.length - archivedLimit;
    const oldestArchived = unprotectedArchived
      .filter(item => item.id !== snapshot.id)
      .sort((a, b) => (Number(a.updatedAt) || 0) - (Number(b.updatedAt) || 0));
    const toDrop = new Set(oldestArchived.slice(0, trimCount).map(item => item.id));
    return next.filter(item => !toDrop.has(item.id));
  }

  return next;
}

export function applyConversationAnnotations<T extends ManagedConversationBase>(
  list: readonly T[],
  id: string,
  patch: Partial<ConversationAnnotations>,
  options: { activeLimit?: number; archivedLimit?: number } = {}
): T[] {
  const existing = list.find(item => item.id === id);
  if (!existing) return [...list];

  const updated: T = { ...existing };
  if (typeof patch.title === 'string' && patch.title.trim()) {
    updated.title = patch.title.trim().slice(0, 120);
  }
  if (typeof patch.starred === 'boolean') {
    if (patch.starred) updated.starred = true;
    else delete updated.starred;
  }
  if (typeof patch.pinned === 'boolean') {
    if (patch.pinned) updated.pinned = true;
    else delete updated.pinned;
  }
  if (typeof patch.archived === 'boolean') {
    if (patch.archived) updated.archived = true;
    else delete updated.archived;
  }
  if (patch.tags !== undefined) {
    const cleanTags = sanitizeTags(patch.tags);
    if (cleanTags) updated.tags = cleanTags;
    else delete updated.tags;
  }
  if (patch.sourceUrl !== undefined) {
    const cleanUrl = sanitizeSourceUrl(patch.sourceUrl);
    if (cleanUrl) updated.sourceUrl = cleanUrl;
    else delete updated.sourceUrl;
  }

  if (patch.archived === false) {
    return upsertConversationWithLifecycle(
      list.filter(item => item.id !== id),
      updated,
      options
    );
  }
  return list.map(item => (item.id === id ? updated : item));
}

export function clearUnprotectedConversations<T extends ManagedConversationBase>(
  list: readonly T[],
  mode: 'archive' | 'delete' = 'delete',
  scope: 'active' | 'archived' | 'all' = 'active'
): T[] {
  const matchesScope = (item: T) => {
    if (scope === 'active') return !item.archived;
    if (scope === 'archived') return Boolean(item.archived);
    return true;
  };
  if (mode === 'archive') {
    return list.map(item => {
      if (isConversationProtected(item) || !matchesScope(item) || item.archived) return item;
      return { ...item, archived: true };
    });
  }
  return list.filter(item => isConversationProtected(item) || !matchesScope(item));
}

export function getConversationQuotaStats<T extends ManagedConversationBase>(
  list: readonly T[],
  activeLimit = ACTIVE_CONVERSATION_LIMIT
): ConversationQuotaStats {
  let activeRegular = 0;
  let starredCount = 0;
  let archivedCount = 0;
  for (const item of list) {
    if (isConversationProtected(item)) starredCount++;
    if (item.archived) archivedCount++;
    else if (!isConversationProtected(item)) activeRegular++;
  }
  return {
    activeRegular,
    activeLimit,
    starredCount,
    archivedCount,
  };
}

export function sortAndFilterConversations<T extends ManagedConversationBase>(
  list: readonly T[],
  options: { filter?: ConversationFilterTab; query?: string } = {}
): T[] {
  const filter = options.filter ?? 'active';
  const query = (options.query || '').trim().toLowerCase();

  const filtered = list.filter(item => {
    if (filter === 'active' && item.archived) return false;
    if (filter === 'starred' && !isConversationProtected(item)) return false;
    if (filter === 'archived' && !item.archived) return false;
    if (!query) return true;
    const haystack = [
      item.title,
      item.model,
      item.cwd,
      item.sourceUrl,
      ...(item.tags || []),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return haystack.includes(query);
  });

  return filtered.sort((a, b) => {
    const pinDiff = Number(Boolean(b.pinned)) - Number(Boolean(a.pinned));
    if (pinDiff !== 0) return pinDiff;
    const starDiff = Number(Boolean(b.starred)) - Number(Boolean(a.starred));
    if (starDiff !== 0) return starDiff;
    return (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0);
  });
}
