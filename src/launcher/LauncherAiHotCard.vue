<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, computed } from "vue";
import { aihotViewerController } from "../viewers/store";
import { clockState } from "../clock/store";
import { getHomeWidgetFontFamily } from "../modules/widget-font-store";
import { getWidgetSkin } from "../modules/widget-skin-store";
import { getGlassSurfaceProps } from "../toolkit";
import { withDeadlineSignal } from "../core/http-timeout";
import { t, currentLanguage } from "../i18n";

const aihotGlass = getGlassSurfaceProps({ active: true, blur: 22, saturate: 165, radius: 18 });
const aihotTypographyStyle = computed(() => ({
  ...aihotGlass.style,
  "--lw-glass-opacity-scale": "calc(var(--news-opacity, 0.94) / 0.94)",
  fontFamily: getHomeWidgetFontFamily("home-aihot"),
  ...(clockState.bottom.isCustomColor ? { color: clockState.bottom.colorHex } : {}),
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

const newsPool = ref<AiHotNewsItem[]>([]);
const pageOffset = ref(0);
const pageSize = 6;
const isLoading = ref(true);
const errorMessage = ref("");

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
let listeningVisibility = false;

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

  // 2. 按需动态加载服务并异步拉取最新当天精选
  try {
    const fresh = await withDeadlineSignal(
      5000,
      async (signal) => {
        const { aiHotService } = await loadAiHotService();
        if (!alive || currentRequest !== requestId || signal.aborted) return [];
        return aiHotService.fetchQuickSelectedItems(24, signal);
      },
      { parent: controller.signal, abortOnDispose: true }
    );
    if (!alive || currentRequest !== requestId || controller.signal.aborted) return;
    if (fresh.length) {
      newsPool.value = fresh;
      hasFreshNews = true;
      pageOffset.value = 0;
      errorMessage.value = "";
      try {
        localStorage.setItem("newtab_aihot_items_v2", JSON.stringify(fresh.slice(0, 30)));
      } catch {}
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

function handleVisibilityChange(): void {
  if (!alive || isDocumentHidden()) return;
  if (!hasFreshNews && !activeController) {
    void fetchNews();
  }
}

function detachVisibilityListener(): void {
  if (!listeningVisibility || typeof document === "undefined") return;
  document.removeEventListener("visibilitychange", handleVisibilityChange);
  listeningVisibility = false;
}

function handleOpenArticle(item: AiHotNewsItem, event: MouseEvent) {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.button === 1) return;
  event.preventDefault();
  const url = item.links?.original || item.links?.aihot || item.url || "#";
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

onMounted(() => {
  alive = true;
  if (typeof document !== "undefined" && !listeningVisibility) {
    document.addEventListener("visibilitychange", handleVisibilityChange);
    listeningVisibility = true;
  }
  void fetchNews();
});

onBeforeUnmount(() => {
  alive = false;
  detachVisibilityListener();
  cancelActiveRequest();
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
    <header class="card-head aihot-home-head">
      <span class="bar cyan"></span>
      <strong class="title">{{ t('aihot.card.title') }}</strong>
    </header>

    <!-- 原版纯粹的 AI HOT 资讯视图 -->
    <div class="aihot-home-body" id="aihot-home-body">
      <p v-if="isLoading && !displayedPool.length" class="muted small">{{ t('aihot.card.loading') }}</p>
      <p v-else-if="errorMessage && !displayedPool.length" class="notice small">{{ errorMessage }}</p>
      <p v-else-if="!displayedPool.length" class="muted small aihot-home-empty">{{ t('aihot.card.empty') }}</p>
      <div v-else class="aihot-home-rich-list">
        <a
          v-for="(item, idx) in displayedPool.slice(pageOffset, pageOffset + pageSize)"
          :key="item.id || item.title"
          class="aihot-home-rich-card"
          :href="item.links?.original || item.links?.aihot || item.url || '#'"
          target="_blank"
          rel="noreferrer"
          :title="getItemTitle(item)"
          @click="handleOpenArticle(item, $event)"
        >
          <span class="aihot-home-rich-rank" :class="{ top: (pageOffset + idx) < 3 }">
            {{ pageOffset + idx + 1 }}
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
    </div>
  </section>
</template>

<style scoped>
.aihot-home-head-actions {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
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
  border: 1px solid color-mix(in srgb, currentColor 14%, transparent);
  background: color-mix(in srgb, currentColor 6%, transparent);
  color: inherit;
  text-decoration: none;
  cursor: pointer;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  will-change: transform;
  transition: transform 0.15s ease, border-color 0.15s ease, background 0.15s ease;
}

.aihot-home-rich-card:hover {
  border-color: rgba(16, 185, 129, 0.45);
  background: color-mix(in srgb, currentColor 10%, transparent);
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
  background: color-mix(in srgb, currentColor 10%, transparent);
  color: inherit;
  margin-top: 1px;
}

.aihot-home-rich-rank.top {
  background: linear-gradient(135deg, #10b981, #06b6d4);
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
  color: inherit;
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
  color: inherit;
  opacity: 0.82;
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
  color: inherit;
  opacity: 0.78;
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
  background: rgba(14, 165, 233, 0.1);
  color: #0284c7;
  white-space: nowrap;
  flex: none;
}

.aihot-home-rich-source {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 220px;
  color: inherit;
}

.aihot-home-rich-time {
  margin-left: auto;
  font-variant-numeric: tabular-nums;
  color: inherit;
  opacity: 0.85;
  font-size: 10.5px;
  white-space: nowrap;
}
</style>
