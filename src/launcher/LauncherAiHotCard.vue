<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, computed } from "vue";
import { aihotViewerController } from "../viewers/store";
import { clockState } from "../clock/store";
import { getHomeWidgetFontFamily } from "../modules/widget-font-store";
import { getWidgetSkin } from "../modules/widget-skin-store";
import { getGlassSurfaceProps } from "../toolkit";
import { withDeadlineSignal } from "../core/http-timeout";
import { t, currentLanguage } from "../i18n";
import { CustomSelect, SegmentedTabs } from "../sdk/ui";
import { useAiHotMotion } from "./useAiHotMotion";
import { parseRss, rssUrl, type RssArticle } from "../aihot/rss";
import AiHotArticleContextMenu from "../aihot/AiHotArticleContextMenu.vue";
import { ensureOriginPermission } from "../core/origin-permissions";
import { hasExtensionLocalStorage, readExtensionStorage, syncMirroredValue, writeExtensionStorage } from "../core/storage-repo";

const aihotGlass = getGlassSurfaceProps({ active: true, blur: 22, saturate: 165, radius: 18 });
const aihotTypographyStyle = computed(() => ({
  ...aihotGlass.style,
  "--lw-glass-opacity-scale": "calc(var(--news-opacity, 0.94) / 0.94)",
  fontFamily: getHomeWidgetFontFamily("home-aihot"),
}));

interface AiHotNewsItem {
  id: string;
  title: string;
  originalTitle?: string;
  summary?: string;
  category?: string;
  sourceName?: string;
  source?: { name?: string };
  publishedAt?: string;
  published?: string;
  links?: { original?: string; aihot?: string };
  url?: string;
}

interface RssChannel {
  name: string;
  url: string;
}

const FEED_WINDOW_KEY = "lw-aihot-feed-window";
const RSS_CHANNELS_KEY = "lw-rss-channels-v1";
const RSS_SELECTED_KEY = "lw-rss-selected-v1";

const CATEGORY_KEYS: Record<string, string> = {
  "ai-models": "aihot.card.cat.models",
  "ai-products": "aihot.card.cat.products",
  "industry": "aihot.card.cat.industry",
  "paper": "aihot.card.cat.paper",
  "tip": "aihot.card.cat.tip",
  "code": "aihot.card.cat.code",
  "hardware": "aihot.card.cat.hardware",
  "robot": "aihot.card.cat.robot"
};

function readFeedWindow(): "24h" | "7d" {
  try {
    return localStorage.getItem(FEED_WINDOW_KEY) === "7d" ? "7d" : "24h";
  } catch {
    return "24h";
  }
}

function readRssChannels(): RssChannel[] {
  try {
    const data = JSON.parse(localStorage.getItem(RSS_CHANNELS_KEY) || "[]");
    return Array.isArray(data)
      ? data.filter((entry: any) => typeof entry?.name === "string" && rssUrl(entry.url) === entry.url)
      : [];
  } catch {
    return [];
  }
}

function readSelectedRss(channels: RssChannel[]): string {
  try {
    const saved = localStorage.getItem(RSS_SELECTED_KEY) || "";
    return channels.some((ch) => ch.url === saved) ? saved : "";
  } catch {
    return "";
  }
}

const newsPool = ref<AiHotNewsItem[]>([]);
const feedWindow = ref<"24h" | "7d">(readFeedWindow());
const feedHasMore = ref(false);
const feedNextCursor = ref("");
const isLoadingMore = ref(false);
const pageOffset = ref(0);
const pageSize = 6;
const isLoading = ref(true);
const errorMessage = ref("");

const rssChannels = ref<RssChannel[]>(readRssChannels());
const selectedRssUrl = ref(readSelectedRss(rssChannels.value));
const rssArticles = ref<RssArticle[]>([]);
const rssLoading = ref(false);
const rssError = ref("");
const rssNeedsPermission = ref(false);
const currentRssChannel = computed(() => rssChannels.value.find((ch) => ch.url === selectedRssUrl.value) || null);
const isRssMode = computed(() => Boolean(currentRssChannel.value));
const { feedPanelRef, stopFeedMotion, reveal, fadeOut } = useAiHotMotion();
let pendingWindowSwitch = false;
let channelSelection = 0;

const channelSelectOptions = computed(() => [
  { value: "", label: "AI HOT" },
  ...rssChannels.value.map((ch) => ({ value: ch.url, label: ch.name })),
]);

const feedWindowOptions = computed(() => [
  { value: "24h", label: t("aihot.window.24h") },
  { value: "7d", label: t("aihot.window.7d") },
]);

const articleMenu = ref<{
  item?: AiHotNewsItem;
  title: string;
  url: string;
  x: number;
  y: number;
  hasViewer: boolean;
} | null>(null);

function getItemTitle(it: AiHotNewsItem): string {
  if (currentLanguage.value === "en" && it.originalTitle) {
    return it.originalTitle;
  }
  return it.title;
}

function getItemSourceName(it: AiHotNewsItem): string {
  const name = it.source?.name || it.sourceName || "AI HOT";
  if (currentLanguage.value === "en") {
    if (name.includes("：")) {
      const parts = name.split("：");
      return parts[0].trim();
    }
  }
  return name;
}

function getItemUrl(it: AiHotNewsItem): string {
  return it.links?.original || it.links?.aihot || it.url || "#";
}

function getCategoryName(it: AiHotNewsItem): string {
  if (!it.category) return "";
  const key = CATEGORY_KEYS[it.category];
  if (key) {
    try { return t(key as any); } catch {}
  }
  return it.category;
}

// 排序与筛选：若在英文模式下，优先将具备原生英文标题（originalTitle）或来自海外技术源的文章排在前面
const displayedPool = computed(() => {
  if (currentLanguage.value !== "en") {
    return newsPool.value;
  }
  return [...newsPool.value].sort((a, b) => {
    const aEn = Boolean(a.originalTitle && /[a-zA-Z]{3,}/.test(a.originalTitle));
    const bEn = Boolean(b.originalTitle && /[a-zA-Z]{3,}/.test(b.originalTitle));
    if (aEn && !bEn) return -1;
    if (!aEn && bEn) return 1;
    return 0;
  });
});

const activeTotalCount = computed(() => (isRssMode.value ? rssArticles.value.length : displayedPool.value.length));
const totalPages = computed(() => Math.max(1, Math.ceil(activeTotalCount.value / pageSize)));
const currentPage = computed(() => Math.min(Math.floor(pageOffset.value / pageSize) + 1, totalPages.value));
const canGoPrev = computed(() => currentPage.value > 1);
const canGoNext = computed(() =>
  isRssMode.value
    ? currentPage.value < totalPages.value
    : currentPage.value < totalPages.value || (feedHasMore.value && Boolean(feedNextCursor.value))
);
const showPagination = computed(() =>
  isRssMode.value
    ? rssArticles.value.length > pageSize
    : displayedPool.value.length > pageSize || feedHasMore.value
);

const pagedNewsItems = computed(() => {
  const start = (currentPage.value - 1) * pageSize;
  return displayedPool.value.slice(start, start + pageSize);
});

const pagedRssItems = computed(() => {
  const start = (currentPage.value - 1) * pageSize;
  return rssArticles.value.slice(start, start + pageSize);
});

function formatTime(it: AiHotNewsItem): string {
  const raw = it.publishedAt || it.published || "";
  if (!raw) return currentLanguage.value === "en" ? "Latest" : "最新";
  const num = Number(raw);
  const d = Number.isFinite(num) && num > 0 ? new Date(num > 1e12 ? num : num * 1000) : new Date(raw);
  if (isNaN(d.getTime())) return String(raw).slice(0, 16) || (currentLanguage.value === "en" ? "Latest" : "最新");
  const pad = (n: number) => String(n).padStart(2, "0");
  const year = d.getFullYear();
  const month = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  const hours = pad(d.getHours());
  const minutes = pad(d.getMinutes());
  return `${year}-${month}-${day} ${hours}:${minutes}`;
}

// 内置权威离线精选资讯兜底（保障 0 毫秒首屏瞬时直出与弱网/无网可用）
const FALLBACK_AIHOT_NEWS: AiHotNewsItem[] = [
  {
    id: "fb-1",
    title: "DeepSeek 发布新一代推理与开源模型架构，算力能效与推理表现获全球瞩目",
    originalTitle: "DeepSeek Unveils Next-Generation Open Reasoning Architecture",
    summary: "新一代模型在长文本理解、复杂数学推导与代码生成领域实现大幅跃升，全面革新开源生态格局与部署成本。",
    category: "ai-models",
    sourceName: "AI Research",
    publishedAt: new Date(Date.now() - 3600000).toISOString(),
    links: { original: "https://aihot.news" },
    url: "https://aihot.news"
  },
  {
    id: "fb-2",
    title: "Anthropic 正式推出 Claude 3.7 Sonnet 混合推理模型与交互演进",
    originalTitle: "Anthropic Releases Claude 3.7 Sonnet with Hybrid Reasoning",
    summary: "业界首创结合瞬时直答与长思维链展开模式，兼顾极速响应与深层次逻辑推理，编码能力刷新多项基准。",
    category: "ai-models",
    sourceName: "Anthropic Blog",
    publishedAt: new Date(Date.now() - 7200000).toISOString(),
    links: { original: "https://aihot.news" },
    url: "https://aihot.news"
  },
  {
    id: "fb-3",
    title: "OpenAI 发布 GPT-4.5 预研与多模态感知前沿技术进展报告",
    originalTitle: "OpenAI Frontier Multimodal & System Progress Technical Brief",
    summary: "更大规模的世界知识储备与常识对齐，进一步缩减幻觉率，带来更自然的上下文情感感知与工具调用精度。",
    category: "industry",
    sourceName: "OpenAI Research",
    publishedAt: new Date(Date.now() - 10800000).toISOString(),
    links: { original: "https://aihot.news" },
    url: "https://aihot.news"
  },
  {
    id: "fb-4",
    title: "具身智能开源机器人开源框架发布，多模态大模型进入物理现实交互新阶段",
    originalTitle: "End-to-End Embodied AI Framework Advances Dexterous Manipulation",
    summary: "从视觉语言感知到肢体灵巧操作的端到端神经驱动方案，大幅降低机器人动作泛化与仿真学习门槛。",
    category: "robot",
    sourceName: "Robotics Weekly",
    publishedAt: new Date(Date.now() - 14400000).toISOString(),
    links: { original: "https://aihot.news" },
    url: "https://aihot.news"
  },
  {
    id: "fb-5",
    title: "AI 编程智能体大规模落地开发团队，软件工程流水线迈向全面自动化",
    originalTitle: "Autonomous Coding Agents Reshape Modern Software Engineering Pipelines",
    summary: "代码检索、自动修复测试用例、全景架构审查及一键重构工具已无缝嵌入主流 IDE 与 Git 工作流。",
    category: "code",
    sourceName: "Hacker News",
    publishedAt: new Date(Date.now() - 18000000).toISOString(),
    links: { original: "https://aihot.news" },
    url: "https://aihot.news"
  },
  {
    id: "fb-6",
    title: "多模态大模型芯片与集群能效优化报告：端侧低功耗推理成为新焦点",
    originalTitle: "Edge LLM Acceleration & Speculative Decoding Efficiency Report",
    summary: "混合量化与投机解码技术走向成熟，在普通消费级终端与嵌入式边缘硬件上实现高质量全尺寸模型流畅运行。",
    category: "hardware",
    sourceName: "Semiconductor Insights",
    publishedAt: new Date(Date.now() - 21600000).toISOString(),
    links: { original: "https://aihot.news" },
    url: "https://aihot.news"
  }
];

function tryReadCachedNews(): AiHotNewsItem[] {
  // 1. 尝试从共享 feedArticles 获取
  const win = typeof window !== "undefined" ? (window as any) : null;
  const sharedArticles = win?.LogicWeaverAihotFeed?.getState?.()?.feedArticles;
  if (Array.isArray(sharedArticles) && sharedArticles.length) {
    return sharedArticles;
  }

  // 2. 多级读取本地存储
  const candidateKeys = [
    "newtab_aihot_items_v2",
    "lw-aihot-cached-feed-all-24h-v1",
    "lw-aihot-cached-feed-v1"
  ];
  for (const key of candidateKeys) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
        if (parsed && Array.isArray(parsed.items) && parsed.items.length) return parsed.items;
      }
    } catch {}
  }
  return [];
}

let aiHotServicePromise: Promise<typeof import("../services/aihot.service")> | null = null;
let alive = true;
let hasFreshNews = false;
let requestId = 0;
let activeController: AbortController | null = null;
let rssController: AbortController | null = null;
let listeningVisibility = false;
let listeningEvents = false;

function isDocumentHidden(): boolean {
  return typeof document !== "undefined" && document.visibilityState === "hidden";
}

function loadAiHotService(): Promise<typeof import("../services/aihot.service")> {
  if (!aiHotServicePromise) {
    aiHotServicePromise = import("../services/aihot.service").catch((err) => {
      aiHotServicePromise = null;
      throw err;
    });
  }
  return aiHotServicePromise;
}

function cancelActiveRequest(): void {
  requestId += 1;
  const controller = activeController;
  activeController = null;
  controller?.abort();
}

function cancelRssRequest(): void {
  const controller = rssController;
  rssController = null;
  controller?.abort();
}

function ensureLocalNews(): void {
  if (newsPool.value.length > 0) return;
  const cached = tryReadCachedNews();
  if (cached.length) {
    newsPool.value = cached;
  } else {
    // 首次打开无缓存时立即使用内置兜底资讯，绝不让用户干等转圈
    newsPool.value = [...FALLBACK_AIHOT_NEWS];
  }
  isLoading.value = false;
}

async function fetchNews(force = false) {
  if (!alive) return;

  // 1. 本地多级缓存瞬时直出 (0 毫秒首屏)，不触发动态导入或网络请求
  ensureLocalNews();

  // 页面隐藏或无需重复拉取时，不动态加载 aihot.service
  if (isDocumentHidden()) return;
  if (!force && (hasFreshNews || activeController)) return;

  if (force) {
    cancelActiveRequest();
  }

  const currentRequest = ++requestId;
  const controller = new AbortController();
  activeController = controller;
  const targetWindow = feedWindow.value;

  // 2. 按需动态加载服务并异步拉取最新资讯
  try {
    const result = await withDeadlineSignal(
      5000,
      async (signal) => {
        const { aiHotService } = await loadAiHotService();
        if (!alive || currentRequest !== requestId || signal.aborted) return null;
        if (targetWindow === "7d" && typeof aiHotService.fetchFeedPage === "function") {
          return aiHotService.fetchFeedPage({ window: "7d", limit: 60 }, signal);
        }
        if (force && typeof aiHotService.fetchFeedPage === "function") {
          return aiHotService.fetchFeedPage({ window: targetWindow, limit: 30 }, signal);
        }
        const items = await aiHotService.fetchQuickSelectedItems(24, signal);
        return { items, hasMore: items.length >= 24, nextCursor: "" };
      },
      { parent: controller.signal, abortOnDispose: true }
    );
    if (!alive || currentRequest !== requestId || controller.signal.aborted || !result) return;
    if (result.items.length) {
      const previous = new Set(newsPool.value.map(item => item.id || item.title));
      newsPool.value = result.items;
      feedHasMore.value = result.hasMore;
      feedNextCursor.value = result.nextCursor;
      hasFreshNews = true;
      if (pendingWindowSwitch) {
        pendingWindowSwitch = false;
        pageOffset.value = 0;
        if (!isRssMode.value) void reveal("window");
      } else if (!isRssMode.value && !isDocumentHidden() && previous.size) {
        const added = new Set<number>();
        pagedNewsItems.value.forEach((item, index) => {
          if (!previous.has(item.id || item.title)) added.add(index);
        });
        // 整页替换（如首次从离线兜底切到实时数据）不当作增量更新。
        if (added.size && added.size < pagedNewsItems.value.length) void reveal("new", added);
      }
      errorMessage.value = "";
      if (targetWindow === "24h") {
        try {
          localStorage.setItem("newtab_aihot_items_v2", JSON.stringify(result.items.slice(0, 30)));
        } catch {}
      }
    }
  } catch {
    if (!alive || currentRequest !== requestId || controller.signal.aborted) return;
    if (!newsPool.value.length) {
      newsPool.value = [...FALLBACK_AIHOT_NEWS];
    }
  } finally {
    if (currentRequest === requestId) {
      activeController = null;
      isLoading.value = false;
    }
  }
}

async function loadMoreNews(): Promise<boolean> {
  if (!alive || isLoadingMore.value || !feedHasMore.value || !feedNextCursor.value) return false;
  isLoadingMore.value = true;
  const request = requestId;
  try {
    const { aiHotService } = await loadAiHotService();
    if (!alive || request !== requestId || typeof aiHotService.fetchFeedPage !== "function") return false;
    const page = await aiHotService.fetchFeedPage({
      window: feedWindow.value,
      limit: 60,
      cursor: feedNextCursor.value,
    });
    if (!alive || request !== requestId || isRssMode.value) return false;
    const seen = new Set(newsPool.value.map((item) => `${item.id || ""}|${getItemUrl(item)}`));
    const appended = page.items.filter((item: AiHotNewsItem) => !seen.has(`${item.id || ""}|${getItemUrl(item)}`));
    if (appended.length) {
      newsPool.value = [...newsPool.value, ...appended];
    }
    feedHasMore.value = page.hasMore && Boolean(page.nextCursor) && appended.length > 0;
    feedNextCursor.value = page.nextCursor;
    return appended.length > 0;
  } catch {
    return false;
  } finally {
    isLoadingMore.value = false;
  }
}

async function refreshRss(requestPermission = false, switching = false): Promise<void> {
  cancelRssRequest();
  const channel = currentRssChannel.value;
  if (!alive || !channel || isDocumentHidden()) return;
  const targetUrl = channel.url;
  const controller = new AbortController();
  rssController = controller;
  rssLoading.value = true;
  rssNeedsPermission.value = false;
  rssError.value = "";
  rssArticles.value = [];
  pageOffset.value = 0;
  try {
    const granted = await ensureOriginPermission(targetUrl, { request: requestPermission, label: "RSS 订阅地址" });
    if (!alive || controller.signal.aborted || currentRssChannel.value?.url !== targetUrl) return;
    if (!granted) {
      rssNeedsPermission.value = true;
      return;
    }
    const response = await fetch(targetUrl, { signal: controller.signal, credentials: "omit" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const parsed = parseRss(await response.text(), response.url || targetUrl);
    if (!controller.signal.aborted && alive) rssArticles.value = parsed;
  } catch (err) {
    if (!controller.signal.aborted && alive) {
      rssError.value = `${t("rss.loadError")}: ${err instanceof Error ? err.message : ""}`;
    }
  } finally {
    if (rssController === controller) {
      rssController = null;
      rssLoading.value = false;
      if (switching && alive) void reveal("source");
    }
  }
}

function handleSelectWindow(win: string | number) {
  const next: "24h" | "7d" = win === "7d" ? "7d" : "24h";
  if (next === feedWindow.value) return;
  stopFeedMotion();
  pendingWindowSwitch = true;
  feedWindow.value = next;
  feedHasMore.value = false;
  feedNextCursor.value = "";
  hasFreshNews = false;
  void syncMirroredValue(FEED_WINDOW_KEY, next, { rawString: true });
  void fetchNews(true);
}

async function handleSelectChannel(url: string | number) {
  const next = String(url || "");
  const selection = ++channelSelection;
  if (next === selectedRssUrl.value) return stopFeedMotion();
  await fadeOut();
  if (!alive || selection !== channelSelection) return;
  pendingWindowSwitch = false;
  selectedRssUrl.value = next;
  pageOffset.value = 0;
  articleMenu.value = null;
  try { localStorage.setItem(RSS_SELECTED_KEY, next); } catch {}
  if (hasExtensionLocalStorage()) {
    void writeExtensionStorage({ [RSS_SELECTED_KEY]: next }).catch(() => {});
  }
  if (next) {
    cancelActiveRequest();
    void refreshRss(false, true);
  } else {
    cancelRssRequest();
    void reveal("source");
    void fetchNews(false);
  }
}

function goPrevPage() {
  if (currentPage.value <= 1) return;
  pageOffset.value = (currentPage.value - 2) * pageSize;
  void reveal(-1);
}

async function goNextPage() {
  const page = currentPage.value;
  if (page === totalPages.value && !isRssMode.value && feedHasMore.value && feedNextCursor.value) {
    if (!await loadMoreNews() || page !== currentPage.value) return;
  }
  if (page < totalPages.value) {
    pageOffset.value = page * pageSize;
    void reveal(1);
  }
}

function handleVisibilityChange(): void {
  if (!alive || isDocumentHidden()) return;
  if (isRssMode.value) {
    if (!rssArticles.value.length && !rssController) void refreshRss(false);
    return;
  }
  if (!hasFreshNews && !activeController) {
    void fetchNews();
  }
}

function detachVisibilityListener(): void {
  if (!listeningVisibility || typeof document === "undefined") return;
  document.removeEventListener("visibilitychange", handleVisibilityChange);
  listeningVisibility = false;
}

function refreshSavedRssChannels() {
  const channels = readRssChannels();
  rssChannels.value = channels;
  const saved = readSelectedRss(channels);
  if (saved !== selectedRssUrl.value) {
    selectedRssUrl.value = saved;
    pageOffset.value = 0;
    if (saved) void refreshRss(false);
    else void fetchNews(false);
  }
}

function onStorage(event: StorageEvent) {
  if (event.storageArea !== localStorage) return;
  if (event.key === RSS_CHANNELS_KEY || event.key === RSS_SELECTED_KEY) {
    refreshSavedRssChannels();
  }
}

function onSyncRestored(event: Event) {
  const settings = (event as CustomEvent).detail;
  if (settings && (Object.hasOwn(settings, RSS_CHANNELS_KEY) || Object.hasOwn(settings, RSS_SELECTED_KEY))) {
    refreshSavedRssChannels();
  }
}

async function hydratePrefsFromExtensionStorage() {
  if (!hasExtensionLocalStorage()) return;
  try {
    const stored = await readExtensionStorage([FEED_WINDOW_KEY, RSS_CHANNELS_KEY, RSS_SELECTED_KEY]);
    const extWin = stored[FEED_WINDOW_KEY];
    if (extWin === "24h" || extWin === "7d") {
      if (extWin !== feedWindow.value) {
        feedWindow.value = extWin;
        if (!isRssMode.value) {
          hasFreshNews = false;
          void fetchNews(true);
        }
      }
    }
    const extChannels = Array.isArray(stored[RSS_CHANNELS_KEY])
      ? (stored[RSS_CHANNELS_KEY] as any[]).filter((entry) => typeof entry?.name === "string" && rssUrl(entry.url) === entry.url)
      : null;
    if (extChannels && extChannels.length > 0 && rssChannels.value.length === 0) {
      rssChannels.value = extChannels;
      try { localStorage.setItem(RSS_CHANNELS_KEY, JSON.stringify(extChannels)); } catch {}
    }
    const extSelected = typeof stored[RSS_SELECTED_KEY] === "string" ? stored[RSS_SELECTED_KEY] : null;
    if (extSelected && !selectedRssUrl.value && rssChannels.value.some((ch) => ch.url === extSelected)) {
      selectedRssUrl.value = extSelected;
      try { localStorage.setItem(RSS_SELECTED_KEY, extSelected); } catch {}
      void refreshRss(false);
    }
  } catch {}
}

function openNewsContextMenu(item: AiHotNewsItem, event: MouseEvent) {
  const url = getItemUrl(item);
  if (!url || url === "#") return;
  articleMenu.value = {
    item,
    title: getItemTitle(item),
    url,
    x: event.clientX,
    y: event.clientY,
    hasViewer: true,
  };
}

function openRssContextMenu(article: RssArticle, event: MouseEvent) {
  if (!article.url) return;
  articleMenu.value = {
    title: article.title || article.url,
    url: article.url,
    x: event.clientX,
    y: event.clientY,
    hasViewer: false,
  };
}

function openArticleInViewer(item: AiHotNewsItem) {
  const url = getItemUrl(item);
  aihotViewerController.openArticle(
    {
      id: item.id,
      title: getItemTitle(item),
      summary: item.summary,
      sourceName: getItemSourceName(item),
      published: formatTime(item),
      url
    },
    ""
  );
}

function handleOpenArticle(item: AiHotNewsItem, event: MouseEvent) {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.button === 1) return;
  event.preventDefault();
  openArticleInViewer(item);
}

onMounted(() => {
  alive = true;
  if (typeof document !== "undefined" && !listeningVisibility) {
    document.addEventListener("visibilitychange", handleVisibilityChange);
    listeningVisibility = true;
  }
  if (typeof window !== "undefined" && !listeningEvents) {
    window.addEventListener("storage", onStorage);
    window.addEventListener("logicweaver:sync-restored", onSyncRestored);
    window.addEventListener("logicweaver:rss-channels-updated", refreshSavedRssChannels);
    listeningEvents = true;
  }
  void hydratePrefsFromExtensionStorage();
  if (isRssMode.value) {
    ensureLocalNews();
    void refreshRss(false);
  } else {
    void fetchNews();
  }
});

onBeforeUnmount(() => {
  alive = false;
  articleMenu.value = null;
  detachVisibilityListener();
  if (listeningEvents && typeof window !== "undefined") {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("logicweaver:sync-restored", onSyncRestored);
    window.removeEventListener("logicweaver:rss-channels-updated", refreshSavedRssChannels);
    listeningEvents = false;
  }
  cancelActiveRequest();
  cancelRssRequest();
});
</script>

<template>
  <section
    class="launcher-group launcher-aihot launcher-todoist"
    :class="aihotGlass.class"
    :data-widget-skin="getWidgetSkin('home-aihot')"
    :style="aihotTypographyStyle"
    id="launcher-todoist"
  >
    <header class="card-head aihot-home-head" @pointerdown.stop>
      <span class="bar cyan"></span>
      <strong class="title">{{ t('aihot.card.title') }}</strong>
      <div class="aihot-home-head-actions">
        <CustomSelect
          v-if="rssChannels.length > 0"
          class="aihot-home-channel-select"
          size="xs"
          :model-value="selectedRssUrl"
          :options="channelSelectOptions"
          :aria-label="t('rss.channels')"
          @update:model-value="handleSelectChannel"
        />
        <SegmentedTabs
          v-if="!isRssMode"
          class="aihot-home-window-tabs"
          size="xs"
          :model-value="feedWindow"
          :options="feedWindowOptions"
          aria-label="资讯时间窗口"
          @change="handleSelectWindow"
        />
      </div>
    </header>

    <div ref="feedPanelRef" class="aihot-home-body" id="aihot-home-body" @pointerdown.capture="stopFeedMotion">
      <template v-if="isRssMode && currentRssChannel">
        <p v-if="rssNeedsPermission" class="notice small" role="status">
          {{ t('rss.permissionRequired') }}
          <button type="button" class="btn-secondary" @click="refreshRss(true)">{{ t('rss.grantAccess') }}</button>
        </p>
        <p v-else-if="rssError" class="notice small" role="alert">{{ rssError }}</p>
        <p v-else-if="rssLoading && !rssArticles.length" class="muted small">{{ t('rss.loading') }}</p>
        <p v-else-if="!rssArticles.length" class="muted small aihot-home-empty">{{ t('rss.empty') }}</p>
        <div v-else class="aihot-home-rich-list">
          <a
            v-for="(article, idx) in pagedRssItems"
            :key="`${article.url}-${idx}`"
            class="aihot-home-rich-card"
            :href="article.url"
            target="_blank"
            rel="noopener noreferrer"
            :title="article.title"
            @contextmenu.prevent.stop="openRssContextMenu(article, $event)"
          >
            <div class="aihot-home-rich-main">
              <h3 class="aihot-home-rich-title">{{ article.title }}</h3>
              <p v-if="article.summary" class="aihot-home-rich-summary">{{ article.summary }}</p>
              <div class="aihot-home-rich-meta">
                <div class="aihot-home-rich-meta-left">
                  <span class="aihot-home-rich-source">{{ currentRssChannel.name }}</span>
                </div>
                <time class="aihot-home-rich-time">{{ article.published }}</time>
              </div>
            </div>
          </a>
        </div>
      </template>

      <template v-else>
        <p v-if="isLoading && !displayedPool.length" class="muted small">{{ t('aihot.card.loading') }}</p>
        <p v-else-if="errorMessage && !displayedPool.length" class="notice small">{{ errorMessage }}</p>
        <p v-else-if="!displayedPool.length" class="muted small aihot-home-empty">{{ t('aihot.card.empty') }}</p>
        <div v-else class="aihot-home-rich-list">
          <a
            v-for="(item, idx) in pagedNewsItems"
            :key="item.id || item.title"
            class="aihot-home-rich-card"
            :href="getItemUrl(item)"
            target="_blank"
            rel="noreferrer"
            :title="getItemTitle(item)"
            @click="handleOpenArticle(item, $event)"
            @contextmenu.prevent.stop="openNewsContextMenu(item, $event)"
          >
            <span class="aihot-home-rich-rank" :class="{ top: ((currentPage - 1) * pageSize + idx) < 3 }">
              {{ (currentPage - 1) * pageSize + idx + 1 }}
            </span>
            <div class="aihot-home-rich-main">
              <h3 class="aihot-home-rich-title">{{ getItemTitle(item) }}</h3>
              <p v-if="item.summary" class="aihot-home-rich-summary">
                {{ item.summary }}
              </p>
              <div class="aihot-home-rich-meta">
                <div class="aihot-home-rich-meta-left">
                  <span v-if="getCategoryName(item)" class="aihot-home-rich-tag">
                    {{ getCategoryName(item) }}
                  </span>
                  <span class="aihot-home-rich-source">
                    {{ getItemSourceName(item) }}
                  </span>
                </div>
                <time class="aihot-home-rich-time">{{ formatTime(item) }}</time>
              </div>
            </div>
          </a>
        </div>
      </template>
    </div>

    <footer v-if="showPagination" class="aihot-home-pager" @pointerdown.stop>
      <button type="button" class="aihot-home-pager-btn" :disabled="!canGoPrev" @click="goPrevPage">
        上一页
      </button>
      <span class="aihot-home-pager-info">
        {{ currentPage }} / {{ totalPages }}{{ !isRssMode && feedHasMore ? '+' : '' }}
      </span>
      <button type="button" class="aihot-home-pager-btn" :disabled="!canGoNext || isLoadingMore" @click="goNextPage">
        {{ isLoadingMore ? '加载中…' : '下一页' }}
      </button>
    </footer>

    <AiHotArticleContextMenu
      v-if="articleMenu"
      :key="`${articleMenu.url}:${articleMenu.x}:${articleMenu.y}`"
      :target="{
        title: articleMenu.title,
        url: articleMenu.url,
        x: articleMenu.x,
        y: articleMenu.y,
        hasViewer: articleMenu.hasViewer,
      }"
      @open-viewer="articleMenu?.item && openArticleInViewer(articleMenu.item)"
      @close="articleMenu = null"
    />
  </section>
</template>

<style scoped>
.aihot-home-head {
  gap: 8px;
}
.aihot-home-head .title {
  color: var(--hero-card-fg);
}
.aihot-home-head-actions {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.aihot-home-channel-select {
  max-width: 112px;
}
.aihot-home-rich-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 2px 1px;
}

.aihot-home-rich-card {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid var(--hero-card-border);
  background: var(--hero-card-bg);
  color: var(--hero-card-text);
  text-decoration: none;
  cursor: pointer;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  transition: none;
}
@media (prefers-reduced-motion: no-preference) {
  .aihot-home-rich-card:hover { transition: transform .16s ease; }
}

.aihot-home-rich-card:hover {
  border-color: rgba(52, 211, 153, 0.55);
  background: var(--hero-card-hover-bg);
  transform: translateY(-1px);
}

.aihot-home-rich-rank {
  width: 24px;
  height: 24px;
  flex: none;
  display: inline-grid;
  place-items: center;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 700;
  background: var(--hero-card-chip-bg);
  color: var(--hero-card-fg);
  margin-top: 1px;
}

.aihot-home-rich-rank.top {
  background: linear-gradient(135deg, var(--brand-success), #06b6d4);
  color: #ffffff;
  box-shadow: 0 2px 6px rgba(16, 185, 129, 0.3);
}

.aihot-home-rich-main {
  min-width: 0;
  flex: 1 1 0;
}

.aihot-home-rich-title {
  margin: 0;
  font-size: 13.5px;
  font-weight: 700;
  line-height: 1.4;
  color: var(--hero-card-fg);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  letter-spacing: 0.15px;
}

.aihot-home-rich-summary {
  margin: 5px 0 6px;
  font-size: 12px;
  line-height: 1.48;
  color: var(--hero-card-muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.aihot-home-rich-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px 10px;
  margin-top: 5px;
  font-size: 11px;
  color: var(--hero-card-dim);
}

.aihot-home-rich-meta-left {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  overflow: hidden;
}

.aihot-home-rich-tag {
  display: inline-flex;
  align-items: center;
  padding: 1.5px 6.5px;
  border-radius: 5px;
  font-size: 10.5px;
  font-weight: 600;
  background: var(--hero-card-tag-bg);
  color: var(--hero-card-tag-fg);
  white-space: nowrap;
  flex: none;
}

.aihot-home-rich-source {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 220px;
  color: var(--hero-card-dim);
}

.aihot-home-rich-time {
  margin-left: auto;
  font-variant-numeric: tabular-nums;
  color: var(--hero-card-dim);
  font-size: 10.5px;
  white-space: nowrap;
}

.aihot-home-pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--hero-card-border);
  font-size: 11px;
}

.aihot-home-pager-btn {
  padding: 3px 10px;
  border-radius: 7px;
  border: 1px solid var(--hero-card-chip-border);
  background: var(--hero-card-chip-bg);
  color: var(--hero-card-fg);
  font: inherit;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease;
}

.aihot-home-pager-btn:hover:not(:disabled) {
  border-color: rgba(52, 211, 153, 0.55);
  background: var(--hero-card-hover-bg);
}

.aihot-home-pager-btn:disabled {
  opacity: 0.45;
  cursor: default;
}

.aihot-home-pager-info {
  font-variant-numeric: tabular-nums;
  color: var(--hero-card-dim);
}

/* 孤星资讯板：在组件内处理简报排版，不影响其他页面的分段控件。 */
html[data-theme^="astra-"] #launcher .launcher-aihot {
  .aihot-home-head { border-bottom: none; }
  .aihot-home-head :deep(:is(.lw-segmented, .lw-segmented-item)) {
    border-radius: var(--astra-radius-pill);
    box-shadow: none;
  }
  .aihot-home-head .bar {
    flex: 0 0 12px;
    width: 12px;
    height: 12px;
    background: conic-gradient(var(--astra-accent) 75%, var(--astra-amber) 0);
    border-radius: 50%;
  }
  .aihot-home-window-tabs { background: var(--hero-card-chip-bg); }
  .aihot-home-window-tabs :deep(.lw-segmented-item) { color: var(--hero-card-text); }
  .aihot-home-window-tabs :deep(.lw-segmented-item.is-active) {
    background: var(--hero-card-fg);
    color: var(--panel);
  }
  .aihot-home-rich-list { gap: 3px; }
  .aihot-home-rich-card {
    gap: 12px;
    padding: 12px 10px;
    border: none;
    background: transparent;
    box-shadow: none;
    border-radius: var(--astra-radius-md);
  }
  .aihot-home-rich-card:nth-child(odd) { background: var(--astra-minor); }
  .aihot-home-rich-card:is(:hover, :focus-visible) {
    background: var(--hero-card-hover-bg);
    transform: none;
  }
  .aihot-home-rich-rank {
    width: 30px;
    height: auto;
    background: none;
    box-shadow: none;
    color: var(--hero-card-dim);
    font: 500 24px/1 AstraDisplay, ui-monospace, monospace;
    font-variant-numeric: tabular-nums;
  }
  @media (prefers-reduced-motion: no-preference) {
    .aihot-home-rich-rank { transition: transform 200ms var(--astra-ease-out); }
    .aihot-home-rich-card:is(:hover, :focus-visible) .aihot-home-rich-rank { transform: translateX(2px) scale(1.08); }
  }
  .aihot-home-rich-rank.top { color: var(--astra-accent); }
  .aihot-home-rich-title { line-height: 1.5; }
  .aihot-home-rich-tag {
    border-radius: var(--astra-radius-pill);
    background: var(--astra-sky);
    color: var(--hero-card-fg);
  }
}
</style>
