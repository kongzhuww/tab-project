<template>
  <!-- 根 DOM 挂载点：保留 logicweaver-spa-root 内部 ID/类名以严格兼容全站 CSS 样式选择器；用户可见标题均已统一为 tab-project-next -->
  <div id="logicweaver-spa-root" class="logicweaver-spa-root" :data-active-workspace="activeWorkspaceId || ''">
    <!-- 纯血 SPA 统一单根声明式布局树 (Declarative Layout Architecture) -->
    <!-- 1. 顶部状态与工作区工具条 -->

    <!-- 2. 首屏启动器、时钟、搜索与常用分组架 -->
    <AppLauncher />

    <!-- 3. 工作区与内容卡片区 -->
    <AppWorkspaces />

    <!-- 4. 底部/多方位 Dock 快捷栏 -->
    <nav
      id="mac-dock"
      class="mac-dock"
      :class="['dock-' + macDockState.position, { 'is-auto-hidden': isDockAutoHidden }]"
      aria-label="快捷应用栏"
      @pointerenter="onDockPointerEnter"
      @pointerleave="onDockPointerLeave"
    >
      <MacDock />
    </nav>
    <button
      v-if="macDockState.autoHide && isDockAutoHidden"
      type="button"
      class="mac-dock-peek-handle"
      :class="'dock-' + macDockState.position"
      aria-label="点击显示 Dock 栏"
      title="点击显示 Dock 栏"
      @click.stop="revealDock(4000)"
    >
      <span class="mac-dock-peek-pill" aria-hidden="true" />
    </button>

    <!-- 5. 全局通知、弹窗族与侧滑抽屉 -->
    <AppOverlays />

  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { sendRuntimeMessage } from "./core/runtime-protocol";
import AppLauncher from "./layout/AppLauncher.vue";
import AppWorkspaces from "./layout/AppWorkspaces.vue";
import MacDock from "./dock/MacDock.vue";
import { macDockController, macDockState } from "./dock/store";
import AppOverlays from "./layout/AppOverlays.vue";
import { windowManagerController } from "./core/window-manager.store";
import { activeViewId } from "./core/navigation-state";
import { fullscreenCardState } from "./core/fullscreen-cards.store";
import { syncFullscreenPresentation } from "./core/fullscreen-presentation";
import { navWheelRuntime } from "./nav-wheel/runtime";
import { shortcutService } from "./services/shortcut.service";
import { homePrefsRuntime, homePrefsState } from "./launcher/home-prefs.store";
import { homeMusicState } from "./music/store";
import { radioTapeState } from "./bilibili/radio-tape-store";
import { scheduleDockModulesPrefetch } from "./modules/prefetch";
import { notifications } from './sdk/notifications';
import { settingsController } from './settings/store';
import { installQuickSearchReceiver, type QuickSearchRequest } from './search/quick-search-bridge';
import { requestWorkspaceSearch } from './search/workspace-search';
import { fullscreenCardsController } from './core/fullscreen-cards.store';
import { setGitHubSearchRule } from './github/search-rule';
import { introController } from './intro/controller';

interface ViewMeta {
  title: string;
  icon: string;
  iconType: string;
}

const defaultDocTitle = typeof document === "undefined" ? "" : document.title;
const VIEW_METAS: Record<string, ViewMeta> = {
  "workbench": {
    title: "工作台 · 聚焦",
    icon: "assets/nav-workbench.svg",
    iconType: "image/svg+xml"
  },
  "daily-bilibili": {
    title: "哔哩哔哩 · 收藏夹",
    icon: "assets/bilibili.svg",
    iconType: "image/svg+xml"
  },
  "card-github": {
    title: "GitHub · 工作区",
    icon: "assets/nav-github.svg",
    iconType: "image/svg+xml"
  },
  "multica": {
    title: "AI 工作区",
    icon: "assets/nav-ai.svg",
    iconType: "image/svg+xml"
  },
  "daily-aihot": {
    title: "AI Hot · 今日热榜",
    icon: "assets/nav-aihot.svg",
    iconType: "image/svg+xml"
  },
  "todoist": {
    title: "Todoist · 任务",
    icon: "assets/nav-todoist.svg",
    iconType: "image/svg+xml"
  },
  "wallpaper": {
    title: "壁纸工坊",
    icon: "assets/icon-32.png",
    iconType: "image/png"
  },
  "home": {
    title: "新标签页",
    icon: "assets/icon-32.png",
    iconType: "image/png"
  }
};

let currentFaviconHref = "";
let autoSyncTimer: ReturnType<typeof setTimeout> | undefined;
let removeQuickSearchReceiver: (() => void) | undefined;

const dockRevealed = ref(false);
const dockHovered = ref(false);
let dockHideTimer: ReturnType<typeof setTimeout> | undefined;

const isDockAutoHidden = computed(() => {
  return macDockState.autoHide && !dockRevealed.value && !dockHovered.value && !macDockState.holdOpen;
});

function clearDockHideTimer(): void {
  if (dockHideTimer) {
    clearTimeout(dockHideTimer);
    dockHideTimer = undefined;
  }
}

function scheduleDockHide(delayMs = 3000): void {
  clearDockHideTimer();
  if (!macDockState.autoHide) return;
  dockHideTimer = setTimeout(() => {
    dockHideTimer = undefined;
    if (macDockState.autoHide && !dockHovered.value && !macDockState.holdOpen) {
      dockRevealed.value = false;
    }
  }, delayMs);
}

function revealDock(autoHideDelay = 3500): void {
  clearDockHideTimer();
  dockRevealed.value = true;
  if (macDockState.autoHide && !dockHovered.value && !macDockState.holdOpen) {
    scheduleDockHide(autoHideDelay);
  }
}

function onDockPointerEnter(): void {
  dockHovered.value = true;
  clearDockHideTimer();
}

function onDockPointerLeave(): void {
  dockHovered.value = false;
  if (macDockState.autoHide && !macDockState.holdOpen) {
    scheduleDockHide(1600);
  }
}

function onGlobalPointerDownForDock(event: PointerEvent): void {
  if (!macDockState.autoHide) return;
  const target = event.target as HTMLElement | null;
  if (!target) return;
  if (target.closest(".mac-dock-peek-handle")) return;
  if (target.closest("#mac-dock, .dock-context-menu")) {
    revealDock(5000);
    return;
  }

  // Only clicking the Dock edge wake handle reveals a hidden Dock; clicking elsewhere tucks it away.
  if (!isDockAutoHidden.value) {
    scheduleDockHide(350);
  }
}

watch(
  () => macDockState.holdOpen,
  (holding) => {
    if (holding) {
      clearDockHideTimer();
    } else if (macDockState.autoHide && !dockHovered.value && dockRevealed.value) {
      scheduleDockHide(2200);
    }
  }
);

let dockAutoHideListenerBound = false;
let initializedDockAutoHideWatch = false;
watch(
  () => macDockState.autoHide,
  (enabled) => {
    if (typeof document !== "undefined") {
      document.body.classList.toggle("dock-auto-hide", enabled);
    }
    if (typeof window !== "undefined") {
      if (enabled && !dockAutoHideListenerBound) {
        window.addEventListener("pointerdown", onGlobalPointerDownForDock, { capture: true, passive: true });
        dockAutoHideListenerBound = true;
      } else if (!enabled && dockAutoHideListenerBound) {
        window.removeEventListener("pointerdown", onGlobalPointerDownForDock, { capture: true });
        dockAutoHideListenerBound = false;
      }
    }
    if (!enabled) {
      clearDockHideTimer();
      dockRevealed.value = true;
    } else if (!initializedDockAutoHideWatch) {
      dockRevealed.value = false;
    } else {
      revealDock(1800);
    }
    initializedDockAutoHideWatch = true;
  },
  { immediate: true }
);
function acceptQuickWorkspaceSearch(request:QuickSearchRequest) {
  if (request.target === 'github' && request.githubRule) setGitHubSearchRule(request.githubRule);
  requestWorkspaceSearch(request.target, request.keyword);
  if (request.target === 'netease') windowManagerController.open('music');
  else fullscreenCardsController.enter(request.target === 'github' ? 'card-github' : 'daily-bilibili');
}

function updateFavicon(iconPath: string, type = "image/svg+xml"): void {
  if (typeof document === "undefined") return;
  const fullUrl = (typeof chrome !== "undefined" && chrome.runtime?.getURL)
    ? chrome.runtime.getURL(iconPath)
    : iconPath;

  if (currentFaviconHref === fullUrl) return;
  currentFaviconHref = fullUrl;

  const links = document.querySelectorAll<HTMLLinkElement>("link[rel*='icon']");
  if (links.length > 0) {
    links.forEach((link) => {
      link.type = type;
      link.href = fullUrl;
    });
  } else {
    const link = document.createElement("link");
    link.rel = "icon";
    link.type = type;
    link.href = fullUrl;
    document.head.appendChild(link);
  }
}

function syncTitleAndFavicon(): void {
  if (typeof document === "undefined") return;

  const meta = VIEW_METAS[activeViewId.value] || VIEW_METAS["home"];

  // 2. 图标随当前模块无条件切换
  updateFavicon(meta.icon, meta.iconType);

  // 3. 标题：放歌时以歌曲为主；未放歌时展示当前模块名称
  if (homeMusicState.playing && homeMusicState.title) {
    const artist = homeMusicState.artist ? ` - ${homeMusicState.artist}` : "";
    document.title = `▶ ${homeMusicState.title}${artist}`;
    return;
  }

  if (radioTapeState.playing && radioTapeState.title) {
    document.title = `▶ ${radioTapeState.title} · 电台`;
    return;
  }

  document.title = meta.title;
}

watch(
  [
    () => activeViewId.value,
    () => homeMusicState.playing,
    () => homeMusicState.title,
    () => homeMusicState.artist,
    () => radioTapeState.playing,
    () => radioTapeState.title
  ],
  () => {
    syncTitleAndFavicon();
  },
  { immediate: true }
);

const activeWorkspaceId = computed(() => activeViewId.value === "home" ? "" : activeViewId.value);

watch(() => fullscreenCardState.activeId, syncFullscreenPresentation, { immediate: true, flush: "sync" });

function onAppVisibilityChange(): void {
  if (typeof document === "undefined" || document.hidden) return;
  // 切回标签页时校准全屏/启动标记，避免后台恢复后残留遮挡或指针禁用状态
  syncFullscreenPresentation(fullscreenCardState.activeId);
  if (introController.finished && document.body?.classList.contains("is-starting")) {
    document.body.classList.remove("is-starting");
    document.getElementById("endfield-loader")?.remove();
  }
}

onMounted(() => {
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", onAppVisibilityChange);
  }
  if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) removeQuickSearchReceiver = installQuickSearchReceiver(acceptQuickWorkspaceSearch);
  if (typeof document !== "undefined") {
    document.body.dataset.spa = "1";
    // Intro host owns loader teardown, including disabled startup and previews.
  }

  try {
    if (typeof chrome !== "undefined" && chrome.storage?.local) {
      chrome.storage.local.get(["dockAutoHide"], (res: Record<string, unknown>) => {
        if (!chrome.runtime?.lastError && typeof res?.dockAutoHide === "boolean") {
          macDockController.setAutoHide(res.dockAutoHide);
        }
      });
    }
  } catch {}
  try {
    shortcutService.bindGlobalListener();
    void navWheelRuntime.start();
    homePrefsRuntime.start();
    scheduleDockModulesPrefetch();
    // Let the launcher paint first; the encrypted sync service runs only when enabled.
    autoSyncTimer = setTimeout(() => {
      void import('./services/webdav-auto-sync').then(async module => {
        const result = await module.runWebDavAutoSync();
        if (result.status === 'error' || result.status === 'conflict') {
          notifications.show({ appType:'sync', appName:'WebDAV 同步', title:'自动同步已暂停', message:result.message || '请检查同步设置。', level:'warning', history:true, target:{type:'module',moduleId:'sync'}, actionLabel:'查看设置', showActions:true, duration:12000, onClick:() => settingsController.open('sync') });
        } else if (result.status === 'downloaded') {
          notifications.show({ appType:'sync', appName:'WebDAV 同步', title:'已恢复云端更新', message:'请刷新已打开的页面以查看同步后的配置。', level:'info', showActions:false, duration:6000 });
        }
      }).catch(() => {});
    }, 8000);
    setTimeout(() => {
      // 历史兼容命名 cleanupNativeTabs 指浏览器自带默认空白标签页（edge://newtab / chrome://newtab），与本机 AI Native Host 无关
      void sendRuntimeMessage({ type: "cleanupNativeTabs" });
    }, 400);
  } catch (err) {
    console.warn("[App] Runtime start error:", err);
  }
});
onUnmounted(() => {
  if (typeof document !== "undefined") {
    document.removeEventListener("visibilitychange", onAppVisibilityChange);
  }
  clearDockHideTimer();
  if (typeof window !== "undefined" && dockAutoHideListenerBound) {
    window.removeEventListener("pointerdown", onGlobalPointerDownForDock, { capture: true });
    dockAutoHideListenerBound = false;
  }
  if (typeof document !== "undefined") {
    document.body.classList.remove("dock-auto-hide");
  }
  removeQuickSearchReceiver?.();
  if (autoSyncTimer) clearTimeout(autoSyncTimer);
  navWheelRuntime.stop();
  homePrefsRuntime.stop();
  document.body.classList.remove("has-card-fullscreen");
  if (typeof document !== "undefined" && defaultDocTitle) {
    document.title = defaultDocTitle;
  }
});

defineExpose({
  activeWorkspaceId,
  windowManagerController
});
</script>

<style scoped>
.logicweaver-spa-root {
  position: relative;
  width: 100%;
  min-height: 100%;
}
</style>