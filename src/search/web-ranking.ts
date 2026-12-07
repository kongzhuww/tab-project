import type { SearchSuggestionItem } from './store';

export interface WebCandidate {
  item: SearchSuggestionItem;
  source: 'history' | 'bookmark' | 'plugin';
  visitedAt?: number;
  // Preserve existing bookmark worker pinyin/fuzzy matches when literal matching fails.
  fuzzyMatch?: boolean;
}

export function normalizeSearchText(value: string): string {
  return String(value || '').normalize('NFKC').toLowerCase().trim().replace(/\s+/g, ' ');
}

function extractHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    const withoutProto = url.includes('://') ? url.slice(url.indexOf('://') + 3) : url;
    const host = withoutProto.split(/[/?#:]/, 1)[0] || '';
    return host.replace(/^www\./, '').toLowerCase();
  }
}

function subsequenceScore(query: string, target: string): number {
  if (!query || !target) return 0;
  const qChars = Array.from(query);
  const tChars = Array.from(target);
  let qIdx = 0;
  let consecutive = 0;
  let maxConsecutive = 0;

  for (let tIdx = 0; qIdx < qChars.length && tIdx < tChars.length; tIdx++) {
    if (qChars[qIdx] === tChars[tIdx]) {
      qIdx++;
      consecutive++;
      if (consecutive > maxConsecutive) maxConsecutive = consecutive;
    } else {
      consecutive = 0;
    }
  }

  if (qIdx !== qChars.length) return 0;
  const ratio = qChars.length / tChars.length;
  const bonus = Math.min(maxConsecutive * 3, 15);
  return Math.round(30 + ratio * 10 + bonus);
}

export function searchUrlKey(raw: string): string {
  try {
    const url = new URL(raw.trim());
    if (!['http:', 'https:', 'ftp:', 'file:', 'chrome:', 'edge:', 'about:'].includes(url.protocol) || url.username || url.password) return '';
    return url.href; // Keep path, query and fragment semantics; do not merge different documents.
  } catch { return ''; }
}

export function webMatchScore(query: string, title: string, url: string): number {
  const q = normalizeSearchText(query);
  if (!q) return 0;
  const t = normalizeSearchText(title);
  const u = normalizeSearchText(url);

  const titleScore = t === q ? 100 : t.startsWith(q) ? 85 : t.includes(q) ? 70 : 0;
  const host = extractHost(u);
  const urlScore = host === q ? 95 : host.startsWith(q) ? 80 : u.includes(q) ? 60 : 0;
  if (titleScore || urlScore) return Math.max(titleScore, urlScore);

  const tokens = q.split(' ').filter(Boolean);
  if (tokens.length > 1 && tokens.every(token => t.includes(token))) return 55;
  if (tokens.length > 1 && tokens.every(token => (t + ' ' + u).includes(token))) return 45;

  return Math.max(subsequenceScore(q, t), subsequenceScore(q, host));
}

export function rankWebCandidates(query: string, candidates: WebCandidate[], limit = 40): SearchSuggestionItem[] {
  const merged = new Map<string, { candidate: WebCandidate; score: number; visitedAt: number; sources: Set<string>; order: number; bookmarkId?: string }>();
  for (const candidate of candidates) {
    const { item } = candidate;
    const key = item.url ? searchUrlKey(item.url) : candidate.source === 'plugin' ? 'plugin:' + item.id : '';
    if (!key) continue;
    const score = webMatchScore(query, item.title || '', item.url || '') || (candidate.fuzzyMatch ? 15 : 0);
    if (!score) continue;
    const previous = merged.get(key);
    if (!previous) {
      merged.set(key, { candidate, score, visitedAt: candidate.visitedAt || 0, sources: new Set([candidate.source]), order: merged.size, bookmarkId: item.bookmarkId });
    } else {
      previous.sources.add(candidate.source);
      previous.visitedAt = Math.max(previous.visitedAt, candidate.visitedAt || 0);
      previous.score = Math.max(previous.score, score);
      // A live saved title takes precedence over an outdated history snapshot.
      if (previous.candidate.source === 'history' && candidate.source !== 'history') previous.candidate = candidate;
      if (candidate.item.bookmarkId && !previous.bookmarkId) {
        previous.bookmarkId = candidate.item.bookmarkId;
      }
    }
  }
  return [...merged.values()].sort((a, b) => b.score - a.score || b.visitedAt - a.visitedAt || a.order - b.order)
    .slice(0, limit).map(({ candidate, sources, bookmarkId }) => {
      const labels = [sources.has('bookmark') ? '书签' : '', sources.has('history') ? '历史' : ''].filter(Boolean);
      return {
        ...candidate.item,
        badge: labels.length ? { ...candidate.item.badge, text: labels.join(' · ') } : candidate.item.badge,
        sources: Array.from(sources),
        bookmarkId: bookmarkId ?? candidate.item.bookmarkId
      };
    });
}
