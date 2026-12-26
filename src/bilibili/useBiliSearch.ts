import { computed, ref } from "vue";
import { bilibiliChannelService } from "../services/bilibili-channel.service";
import { normalizeBiliSearchData } from "./search-result";
import { biliMiniPlayerController } from "./mini-player-store";
import type { BiliOrganizerVideoView } from "./bili-favorites-store";
import { createReadResource } from "../sdk/data/read-resource";
import { t } from "../i18n";
import { toHttpsUrl } from "../core/url-utils";

interface SearchPageData {
  results: any[];
  totalPages: number;
  hasNext: boolean;
}

const SEARCH_TIMEOUT_MS = 15000;
const HOT_CACHE_TTL_MS = 90000;
const SEARCH_DEBOUNCE_MS = 320;
const SEARCH_PAGE_SIZE = 20;

export function useBiliSearch(
  openVideoContextMenu: (event: MouseEvent, video: BiliOrganizerVideoView, fromFolder?: boolean) => void
) {
  const scope = Symbol("bili-search");
  const biliSearchQuery = ref("");
  const isSearchSuggestVisible = ref(false);
  const searchSuggestMode = ref<"hot" | "live">("hot");
  const searchSuggestKeyword = ref("");
  const searchPageOpen = ref(false);
  const searchPageKeyword = ref("");
  const searchPageNumber = ref(1);

  let cachedRecommendations: any[] = [];
  let cachedRecTime = 0;
  let searchDebounceTimer: ReturnType<typeof setTimeout> | null = null;
  const activeSearchHosts = new Set<HTMLElement>();

  const searchSuggestHeadTitle = computed(() => {
    return searchSuggestMode.value === "live"
      ? `🔍 关于「${searchSuggestKeyword.value}」的站内搜索`
      : "🔥 B站热门视频与猜你喜欢";
  });

  const searchSuggestHeadSubtitle = computed(() => {
    return searchSuggestMode.value === "live" ? "点击卡片小窗播放 · 回车全屏搜" : "输入关键词实时搜索 B站全站";
  });

  function formatBiliRawVideo(item: any) {
    if (!item) return null;
    const bvid = item.bvid || (String(item.param || "").startsWith("BV") ? item.param : "");
    if (!bvid && !item.aid && !item.id) return null;
    const cover = toHttpsUrl(item.pic || item.cover);
    const plainTitle = String(item.title || "").replace(/<[^>]+>/g, "");
    const numDuration = Number(item.duration || 0);
    const durationText = numDuration > 0
      ? `${Math.floor(numDuration / 60)}:${String(numDuration % 60).padStart(2, "0")}`
      : String(item.duration || "");
    const playNum = item.stat?.view || item.play || 0;
    const playText = Number(playNum) >= 10000 ? `${(Number(playNum) / 10000).toFixed(1)}万` : String(Number(playNum || 0));
    const upper = item.owner?.name || item.name || item.author || t("bili.upDefault");

    return {
      bvid,
      aid: String(item.aid || item.id || ""),
      title: plainTitle,
      cover,
      durationText,
      playText,
      upper,
    };
  }

  const suggestResource = createReadResource<string, any[]>({
    timeoutMs: SEARCH_TIMEOUT_MS,
    classify: (items) => (items.length ? "ready" : "empty"),
    failure: () => ({ message: "" }),
    load: async (key, signal) => {
      if (key === "hot") {
        if (cachedRecommendations.length && Date.now() - cachedRecTime < HOT_CACHE_TTL_MS) {
          return cachedRecommendations;
        }
        const res = await fetch("https://api.bilibili.com/x/web-interface/index/top/feed/rcmd?ps=8&fresh_idx=1", {
          credentials: "include",
          signal,
        });
        const json = await res.json();
        let rawList = Array.isArray(json.data?.item) ? json.data.item : [];
        signal.throwIfAborted();
        if (!rawList.length) {
          const popRes = await fetch("https://api.bilibili.com/x/web-interface/popular?ps=8&pn=1", {
            credentials: "include",
            signal,
          });
          const popJson = await popRes.json();
          rawList = Array.isArray(popJson.data?.list) ? popJson.data.list : [];
        }
        const mapped = rawList.map(formatBiliRawVideo).filter(Boolean);
        cachedRecommendations = mapped;
        cachedRecTime = Date.now();
        return mapped;
      }

      const keyword = key.slice("live:".length);
      let data: any = null;
      const bridgeSearch = (window as any).LogicWeaverBiliSearchActions?.search;
      if (bridgeSearch) {
        try {
          data = { code: 0, data: normalizeBiliSearchData(await bridgeSearch(keyword, 1, 12, signal)) };
        } catch (error) {
          if (signal.aborted) throw error;
        }
      }
      signal.throwIfAborted();
      if (!data || data.code !== 0) {
        const query = `search_type=video&keyword=${encodeURIComponent(keyword)}&page=1&page_size=12`;
        const response = await fetch(`https://api.bilibili.com/x/web-interface/search/type?${query}`, {
          credentials: "include",
          signal,
        });
        data = await response.json();
      }
      const rawVideos = Array.isArray(data?.data?.result) ? data.data.result : [];
      return rawVideos.slice(0, 10).map(formatBiliRawVideo).filter(Boolean);
    },
  });

  const searchPageResource = createReadResource<string, SearchPageData>({
    timeoutMs: SEARCH_TIMEOUT_MS,
    classify: (data) => (data.results.length ? "ready" : "empty"),
    failure: (error) => ({ message: `搜索失败：${error instanceof Error ? error.message : "请稍后重试"}` }),
    load: async (key, signal) => {
      const [keyword, page] = JSON.parse(key) as [string, number];
      let data: any;
      try {
        data = {
          code: 0,
          data: normalizeBiliSearchData(
            await bilibiliChannelService.searchActions.search(keyword, page, SEARCH_PAGE_SIZE, signal)
          ),
        };
      } catch (error) {
        // 已被新页切换或销毁中止时，直接抛出，不再发起备用请求。
        if (signal.aborted) throw error;
      }
      signal.throwIfAborted();
      if (!data || data.code !== 0) {
        const params = new URLSearchParams({
          search_type: "video",
          keyword,
          page: String(page),
          page_size: String(SEARCH_PAGE_SIZE),
        });
        const response = await fetch(`https://api.bilibili.com/x/web-interface/search/type?${params}`, {
          credentials: "include",
          signal,
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        data = await response.json();
      }
      if (data?.code !== 0 || !Array.isArray(data?.data?.result)) {
        throw new Error(data?.message || "B站没有返回有效的搜索结果");
      }
      const raw = data.data.result;
      const results = raw.map(formatBiliRawVideo).filter(Boolean);
      const total = Number(data.data.numPages || data.data.num_pages || 0);
      const totalPages = Number.isFinite(total) && total > 0 ? Math.floor(total) : 0;
      const hasNext = totalPages ? page < totalPages : raw.length >= SEARCH_PAGE_SIZE;
      return { results, totalPages, hasNext };
    },
  });

  const isSearchLoading = computed(() => suggestResource.loading);
  const searchSuggestResults = computed(() => suggestResource.state.data ?? []);
  const searchPageLoading = computed(() => searchPageResource.loading);
  const searchPageError = computed(() => searchPageResource.state.error);
  const searchPageResults = computed(() => searchPageResource.state.data?.results ?? []);
  const searchPageTotal = computed(() => searchPageResource.state.data?.totalPages ?? 0);
  const searchPageHasNext = computed(() => searchPageResource.state.data?.hasNext ?? false);

  const searchTotalPages = computed(() =>
    Math.max(searchPageTotal.value || 0, searchPageHasNext.value ? searchPageNumber.value + 1 : searchPageNumber.value)
  );

  function clearDebounce(): void {
    if (searchDebounceTimer !== null) {
      clearTimeout(searchDebounceTimer);
      searchDebounceTimer = null;
    }
  }

  function dismissSuggest(): void {
    clearDebounce();
    suggestResource.reset();
    isSearchSuggestVisible.value = false;
  }

  function registerSearchHost(el: HTMLElement | null): void {
    if (el) activeSearchHosts.add(el);
  }

  function unregisterSearchHost(el: HTMLElement | null): void {
    if (el) activeSearchHosts.delete(el);
  }

  function loadRecommendations(): Promise<void> {
    clearDebounce();
    searchSuggestMode.value = "hot";
    searchSuggestKeyword.value = "";
    isSearchSuggestVisible.value = true;
    return suggestResource.read(scope, "hot");
  }

  function executeBiliLiveSearch(keyword: string): Promise<void> {
    clearDebounce();
    isSearchSuggestVisible.value = true;
    searchSuggestMode.value = "live";
    searchSuggestKeyword.value = keyword;
    return suggestResource.read(scope, `live:${keyword}`);
  }

  function onSearchFocus(): void {
    const q = biliSearchQuery.value.trim();
    if (q) {
      void executeBiliLiveSearch(q);
    } else {
      void loadRecommendations();
    }
  }

  function onSearchInputChange(): void {
    const q = biliSearchQuery.value.trim();
    clearDebounce();
    if (!q) {
      void loadRecommendations();
      return;
    }
    searchDebounceTimer = setTimeout(() => {
      searchDebounceTimer = null;
      void executeBiliLiveSearch(q);
    }, SEARCH_DEBOUNCE_MS);
  }

  function openVideoItem(item: any): void {
    dismissSuggest();
    const bvid = item.bvid || (String(item.param || item.id || "").startsWith("BV") ? (item.param || item.id) : "");
    if (bvid || item.aid) {
      biliMiniPlayerController.openVideo({
        bvid,
        aid: item.aid,
        title: item.title,
        cover: item.cover,
        author: item.upper,
      });
    } else if ((window as any).LogicWeaverBiliSearchActions?.local) {
      (window as any).LogicWeaverBiliSearchActions.local(item);
    } else {
      window.open(`https://www.bilibili.com/video/${bvid || item.bvid || item.id}`, "_blank");
    }
  }

  function openSuggestContextMenu(event: MouseEvent, item: any): void {
    openVideoContextMenu(event, {
      id: item.bvid || item.aid,
      aid: item.aid,
      bvid: item.bvid,
      title: item.title,
      cover: item.cover,
      url: item.bvid ? `https://www.bilibili.com/video/${item.bvid}` : "#",
      duration: item.durationText,
      playCount: item.playText,
      author: item.upper,
      authorMid: "",
      authorFace: "",
      favoriteDate: "搜索结果",
      selected: false,
      writable: false,
    }, false);
  }

  function closeSearchPage(): void {
    searchPageOpen.value = false;
    searchPageResource.reset();
  }

  function loadSearchPage(keyword: string, page: number): Promise<void> {
    searchPageOpen.value = true;
    searchPageKeyword.value = keyword;
    searchPageNumber.value = page;
    return searchPageResource.read(scope, JSON.stringify([keyword, page]), true);
  }

  function onSearchSubmit(): void {
    const q = biliSearchQuery.value.trim();
    dismissSuggest();
    if (!q) {
      void loadRecommendations();
      return;
    }
    void loadSearchPage(q, 1);
  }

  function handleSearchPointerDown(event: PointerEvent): void {
    const target = event.target as Node | null;
    if (!target) return;
    for (const host of activeSearchHosts) {
      if (host.contains(target)) return;
    }
    dismissSuggest();
  }

  function disposeSearch(): void {
    dismissSuggest();
    searchPageOpen.value = false;
    searchPageResource.reset();
    activeSearchHosts.clear();
  }

  return {
    biliSearchQuery,
    isSearchSuggestVisible,
    isSearchLoading,
    searchSuggestHeadTitle,
    searchSuggestHeadSubtitle,
    searchSuggestResults,
    searchPageOpen,
    searchPageKeyword,
    searchPageNumber,
    searchPageTotal,
    searchPageHasNext,
    searchPageLoading,
    searchPageError,
    searchPageResults,
    searchTotalPages,
    registerSearchHost,
    unregisterSearchHost,
    onSearchFocus,
    onSearchInputChange,
    onSearchSubmit,
    openVideoItem,
    openSuggestContextMenu,
    loadSearchPage,
    closeSearchPage,
    handleSearchPointerDown,
    disposeSearch,
  };
}
