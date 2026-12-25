import { computed, ref, type Ref } from "vue";
import { bilibiliChannelService } from "../services/bilibili-channel.service";
import { normalizeBiliSearchData } from "./search-result";
import { biliMiniPlayerController } from "./mini-player-store";
import type { BiliOrganizerVideoView } from "./bili-favorites-store";
import { t } from "../i18n";
import { toHttpsUrl } from "../core/url-utils";

export function useBiliSearch(
  openVideoContextMenu: (event: MouseEvent, video: BiliOrganizerVideoView, fromFolder?: boolean) => void
) {
  const biliSearchQuery = ref("");
  const isSearchSuggestVisible = ref(false);
  const isSearchLoading = ref(false);
  const searchSuggestMode = ref<"hot" | "live">("hot");
  const searchSuggestKeyword = ref("");
  const searchSuggestResults = ref<any[]>([]);
  const searchPageOpen = ref(false);
  const searchPageKeyword = ref("");
  const searchPageNumber = ref(1);
  const searchPageTotal = ref(0);
  const searchPageHasNext = ref(false);
  const searchPageLoading = ref(false);
  const searchPageError = ref("");
  const searchPageResults = ref<any[]>([]);

  let searchPageRequestId = 0;
  let suggestRequestId = 0;
  const cachedRecommendations = ref<any[]>([]);
  let cachedRecTime = 0;
  let searchDebounceTimer: any = null;
  const activeSearchHosts = new Set<HTMLElement>();

  const searchSuggestHeadTitle = computed(() => {
    return searchSuggestMode.value === "live"
      ? `🔍 关于「${searchSuggestKeyword.value}」的站内搜索`
      : "🔥 B站热门视频与猜你喜欢";
  });

  const searchSuggestHeadSubtitle = computed(() => {
    return searchSuggestMode.value === "live" ? "点击卡片小窗播放 · 回车全屏搜" : "输入关键词实时搜索 B站全站";
  });

  const searchTotalPages = computed(() =>
    Math.max(searchPageTotal.value || 0, searchPageHasNext.value ? searchPageNumber.value + 1 : searchPageNumber.value)
  );

  function registerSearchHost(el: HTMLElement | null): void {
    if (el) activeSearchHosts.add(el);
  }

  function unregisterSearchHost(el: HTMLElement | null): void {
    if (el) activeSearchHosts.delete(el);
  }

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

  async function loadRecommendations(): Promise<void> {
    searchSuggestMode.value = "hot";
    isSearchSuggestVisible.value = true;
    if (cachedRecommendations.value.length && Date.now() - cachedRecTime < 90000) {
      searchSuggestResults.value = cachedRecommendations.value;
      return;
    }
    isSearchLoading.value = true;
    try {
      const res = await fetch("https://api.bilibili.com/x/web-interface/index/top/feed/rcmd?ps=8&fresh_idx=1", { credentials: "include" });
      const json = await res.json();
      let rawList = Array.isArray(json.data?.item) ? json.data.item : [];
      if (!rawList.length) {
        const popRes = await fetch("https://api.bilibili.com/x/web-interface/popular?ps=8&pn=1", { credentials: "include" });
        const popJson = await popRes.json();
        rawList = Array.isArray(popJson.data?.list) ? popJson.data.list : [];
      }
      const mapped = rawList.map(formatBiliRawVideo).filter(Boolean);
      cachedRecommendations.value = mapped;
      cachedRecTime = Date.now();
      if (!biliSearchQuery.value.trim()) {
        searchSuggestResults.value = mapped;
      }
    } catch {
      searchSuggestResults.value = [];
    } finally {
      isSearchLoading.value = false;
    }
  }

  async function executeBiliLiveSearch(keyword: string): Promise<void> {
    const requestId = ++suggestRequestId;
    isSearchSuggestVisible.value = true;
    searchSuggestMode.value = "live";
    searchSuggestKeyword.value = keyword;
    isSearchLoading.value = true;
    try {
      let data: any = null;
      if ((window as any).LogicWeaverBiliSearchActions?.search) {
        try {
          data = { code: 0, data: normalizeBiliSearchData(await (window as any).LogicWeaverBiliSearchActions.search(keyword)) };
        } catch {}
      }
      if (!data || data.code !== 0) {
        const query = `search_type=video&keyword=${encodeURIComponent(keyword)}&page=1&page_size=12`;
        const response = await fetch(`https://api.bilibili.com/x/web-interface/search/type?${query}`, { credentials: "include" });
        data = await response.json();
      }
      if (requestId !== suggestRequestId || biliSearchQuery.value.trim() !== keyword) return;
      const rawVideos = Array.isArray(data?.data?.result) ? data.data.result : [];
      searchSuggestResults.value = rawVideos.slice(0, 10).map(formatBiliRawVideo).filter(Boolean);
    } catch {
      if (requestId === suggestRequestId) searchSuggestResults.value = [];
    } finally {
      if (requestId === suggestRequestId) isSearchLoading.value = false;
    }
  }

  function onSearchFocus(): void {
    if (biliSearchQuery.value.trim()) {
      void executeBiliLiveSearch(biliSearchQuery.value.trim());
    } else {
      void loadRecommendations();
    }
  }

  function onSearchInputChange(): void {
    const q = biliSearchQuery.value.trim();
    clearTimeout(searchDebounceTimer);
    if (!q) {
      void loadRecommendations();
      return;
    }
    searchDebounceTimer = setTimeout(() => {
      void executeBiliLiveSearch(q);
    }, 320);
  }

  function openVideoItem(item: any): void {
    isSearchSuggestVisible.value = false;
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
    searchPageRequestId++;
    searchPageLoading.value = false;
  }

  async function loadSearchPage(keyword: string, page: number): Promise<void> {
    const requestId = ++searchPageRequestId;
    searchPageOpen.value = true;
    searchPageKeyword.value = keyword;
    searchPageNumber.value = page;
    searchPageLoading.value = true;
    searchPageError.value = "";
    searchPageResults.value = [];
    searchPageTotal.value = 0;
    searchPageHasNext.value = false;
    try {
      let data: any;
      try {
        data = { code: 0, data: normalizeBiliSearchData(await bilibiliChannelService.searchActions.search(keyword, page, 20)) };
      } catch {}
      if (!data || data.code !== 0) {
        const params = new URLSearchParams({ search_type: "video", keyword, page: String(page), page_size: "20" });
        const response = await fetch(`https://api.bilibili.com/x/web-interface/search/type?${params}`, { credentials: "include" });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        data = await response.json();
      }
      if (data?.code !== 0 || !Array.isArray(data?.data?.result)) {
        throw new Error(data?.message || "B站没有返回有效的搜索结果");
      }
      if (requestId !== searchPageRequestId) return;
      const raw = data.data.result;
      searchPageResults.value = raw.map(formatBiliRawVideo).filter(Boolean);
      const totalPages = Number(data.data.numPages || data.data.num_pages || 0);
      searchPageTotal.value = Number.isFinite(totalPages) && totalPages > 0 ? Math.floor(totalPages) : 0;
      searchPageHasNext.value = searchPageTotal.value ? page < searchPageTotal.value : raw.length >= 20;
    } catch (error) {
      if (requestId === searchPageRequestId) {
        searchPageError.value = `搜索失败：${error instanceof Error ? error.message : "请稍后重试"}`;
      }
    } finally {
      if (requestId === searchPageRequestId) searchPageLoading.value = false;
    }
  }

  function onSearchSubmit(): void {
    const q = biliSearchQuery.value.trim();
    clearTimeout(searchDebounceTimer);
    suggestRequestId++;
    isSearchLoading.value = false;
    isSearchSuggestVisible.value = false;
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
    isSearchSuggestVisible.value = false;
  }

  function disposeSearch(): void {
    clearTimeout(searchDebounceTimer);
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
