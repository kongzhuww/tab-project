<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount, defineAsyncComponent } from "vue";
import AppIcon from "../components/AppIcon.vue";
import { attachNestedWheelScroll, getGlassSurfaceProps } from "../toolkit";
import { CustomSelect, useWindowDraggable, WindowControls } from "../sdk/ui";
import { images } from "../sdk/images";
import { windowManagerController } from "../core/window-manager.store";
import {
  documentViewerState as state,
  documentViewerController as controller,
  type DocumentTab,
  type DocumentHeading
} from "./document-viewer-store";
import { backpackService, backpackState, extractVariables, fillVariables } from "../backpack/backpack.service";
import { articleService, articleState } from "../backpack/article.service";
import { buildLibraryFolderTree, parseBackpackTagsInput } from "../backpack/backpack-helpers";
import { githubRepoDetailController, githubRepoDetailState, formatTimeAgo } from "../github/repo-detail-store";
import { githubTaskCreation } from "../todoist/github-task-target";

const MessageMarkdown = defineAsyncComponent(() => import("../ai-workspace/MessageMarkdown.vue"));

const modalGlass = getGlassSurfaceProps({ role: "modal", active: true, radius: 12 });
const scrollBodyRef = ref<HTMLElement | null>(null);
const htmlArticleRef = ref<HTMLElement | null>(null);
const aihotBodyRef = ref<HTMLDivElement | null>(null);
const editorTextareaRef = ref<HTMLTextAreaElement | null>(null);

let detachWheel: (() => void) | null = null;
const showToc = ref(false);
const showDetails = ref(false);
const showNewMenu = ref(false);
const statusToast = ref("");
let toastTimer: ReturnType<typeof setTimeout> | undefined;

const customWidth = ref<number | null>(null);
const customHeight = ref<number | null>(null);

const {
  panelRef,
  headerRef,
  initialStyle,
  onHeaderPointerDown,
  onHeaderClickCapture,
  bringToFront,
  restoreSavedPosition,
  stopInteractions
} = useWindowDraggable({
  windowId: "document-viewer",
  defaultWidth: 880,
  defaultHeight: 680,
  minWidth: 520,
  minHeight: 400,
  managed: false,
  active: () => state.isOpen
});

const windowSizeStyle = computed(() => {
  const s: Record<string, string> = {};
  if (customWidth.value) s.width = `${customWidth.value}px`;
  if (customHeight.value) s.height = `${customHeight.value}px`;
  return s;
});

const activeTab = computed<DocumentTab | null>(() => {
  if (!state.activeTabId) return state.tabs[0] || null;
  return state.tabs.find((t) => t.id === state.activeTabId) || state.tabs[0] || null;
});

const promptFolderTree = computed(() =>
  buildLibraryFolderTree(backpackState.categories, backpackState.prompts)
);
const articleFolderTree = computed(() =>
  buildLibraryFolderTree(articleState.categories, articleState.articles)
);
const activeFolderOptions = computed(() => {
  if (!activeTab.value) return [];
  return activeTab.value.kind === "prompt" ? promptFolderTree.value : articleFolderTree.value;
});

const activeTagsDraft = ref("");
watch(
  () => activeTab.value?.id,
  () => {
    showToc.value = false;
    showDetails.value = false;
    showNewMenu.value = false;
    activeTagsDraft.value = activeTab.value ? activeTab.value.tags.join(", ") : "";
    if (activeTab.value?.kind === "prompt") void backpackService.init();
    if (activeTab.value?.kind === "article") void articleService.init();
  },
  { immediate: true }
);

const detectedVars = computed(() => {
  if (!activeTab.value || activeTab.value.kind !== "prompt") return [];
  return extractVariables(activeTab.value.content);
});

const variableFilledPreview = computed(() => {
  if (!activeTab.value || activeTab.value.kind !== "prompt") return "";
  return fillVariables(activeTab.value.content, activeTab.value.variableValues);
});

const textStats = computed(() => {
  const tab = activeTab.value;
  if (!tab) return { chars: 0, lines: 0 };
  const raw = tab.content || (tab.html ? tab.html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() : "");
  const chars = raw.length;
  const lines = raw ? raw.split(/\r?\n/).length : 0;
  return { chars, lines };
});

function showToast(msg: string) {
  statusToast.value = msg;
  if (toastTimer !== undefined) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    statusToast.value = "";
    toastTimer = undefined;
  }, 2200);
}

// ==================== 编辑与保存 ====================
function markDirty() {
  const tab = activeTab.value;
  if (!tab || !tab.editable) return;
  tab.dirty = true;
  controller.refreshTabHeadings(tab);
}

function onTagsInput() {
  const tab = activeTab.value;
  if (!tab || !tab.editable) return;
  tab.tags = parseBackpackTagsInput(activeTagsDraft.value);
  tab.dirty = true;
}

function onEditorKeydown(event: KeyboardEvent) {
  if (event.key === "Tab") {
    event.preventDefault();
    const ta = editorTextareaRef.value;
    const tab = activeTab.value;
    if (!ta || !tab) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    tab.content = `${tab.content.slice(0, start)}  ${tab.content.slice(end)}`;
    markDirty();
    void nextTick(() => {
      ta.selectionStart = ta.selectionEnd = start + 2;
    });
  }
}

async function saveActiveTab(): Promise<boolean> {
  const tab = activeTab.value;
  if (!tab || !tab.editable) return false;
  if (tab.kind === "prompt") {
    await backpackService.init();
    const payload = {
      title: tab.title.trim() || "未命名提示词",
      content: tab.content,
      description: tab.description.trim(),
      category: tab.category || "default",
      tags: [...tab.tags],
      pinned: tab.pinned
    };
    if (tab.isNew || !tab.entityId) {
      const created = backpackService.createPrompt(payload);
      tab.title = created.title;
      controller.syncTabAfterCreate(tab.id, "prompt", created.id);
    } else {
      backpackService.updatePrompt(tab.entityId, payload);
      tab.title = payload.title;
      tab.dirty = false;
    }
    showToast("已保存提示词");
    return true;
  }
  if (tab.kind === "article") {
    await articleService.init();
    const payload = {
      title: tab.title.trim() || "未命名文章",
      content: tab.content,
      url: tab.url.trim(),
      sourceName: tab.sourceName.trim(),
      description: tab.description.trim(),
      category: tab.category || "default",
      tags: [...tab.tags],
      pinned: tab.pinned
    };
    if (tab.isNew || !tab.entityId) {
      const created = articleService.createArticle(payload);
      tab.title = created.title;
      controller.syncTabAfterCreate(tab.id, "article", created.id);
    } else {
      articleService.updateArticle(tab.entityId, payload);
      tab.title = payload.title;
      tab.dirty = false;
    }
    showToast("已保存文章");
    return true;
  }
  return false;
}

async function saveExternalToLibrary() {
  const tab = activeTab.value;
  if (!tab || (tab.kind !== "aihot" && tab.kind !== "github")) return;
  await articleService.init();
  let markdownBody = tab.content;
  if (!markdownBody && tab.kind === "aihot") {
    markdownBody = aihotBodyRef.value?.innerText?.trim() || tab.aihot?.summary || "";
  }
  if (!markdownBody && tab.kind === "github") {
    markdownBody = htmlArticleRef.value?.innerText?.trim() || tab.description || "";
  }
  articleService.createArticle({
    title: tab.title || "未命名文章",
    content: markdownBody || tab.description || tab.title,
    url: tab.url || "",
    sourceName: tab.kind === "github" ? "GitHub" : (tab.aihot?.sourceName || "AI HOT"),
    description: tab.kind === "aihot" ? (tab.aihot?.summary || tab.aihot?.reason || "") : (tab.description || ""),
    category: "",
    tags: [],
    pinned: false
  });
  tab.savedToLibrary = true;
  showToast("已保存到「文章」");
}

// ==================== 复制操作 ====================
async function copyActiveContent() {
  const tab = activeTab.value;
  if (!tab) return;
  let text = "";
  if (tab.kind === "prompt") {
    text = tab.mode === "variables" ? variableFilledPreview.value : tab.content;
  } else if (tab.kind === "article") {
    text = `${tab.title}\n\n${tab.description ? `${tab.description}\n\n` : ""}${tab.content}${tab.url ? `\n\n原文：${tab.url}` : ""}`;
  } else if (tab.kind === "github") {
    text = tab.content || tab.url;
  } else if (tab.kind === "aihot") {
    const bodyText = aihotBodyRef.value?.innerText?.trim() || "";
    const meta = tab.aihot;
    text = `${tab.title}\n\n来源：${meta?.sourceName || "AI HOT"}${meta?.published ? ` (${meta.published})` : ""}${meta?.summary ? `\n\n【AI 导读】\n${meta.summary}` : ""}${meta?.reason ? `\n\n【推荐理由】\n${meta.reason}` : ""}\n\n【正文】\n${bodyText}${tab.url ? `\n\n原文：${tab.url}` : ""}`;
  }
  try {
    await navigator.clipboard.writeText(text);
    showToast(tab.mode === "variables" ? "已复制填充后的提示词" : "已复制到剪贴板");
  } catch {
    showToast("复制失败，请检查剪贴板权限");
  }
}

async function copyGitHubUrl() {
  const url = activeTab.value?.github?.htmlUrl;
  if (!url) return;
  try {
    await navigator.clipboard.writeText(url);
    showToast("已复制仓库链接");
  } catch {
    showToast("复制失败");
  }
}

// ==================== GitHub README 交互（语言切换、相对链接、代码块复制、图片看图） ====================
function toggleGitHubLanguage() {
  const gh = activeTab.value?.github;
  if (!gh) return;
  githubRepoDetailController.setPageActive(true);
  if (githubRepoDetailState.fullName.toLowerCase() !== gh.fullName.toLowerCase() || !githubRepoDetailState.isOpen) {
    githubRepoDetailController.open(gh.fullName);
    setTimeout(() => { void githubRepoDetailController.switchReadme(gh.isZh ? "README.md" : "README.zh-CN.md"); }, 50);
  } else {
    void githubRepoDetailController.switchReadme();
  }
}

function handleGitHubImageError(event: Event) {
  const img = event.target;
  if (!(img instanceof HTMLImageElement)) return;
  const fallback = img.getAttribute("data-readme-fallback");
  if (fallback) {
    img.removeAttribute("data-readme-fallback");
    img.src = fallback;
    return;
  }
  img.classList.add("np-image-unavailable");
  img.title = `图片加载失败：${img.getAttribute("src") || "无地址"}`;
}

function handleRichBodyClick(e: MouseEvent) {
  const target = e.target as HTMLElement | null;
  const tab = activeTab.value;
  if (!tab) return;

  const img = target?.closest("img") as HTMLImageElement | null;
  if (img && (img.currentSrc || img.src)) {
    e.preventDefault();
    e.stopPropagation();
    const rootEl = tab.kind === "aihot" ? aihotBodyRef.value : htmlArticleRef.value;
    const allImgs = Array.from(rootEl?.querySelectorAll("img") || [])
      .map((el) => ({ source: el.currentSrc || el.getAttribute("src") || "", title: el.alt || tab.title || "图片预览" }))
      .filter((entry) => Boolean(entry.source));
    const src = img.currentSrc || img.src;
    const idx = Math.max(0, allImgs.findIndex((entry) => entry.source === src));
    images.open({
      source: src,
      title: img.alt || tab.title || "图片预览",
      gallery: allImgs.length > 1 ? allImgs : undefined,
      index: idx
    });
    return;
  }

  const link = target?.closest("a") as HTMLAnchorElement | null;
  if (!link) return;
  const rawHref = link.getAttribute("href") || "";
  if (rawHref.startsWith("#")) {
    e.preventDefault();
    e.stopPropagation();
    let id = rawHref.slice(1);
    try { id = decodeURIComponent(id); } catch {}
    const container = htmlArticleRef.value || scrollBodyRef.value;
    const dest = Array.from(container?.querySelectorAll("[id], a[name]") || []).find(
      (el) => el.id === id || el.id === `user-content-${id}` || el.getAttribute("name") === id
    );
    dest?.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }

  if (tab.kind === "github" && tab.github) {
    const isDocSwitch = /^(?:\.?\/)?(README[._a-zA-Z0-9-]*\.md)$/i.exec(rawHref);
    if (isDocSwitch) {
      e.preventDefault();
      e.stopPropagation();
      githubRepoDetailController.setPageActive(true);
      void githubRepoDetailController.switchReadme(isDocSwitch[1]);
      return;
    }
    const full = tab.github.fullName.toLowerCase();
    const blobMatch = new RegExp(`^https?:\\/\\/github\\.com\\/${full}\\/blob\\/[^/]+\\/(README[._a-zA-Z0-9-]*\\.md)$`, "i").exec(rawHref);
    if (blobMatch) {
      e.preventDefault();
      e.stopPropagation();
      githubRepoDetailController.setPageActive(true);
      void githubRepoDetailController.switchReadme(blobMatch[1]);
      return;
    }
  }

  if (/^(https?:|mailto:)/i.test(link.href)) {
    e.preventDefault();
    e.stopPropagation();
    window.open(link.href, "_blank", "noopener,noreferrer");
  }
}

function scrollToHeading(heading: DocumentHeading) {
  const container = scrollBodyRef.value;
  if (!container) return;
  const headings = container.querySelectorAll("h1, h2, h3");
  for (const h of Array.from(headings)) {
    if (h.textContent?.trim().includes(heading.text)) {
      h.scrollIntoView({ behavior: "smooth", block: "start" });
      showToc.value = false;
      break;
    }
  }
}

// 为 GitHub README 代码块注入复制按钮
watch(
  () => [activeTab.value?.id, activeTab.value?.html, state.isOpen] as const,
  async ([_id, html, isOpen]) => {
    if (!isOpen || !html || activeTab.value?.kind !== "github") return;
    await nextTick();
    htmlArticleRef.value?.querySelectorAll("pre").forEach((pre) => {
      if (pre.querySelector(".np-code-copy-btn")) return;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "np-code-copy-btn";
      btn.textContent = "复制";
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const code = pre.querySelector("code")?.textContent || pre.textContent || "";
        void navigator.clipboard.writeText(code).then(() => showToast("已复制代码"));
      });
      pre.style.position = "relative";
      pre.appendChild(btn);
    });
  },
  { immediate: true }
);

// 安全渲染 AI HOT HTML 内容
watch(
  () => [activeTab.value?.id, activeTab.value?.html, activeTab.value?.loading, state.isOpen] as const,
  async () => {
    await nextTick();
    if (!aihotBodyRef.value || activeTab.value?.kind !== "aihot") return;
    aihotBodyRef.value.replaceChildren();
    const raw = activeTab.value.html;
    if (!raw) return;
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(raw, "text/html");
      while (doc.body.firstChild) {
        aihotBodyRef.value.appendChild(doc.body.firstChild);
      }
    } catch {
      aihotBodyRef.value.textContent = raw;
    }
  },
  { immediate: true }
);

// ==================== 新建标签 / 调整窗口尺寸 / 快捷键 ====================
function createQuickTab(kind: "prompt" | "article") {
  showNewMenu.value = false;
  if (kind === "prompt") {
    controller.openPrompt({ isNew: true, mode: "edit", category: "default" });
  } else {
    controller.openArticle({ isNew: true, mode: "edit", category: "default" });
  }
}

function handleTabAuxClick(tabId: string, event: MouseEvent) {
  if (event.button === 1) {
    event.preventDefault();
    controller.closeTab(tabId);
  }
}

function startResizeWindow(e: PointerEvent) {
  const el = panelRef.value;
  if (!el) return;
  e.preventDefault();
  e.stopPropagation();
  const rect = el.getBoundingClientRect();
  const startX = e.clientX;
  const startY = e.clientY;
  const startW = rect.width;
  const startH = rect.height;
  const maxW = Math.max(520, window.innerWidth - 24);
  const maxH = Math.max(400, window.innerHeight - 24);

  const onMove = (ev: PointerEvent) => {
    customWidth.value = Math.round(Math.min(maxW, Math.max(520, startW + (ev.clientX - startX))));
    customHeight.value = Math.round(Math.min(maxH, Math.max(400, startH + (ev.clientY - startY))));
  };
  const onUp = () => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
  };
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
}

function onGlobalKeyDown(event: KeyboardEvent) {
  if (!state.isOpen) return;
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
    if (activeTab.value?.editable) {
      event.preventDefault();
      void saveActiveTab();
    }
    return;
  }
  if (event.key === "Escape") {
    if (showToc.value) {
      showToc.value = false;
      return;
    }
    if (showNewMenu.value) {
      showNewMenu.value = false;
      return;
    }
    if (!githubTaskCreation.saving) {
      event.preventDefault();
      controller.closeAll();
    }
  }
}

watch(
  () => [state.isOpen, activeTab.value?.id, activeTab.value?.mode] as const,
  async ([isOpen]) => {
    detachWheel?.();
    detachWheel = null;
    if (isOpen) {
      window.addEventListener("keydown", onGlobalKeyDown);
      await nextTick();
      restoreSavedPosition();
      bringToFront();
      if (scrollBodyRef.value) {
        detachWheel = attachNestedWheelScroll(scrollBodyRef.value);
      }
    } else {
      window.removeEventListener("keydown", onGlobalKeyDown);
      stopInteractions();
    }
  },
  { immediate: true }
);

const isMinimized = ref(false);
const DOC_VIEWER_WINDOW_ID = "document-viewer";

function resolveDocViewerMeta() {
  const tab = activeTab.value;
  if (!tab) return { title: "记事本", icon: "📄" };
  if (tab.kind === "prompt") return { title: tab.title || "提示词", icon: "💬" };
  if (tab.kind === "github") return { title: tab.title || "GitHub", icon: "assets/nav-github.svg" };
  if (tab.kind === "aihot") return { title: tab.title || "AI HOT", icon: "assets/nav-aihot.svg" };
  return { title: tab.title || "文章", icon: "📄" };
}

function handleMinimize() {
  windowManagerController.register({
    id: DOC_VIEWER_WINDOW_ID,
    ...resolveDocViewerMeta(),
    getElement: () => panelRef.value,
    onActivate: () => {
      isMinimized.value = false;
      bringToFront();
    },
    onMinimize: () => {
      isMinimized.value = true;
    },
    onClose: () => {
      isMinimized.value = false;
      controller.closeAll();
      return true;
    },
  });
  windowManagerController.minimize(DOC_VIEWER_WINDOW_ID);
}

watch(
  () => [state.isOpen, state.activeTabId] as const,
  ([open]) => {
    if (open && isMinimized.value) {
      isMinimized.value = false;
      void windowManagerController.activate(DOC_VIEWER_WINDOW_ID);
    }
    if (!open) {
      isMinimized.value = false;
    }
  }
);

onMounted(() => {
  windowManagerController.register({
    id: DOC_VIEWER_WINDOW_ID,
    ...resolveDocViewerMeta(),
    getElement: () => panelRef.value,
    onActivate: () => {
      isMinimized.value = false;
      bringToFront();
    },
    onMinimize: () => {
      isMinimized.value = true;
    },
    onClose: () => {
      isMinimized.value = false;
      controller.closeAll();
      return true;
    },
  });
  if (state.isOpen) window.addEventListener("keydown", onGlobalKeyDown);
});

onBeforeUnmount(() => {
  windowManagerController.unregister(DOC_VIEWER_WINDOW_ID, () => panelRef.value);
  window.removeEventListener("keydown", onGlobalKeyDown);
  detachWheel?.();
  detachWheel = null;
  if (toastTimer !== undefined) clearTimeout(toastTimer);
  stopInteractions();
});

function tabTypeBadge(tab: DocumentTab): string {
  if (tab.kind === "prompt") return detectedVars.value.length > 0 ? "Prompt 模板" : "Prompt";
  if (tab.kind === "article") return "Markdown 文章";
  if (tab.kind === "github") return "GitHub README";
  return tab.aihot?.platformBadge || "AI HOT";
}
</script>

<template>
  <section
    v-if="state.isOpen && activeTab"
    v-show="!isMinimized"
    ref="panelRef"
    class="np-window"
    :class="modalGlass.class"
    :style="[modalGlass.style, initialStyle, windowSizeStyle]"
    role="dialog"
    aria-modal="false"
    :aria-label="activeTab.title || '记事本'"
    @pointerdown="bringToFront"
    @click="showNewMenu = false"
  >
    <!-- 1. Windows 11 记事本多标签页标题栏（支持自由拖拽） -->
    <header
      ref="headerRef"
      class="np-tabbar"
      @pointerdown="onHeaderPointerDown"
      @click.capture="onHeaderClickCapture"
    >
      <div class="np-tabs-scroll" role="tablist" aria-label="已打开的文档标签">
        <button
          v-for="tab in state.tabs"
          :key="tab.id"
          type="button"
          role="tab"
          class="np-tab"
          :class="{ active: tab.id === activeTab.id }"
          :aria-selected="tab.id === activeTab.id"
          :title="tab.title || (tab.kind === 'prompt' ? '未命名提示词' : '未命名文章')"
          @click.stop="controller.activateTab(tab.id)"
          @auxclick.stop="handleTabAuxClick(tab.id, $event)"
        >
          <span class="np-tab-ico" :class="`is-${tab.kind}`" aria-hidden="true">
            <svg v-if="tab.kind === 'prompt'" viewBox="0 0 16 16" fill="none">
              <path d="M2.5 4.2A1.7 1.7 0 0 1 4.2 2.5h7.6a1.7 1.7 0 0 1 1.7 1.7v5.4a1.7 1.7 0 0 1-1.7 1.7H7.2l-2.8 2a.35.35 0 0 1-.55-.28V11.3h-.65a1.7 1.7 0 0 1-1.7-1.7V4.2Z" stroke="currentColor" stroke-width="1.35" />
            </svg>
            <svg v-else-if="tab.kind === 'article'" viewBox="0 0 16 16" fill="none">
              <path d="M4 2.5h5.2L12.5 5.8v7.7a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-10a1 1 0 0 1 1-1Z" stroke="currentColor" stroke-width="1.35" />
              <path d="M5.5 8.5h5M5.5 11h3.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" />
            </svg>
            <AppIcon v-else-if="tab.kind === 'github'" name="github" :size="13" />
            <AppIcon v-else name="book-open" :size="13" />
          </span>
          <span class="np-tab-title">{{ tab.title || (tab.kind === 'prompt' ? '未命名提示词' : '未命名文章') }}</span>
          <span v-if="tab.dirty" class="np-tab-dirty" title="有未保存更改" />
          <span
            class="np-tab-close"
            role="button"
            tabindex="-1"
            title="关闭标签页"
            @click.stop="controller.closeTab(tab.id)"
          ><AppIcon name="close" :size="11" /></span>
        </button>

        <!-- 新建标签页 (+) -->
        <div class="np-new-tab-wrap" @click.stop>
          <button
            type="button"
            class="np-new-tab-btn"
            title="新建文档标签页"
            aria-label="新建文档标签页"
            @click="showNewMenu = !showNewMenu"
          >+</button>
          <div v-if="showNewMenu" class="np-popover">
            <button type="button" class="np-popover-item" @click="createQuickTab('prompt')">
              <span>💬</span><span>新建提示词</span>
            </button>
            <button type="button" class="np-popover-item" @click="createQuickTab('article')">
              <span>📄</span><span>新建文章</span>
            </button>
          </div>
        </div>
      </div>

      <WindowControls
        class="np-win-controls"
        :show-minimize="true"
        :show-close="true"
        :disabled="githubTaskCreation.saving"
        minimize-title="最小化到左侧"
        close-title="关闭记事本 (Esc)"
        @minimize="handleMinimize"
        @close="controller.closeAll()"
      />
    </header>

    <!-- 2. 顶部命令工具栏（行内标题 + 编辑/预览切换 + 核心动作） -->
    <div class="np-toolbar">
      <div class="np-toolbar-title-area">
        <input
          v-if="activeTab.editable"
          v-model="activeTab.title"
          type="text"
          class="np-inline-title"
          :placeholder="activeTab.kind === 'prompt' ? '输入提示词标题…' : '输入文章标题…'"
          maxlength="128"
          @input="markDirty"
        />
        <a
          v-else-if="activeTab.kind === 'github' && activeTab.github"
          :href="activeTab.github.htmlUrl"
          target="_blank"
          rel="noreferrer"
          class="np-repo-link"
          title="在 GitHub 打开"
        >
          <AppIcon name="github" :size="16" />
          <span class="np-repo-owner">{{ activeTab.github.owner }}</span>
          <span class="np-repo-sep">/</span>
          <strong>{{ activeTab.github.repo }}</strong>
          <span class="np-ext-arrow">↗</span>
        </a>
        <div v-else class="np-readonly-title-wrap">
          <span class="np-platform-badge">{{ activeTab.aihot?.platformBadge || 'AI HOT' }}</span>
          <span class="np-readonly-title" :title="activeTab.title">{{ activeTab.title }}</span>
        </div>
      </div>

      <div class="np-toolbar-actions">
        <!-- 编辑 / 预览 / 变量 分段切换（可编辑文档） -->
        <div v-if="activeTab.editable" class="np-mode-seg" role="group" aria-label="文档模式">
          <button
            type="button"
            class="np-seg-btn"
            :class="{ active: activeTab.mode === 'edit' }"
            @click="activeTab.mode = 'edit'"
          >编辑</button>
          <button
            type="button"
            class="np-seg-btn"
            :class="{ active: activeTab.mode === 'preview' }"
            @click="activeTab.mode = 'preview'"
          >预览</button>
          <button
            v-if="activeTab.kind === 'prompt' && detectedVars.length > 0"
            type="button"
            class="np-seg-btn is-var"
            :class="{ active: activeTab.mode === 'variables' }"
            title="填充 {{变量}} 模板"
            @click="activeTab.mode = 'variables'"
          >⚡ 变量 ({{ detectedVars.length }})</button>
        </div>

        <!-- 保存按钮（可编辑文档） -->
        <button
          v-if="activeTab.editable"
          type="button"
          class="np-action-btn"
          :class="{ primary: activeTab.dirty || activeTab.isNew }"
          title="保存 (Ctrl/Cmd+S)"
          @click="void saveActiveTab()"
        >
          <span>{{ activeTab.dirty || activeTab.isNew ? '保存' : '已保存' }}</span>
        </button>

        <!-- 一键收藏到资料库（GitHub / AI HOT） -->
        <button
          v-if="!activeTab.editable"
          type="button"
          class="np-action-btn"
          :class="{ success: activeTab.savedToLibrary }"
          :disabled="activeTab.loading"
          title="保存到「文章」"
          @click="void saveExternalToLibrary()"
        >
          <span>{{ activeTab.savedToLibrary ? '✓ 已存文章' : '存到文章' }}</span>
        </button>

        <!-- 目录大纲按钮 -->
        <button
          v-if="activeTab.headings.length > 0 && activeTab.mode === 'preview'"
          type="button"
          class="np-action-btn"
          :class="{ active: showToc }"
          title="目录大纲"
          @click="showToc = !showToc"
        >
          <span>📑 目录 ({{ activeTab.headings.length }})</span>
        </button>

        <!-- 复制内容 -->
        <button
          type="button"
          class="np-action-btn"
          :title="activeTab.mode === 'variables' ? '复制填充结果' : '复制全文'"
          @click="void copyActiveContent()"
        >
          <AppIcon name="copy" :size="13" />
          <span>复制</span>
        </button>

        <!-- GitHub 复制仓库链接 / 外部原文链接 -->
        <button
          v-if="activeTab.kind === 'github' && activeTab.github"
          type="button"
          class="np-action-btn"
          title="复制仓库链接"
          @click="void copyGitHubUrl()"
        >
          <span>链接</span>
        </button>
        <a
          v-else-if="activeTab.url"
          :href="activeTab.url"
          target="_blank"
          rel="noreferrer"
          class="np-action-btn"
          title="打开原文链接"
        >
          <span>原文 ↗</span>
        </a>
      </div>
    </div>

    <!-- 3. 紧凑属性条（按文档类型自适应，极低纵向占用） -->
    <div v-if="activeTab.editable" class="np-meta-ribbon">
      <label class="np-meta-field">
        <span class="np-meta-ico" aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 20 20" fill="none">
            <path d="M2.5 5.6A1.6 1.6 0 0 1 4.1 4h3.5l1.65 1.65H15.9A1.6 1.6 0 0 1 17.5 7.25v7.15A1.6 1.6 0 0 1 15.9 16H4.1a1.6 1.6 0 0 1-1.6-1.6V5.6Z" fill="#facc15" stroke="#ca8a04" stroke-width="1.35" />
          </svg>
        </span>
        <CustomSelect
          class="np-meta-select"
          size="xs"
          :model-value="activeTab.category"
          :options="activeFolderOptions.map((folder) => ({ value: folder.id, label: `${'　'.repeat(Math.min(folder.depth, 4))}${folder.name}` }))"
          @update:model-value="(val) => { if (activeTab) { activeTab.category = String(val); markDirty(); } }"
        />
      </label>

      <label class="np-meta-tags-wrap">
        <span class="np-meta-hash">#</span>
        <input
          v-model="activeTagsDraft"
          type="text"
          class="np-meta-tags-input"
          placeholder="标签（逗号隔开）"
          @input="onTagsInput"
        />
      </label>

      <button
        type="button"
        class="np-meta-chip np-meta-more-btn"
        :class="{ active: showDetails }"
        @click="showDetails = !showDetails"
      >
        <span>{{ showDetails ? '收起详情 ▴' : '简介 / 来源 ▾' }}</span>
      </button>
    </div>

    <!-- 可展开的简介 / 来源详情条（默认折叠不占正文空间） -->
    <div v-if="activeTab.editable && showDetails" class="np-details-drawer-strip">
      <input
        v-model="activeTab.description"
        type="text"
        class="np-detail-input"
        :placeholder="activeTab.kind === 'prompt' ? '简介与适用场景（可选）' : '核心摘要与推荐理由（可选）'"
        maxlength="256"
        @input="markDirty"
      />
      <template v-if="activeTab.kind === 'article'">
        <input
          v-model="activeTab.sourceName"
          type="text"
          class="np-detail-input np-detail-short"
          placeholder="来源 / 作者（可选）"
          maxlength="64"
          @input="markDirty"
        />
        <input
          v-model="activeTab.url"
          type="url"
          class="np-detail-input np-detail-short"
          placeholder="原文网址 https://..."
          @input="markDirty"
        />
      </template>
    </div>

    <!-- GitHub 专属紧凑元信息条 -->
    <div v-else-if="activeTab.kind === 'github' && activeTab.github" class="np-gh-ribbon">
      <div class="np-gh-badges">
        <button
          type="button"
          class="np-gh-pill is-lang-toggle"
          :class="{ 'is-zh': activeTab.github.isZh }"
          :title="activeTab.github.isZh ? '点击切换英文原版' : '点击切换中文文档'"
          @click="toggleGitHubLanguage"
        >
          {{ activeTab.github.isZh ? '🇨🇳 中文版 ⇄' : '🌐 English ⇄' }}
        </button>
        <span class="np-gh-pill is-stars">★ <strong>{{ activeTab.github.stars.toLocaleString() }}</strong></span>
        <span class="np-gh-pill is-forks">⌥ <strong>{{ activeTab.github.forks.toLocaleString() }}</strong></span>
        <span v-if="activeTab.github.language" class="np-gh-pill">💻 {{ activeTab.github.language }}</span>
        <span v-if="activeTab.github.license" class="np-gh-pill">📄 {{ activeTab.github.license }}</span>
        <span v-if="activeTab.github.pushedAt" class="np-gh-pill">⏱ {{ formatTimeAgo(activeTab.github.pushedAt) }}</span>
      </div>
      <p v-if="activeTab.github.description" class="np-gh-desc">{{ activeTab.github.description }}</p>
    </div>

    <!-- AI HOT 专属紧凑元信息条 -->
    <div v-else-if="activeTab.kind === 'aihot' && activeTab.aihot" class="np-aihot-ribbon">
      <span class="np-gh-pill">📰 {{ activeTab.aihot.sourceName }}</span>
      <span v-if="activeTab.aihot.published" class="np-gh-pill">🕒 {{ activeTab.aihot.published }}</span>
      <span v-if="activeTab.aihot.score" class="np-gh-pill is-stars">★ AI 评分 {{ activeTab.aihot.score }}</span>
    </div>

    <!-- 4. 主体正文区（85% 面积：记事本纯文本编辑 / 变量填空 / 沉浸阅读排版） -->
    <div ref="scrollBodyRef" class="np-body" :style="{ '--np-font-size': `${state.fontSize}px` }">
      <!-- 悬浮目录大纲 -->
      <aside v-if="showToc && activeTab.headings.length > 0" class="np-toc-panel">
        <div class="np-toc-head">
          <span>目录大纲</span>
          <button type="button" class="np-toc-close" @click="showToc = false"><AppIcon name="close" :size="13" /></button>
        </div>
        <ul class="np-toc-list">
          <li
            v-for="h in activeTab.headings"
            :key="h.id"
            class="np-toc-item"
            :class="`level-${h.level}`"
            @click="scrollToHeading(h)"
          >{{ h.text }}</li>
        </ul>
      </aside>

      <!-- 模式 A：Windows 记事本通栏编辑区 -->
      <div v-if="activeTab.editable && activeTab.mode === 'edit'" class="np-editor-wrap">
        <div v-if="activeTab.kind === 'prompt' && detectedVars.length > 0" class="np-editor-var-hint">
          <span>检测到变量：</span>
          <button
            v-for="v in detectedVars"
            :key="v"
            type="button"
            class="np-var-chip"
            @click="activeTab.mode = 'variables'"
          >&#123;&#123;{{ v }}&#125;&#125;</button>
        </div>
        <textarea
          ref="editorTextareaRef"
          v-model="activeTab.content"
          class="np-editor-textarea"
          :class="{ 'is-mono': state.monoFont, 'is-nowrap': !state.wordWrap }"
          :placeholder="activeTab.kind === 'prompt' ? '在此直接编写提示词，支持 {{变量}} 占位符与 Markdown，Ctrl/Cmd+S 保存…' : '在此编写或粘贴 Markdown 文章内容，Ctrl/Cmd+S 保存…'"
          @input="markDirty"
          @keydown="onEditorKeydown"
        />
      </div>

      <!-- 模式 B：提示词变量填空区 -->
      <div v-else-if="activeTab.kind === 'prompt' && activeTab.mode === 'variables'" class="np-vars-pane">
        <div class="np-vars-grid">
          <div class="np-vars-inputs">
            <h4 class="np-section-title">填充模板变量</h4>
            <div v-for="varName in detectedVars" :key="varName" class="np-var-field">
              <label class="np-var-label">&#123;&#123;{{ varName }}&#125;&#125;</label>
              <textarea
                v-model="activeTab.variableValues[varName]"
                class="np-var-textarea"
                rows="2"
                :placeholder="`请输入 ${varName} 的内容…`"
              />
            </div>
          </div>
          <div class="np-vars-preview">
            <div class="np-vars-preview-head">
              <h4 class="np-section-title">实时合成结果</h4>
              <button type="button" class="np-action-btn primary" @click="void copyActiveContent()">一键复制结果</button>
            </div>
            <pre class="np-vars-preview-code"><code>{{ variableFilledPreview }}</code></pre>
          </div>
        </div>
      </div>

      <!-- 模式 C1：提示词 / 文章 Markdown 预览阅读区 -->
      <article v-else-if="activeTab.kind === 'prompt' || activeTab.kind === 'article'" class="np-reader-article">
        <blockquote v-if="activeTab.description" class="np-reader-quote">
          {{ activeTab.description }}
        </blockquote>
        <MessageMarkdown :content="activeTab.content || '_（暂无内容，点击右上角「编辑」开始撰写）_'" />
      </article>

      <!-- 模式 C2：GitHub README 阅读区 -->
      <div v-else-if="activeTab.kind === 'github'" class="np-reader-article">
        <p v-if="activeTab.notice" class="np-inline-notice">{{ activeTab.notice }}</p>
        <div v-if="activeTab.loading" class="np-loading-state">
          <div class="np-spinner" />
          <span>正在获取并排版 {{ activeTab.github?.fullName }} 的 README.md …</span>
        </div>
        <div v-else-if="activeTab.error" class="np-error-state">
          <AppIcon name="alert-triangle" :size="24" />
          <p>{{ activeTab.error }}</p>
          <a v-if="activeTab.url" :href="activeTab.url" target="_blank" rel="noreferrer" class="np-action-btn primary">
            前往 GitHub 网页查看 ↗
          </a>
        </div>
        <p v-else-if="activeTab.github?.hasReadme && !activeTab.content" class="np-loading-state">README 内容为空。</p>
        <article
          v-else
          ref="htmlArticleRef"
          class="np-markdown-html markdown-rendered allow-copy"
          v-html="activeTab.html"
          @error.capture="handleGitHubImageError"
          @click="handleRichBodyClick"
        />
      </div>

      <!-- 模式 C3：AI HOT / RSS 资讯阅读区 -->
      <div v-else-if="activeTab.kind === 'aihot'" class="np-reader-article">
        <h1 class="np-aihot-h1">{{ activeTab.title }}</h1>
        <div v-if="activeTab.aihot?.isAiHot && activeTab.aihot?.summary" class="np-aihot-card is-summary">
          <div class="np-aihot-card-label">💡 AI 导读</div>
          <p>{{ activeTab.aihot.summary }}</p>
        </div>
        <div v-if="activeTab.aihot?.isAiHot && activeTab.aihot?.reason" class="np-aihot-card is-reason">
          <div class="np-aihot-card-label">🎯 推荐理由</div>
          <p>{{ activeTab.aihot.reason }}</p>
        </div>
        <div v-if="activeTab.loading" class="np-loading-state">
          <div class="np-spinner" />
          <span>正在加载文章正文…</span>
        </div>
        <div
          v-show="!activeTab.loading"
          ref="aihotBodyRef"
          class="np-aihot-html allow-copy"
          @click="handleRichBodyClick"
        />
      </div>
    </div>

    <!-- 5. Windows 11 记事本底部状态栏 + 右下角缩放手柄 -->
    <footer class="np-statusbar">
      <div class="np-status-left">
        <span v-if="activeTab.editable" class="np-status-save" :class="{ dirty: activeTab.dirty }">
          {{ activeTab.dirty ? '未保存 · Ctrl+S 保存' : '已保存' }}
        </span>
        <span v-else class="np-status-save">只读预览</span>
        <span class="np-status-sep">|</span>
        <span>{{ textStats.chars }} 字符</span>
        <span class="np-status-sep">|</span>
        <span>{{ textStats.lines }} 行</span>
        <span v-if="statusToast" class="np-status-toast">{{ statusToast }}</span>
      </div>

      <div class="np-status-right">
        <span class="np-status-kind">{{ tabTypeBadge(activeTab) }}</span>
        <button
          v-if="activeTab.editable && activeTab.mode === 'edit'"
          type="button"
          class="np-status-btn"
          :class="{ active: state.monoFont }"
          title="切换等宽 / 常规字体"
          @click="controller.toggleMonoFont()"
        >{{ state.monoFont ? '等宽' : '常规' }}</button>
        <div class="np-font-controls" role="group" aria-label="字号调节">
          <button type="button" class="np-status-btn" title="缩小字号" @click="controller.setFontSize(state.fontSize - 1)">A-</button>
          <span class="np-font-val">{{ state.fontSize }}px</span>
          <button type="button" class="np-status-btn" title="放大字号" @click="controller.setFontSize(state.fontSize + 1)">A+</button>
        </div>
        <div class="np-resize-handle" title="拖拽调整窗口大小" @pointerdown="startResizeWindow" />
      </div>
    </footer>
  </section>
</template>

<style scoped>
.np-window {
  position: fixed;
  z-index: 10020;
  display: flex;
  flex-direction: column;
  background: var(--panel, var(--panel));
  color: var(--text, var(--text));
  border: 1px solid var(--border, var(--border));
  box-shadow: 0 20px 56px rgba(15, 23, 42, 0.22);
  overflow: hidden;
  max-width: calc(100vw - 16px);
  max-height: calc(100vh - 16px);
}

/* ==================== 1. Windows 11 记事本多标签栏 ==================== */
.np-tabbar {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 8px;
  height: 40px;
  padding: 6px 8px 0 10px;
  background: var(--surface, var(--surface));
  border-bottom: 1px solid var(--border, var(--border));
  cursor: grab;
  user-select: none;
  flex-shrink: 0;
}
.np-tabbar:active {
  cursor: grabbing;
}

.np-tabs-scroll {
  display: flex;
  align-items: flex-end;
  gap: 3px;
  flex: 1;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
}
.np-tabs-scroll::-webkit-scrollbar {
  display: none;
}

.np-tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 33px;
  max-width: 210px;
  min-width: 108px;
  padding: 0 8px 0 10px;
  border: 1px solid transparent;
  border-bottom: none;
  border-radius: 7px 7px 0 0;
  background: transparent;
  color: var(--muted, var(--muted));
  font-size: 12.5px;
  cursor: pointer;
  transition: background-color 0.12s ease, color 0.12s ease;
  flex-shrink: 0;
}
.np-tab:hover:not(.active) {
  background: var(--surface-hover, rgba(15, 23, 42, 0.05));
  color: var(--text, var(--text));
}
.np-tab.active {
  background: var(--panel, var(--panel));
  border-color: var(--border, var(--border));
  color: var(--heading, var(--heading));
  font-weight: 500;
  margin-bottom: -1px;
  padding-bottom: 1px;
}

.np-tab-ico {
  width: 14px;
  height: 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.np-tab-ico svg {
  width: 14px;
  height: 14px;
}
.np-tab-ico.is-prompt { color: var(--brand-accent); }
.np-tab-ico.is-article { color: var(--tp-status-success-fg); }
.np-tab-ico.is-github { color: var(--heading, var(--heading)); }
.np-tab-ico.is-aihot { color: var(--tp-status-warning-fg); }

.np-tab-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: left;
}
.np-tab-dirty {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--brand-accent, #0284c7);
  flex-shrink: 0;
}
.np-tab-close {
  width: 18px;
  height: 18px;
  border-radius: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  line-height: 1;
  color: var(--muted, var(--muted));
  opacity: 0.65;
  flex-shrink: 0;
}
.np-tab-close:hover {
  background: var(--surface-hover, rgba(15, 23, 42, 0.09));
  color: var(--heading, var(--heading));
  opacity: 1;
}

.np-new-tab-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
  margin-bottom: 4px;
  margin-left: 2px;
}
.np-new-tab-btn {
  width: 26px;
  height: 26px;
  border: none;
  border-radius: 5px;
  background: transparent;
  color: var(--muted, var(--muted));
  font-size: 16px;
  line-height: 1;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.np-new-tab-btn:hover {
  background: var(--surface-hover, rgba(15, 23, 42, 0.08));
  color: var(--heading, var(--heading));
}

.np-popover {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  z-index: 40;
  min-width: 140px;
  padding: 4px;
  border-radius: 8px;
  background: var(--panel, var(--panel));
  border: 1px solid var(--border, var(--border));
  box-shadow: 0 10px 26px rgba(15, 23, 42, 0.16);
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.np-popover-item {
  width: 100%;
  border: none;
  background: transparent;
  color: var(--text, var(--text));
  font-size: 12.5px;
  padding: 6px 9px;
  border-radius: 5px;
  display: flex;
  align-items: center;
  gap: 7px;
  cursor: pointer;
  text-align: left;
}
.np-popover-item:hover {
  background: var(--surface-hover, rgba(15, 23, 42, 0.06));
}

/* ==================== 2. 命令与标题栏 ==================== */
.np-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 14px;
  background: var(--panel, var(--panel));
  border-bottom: 1px solid var(--border, var(--border));
  flex-shrink: 0;
  flex-wrap: wrap;
}

.np-toolbar-title-area {
  flex: 1;
  min-width: 180px;
  display: flex;
  align-items: center;
  min-height: 28px;
}

.np-inline-title {
  width: 100%;
  border: 1px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: var(--heading, var(--heading));
  font-size: 15px;
  font-weight: 600;
  padding: 3px 8px;
  outline: none;
  transition: border-color 0.14s ease, background-color 0.14s ease;
}
.np-inline-title:hover {
  background: var(--surface, var(--surface));
}
.np-inline-title:focus {
  background: var(--surface, var(--surface));
  border-color: var(--brand-accent, #0284c7);
}

.np-repo-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 14px;
  color: var(--heading, var(--heading));
  text-decoration: none;
}
.np-repo-link strong {
  color: var(--brand-accent, #0284c7);
}
.np-repo-link:hover strong {
  text-decoration: underline;
}
.np-repo-owner { color: var(--muted, var(--muted)); }
.np-repo-sep { color: var(--muted, var(--dim)); }
.np-ext-arrow { font-size: 12px; color: var(--muted, var(--muted)); }

.np-readonly-title-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.np-platform-badge {
  font-size: 10.5px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 999px;
  background: rgba(245, 158, 11, 0.14);
  color: var(--tp-status-warning-fg);
  flex-shrink: 0;
}
.np-readonly-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--heading, var(--heading));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.np-toolbar-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.np-mode-seg {
  display: inline-flex;
  align-items: center;
  padding: 2px;
  border-radius: 7px;
  background: var(--surface, var(--surface));
  border: 1px solid var(--border, var(--border));
}
.np-seg-btn {
  height: 24px;
  padding: 0 10px;
  border: none;
  border-radius: 5px;
  background: transparent;
  color: var(--muted, var(--muted));
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
}
.np-seg-btn.active {
  background: var(--panel, var(--panel));
  color: var(--heading, var(--heading));
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
}
.np-seg-btn.is-var {
  color: var(--brand-accent, #0284c7);
}

.np-action-btn {
  height: 28px;
  padding: 0 10px;
  border-radius: 6px;
  border: 1px solid var(--border, var(--border));
  background: var(--surface, var(--surface));
  color: var(--text, var(--text));
  font-size: 12px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  text-decoration: none;
  white-space: nowrap;
  transition: background-color 0.12s ease, border-color 0.12s ease;
}
.np-action-btn:hover:not(:disabled) {
  background: var(--surface-hover, rgba(15, 23, 42, 0.06));
  border-color: color-mix(in srgb, var(--brand-accent, #0284c7) 40%, var(--border, var(--border)));
}
.np-action-btn.primary {
  background: var(--brand-accent, #0284c7);
  border-color: var(--brand-accent, #0284c7);
  color: #ffffff;
}
.np-action-btn.primary:hover {
  background: var(--brand-accent-hover, #0369a1);
}
.np-action-btn.success {
  background: rgba(16, 185, 129, 0.12);
  border-color: rgba(16, 185, 129, 0.35);
  color: var(--tp-status-success-fg);
}
.np-action-btn.active {
  border-color: var(--brand-accent, #0284c7);
  color: var(--brand-accent, #0284c7);
}
.np-action-btn:disabled {
  opacity: 0.45;
  cursor: default;
}

/* ==================== 3. 紧凑属性条 ==================== */
.np-meta-ribbon,
.np-aihot-ribbon {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 14px;
  background: var(--surface, var(--surface));
  border-bottom: 1px solid var(--border, var(--border));
  flex-shrink: 0;
  flex-wrap: wrap;
}

.np-meta-field {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding: 0 7px;
  border-radius: 5px;
  border: 1px solid var(--border, var(--border));
  background: var(--panel, var(--panel));
}
.np-meta-ico {
  display: inline-flex;
  align-items: center;
  font-size: 12px;
}
.np-meta-select {
  border: none;
  background: transparent;
  color: var(--text, var(--text));
  font-size: 12px;
  outline: none;
  max-width: 150px;
}

.np-meta-chip {
  height: 24px;
  padding: 0 8px;
  border-radius: 5px;
  border: 1px solid var(--border, var(--border));
  background: var(--panel, var(--panel));
  color: var(--muted, var(--muted));
  font-size: 11.5px;
  cursor: pointer;
}
.np-meta-chip.active {
  color: var(--tp-status-warning-fg);
  border-color: rgba(217, 119, 6, 0.35);
  background: rgba(245, 158, 11, 0.08);
}
.np-meta-more-btn.active {
  color: var(--brand-accent, #0284c7);
  border-color: color-mix(in srgb, var(--brand-accent, #0284c7) 40%, var(--border, var(--border)));
  background: color-mix(in srgb, var(--brand-accent, #0284c7) 8%, var(--panel, var(--panel)));
}
.np-meta-more-btn {
  margin-left: auto;
}

.np-meta-tags-wrap {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 24px;
  padding: 0 7px;
  border-radius: 5px;
  border: 1px solid var(--border, var(--border));
  background: var(--panel, var(--panel));
  min-width: 140px;
  max-width: 260px;
  flex: 1;
}
.np-meta-hash {
  color: var(--muted, var(--muted));
  font-size: 11.5px;
}
.np-meta-tags-input {
  width: 100%;
  border: none;
  background: transparent;
  color: var(--text, var(--text));
  font-size: 11.5px;
  outline: none;
}

.np-details-drawer-strip {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  background: var(--surface, var(--surface));
  border-bottom: 1px solid var(--border, var(--border));
  flex-wrap: wrap;
}
.np-detail-input {
  flex: 2;
  min-width: 180px;
  height: 26px;
  padding: 0 8px;
  border-radius: 5px;
  border: 1px solid var(--border, var(--border));
  background: var(--panel, var(--panel));
  color: var(--text, var(--text));
  font-size: 12px;
  outline: none;
}
.np-detail-input:focus {
  border-color: var(--brand-accent, #0284c7);
}
.np-detail-short {
  flex: 1;
  min-width: 130px;
}

/* GitHub 紧凑胶囊条 */
.np-gh-ribbon {
  padding: 8px 14px;
  background: var(--surface, var(--surface));
  border-bottom: 1px solid var(--border, var(--border));
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex-shrink: 0;
}
.np-gh-badges {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.np-gh-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding: 0 9px;
  border-radius: 6px;
  border: 1px solid var(--border, var(--border));
  background: var(--panel, var(--panel));
  color: var(--text, var(--text));
  font-size: 12px;
}
.np-gh-pill.is-lang-toggle {
  cursor: pointer;
  color: var(--brand-accent, #0284c7);
  border-color: color-mix(in srgb, var(--brand-accent, #0284c7) 32%, var(--border, var(--border)));
  background: color-mix(in srgb, var(--brand-accent, #0284c7) 8%, var(--panel, var(--panel)));
  font-weight: 500;
}
.np-gh-pill.is-stars {
  color: var(--tp-control-warning-fg);
  background: rgba(245, 158, 11, 0.12);
  border-color: rgba(245, 158, 11, 0.3);
}
.np-gh-pill.is-forks {
  color: var(--brand-accent-hover);
  background: rgba(14, 165, 233, 0.1);
  border-color: rgba(14, 165, 233, 0.28);
}
.np-gh-desc {
  margin: 0;
  font-size: 12.5px;
  color: var(--muted, var(--text));
  line-height: 1.5;
}

/* ==================== 4. 记事本主体内容区 ==================== */
.np-body {
  position: relative;
  flex: 1 1 0%;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  background: var(--panel, var(--panel));
  user-select: text;
}

.np-editor-wrap {
  flex: 1 1 0%;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.np-editor-var-hint {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  padding: 6px 16px;
  border-bottom: 1px dashed var(--border, var(--border));
  font-size: 11.5px;
  color: var(--muted, var(--muted));
}
.np-var-chip {
  border: 1px solid rgba(2, 132, 199, 0.28);
  background: rgba(2, 132, 199, 0.1);
  color: var(--brand-accent);
  font-size: 11px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  padding: 1px 7px;
  border-radius: 999px;
  cursor: pointer;
}
.np-var-chip:hover {
  background: var(--brand-accent);
  color: #ffffff;
}

.np-editor-textarea {
  flex: 1 1 0%;
  width: 100%;
  min-height: 300px;
  box-sizing: border-box;
  border: none;
  outline: none;
  resize: none;
  padding: 18px 22px;
  background: transparent;
  color: var(--text, var(--text));
  font-size: var(--np-font-size, 14px);
  line-height: 1.75;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
}
.np-editor-textarea.is-mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}
.np-editor-textarea.is-nowrap {
  white-space: pre;
  overflow-x: auto;
}

/* 变量填空面板 */
.np-vars-pane {
  padding: 16px 20px;
  flex: 1;
}
.np-vars-grid {
  display: grid;
  grid-template-columns: minmax(220px, 1fr) minmax(260px, 1.2fr);
  gap: 16px;
}
.np-section-title {
  margin: 0 0 10px;
  font-size: 13px;
  font-weight: 600;
  color: var(--heading, var(--heading));
}
.np-var-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 10px;
}
.np-var-label {
  font-size: 12px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  color: var(--brand-accent, #0284c7);
}
.np-var-textarea {
  width: 100%;
  box-sizing: border-box;
  padding: 7px 10px;
  border-radius: 6px;
  border: 1px solid var(--border, var(--border));
  background: var(--surface, var(--surface));
  color: var(--text, var(--text));
  font-size: 12.5px;
  resize: vertical;
  outline: none;
}
.np-var-textarea:focus {
  border-color: var(--brand-accent, #0284c7);
  background: var(--panel, var(--panel));
}
.np-vars-preview {
  display: flex;
  flex-direction: column;
}
.np-vars-preview-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.np-vars-preview-head .np-section-title {
  margin: 0;
}
.np-vars-preview-code {
  margin: 0;
  padding: 12px 14px;
  border-radius: 8px;
  border: 1px solid var(--border, var(--border));
  background: var(--surface, var(--surface));
  font-size: var(--np-font-size, 14px);
  line-height: 1.65;
  white-space: pre-wrap;
  word-break: break-word;
  color: var(--text, var(--text));
  flex: 1;
}

/* 阅读排版区（文章 / GitHub README / AI HOT） */
.np-reader-article {
  padding: 20px 26px 32px;
  max-width: 860px;
  width: 100%;
  box-sizing: border-box;
  margin: 0 auto;
  font-size: var(--np-font-size, 14px);
  line-height: 1.78;
  color: var(--text, var(--text));
  word-break: break-word;
}
.np-reader-quote {
  margin: 0 0 16px;
  padding: 10px 14px;
  border-left: 3px solid var(--brand-accent, #0284c7);
  background: color-mix(in srgb, var(--brand-accent, #0284c7) 6%, var(--surface, var(--surface)));
  border-radius: 6px;
  font-size: 13px;
  color: var(--text, var(--text));
}

.np-aihot-h1 {
  margin: 0 0 14px;
  font-size: 20px;
  font-weight: 700;
  line-height: 1.4;
  color: var(--heading, var(--heading));
}
.np-aihot-card {
  margin-bottom: 12px;
  padding: 10px 14px;
  border-radius: 8px;
  border: 1px solid var(--border, var(--border));
  background: var(--surface, var(--surface));
  font-size: 13px;
  line-height: 1.6;
}
.np-aihot-card.is-summary {
  border-left: 3px solid var(--brand-accent);
}
.np-aihot-card.is-reason {
  border-left: 3px solid var(--brand-success);
}
.np-aihot-card-label {
  font-size: 11.5px;
  font-weight: 700;
  margin-bottom: 4px;
  color: var(--heading, var(--heading));
}
.np-aihot-card p {
  margin: 0;
}

.np-markdown-html :deep(img),
.np-aihot-html :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: 8px;
  cursor: zoom-in;
}
.np-markdown-html :deep(pre),
.np-aihot-html :deep(pre) {
  padding: 12px 14px;
  border-radius: 8px;
  background: var(--surface, var(--surface));
  border: 1px solid var(--border, var(--border));
  overflow-x: auto;
  font-size: 12.5px;
}
.np-markdown-html :deep(code),
.np-aihot-html :deep(code) {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}
.np-markdown-html :deep(.np-code-copy-btn) {
  position: absolute;
  top: 6px;
  right: 6px;
  padding: 2px 8px;
  border-radius: 5px;
  border: 1px solid var(--border, var(--border));
  background: var(--panel, var(--panel));
  color: var(--muted, var(--muted));
  font-size: 11px;
  cursor: pointer;
}
.np-markdown-html :deep(.np-code-copy-btn:hover) {
  color: var(--brand-accent, #0284c7);
  border-color: var(--brand-accent, #0284c7);
}
.np-markdown-html :deep(table) {
  border-collapse: collapse;
  width: 100%;
  margin: 12px 0;
}
.np-markdown-html :deep(th),
.np-markdown-html :deep(td) {
  border: 1px solid var(--border, var(--border));
  padding: 6px 10px;
}
.np-markdown-html :deep(.gh-inline-header-logo) {
  height: 28px;
  width: auto;
  vertical-align: middle;
  margin-left: 8px;
}

.np-inline-notice {
  margin: 0 0 10px;
  padding: 6px 10px;
  border-radius: 6px;
  background: rgba(245, 158, 11, 0.12);
  color: var(--tp-control-warning-fg);
  font-size: 12px;
}
.np-loading-state,
.np-error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 56px 20px;
  text-align: center;
  color: var(--muted, var(--muted));
}
.np-spinner {
  width: 26px;
  height: 26px;
  border: 2.5px solid var(--border, var(--border));
  border-top-color: var(--brand-accent, #0284c7);
  border-radius: 50%;
  animation: np-spin 0.8s linear infinite;
}
@keyframes np-spin {
  to { transform: rotate(360deg); }
}

/* 目录悬浮面板 */
.np-toc-panel {
  position: sticky;
  top: 10px;
  align-self: flex-end;
  margin: 10px 14px -10px 0;
  width: 240px;
  max-height: 280px;
  overflow-y: auto;
  z-index: 15;
  border-radius: 8px;
  background: var(--panel, var(--panel));
  border: 1px solid var(--border, var(--border));
  box-shadow: 0 10px 28px rgba(15, 23, 42, 0.14);
  padding: 8px;
}
.np-toc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  font-weight: 600;
  color: var(--heading, var(--heading));
  padding: 2px 4px 6px;
  border-bottom: 1px solid var(--border, var(--border));
}
.np-toc-close {
  border: none;
  background: transparent;
  color: var(--muted, var(--muted));
  cursor: pointer;
}
.np-toc-list {
  list-style: none;
  margin: 6px 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.np-toc-item {
  font-size: 12px;
  padding: 4px 6px;
  border-radius: 4px;
  color: var(--text, var(--text));
  cursor: pointer;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.np-toc-item:hover {
  background: var(--surface-hover, rgba(15, 23, 42, 0.06));
  color: var(--brand-accent, #0284c7);
}
.np-toc-item.level-2 { padding-left: 14px; }
.np-toc-item.level-3 { padding-left: 22px; font-size: 11.5px; }

/* ==================== 5. 底部记事本状态栏 ==================== */
.np-statusbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  height: 28px;
  padding: 0 12px;
  background: var(--surface, var(--surface));
  border-top: 1px solid var(--border, var(--border));
  font-size: 11.5px;
  color: var(--muted, var(--muted));
  user-select: none;
  flex-shrink: 0;
}
.np-status-left,
.np-status-right {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.np-status-save.dirty {
  color: var(--tp-status-warning-fg);
  font-weight: 500;
}
.np-status-sep {
  opacity: 0.4;
}
.np-status-toast {
  color: var(--brand-accent, #0284c7);
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.np-status-kind {
  font-weight: 500;
}
.np-font-controls {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
.np-font-val {
  min-width: 30px;
  text-align: center;
  font-variant-numeric: tabular-nums;
}
.np-status-btn {
  height: 20px;
  padding: 0 6px;
  border: 1px solid transparent;
  border-radius: 4px;
  background: transparent;
  color: var(--muted, var(--muted));
  font-size: 11px;
  cursor: pointer;
}
.np-status-btn:hover,
.np-status-btn.active {
  background: var(--panel, var(--panel));
  border-color: var(--border, var(--border));
  color: var(--heading, var(--heading));
}

.np-resize-handle {
  width: 14px;
  height: 14px;
  cursor: nwse-resize;
  background: linear-gradient(135deg, transparent 50%, color-mix(in srgb, var(--muted, #94a3b8) 55%, transparent) 50%);
  border-radius: 2px;
  opacity: 0.7;
  margin-right: -4px;
}
.np-resize-handle:hover {
  opacity: 1;
}

@media (max-width: 640px) {
  .np-vars-grid {
    grid-template-columns: 1fr;
  }
}
</style>
