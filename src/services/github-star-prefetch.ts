/**
 * GitHub Star 下一页静默预取缓冲与「未分组」看板按需分页协调器。
 * 复用 sdk/collections 的 PrefetchBuffer，保留代数守卫、墓碑过滤与不置 loading 的语义。
 */
import { PrefetchBuffer } from "../sdk/collections";
import type { GitHubRawRepo } from "../github/constants";

interface StarPageResult {
  items: GitHubRawRepo[];
  link: string;
}

interface StarCollection {
  owner: string;
  pages: Map<number, GitHubRawRepo[]>;
  repos: readonly GitHubRawRepo[];
  isTombstoned: (owner: string, fullName: string) => boolean;
}

interface StarPageReadContext extends StarCollection {
  baseUrl: string;
  isCurrent: () => boolean;
  fetchPage: (url: string) => Promise<StarPageResult>;
}

interface StarUncatFillOptions extends StarPageReadContext {
  neededTotal: number;
  maxAdditionalPages: number;
  getLoadedUncatCount: () => number;
  onPageLoaded: (allStarsExhausted: boolean) => void;
}

function appendPageParam(baseUrl: string, apiPage: number): string {
  return `${baseUrl}${baseUrl.includes("?") ? "&" : "?"}per_page=20&page=${apiPage}`;
}

function hasNextStarPage(res: StarPageResult): boolean {
  return Boolean(/rel="next"/.test(String(res.link || "")) && res.items.length > 0);
}

// 每次消费或请求返回后按当下集合去重。预取时排除缓冲项，正式载入时允许它们转正。
function acceptNewStar({ owner, repos, pages, isTombstoned }: StarCollection, buffered: readonly GitHubRawRepo[] = []) {
  const seen = new Set<string>();
  for (const repo of repos) seen.add(repo.full_name.toLowerCase());
  for (const page of pages.values()) {
    for (const repo of page) seen.add(repo.full_name.toLowerCase());
  }
  for (const repo of buffered) seen.add(repo.full_name.toLowerCase());
  return ({ full_name }: GitHubRawRepo) => {
    const key = full_name.toLowerCase();
    if (isTombstoned(owner, full_name) || seen.has(key)) return false;
    seen.add(key);
    return true;
  };
}

function computeNextPageCursor(pages: ReadonlyMap<number, readonly GitHubRawRepo[]>): number {
  let maxPage = 1;
  for (const p of pages.keys()) {
    if (p > maxPage) maxPage = p;
  }
  return maxPage + 1;
}

export class GitHubStarPrefetch {
  public readonly buffer = new PrefetchBuffer<GitHubRawRepo>();

  public reset(owner: string, nextApiPage = 2, hasMore = false): void {
    this.buffer.reset(owner, 1, hasMore, nextApiPage);
  }

  public promote(params: StarCollection & {
    count: number;
    targetPage?: number;
    onNeedPrefetch: () => void;
  }): GitHubRawRepo[] {
    const { owner, pages, count, targetPage, onNeedPrefetch } = params;
    if (count <= 0 || this.buffer.key !== owner || !this.buffer.items.length) return [];
    const promoted = this.buffer.take(count, acceptNewStar(params));
    if (promoted.length > 0) {
      const destPage = targetPage ?? Math.max(1, ...Array.from(pages.keys()));
      const existing = pages.get(destPage) || [];
      pages.set(destPage, [...existing, ...promoted]);
    }
    if (this.buffer.isLow(6)) {
      onNeedPrefetch();
    }
    return promoted;
  }

  // 仅在本次响应确认没有更多数据且缓冲区为空时返回 true。
  public async prefetchNext(params: StarPageReadContext & { targetBufferSize: number }): Promise<boolean> {
    const { owner, baseUrl, targetBufferSize, pages, isCurrent, fetchPage } = params;
    const buf = this.buffer;
    if (buf.key !== owner) {
      this.reset(owner, computeNextPageCursor(pages), true);
    }
    if (buf.fetching || !buf.hasMore || buf.items.length >= targetBufferSize) {
      return false;
    }

    const generation = buf.generation;
    const isSameBuffer = () => buf.key === owner && buf.generation === generation;
    buf.fetching = true;

    try {
      while (buf.items.length < targetBufferSize && buf.hasMore) {
        if (!isSameBuffer() || !isCurrent()) return false;
        const apiPage = Math.max(2, buf.nextApiPage);
        if (pages.has(apiPage)) {
          buf.nextApiPage = apiPage + 1;
          continue;
        }
        const res = await fetchPage(appendPageParam(baseUrl, apiPage));
        if (!isSameBuffer() || !isCurrent()) return false;
        buf.nextApiPage = apiPage + 1;
        const hasNext = hasNextStarPage(res);
        buf.hasMore = hasNext;

        const accept = acceptNewStar(params, buf.items);
        for (const item of res.items) {
          if (accept(item)) buf.items.push(item);
        }
        return !hasNext && buf.items.length === 0;
      }
    } catch {
      // 后台静默预取失败不打扰当前浏览
    } finally {
      if (isSameBuffer()) {
        buf.fetching = false;
      }
    }

    return false;
  }

  public async fetchMissingUncatPages(params: StarUncatFillOptions): Promise<boolean> {
    const { owner, baseUrl, neededTotal, maxAdditionalPages, pages, getLoadedUncatCount, isCurrent, fetchPage, onPageLoaded } = params;
    const buf = this.buffer;
    const ownsBuffer = buf.key === owner;
    const generation = ownsBuffer ? buf.generation : -1;
    const isSameBuffer = () => ownsBuffer && buf.key === owner && buf.generation === generation;
    // 用本地游标推进，避免 buffer 归属旧账号或中途 reset 时原地死循环或污染其他代次。
    let nextApiPage = Math.max(2, ownsBuffer ? buf.nextApiPage : 2);
    let fetchedAny = false;
    let fetchedPages = 0;

    while (getLoadedUncatCount() < neededTotal && fetchedPages < maxAdditionalPages) {
      if (!isCurrent()) return fetchedAny;
      const apiPage = nextApiPage;
      if (pages.has(apiPage)) {
        nextApiPage = apiPage + 1;
        if (isSameBuffer()) {
          buf.nextApiPage = Math.max(buf.nextApiPage, nextApiPage);
        }
        continue;
      }
      fetchedPages++;
      const res = await fetchPage(appendPageParam(baseUrl, apiPage));
      if (!isCurrent()) return fetchedAny;
      fetchedAny = true;
      const fresh = res.items.filter(acceptNewStar(params));
      pages.set(apiPage, fresh);
      nextApiPage = apiPage + 1;
      const hasNext = hasNextStarPage(res);
      if (isSameBuffer()) {
        buf.nextApiPage = Math.max(buf.nextApiPage, nextApiPage);
        buf.hasMore = hasNext;
        if (buf.items.length > 0) {
          const pageKeys = new Set(fresh.map((i) => i.full_name.toLowerCase()));
          buf.removeWhere((i) => pageKeys.has(i.full_name.toLowerCase()));
        }
      }
      onPageLoaded(!hasNext);
      if (!hasNext) break;
    }

    return fetchedAny;
  }
}
