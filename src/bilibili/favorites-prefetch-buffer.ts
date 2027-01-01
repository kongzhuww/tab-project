/**
 * B站收藏夹下一页预取缓冲、短时墓碑与补位/回退协调器。
 * 复用 sdk/collections 的 PrefetchBuffer 与 ShortTtlTombstoneMap，不持有 Vue 状态或业务接口。
 */
import { PrefetchBuffer, ShortTtlTombstoneMap } from "../sdk/collections";

export interface FavoritesBufferItem {
  id: string;
  aid: string;
}

interface FavoritesPageFetchResult<T extends FavoritesBufferItem> {
  items: T[];
  hasMore: boolean;
}

const DEFAULT_TOMBSTONE_TTL_MS = 12_000;

export function makeFavoritesBufferKey(
  folderId: string | number,
  pageSize: number,
  sort: "fav_time" | "view" | "pubtime",
  query: string
): string {
  return `${String(folderId)}|${pageSize}|${sort}|${query}`;
}

export function favoritesItemIdentityKeys(item: FavoritesBufferItem): string[] {
  const keys: string[] = [];
  if (item.id) keys.push(String(item.id));
  if (item.aid && String(item.aid) !== String(item.id)) keys.push(String(item.aid));
  return keys;
}

export function hasFavoritesItem<T extends FavoritesBufferItem>(
  list: readonly T[],
  target: FavoritesBufferItem
): boolean {
  const targetKeys = favoritesItemIdentityKeys(target);
  if (!targetKeys.length) return false;
  return list.some((item) => {
    const itemId = String(item.id);
    const itemAid = String(item.aid || "");
    return targetKeys.some((k) => k === itemId || (itemAid !== "" && k === itemAid));
  });
}

function favoritesBufferLowWatermark(pageSize: number): number {
  return Math.max(1, Math.min(6, Math.floor(pageSize / 2)));
}

export class FavoritesPageBuffer<T extends FavoritesBufferItem> extends PrefetchBuffer<T> {
  private readonly tombstones = new ShortTtlTombstoneMap(DEFAULT_TOMBSTONE_TTL_MS);

  public markRemoved(folderId: string | number, item: FavoritesBufferItem): void {
    this.tombstones.mark(folderId, favoritesItemIdentityKeys(item));
  }

  public unmarkRemoved(folderId: string | number, item: FavoritesBufferItem): void {
    this.tombstones.unmark(folderId, favoritesItemIdentityKeys(item));
  }

  public isRemoved(folderId: string | number, item: FavoritesBufferItem): boolean {
    return this.tombstones.has(folderId, favoritesItemIdentityKeys(item));
  }

  public consumeNextPage(key: string, currentPage: number, pageSize: number): T[] | null {
    if (
      this.key !== key ||
      this.basePage !== currentPage ||
      this.items.length === 0
    ) {
      return null;
    }
    this.cancelSchedule();
    const nextItems = this.items.splice(0, pageSize);
    this.basePage = currentPage + 1;
    return nextItems;
  }

  public takeBackfill(
    key: string,
    page: number,
    folderId: string | number,
    count: number,
    existing: readonly T[]
  ): T[] {
    if (this.key !== key || this.basePage !== page || count <= 0) {
      return [];
    }
    return this.take(
      count,
      (candidate) => !this.isRemoved(folderId, candidate) && !hasFavoritesItem(existing, candidate)
    );
  }

  public returnToFront(key: string, basePage: number, item: T): void {
    if (this.key !== key || this.basePage !== basePage) return;
    if (!hasFavoritesItem(this.items, item)) {
      this.items.unshift(item);
    }
  }

  public needsReplenish(key: string, page: number, currentLength: number, pageSize: number): boolean {
    return (
      this.key === key &&
      this.basePage === page &&
      this.hasMore &&
      (currentLength < pageSize || this.items.length <= favoritesBufferLowWatermark(pageSize))
    );
  }

  // 仅在本次补位产生了新数据且仍低于水位时，才建议调度下一次读取。
  public async replenish(params: {
    key: string;
    folderId: string;
    page: number;
    pageSize: number;
    currentVideos: T[];
    isViewCurrent: () => boolean;
    fetchPage: (targetPage: number) => Promise<FavoritesPageFetchResult<T>>;
  }): Promise<boolean> {
    const { key, folderId, page, pageSize, currentVideos, isViewCurrent, fetchPage } = params;
    if (!folderId || !this.hasMore || this.fetching) return false;
    if (this.key !== key || this.basePage !== page) return false;
    if (currentVideos.length >= pageSize && this.items.length >= pageSize) return false;

    const generation = this.generation;
    this.fetching = true;

    try {
      const neededIndex = (page - 1) * pageSize + currentVideos.length + this.items.length;
      let targetPage = Math.max(1, Math.floor(neededIndex / pageSize) + 1);

      for (let hop = 0; hop < 2; hop++) {
        const res = await fetchPage(targetPage);
        if (
          generation !== this.generation ||
          this.key !== key ||
          !isViewCurrent()
        ) {
          return false;
        }

        const fresh: T[] = [];
        for (const item of res.items) {
          if (this.isRemoved(folderId, item)) continue;
          if (hasFavoritesItem(currentVideos, item)) continue;
          if (hasFavoritesItem(this.items, item)) continue;
          if (hasFavoritesItem(fresh, item)) continue;
          fresh.push(item);
        }

        this.hasMore = Boolean(res.hasMore && res.items.length > 0);

        if (fresh.length > 0) {
          // 若当前页在预取完成前就已经出现空位，立刻优先补满当前页
          while (currentVideos.length < pageSize && fresh.length > 0) {
            currentVideos.push(fresh.shift()!);
          }
          if (fresh.length > 0) {
            this.items.push(...fresh);
          }
          return generation === this.generation && this.needsReplenish(key, page, currentVideos.length, pageSize);
        }

        if (!this.hasMore) break;
        targetPage++;
      }
    } catch {
      // 后台静默预取失败不打扰当前浏览
    } finally {
      if (generation === this.generation) {
        this.fetching = false;
      }
    }

    return false;
  }
}
