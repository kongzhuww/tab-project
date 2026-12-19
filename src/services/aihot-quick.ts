import { TabDataCoordinator } from "../core/tab-coordinator";

export const AIHOT_API_BASE = "https://aihot.news/api/v1";
export const AIHOT_QUICK_CACHE_KEY = "tab_project_aihot_quick_v1";
export const AIHOT_QUICK_TTL_MS = 10 * 60 * 1000;

interface AiHotQuickParams {
  limit: number;
  apiBase: string;
}

async function rawFetchAiHotQuick(params: AiHotQuickParams, signal?: AbortSignal): Promise<any[]> {
  const qs = new URLSearchParams({ mode: "selected", window: "24h", limit: String(params.limit) });
  const res = await fetch(`${params.apiBase}/items?${qs}`, {
    headers: { Accept: "application/json" },
    signal
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const payload = await res.json();
  const fresh = Array.isArray(payload)
    ? payload
    : payload?.items || payload?.data || payload?.results || [];
  return Array.isArray(fresh) ? fresh : [];
}

const aiHotQuickCoordinator = new TabDataCoordinator<{ limit: number; items: any[] }, AiHotQuickParams>({
  resourceId: "aihot-quick",
  storageKey: AIHOT_QUICK_CACHE_KEY,
  ttlMs: AIHOT_QUICK_TTL_MS,
  getRequestKey: (params) => `selected:24h:${params.limit}`,
  maxCacheEntries: 8,
  fetcher: async (params) => ({
    limit: params.limit,
    items: await rawFetchAiHotQuick(params)
  }),
  isCacheValid: (envelope, params) =>
    Boolean(envelope.data?.items) && envelope.data.limit >= params.limit
});

/**
 * Pure fetch adapter for the launcher AI Hot quick-picks card (no Vue store dependency).
 * 在浏览器多标签页环境下通过 TabDataCoordinator 合并并发请求并共享 10 分钟缓存。
 */
export async function fetchAiHotQuickSelectedItems(
  limit = 24,
  signal?: AbortSignal,
  apiBase = AIHOT_API_BASE
): Promise<any[]> {
  if (apiBase !== AIHOT_API_BASE) {
    return rawFetchAiHotQuick({ limit, apiBase }, signal);
  }
  const result = await aiHotQuickCoordinator.getOrRefresh({ limit, apiBase }, { signal });
  return result.data.items.slice(0, limit);
}
