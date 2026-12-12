<script setup lang="ts">
import { defineAsyncComponent, onMounted, onUnmounted } from "vue";
import { getGlassSurfaceProps } from "../toolkit";
import { defineResilientAsyncComponent } from "../core/resilient-async-component";
import { ensureViewStyles } from "../core/view-styles";
import { ensureBilibiliWorkspaceStyles } from "../bilibili/styles";
import { ensureGitHubWorkspaceStyles } from "../github/styles";
import {
  ensureIntegrationPanelsStyles,
  ensureNavWheelStyles
} from "../styles/lazy-loaders";
import { activeWidgetSettingsId } from "../modules/widget-settings-store";
import { pluginMarketController } from "../modules/market-store";
import NotificationHost from "../notifications/NotificationHost.vue";
import StageManagerRail from "../core/StageManagerRail.vue";
import DockModuleHost from "../modules/DockModuleHost.vue";
import WebPluginHost from "../modules/WebPluginHost.vue";
import { useRetainedMount } from "../core/useRetainedMount";
import { tabManagerState } from "../profile/tab-manager-store";
import { documentViewerState } from "../viewers/document-viewer-store";
import { ensureDocumentViewerBridges } from "../viewers/document-bridges";
import { biliTheaterController } from "../bilibili/theater-store";
import { biliMiniPlayerState, biliMiniPlayerSessions } from "../bilibili/mini-player-store";
import { biliMessagePanelState } from "../bilibili/message-panel-store";
import { commandPaletteState } from "../commands/command-palette-store";
import { bookmarkMenuController } from "../bookmarks/menu-store";
import { webSitePreviewState } from "../launcher/web-preview-store";
import { sideDrawerState, bindSideDrawerMessages } from "../sidepanel/drawer-store";
import { settingsController } from "../settings/store";
import { navWheelState } from "../nav-wheel/store";
import { subtitleModalState } from "../bilibili/subtitle-modal-store";
import { biliVideoTaskState } from "../bilibili/video-task-store";
import { githubTaskModalState } from "../github/github-task-modal-store";
import { webSiteTaskState } from "../launcher/web-task-store";
import { imageViewerState } from "../viewers/image-viewer-store";
import { biliUpPreviewState } from "../bilibili/up-preview-store";
import { biliCommentImageMenuState } from "../bilibili/comment-image-menu";
import { appDialogState } from "../core/app-dialog.store";

const profileMenuGlass = getGlassSurfaceProps({ role: "menu", active: true, radius: 10 });

ensureDocumentViewerBridges();

const mountMarket = useRetainedMount(() => pluginMarketController.state.isOpen);
const mountTabManager = useRetainedMount(() => tabManagerState.isOpen);
const mountDocumentViewer = useRetainedMount(() => documentViewerState.isOpen);
const mountSettings = useRetainedMount(() => settingsController.state.isOpen);
const mountNavWheel = useRetainedMount(() => navWheelState.isOpen || navWheelState.isExpanded);
const mountBiliSubtitle = useRetainedMount(() => subtitleModalState.isOpen);
const mountBiliVideoTask = useRetainedMount(() => biliVideoTaskState.isOpen);
const mountGithubTask = useRetainedMount(() => githubTaskModalState.isOpen);
const mountWebSiteTask = useRetainedMount(() => webSiteTaskState.isOpen);
const mountImageViewer = useRetainedMount(() => imageViewerState.isOpen);
const mountBiliUpPreview = useRetainedMount(() => biliUpPreviewState.open);
const mountBiliCommentImageMenu = useRetainedMount(() => biliCommentImageMenuState.visible);
const mountAppDialog = useRetainedMount(() => appDialogState.isOpen);

const mountBiliTheater = useRetainedMount(() => biliTheaterController.state.isOpen);
const mountBiliMiniPlayer = useRetainedMount(() => biliMiniPlayerSessions.length > 0 || biliMiniPlayerState.isOpen);
const mountBiliMessagePanel = useRetainedMount(() => biliMessagePanelState.isOpen);
const mountCommandPalette = useRetainedMount(() => commandPaletteState.isOpen);
const mountSideDrawer = useRetainedMount(() => sideDrawerState.isOpen);
let unbindSideDrawer: (() => void) | undefined;
onMounted(() => { unbindSideDrawer = bindSideDrawerMessages(); });
onUnmounted(() => { unbindSideDrawer?.(); });
const mountBookmarkNoteMenu = useRetainedMount(() => bookmarkMenuController.state.isOpen);
const mountWebSitePreview = useRetainedMount(() => webSitePreviewState.isOpen);

const ProfileMenu = defineAsyncComponent(() => import("../profile/ProfileMenu.vue"));
const BookmarkNoteMenu = defineAsyncComponent(() => import("../bookmarks/BookmarkNoteMenu.vue"));

const withStyles = <T extends () => Promise<{ default: any }>>(
  ensureStyles: () => Promise<void>,
  loader: T
) => async () => {
  const [view] = await Promise.all([loader(), ensureStyles()]);
  return view.default;
};

const TabManagerPanel = defineResilientAsyncComponent(withStyles(ensureIntegrationPanelsStyles, () => import("../profile/TabManagerPanel.vue")));
const SettingsDialog = defineResilientAsyncComponent(() => import("../settings/SettingsDialog.vue"));

const BiliMiniPlayer = defineAsyncComponent(withStyles(ensureBilibiliWorkspaceStyles, () => import("../bilibili/BiliMiniPlayerHost.vue")));
const BiliTheaterDialog = defineResilientAsyncComponent(withStyles(ensureBilibiliWorkspaceStyles, () => import("../bilibili/BiliTheaterDialog.vue")));
const BiliMessagePanel = defineAsyncComponent(withStyles(ensureBilibiliWorkspaceStyles, () => import("../bilibili/BiliMessagePanel.vue")));
const FloatingDocumentViewer = defineResilientAsyncComponent(() => import("../viewers/FloatingDocumentViewer.vue"));
const NavWheelOverlay = defineAsyncComponent(withStyles(ensureNavWheelStyles, () => import("../nav-wheel/NavWheelOverlay.vue")));
const InPageSideDrawer = defineResilientAsyncComponent(() => import("../sidepanel/InPageSideDrawer.vue"));
const BiliSubtitleModal = defineAsyncComponent(withStyles(ensureBilibiliWorkspaceStyles, () => import("../bilibili/BiliSubtitleModal.vue")));
const BiliVideoTaskModal = defineAsyncComponent(withStyles(ensureBilibiliWorkspaceStyles, () => import("../bilibili/BiliVideoTaskModal.vue")));
const GitHubTaskModal = defineAsyncComponent(withStyles(ensureGitHubWorkspaceStyles, () => import("../github/GitHubTaskModal.vue")));
const WebSiteTaskModal = defineAsyncComponent(() => import("../launcher/WebSiteTaskModal.vue"));
const WebSitePreviewModal = defineAsyncComponent(() => import("../launcher/WebSitePreviewModal.vue"));
const FloatingImageViewer = defineAsyncComponent(() => import("../viewers/FloatingImageViewer.vue"));
const CommandPalette = defineResilientAsyncComponent(() => import("../commands/CommandPalette.vue"));
const BiliUpPreview = defineAsyncComponent(withStyles(ensureBilibiliWorkspaceStyles, () => import("../bilibili/BiliUpPreview.vue")));
const BiliCommentImageContextMenu = defineAsyncComponent(() => import("../bilibili/BiliCommentImageContextMenu.vue"));
const AppPromptModal = defineAsyncComponent(() => import("../core/AppPromptModal.vue"));
// Library mode does not automatically load split CSS. Load shop-only CSS text
// on first open before rendering, and retain it for subsequent openings.
const WidgetSettingsModal = defineResilientAsyncComponent(() => import("../modules/WidgetSettingsModal.vue"));
const PluginMarketDialog = defineResilientAsyncComponent(async () => {
  const [view, styles] = await Promise.all([
    import("../modules/PluginMarketDialog.vue"),
    import("../modules/plugin-market.css?inline")
  ]);
  ensureViewStyles("logicweaver-market-styles", styles.default);
  return view.default;
});
</script>

<template>
  <div class="logicweaver-overlays-layer">
    <!-- 通知中心 -->
    <div id="vue-notification-root">
      <NotificationHost />
    </div>

    <!-- 头像右键菜单 -->
    <div id="bili-profile-menu" class="bili-profile-menu" :class="profileMenuGlass.class" :style="profileMenuGlass.style" hidden>
      <ProfileMenu />
    </div>

    <!-- B站互动通知与消息中心 -->
    <div id="vue-bili-message-panel-root">
      <BiliMessagePanel v-if="mountBiliMessagePanel" />
    </div>

    <!-- 顶栏通知历史与独立标签页管理 -->
    <div id="vue-tab-manager-root"><TabManagerPanel v-if="mountTabManager" /></div>

    <!-- 书签上下文操作与备注菜单 -->
    <div id="vue-bookmark-menu-root">
      <BookmarkNoteMenu v-if="mountBookmarkNoteMenu" />
    </div>

    <!-- 全局设置中心视窗 -->
    <div id="vue-settings-dialog-root">
      <SettingsDialog v-if="mountSettings" />
    </div>

    <!-- Bilibili 沉浸剧场与评论区弹窗 -->
    <div id="vue-bili-theater-root">
      <BiliTheaterDialog v-if="mountBiliTheater" />
    </div>

    <!-- Bilibili 悬浮迷你播放器 (多P选集/简介/评论抽屉/画质倍速) -->
    <div id="vue-bili-mini-player-root">
      <BiliMiniPlayer v-if="mountBiliMiniPlayer" />
    </div>

    <!-- 📝 统一多标签 Windows 11 记事本 / 文档阅读视窗（资料库提示词 + 文章 + AI HOT + GitHub README） -->
    <div id="vue-floating-document-viewer-root">
      <FloatingDocumentViewer v-if="mountDocumentViewer" />
    </div>

    <!-- 辐射状快捷动作轮盘与悬浮球 -->
    <div id="vue-nav-wheel-root">
      <NavWheelOverlay v-if="mountNavWheel" />
    </div>

    <!-- 🎵 网易云音乐专属工作区视窗 -->


    <!-- Compiled-in module views mount on first request; no account/network actions here. -->
    <DockModuleHost />
    <WebPluginHost />

    <!-- macOS 台前调度风格：已最小化窗口侧边栏 -->
    <StageManagerRail />

    <!-- 📝 B站纯文本白底黑字字幕独立视窗 -->
    <div id="vue-bili-subtitle-modal-root">
      <BiliSubtitleModal v-if="mountBiliSubtitle" />
    </div>

    <!-- 📋 B站视频创建任务独立无模态浮动视窗 -->
    <div id="vue-bili-video-task-modal-root">
      <BiliVideoTaskModal v-if="mountBiliVideoTask" />
    </div>

    <!-- 🐙 GitHub 仓库创建任务独立无模态浮动视窗 -->
    <div id="vue-github-task-modal-root">
      <GitHubTaskModal v-if="mountGithubTask" />
    </div>

    <!-- 🌐 网站与书签创建任务独立无模态浮动视窗 -->
    <div id="vue-web-task-modal-root">
      <WebSiteTaskModal v-if="mountWebSiteTask" />
    </div>

    <!-- 🌐 网站与书签内嵌预览独立无模态浮动视窗 -->
    <div id="vue-web-preview-modal-root">
      <WebSitePreviewModal v-if="mountWebSitePreview" />
    </div>

    <!-- 🖼️ 非模态浮动图片轻量小窗 (0 模糊遮罩，支持自由拖拽与滚轮缩放) -->
    <div id="vue-floating-image-viewer-root">
      <FloatingImageViewer v-if="mountImageViewer" />
    </div>

    <!-- ⚡ 全局快捷命令中心 (Ctrl+K / Cmd+K) -->
    <div id="vue-command-palette-root">
      <CommandPalette v-if="mountCommandPalette" />
    </div>

    <!-- 📑 网页工具与收集箱高图层无模态侧栏抽屉（不挤压主屏） -->
    <InPageSideDrawer v-if="mountSideDrawer" />

    <!-- 👤 UP主/作者近期投稿与详情浮层预览 -->
    <BiliUpPreview v-if="mountBiliUpPreview" />

    <!-- 🖼️ B站评论图片/表情右键保存菜单 -->
    <BiliCommentImageContextMenu v-if="mountBiliCommentImageMenu" />

    <!-- 💬 全局自研交互弹窗 (完全替代原生 window.prompt / confirm / alert) -->
    <AppPromptModal v-if="mountAppDialog" />

    <!-- 🧩 模块商店弹窗 -->
    <PluginMarketDialog v-if="mountMarket" />
    <WidgetSettingsModal v-if="activeWidgetSettingsId" />
  </div>
</template>
