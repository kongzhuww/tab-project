import { watch } from "vue";
import { pluginMarketController } from "../modules/market-store";
﻿/**
 * SearchService — 纯 TypeScript 现代化综合搜索与联想推荐服务 (Zero DOM)
 * 提纯自历史脚本 newtab-discovery.js，承接 Web/B站/GitHub/网易云 跨源检索
 */

import {
  searchController,
  searchState,
  type SearchMode,
  type SearchSuggestionItem
} from "../search/store";
import { pluginSlots } from "../sdk/slots";
import { toHttpsUrl } from "../core/url-utils";
import { rankWebCandidates, searchUrlKey, type WebCandidate } from "../search/web-ranking";
import { neteaseService } from "./netease.service";
import { bookmarksService } from "./bookmarks.service";
import { GH_SEARCH_SYNONYMS, getGitHubSearchRule } from "../github/search-rule";
import { readGitHubJson, loadGitHubReadHeaders, GitHubReadError } from "../github/api-client";
import { formatBiliCompactNumber } from "../bilibili/channel-format";
import { requestWorkspaceSearch, type WorkspaceSearchTarget } from "../search/workspace-search";
import { handoffQuickSearch, isQuickSearchPage } from '../search/quick-search-bridge';
import { runBrowserSearch } from "../search/browser-search";
import {
  searchSlots,
  enabledSearchSlots,
  buildSlotSearchUrl,
  type SearchSlotDef
} from "../search/search-slots.store";
import { hasExtensionLocalStorage, readExtensionStorage, syncMirroredValue, watchLocalStorageKeys } from "../core/storage-repo";
import { ReadSessionSlot } from "../core/read-session";

export const SEARCH_MODE_KEY = "logicweaverLauncherSearchMode";
export const SEARCH_MODES: SearchMode[] = ["web", "bilibili", "github", "netease", "qcc"];

export interface SearchHistoryItem {
  url: string;
  title: string;
  iconSrc?: string;
  sourceType: "bookmark" | "web" | "history";
  visitedAt: number;
}

const SEARCH_HISTORY_STORAGE_KEY = "logicweaver_search_click_history";

export class SearchService {
  private static instance: SearchService;
  private currentMode: SearchMode = "web";
  private suggestionEpoch = 0;
  private suggestTimer: number = 0;
  private readonly readSlot = new ReadSessionSlot();
  private biliRecCache: any[] = [];
  private clickHistory: SearchHistoryItem[] = [];
  private githubReposCache: Array<{ repo: any; searchKey: string }> | null = null;
  private githubReposPromise: Promise<Array<{ repo: any; searchKey: string }>> | null = null;

  public static getInstance(): SearchService {
    if (!SearchService.instance) {
      SearchService.instance = new SearchService();
    }
    return SearchService.instance;
  }

  private constructor() {
    this.initHistory();
    this.initMode();
    this.bindController();
    if (typeof window !== "undefined") watch(enabledSearchSlots, slots => {
      if (!slots.some(slot => slot.id === this.currentMode)) this.setMode(slots[0]?.id || "web");
    });
    watchLocalStorageKeys(["ghStarredCache"], () => {
      this.githubReposCache = null;
      this.githubReposPromise = null;
    });
  }

  private isSearchQueryUrl(url: string, title?: string): boolean {
    if (!url) return false;
    try {
      const u = new URL(url);
      const host = u.hostname.toLowerCase();
      const path = u.pathname.toLowerCase();
      if (
        (host.includes("qcc.com") && path.includes("/search")) ||
        (host.includes("bing.com") && path.includes("/search")) ||
        (host.includes("google.com") && path.includes("/search")) ||
        (host.includes("baidu.com") && (path.includes("/s") || path.includes("/search"))) ||
        (host.includes("tianyancha.com") && path.includes("/search")) ||
        (host.includes("aiqicha.baidu.com") && path.includes("/s"))
      ) {
        return true;
      }
    } catch {}
    if (title && (/^在\s*(企查查|天眼查|爱企查|Bing|百度|Google)\s*搜索/i.test(title) || /^Bing\s*搜索/i.test(title))) {
      return true;
    }
    return false;
  }

  private initHistory(): void {
    if (typeof localStorage !== "undefined") {
      try {
        const raw = localStorage.getItem(SEARCH_HISTORY_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            this.clickHistory = parsed.filter((item: any) => item && typeof item.url === "string" &&
              typeof item.title === "string" && searchUrlKey(item.url) && Number.isFinite(item.visitedAt) &&
              !this.isSearchQueryUrl(item.url, item.title))
              .sort((a, b) => b.visitedAt - a.visitedAt).slice(0, 30);
            // 自动回写清洗后的历史记录，将之前遗留在本地的引擎搜索项永久清除
            if (this.clickHistory.length !== parsed.length) {
              localStorage.setItem(SEARCH_HISTORY_STORAGE_KEY, JSON.stringify(this.clickHistory));
            }
          }
        }
      } catch {}
    }
  }

  public recordSearchClick(item: { url: string; title: string; iconSrc?: string; badge?: any }): void {
    if (!item.url || !searchUrlKey(item.url)) return;
    const cleanUrl = item.url.trim();

    // 过滤掉搜索引擎生成的结果页（如 bing.com/search、qcc.com/web/search 等查询链接），只记录具体内容网站
    if (this.isSearchQueryUrl(cleanUrl, item.title)) {
      return;
    }

    // 过滤掉已有记录，置于数组最前方
    this.clickHistory = this.clickHistory.filter(h => h.url !== cleanUrl);

    let sourceType: SearchHistoryItem["sourceType"] = "web";
    const text = item.badge?.text || "";
    if (text.includes("书签")) sourceType = "bookmark";
    else if (text.includes("提炼")) sourceType = "history";

    this.clickHistory.unshift({
      url: cleanUrl,
      title: item.title || cleanUrl,
      iconSrc: item.iconSrc,
      sourceType,
      visitedAt: Date.now()
    });

    // 最多保留 30 条真实点击足迹
    if (this.clickHistory.length > 30) {
      this.clickHistory = this.clickHistory.slice(0, 30);
    }

    if (typeof localStorage !== "undefined") {
      try {
        localStorage.setItem(SEARCH_HISTORY_STORAGE_KEY, JSON.stringify(this.clickHistory));
      } catch {}
    }
  }

  private initMode(): void {
    if (typeof localStorage !== "undefined") {
      const saved = localStorage.getItem(SEARCH_MODE_KEY) as SearchMode | null;
      if (saved && SEARCH_MODES.includes(saved)) {
        this.currentMode = saved;
      }
    }
    searchController.setMode(this.currentMode);
    if (hasExtensionLocalStorage()) {
      void readExtensionStorage([SEARCH_MODE_KEY]).then((res) => {
        const saved = res?.[SEARCH_MODE_KEY];
        if (typeof saved === "string" && saved && saved !== this.currentMode) {
          this.currentMode = saved;
          try { localStorage.setItem(SEARCH_MODE_KEY, saved); } catch {}
          searchController.setMode(saved);
        }
      }).catch(() => {});
      chrome.storage?.onChanged?.addListener?.((changes: Record<string, { newValue?: unknown }>, area: string) => {
        const next = changes?.[SEARCH_MODE_KEY]?.newValue;
        if (area === "local" && typeof next === "string" && next && next !== this.currentMode) {
          this.currentMode = next;
          try { localStorage.setItem(SEARCH_MODE_KEY, next); } catch {}
          searchController.setMode(next);
        }
      });
    }
    if (typeof window !== "undefined") {
      window.addEventListener("logicweaver:sync-restored", (ev: any) => {
        const next = ev?.detail?.[SEARCH_MODE_KEY];
        if (typeof next === "string" && next) {
          this.currentMode = next;
          try { localStorage.setItem(SEARCH_MODE_KEY, next); } catch {}
          searchController.setMode(next);
        }
      });
    }
  }

  private bindController(): void {
    searchController.setCycleModeAction(() => this.cycleMode());
    searchController.setQueryAction((query) => this.scheduleSuggestions(query));
    searchController.setClearAction(() => this.clearSuggestions());
    searchController.setSubmitAction((query) => this.submit(query));
    searchController.setFocusAction(() => this.handleFocus());
    searchController.setSuggestionClickAction((item) => this.handleSuggestionClick(item));
  }

  public getMode(): SearchMode {
    return this.currentMode;
  }

  public setMode(mode: SearchMode): void {
    const validSlot = enabledSearchSlots.value.find((s) => s.id === mode);
    if (!validSlot) {
      mode = enabledSearchSlots.value[0]?.id || "web";
    }
    this.currentMode = mode;
    void syncMirroredValue(SEARCH_MODE_KEY, mode, { rawString: true }).catch(() => {});
    searchController.setMode(mode);

    if (searchState.query.trim()) {
      this.scheduleSuggestions(searchState.query);
    } else {
      this.clearSuggestions();
    }
  }

  public cycleMode(): void {
    const slots = enabledSearchSlots.value;
    if (!slots || slots.length === 0) return;
    const idx = slots.findIndex((s) => s.id === this.currentMode);
    const nextSlot = slots[(idx + 1) % slots.length] || slots[0];
    this.setMode(nextSlot.id);
  }

  public scheduleSuggestions(query: string): void {
    clearTimeout(this.suggestTimer);
    this.readSlot.cancel();
    ++this.suggestionEpoch;
    const q = query.trim();
    if (!q) {
      this.clearSuggestions();
      if (this.currentMode === "web") void this.loadWebRecentRecommendations();
      return;
    }
    // Do not leave an old history row clickable during the search debounce.
    searchController.setSuggestions([]);

    this.suggestTimer = window.setTimeout(() => {
      void this.fetchSuggestions(q);
    }, 180);
  }

  public handleFocus(): void {
    if (searchState.query.trim()) {
      if (this.currentMode === "web") this.scheduleSuggestions(searchState.query);
      return;
    }
    if (!searchState.query.trim()) {
      if (this.currentMode === "web") {
        void this.loadWebRecentRecommendations(true);
      } else if (this.currentMode === "bilibili") {
        void this.loadBilibiliRecommendations(true);
      } else if (this.currentMode === "github") {
        void this.loadGithubRecentRecommendations(true);
      } else if (this.currentMode === "netease") {
        void this.loadNeteaseRecentRecommendations(true);
      } else if (this.currentMode === "qcc") {
        void this.loadQccRecommendations(true);
      }
    }
  }

  private clearSuggestions(): void {
    clearTimeout(this.suggestTimer);
    ++this.suggestionEpoch;
    this.readSlot.cancel();
    searchController.setSuggestions([]);
  }

  public async loadWebRecentRecommendations(_force = false): Promise<void> {
    if (this.currentMode !== "web" || searchState.query.trim()) return;
    this.initHistory();
    const seen = new Set<string>();
    const suggestions = this.clickHistory.flatMap(h => {
      const key = searchUrlKey(h.url);
      if (!key || seen.has(key)) return [];
      seen.add(key);
      return [{
        id: `hist_${encodeURIComponent(key)}`, title: h.title, meta: h.url, url: h.url,
        iconSrc: typeof h.iconSrc === "string" ? h.iconSrc : undefined,
        badge: { className: h.sourceType === "bookmark" ? "badge-bookmark" : "badge-bing",
          text: h.sourceType === "bookmark" ? "历史书签" : "历史访问", icon: "🕒" }
      }];
    }).slice(0, 10);
    searchController.setSuggestions(suggestions);
  }

  public async loadNeteaseRecentRecommendations(force = false): Promise<void> {
    const epoch = this.suggestionEpoch;
    let recent = neteaseService.getRecentSongs();
    if (!recent.length) {
      try {
        recent = await neteaseService.fetchAccountRecentSongs(10);
      } catch {}
    }
    if (epoch !== this.suggestionEpoch || this.currentMode !== "netease" || searchState.query.trim()) return;
    if (!recent.length) {
      this.clearSuggestions();
      return;
    }

    const suggestions: SearchSuggestionItem[] = recent.slice(0, 10).map((s: any) => {
      const artist = (s.artists || s.ar || []).map((a: any) => a.name).join(" / ") || "网易云音乐";
      return {
        id: `recent_${s.id}`,
        title: s.name,
        meta: artist,
        iconSrc: s.al?.picUrl || s.album?.picUrl || "assets/netease.svg",
        url: `https://music.163.com/#/song?id=${s.id}`,
        type: "netease-play",
        rawSong: s,
        badge: { className: "badge-netease", text: "最近听过", icon: "🎵" }
      };
    });

    if (epoch === this.suggestionEpoch && !searchState.query.trim() && this.currentMode === "netease") {
      searchController.setSuggestions(suggestions);
      searchController.setSuggestionsVisible(true);
    }
  }

  public async fetchSuggestions(query: string): Promise<void> {
    clearTimeout(this.suggestTimer);
    ++this.suggestionEpoch;
    const session = this.readSlot.begin();
    const signal = session.signal;

    try {
      if (this.currentMode === "bilibili") {
        await this.fetchBilibiliSuggestions(query, signal);
      } else if (this.currentMode === "github") {
        await this.fetchGithubSuggestions(query, signal);
      } else if (this.currentMode === "netease") {
        await this.fetchNeteaseSuggestions(query, signal);
      } else if (this.currentMode === "qcc") {
        await this.fetchQccSuggestions(query);
      } else if (this.currentMode === "web") {
        await this.fetchWebSuggestions(query, signal);
      } else {
        await this.fetchCustomSlotSuggestions(query, signal);
      }
    } catch (err: any) {
      if (session.current() && err.name !== "AbortError") {
        console.warn("[SearchService] Fetch suggestions error:", err);
      }
    } finally {
      session.finish();
    }
  }

  private async fetchBilibiliSuggestions(keyword: string, signal: AbortSignal): Promise<void> {
    const url = `https://api.bilibili.com/x/web-interface/search/type?search_type=video&keyword=${encodeURIComponent(keyword)}&page=1&page_size=10`;
    const res = await fetch(url, { signal });
    const data = await res.json();
    if (signal.aborted) return;

    const videos = Array.isArray(data?.data?.result) ? data.data.result : [];
    const suggestions: SearchSuggestionItem[] = videos.slice(0, 8).map((item: any) => {
      const bvid = item.bvid || (item.param && String(item.param).startsWith("BV") ? item.param : "");
      const cleanTitle = (item.title || "").replace(/<[^>]+>/g, "");
      const pic = toHttpsUrl(item.pic);
      return {
        id: bvid,
        title: cleanTitle,
        meta: `${item.author || ""} · ${item.play ? item.play + "播放" : ""}`,
        iconSrc: pic,
        url: `https://www.bilibili.com/video/${bvid}`,
        badge: { className: "badge-bilibili", text: "B站", icon: "📺" }
      };
    });

    suggestions.unshift({
      id: `search-${keyword}`,
      title: `在 B站 搜索 “${keyword}”`,
      meta: "按 Enter 或点击在插件内搜索视频",
      iconSrc: "assets/bilibili.svg",
      type: "bilibili-search-trigger",
      rawQuery: keyword
    });

    searchController.setSuggestions(suggestions);
  }

  public async loadBilibiliRecommendations(force = false): Promise<void> {
    const epoch = this.suggestionEpoch;
    if (this.biliRecCache.length) {
      if (epoch === this.suggestionEpoch && !searchState.query.trim() && this.currentMode === "bilibili") {
        searchController.setSuggestions(this.biliRecCache);
        searchController.setSuggestionsVisible(true);
      }
      return;
    }

    try {
      const res = await fetch("https://api.bilibili.com/x/web-interface/index/top/rcmd?fresh_type=3&feed_version=V8&fresh_idx_1h=1&fetch_row=1&fresh_idx=1&brush=1");
      const data = await res.json();
      if (data?.code === 0 && Array.isArray(data?.data?.item)) {
        const suggestions: SearchSuggestionItem[] = data.data.item.slice(0, 6).map((item: any) => {
          const bvid = item.bvid || "";
          const pic = toHttpsUrl(item.pic);
          const ownerName = item.owner?.name || "";
          return {
            id: bvid,
            title: item.title || "",
            meta: `${ownerName} · 推荐视频`,
            iconSrc: pic,
            url: `https://www.bilibili.com/video/${bvid}`,
            badge: { className: "badge-bilibili", text: "B站", icon: "📺" }
          };
        });
        this.biliRecCache = suggestions;
        if (epoch === this.suggestionEpoch && !searchState.query.trim() && this.currentMode === "bilibili") {
          searchController.setSuggestions(suggestions);
          searchController.setSuggestionsVisible(true);
        }
      }
    } catch {}
  }

  private async getLocalGithubRepoEntries(): Promise<Array<{ repo: any; searchKey: string }>> {
    if (this.githubReposCache) return this.githubReposCache;
    if (this.githubReposPromise) return this.githubReposPromise;
    if (!hasExtensionLocalStorage()) return [];
    const req = readExtensionStorage(["ghStarredCache"])
      .then((stored) => {
        const cached = stored?.ghStarredCache as any;
        const entries: Array<{ repo: any; searchKey: string }> = [];
        if (cached?.pages && typeof cached.pages === "object") {
          for (const items of Object.values(cached.pages)) {
            if (!Array.isArray(items)) continue;
            for (const r of items) {
              const name = String(r?.name || r?.full_name || "").toLowerCase();
              const fullName = String(r?.full_name || "").toLowerCase();
              const desc = String(r?.description || "").toLowerCase();
              entries.push({ repo: r, searchKey: `${fullName}\0${name}\0${desc}` });
            }
          }
        }
        this.githubReposCache = entries;
        return entries;
      })
      .catch(() => [])
      .finally(() => {
        if (this.githubReposPromise === req) this.githubReposPromise = null;
      });
    this.githubReposPromise = req;
    return req;
  }

  public async loadGithubRecentRecommendations(force = false): Promise<void> {
    const epoch = this.suggestionEpoch;
    const entries = await this.getLocalGithubRepoEntries();
    if (epoch !== this.suggestionEpoch || this.currentMode !== "github" || searchState.query.trim()) return;
    if (!entries.length) {
      this.clearSuggestions();
      return;
    }
    const suggestions: SearchSuggestionItem[] = entries.slice(0, 8).map(({ repo: r }) => ({
      id: `gh-rec-${r.id || r.name}`,
      title: r.full_name || r.name,
      meta: `${r.description || "已星标仓库"} · ⭐ ${formatBiliCompactNumber(r.stargazers_count || 0)}${r.language ? " · " + r.language : ""}`,
      iconSrc: r.owner?.avatar_url || "assets/nav-github.svg",
      url: r.html_url || `https://github.com/${r.full_name || r.name}`,
      badge: { className: "badge-github", text: "星标项目", icon: "★" }
    }));
    searchController.setSuggestions(suggestions);
    searchController.setSuggestionsVisible(true);
  }

  private async fetchGithubSuggestions(keyword: string, signal: AbortSignal): Promise<void> {
    const entries = await this.getLocalGithubRepoEntries();
    if (signal.aborted) return;

    const q = keyword.trim().toLowerCase();
    const matched: any[] = [];
    for (let i = 0; i < entries.length && matched.length < 6; i++) {
      if (entries[i].searchKey.includes(q)) matched.push(entries[i].repo);
    }

    const suggestions: SearchSuggestionItem[] = matched.map((r: any) => ({
      id: String(r.id || r.name),
      title: r.full_name || r.name,
      meta: `${r.description || "已星标仓库"} · ⭐ ${formatBiliCompactNumber(r.stargazers_count || 0)}`,
      iconSrc: r.owner?.avatar_url || "assets/nav-github.svg",
      url: r.html_url || `https://github.com/${r.full_name || r.name}`,
      badge: { className: "badge-github", text: "已星标", icon: "★" }
    }));

    const rule = getGitHubSearchRule();
    const ruleNames: Record<string, string> = { exact: "精确", fuzzy: "模糊", topic: "标签", smart: "智能" };
    const ruleIcons: Record<string, string> = { exact: "🎯", fuzzy: "🌊", topic: "🏷️", smart: "✨" };
    const ruleName = ruleNames[rule] || "精确";
    const ruleIcon = ruleIcons[rule] || "🎯";

    suggestions.unshift({
      id: `gh-search-${keyword}`,
      title: `在 GitHub 搜索 “${keyword}”`,
      meta: "按 Enter 或点击在插件内搜索仓库",
      iconSrc: "assets/nav-github.svg",
      type: "github-search-trigger",
      rawQuery: keyword,
      badge: { className: "badge-github", text: ruleName, icon: ruleIcon }
    });

    if (!signal.aborted) searchController.setSuggestions(suggestions);
  }

  public async searchGithubOnline(keyword: string): Promise<void> {
    const q = keyword.trim();
    if (!q) return;
    const epoch = ++this.suggestionEpoch, mode = this.currentMode;
    const session = this.readSlot.begin({
      isCurrent: () => epoch === this.suggestionEpoch && mode === this.currentMode && searchState.query.trim() === q
    });
    const current = () => session.current();

    const rule = getGitHubSearchRule();
    const ruleNames: Record<string, string> = { exact: "精确", fuzzy: "模糊", topic: "标签", smart: "智能" };
    const ruleIcons: Record<string, string> = { exact: "🎯", fuzzy: "🌊", topic: "🏷️", smart: "✨" };
    const ruleName = ruleNames[rule] || "精确";
    const ruleIcon = ruleIcons[rule] || "🎯";

    searchController.setSuggestions([
      {
        id: "gh-search-loading",
        title: `正在以「${ruleName}」模式搜索 GitHub 仓库…`,
        meta: `关键词：“${q}”，请稍候…`,
        iconSrc: "assets/nav-github.svg",
        badge: { className: "badge-github", text: "搜索中", icon: "⏳" }
      }
    ]);
    searchController.setSuggestionsVisible(true);

    let ghQuery = q;
    if (rule === "exact") {
      ghQuery = `"${q}" in:name,description`;
    } else if (rule === "topic") {
      ghQuery = `topic:${q.replace(/\s+/g, "-")}`;
    } else if (rule === "smart") {
      const synonyms = (GH_SEARCH_SYNONYMS as any)[q.toLowerCase()] || [];
      if (synonyms.length > 0) {
        ghQuery = `${q} ${synonyms.slice(0, 3).join(" OR ")}`;
      }
    }

    try {
      const headers = await loadGitHubReadHeaders(session.signal);
      if (!current()) return;
      const { data } = await readGitHubJson<{ items?: unknown }>(`/search/repositories?q=${encodeURIComponent(ghQuery)}&sort=stars&order=desc&per_page=10`, { headers, signal: session.signal, maxBytes: 1024 * 1024 });
      if (!current()) return;
      if (!Array.isArray(data?.items)) throw new GitHubReadError("format", "GitHub 搜索响应格式异常，没有当作空结果。");
      const items: any[] = data.items;

      if (!items.length) {
        searchController.setSuggestions([
          {
            id: `gh-empty-${q}`,
            title: `未找到与 “${q}” 相关的 GitHub 仓库`,
            meta: "可点击切换右侧规则（精确/模糊/标签/智能）或按 Enter 网页直达",
            iconSrc: "assets/nav-github.svg",
            url: `https://github.com/search?q=${encodeURIComponent(q)}`,
            badge: { className: "badge-github", text: "无结果", icon: "∅" }
          }
        ]);
        return;
      }

      const results: SearchSuggestionItem[] = items.map((r: any) => ({
        id: `gh-online-${r.id}`,
        title: r.full_name || r.name,
        meta: `${r.description || "暂无描述"} · ⭐ ${formatBiliCompactNumber(r.stargazers_count || 0)}${r.language ? " · " + r.language : ""}`,
        iconSrc: r.owner?.avatar_url || "assets/nav-github.svg",
        url: r.html_url || `https://github.com/${r.full_name || r.name}`,
        badge: { className: "badge-github", text: ruleName, icon: ruleIcon }
      }));

      results.unshift({
        id: `gh-header-${q}`,
        title: `GitHub「${ruleName}」搜索结果 (${items.length} 个)`,
        meta: "点击仓库条目直接访问 · 回车可在 GitHub 网页完整查看",
        iconSrc: "assets/nav-github.svg",
        url: `https://github.com/search?q=${encodeURIComponent(q)}`,
        badge: { className: "badge-github", text: "回车直达", icon: "↵" }
      });

      searchController.setSuggestions(results);
      searchController.setSuggestionsVisible(true);
    } catch (err: unknown) {
      if (!current()) return;
      searchController.setSuggestions([
        {
          id: `gh-error-${q}`,
          title: `GitHub 检索失败：${err instanceof GitHubReadError ? err.message : "响应处理异常"}`,
          meta: "请按具体错误检查账号、权限或网络；按 Enter 可直接跳转网页版搜索",
          iconSrc: "assets/nav-github.svg",
          url: `https://github.com/search?q=${encodeURIComponent(q)}`,
          badge: { className: "badge-github", text: "网页重试", icon: "⚠" }
        }
      ]);
      searchController.setSuggestionsVisible(true);
    } finally {
      session.finish();
    }
  }

  private async fetchNeteaseSuggestions(keyword: string, signal: AbortSignal): Promise<void> {
    try {
      const url = `https://music.163.com/api/search/get/web?csrf_token=&hlpretag=&hlposttag=&s=${encodeURIComponent(keyword)}&type=1&offset=0&total=true&limit=8`;
      const res = await fetch(url, { signal });
      const data = await res.json();
      if (signal.aborted) return;

      const songs = data.result?.songs || [];
      const suggestions: SearchSuggestionItem[] = songs.map((s: any) => ({
        id: `ne_${s.id}`,
        title: s.name,
        meta: (s.artists || []).map((a: any) => a.name).join(" / ") || "网易云音乐",
        iconSrc: "assets/netease.svg",
        type: "netease-search-trigger",
        rawQuery: s.name,
        badge: { className: "badge-netease", text: "网易云", icon: "🎵" }
      }));

      suggestions.unshift({
        id: `ne-search-${keyword}`,
        title: `在 网易云音乐 搜索 “${keyword}”`,
        meta: "按 Enter 或点击在网易云插件内搜索",
        iconSrc: "assets/netease.svg",
        type: "netease-search-trigger",
        rawQuery: keyword
      });

      searchController.setSuggestions(suggestions);
    } catch {}
  }

  private async fetchWebSuggestions(keyword: string, signal: AbortSignal): Promise<void> {
    if (!keyword.trim() || signal.aborted) return;
    const candidates: WebCandidate[] = [];
    const iconFor = (url: string) => {
      try { return chrome.runtime.getURL(`_favicon/?pageUrl=${encodeURIComponent(url)}&size=32`); } catch { return undefined; }
    };
    const publish = () => {
      if (signal.aborted) return;
      const suggestions = rankWebCandidates(keyword, candidates);
      suggestions.push({
        id: `browser-search-${keyword}`,
        title: `网页搜索 “${keyword}”`,
        meta: "按 Enter 使用浏览器默认搜索引擎检索",
        type: "browser-search",
        rawQuery: keyword,
        badge: { className: "badge-bing", text: "网页搜索", icon: "⌕" }
      });
      searchController.setSuggestions(suggestions);
    };
    this.initHistory();
    for (const h of this.clickHistory) candidates.push({
      source: "history", visitedAt: h.visitedAt,
      item: { id: `hist_${encodeURIComponent(h.url)}`, title: h.title, meta: h.url, url: h.url,
        iconSrc: typeof h.iconSrc === "string" ? h.iconSrc : iconFor(h.url),
        badge: { className: "badge-bing", text: "历史", icon: "🕒" } }
    });
    publish(); // History suggestions are usable while the bookmark worker runs.
    if (typeof chrome !== "undefined" && chrome.bookmarks?.search) {
      try {
        let bookmarks = await bookmarksService.searchBookmarksViaWorker(keyword, 100, signal);
        if (signal.aborted) return;
        if (bookmarks === null) bookmarks = await chrome.bookmarks.search(keyword);
        if (signal.aborted) return;
        const ignored = await bookmarksService.getIgnoredFolders();
        await bookmarksService.ensureBookmarkData();
        if (signal.aborted) return;
        const folderMap = bookmarksService.getBookmarkFolderMap();
        for (const bookmark of bookmarks || []) {
          if (!bookmark.url || bookmarksService.isBookmarkIgnored(bookmark, ignored, folderMap)) continue;
          candidates.push({ source: "bookmark", fuzzyMatch: true, item: {
            id: `bm_${bookmark.id}`, title: bookmark.title || bookmark.url, meta: bookmark.url, url: bookmark.url,
            bookmarkId: String(bookmark.id),
            iconSrc: iconFor(bookmark.url), badge: { className: "badge-bookmark", text: "书签", icon: "🔖" }
          } });
        }
      } catch { /* Keep already available history and sites; cancellation is checked before publishing. */ }
    }
    if (signal.aborted) return;
    publish();
    const extra = await pluginSlots.querySearchProviders(keyword, signal);
    if (signal.aborted) return;
    for (const item of extra) candidates.push({ item, source: "plugin", fuzzyMatch: true });
    if (extra.length) publish();
  }

  public async loadQccRecommendations(force = false): Promise<void> {
    const suggestions: SearchSuggestionItem[] = [
      {
        id: "qcc-hot-1",
        title: "查知名科技企业（腾讯、阿里、字节…）",
        meta: "输入企业名称按回车直接进入企查查",
        iconSrc: "",
        url: "https://www.qcc.com/",
        badge: { className: "badge-qcc", text: "企查查", icon: "🏢" }
      },
      {
        id: "qcc-hot-2",
        title: "查法定代表人 / 股东高管",
        meta: "直接输入人名 + 公司名组合查询",
        iconSrc: "",
        url: "https://www.qcc.com/",
        badge: { className: "badge-qcc", text: "查老板", icon: "👤" }
      },
      {
        id: "qcc-hot-3",
        title: "查企业统一社会信用代码 / 税号",
        meta: "输入 18 位信用代码精准验真",
        iconSrc: "",
        url: "https://www.qcc.com/",
        badge: { className: "badge-qcc", text: "查税号", icon: "📄" }
      }
    ];

    if (force || (!searchState.query.trim() && this.currentMode === "qcc")) {
      searchController.setSuggestions(suggestions);
      searchController.setSuggestionsVisible(true);
    }
  }

  private async fetchQccSuggestions(keyword: string): Promise<void> {
    const kw = keyword.trim();
    if (!kw) {
      searchController.setSuggestions([]);
      return;
    }

    const suggestions: SearchSuggestionItem[] = [
      {
        id: `qcc-${kw}`,
        title: `在 企查查 搜索 “${kw}”`,
        meta: "按 Enter 或点击直达企查查企业结果",
        url: `https://www.qcc.com/web/search?key=${encodeURIComponent(kw)}`,
        badge: { className: "badge-qcc", text: "企查查", icon: "🏢" }
      },
      {
        id: `tyc-${kw}`,
        title: `在 天眼查 搜索 “${kw}”`,
        meta: "天眼查企业商业征信与工商档案",
        url: `https://www.tianyancha.com/search?key=${encodeURIComponent(kw)}`,
        badge: { className: "badge-tyc", text: "天眼查", icon: "👁️" }
      },
      {
        id: `aqc-${kw}`,
        title: `在 爱企查 搜索 “${kw}”`,
        meta: "百度爱企查免费基础工商信息查询",
        url: `https://aiqicha.baidu.com/s?q=${encodeURIComponent(kw)}`,
        badge: { className: "badge-aqc", text: "爱企查", icon: "🔍" }
      }
    ];

    searchController.setSuggestions(suggestions);
  }

  private async fetchCustomSlotSuggestions(keyword: string, signal: AbortSignal): Promise<void> {
    const kw = keyword.trim();
    if (!kw) {
      searchController.setSuggestions([]);
      return;
    }
    const slot = searchSlots.value.find((s) => s.id === this.currentMode);
    if (!slot) {
      await this.fetchWebSuggestions(keyword, signal);
      return;
    }

    const suggestions: SearchSuggestionItem[] = [];

    // 第一项：直达搜索
    suggestions.push({
      id: `${slot.id}-${kw}`,
      title: `在 ${slot.name} 搜索 “${kw}”`,
      meta: `按 Enter 或点击在新标签页立即检索`,
      iconSrc: slot.iconType === "svg" ? slot.iconValue : undefined,
      url: buildSlotSearchUrl(slot, kw),
      badge: {
        className: "badge-custom",
        text: slot.name,
        icon: slot.iconType !== "svg" ? slot.iconValue : "⌕"
      }
    });

    // 如果配置了自定义建议接口
    if (slot.suggestUrl) {
      try {
        const suggestUrl = slot.suggestUrl.replace(/\{query\}/g, encodeURIComponent(kw));
        const res = await fetch(suggestUrl, { signal });
        const data = await res.json();
        if (Array.isArray(data) && Array.isArray(data[1])) {
          for (const item of data[1].slice(0, 6)) {
            if (typeof item === "string" && item.trim()) {
              suggestions.push({
                id: `${slot.id}-sug-${item}`,
                title: item,
                meta: `${slot.name} 联想词`,
                url: buildSlotSearchUrl(slot, item),
                badge: {
                  className: "badge-custom",
                  text: slot.name,
                  icon: "⌕"
                }
              });
            }
          }
        }
      } catch {}
    }

    if (!signal.aborted) {
      searchController.setSuggestions(suggestions);
    }
  }

  public submit(query?: string): void {
    const q = (query !== undefined ? query : searchState.query).trim();
    if (!q) return;

    if (this.currentMode === "bilibili" || this.currentMode === "github" || this.currentMode === "netease") {
      void this.openWorkspaceSearch(this.currentMode, q);
    } else if (this.currentMode === "qcc") {
      this.openUrl(`https://www.qcc.com/web/search?key=${encodeURIComponent(q)}`);
    } else {
      // 检查是否为自定义搜索栏位
      const customSlot = searchSlots.value.find((s) => s.id === this.currentMode);
      if (customSlot && !customSlot.isBuiltin) {
        this.openUrl(buildSlotSearchUrl(customSlot, q));
        return;
      }

      // 网址直接打开，否则通过 Chrome Search API 使用浏览器默认搜索引擎
      if (/^(https?:\/\/|[a-z0-9-]+\.[a-z]{2,})/i.test(q)) {
        const url = /^https?:\/\//i.test(q) ? q : `https://${q}`;
        this.openUrl(url);
      } else {
        runBrowserSearch(q);
      }
    }
  }

  public handleSuggestionClick(item: any): void {
    if (item.type === "browser-search" && item.rawQuery) {
      runBrowserSearch(item.rawQuery);
      return;
    }
    if (item.type === "open-settings") {
      void import("../core/window-manager.store").then(({ windowManagerController }) => {
        windowManagerController.open("settings");
      });
      return;
    }
    if ((item.type === "github-search-trigger" || item.type === "bilibili-search-trigger") && item.rawQuery) {
      void this.openWorkspaceSearch(item.type === "github-search-trigger" ? "github" : "bilibili", item.rawQuery);
      return;
    }
    if (item.type === "netease-search-trigger" && item.rawQuery) {
      void this.openWorkspaceSearch("netease", item.rawQuery);
      return;
    }
    if (item.type === "netease-play" && item.rawSong) {
      if (isQuickSearchPage()) { void this.openWorkspaceSearch('netease', item.title); return; }
      const win = typeof window !== "undefined" ? (window as any) : null;
      if (typeof win?.LogicWeaverHomeMusic?.playNeteaseTrack === "function") {
        win.LogicWeaverHomeMusic.playNeteaseTrack(item.rawSong);
        return;
      }
    }
    // 🌟 核心记录：只要用户从推荐或搜索结果中点击了某个网站，立即记录并持久化到历史中！
    if (item.url) {
      this.recordSearchClick(item);
      this.openUrl(item.url);
    } else {
      this.submit(item.title);
    }
  }

  private async openWorkspaceSearch(target: WorkspaceSearchTarget, keyword: string): Promise<void> {
    this.readSlot.cancel();
    searchController.setSuggestionsVisible(false);
    const module = target === "github" ? "card-github" : target === "bilibili" ? "daily-bilibili" : "music";
    if (!pluginMarketController.isInstalled(module)) {
      const slot = searchSlots.value.find(item => item.id === target);
      if (slot) this.openUrl(buildSlotSearchUrl(slot, keyword));
      return;
    }
    if (isQuickSearchPage()) {
      try { await handoffQuickSearch({target,keyword,githubRule:target === 'github' ? getGitHubSearchRule() : undefined}); }
      catch (error) {
        searchController.setSuggestions([{id:'workspace-search-error',title:error instanceof Error ? error.message : '打开插件搜索失败',meta:'请稍后重试',badge:{className:'badge-qcc',text:'提示',icon:'⚠'}}]);
      }
      return;
    }
    requestWorkspaceSearch(target, keyword);
    if (target === 'netease') {
      const { windowManagerController } = await import('../core/window-manager.store');
      windowManagerController.open('music');
      return;
    }
    const { fullscreenCardsController } = await import("../core/fullscreen-cards.store");
    fullscreenCardsController.enter(target === "github" ? "card-github" : "daily-bilibili");
  }

  private openUrl(url: string): void {
    if (typeof chrome !== "undefined" && chrome.tabs?.create) {
      chrome.tabs.create({ url, active: true });
    } else {
      window.open(url, "_blank");
    }
  }
}

export const searchService = SearchService.getInstance();
