<template>
  <aside class="fo-bili-sidebar">
    <div
      class="fo-sidebar-toggle-bar"
      :class="{ 'is-collapsed': isFeaturesCollapsed }"
      :title="isFeaturesCollapsed ? t('bili.channel.expandTip') : t('bili.channel.collapseTip')"
      @click="toggleFeatures"
    >
      <div class="fo-sidebar-toggle-title">
        <span class="fo-sidebar-toggle-icon">⚡</span>
        <span>{{ t('bili.channel.title') }}</span>
        <span v-if="isFeaturesCollapsed" class="fo-sidebar-toggle-pill">5</span>
      </div>
      <button
        type="button"
        class="fo-sidebar-toggle-action"
        :aria-expanded="!isFeaturesCollapsed"
        :title="isFeaturesCollapsed ? t('bili.channel.expand') : t('bili.channel.collapse')"
      >
        <span>{{ isFeaturesCollapsed ? t('bili.channel.expand') : t('bili.channel.collapse') }}</span>
        <span class="fo-sidebar-toggle-chevron">{{ isFeaturesCollapsed ? '▾' : '▴' }}</span>
      </button>
    </div>

    <div v-show="!isFeaturesCollapsed" class="fo-sidebar-features-wrap">
      <div class="fo-sidebar-sub-wrap fo-sidebar-cache-wrap">
        <button id="fo-sidebar-cache-btn" type="button" class="fo-sidebar-sub-btn" :class="{ on: organizer.mode === 'cache' }" :title="t('bili.channel.cacheVideoTip')" @click="dispatch('open-cache')">
          <div class="fo-sidebar-sub-main"><span class="fo-sidebar-sub-icon">💾</span><div class="fo-sidebar-sub-text"><strong>{{ t('bili.channel.cacheVideo') }}</strong><small>{{ t('bili.channel.cacheVideoSub') }}</small></div></div>
          <span class="fo-sidebar-sub-badge">LOCAL</span>
        </button>
      </div>
      <div class="fo-sidebar-sub-wrap fo-sidebar-following-wrap">
        <button id="fo-sidebar-following-btn" type="button" class="fo-sidebar-sub-btn" :class="{ on: organizer.mode === 'following' }" :title="t('bili.channel.followingTip')" @click="dispatch('open-following')">
          <div class="fo-sidebar-sub-main"><span class="fo-sidebar-sub-icon">📺</span><div class="fo-sidebar-sub-text"><strong>{{ t('bili.channel.following') }}</strong><small>{{ t('bili.channel.followingSub') }}</small></div></div>
          <span class="fo-sidebar-sub-badge">FEED</span>
        </button>
      </div>
      <div class="fo-sidebar-sub-wrap fo-sidebar-recommend-wrap">
        <button id="fo-sidebar-recommend-btn" type="button" class="fo-sidebar-sub-btn" :class="{ on: organizer.mode === 'recommendations' }" :title="t('bili.channel.forYouTip')" @click="dispatch('open-recommendations')">
          <div class="fo-sidebar-sub-main"><span class="fo-sidebar-sub-icon">✨</span><div class="fo-sidebar-sub-text"><strong>{{ t('bili.channel.forYou') }}</strong><small>{{ t('bili.channel.forYouSub') }}</small></div></div>
          <span class="fo-sidebar-sub-badge">FOR YOU</span>
        </button>
      </div>
      <div class="fo-sidebar-sub-wrap fo-sidebar-radio-wrap">
        <button id="fo-sidebar-radio-btn" type="button" class="fo-sidebar-sub-btn" :class="{ on: organizer.mode === 'radio' }" :title="t('bili.channel.radioTip')" @click="dispatch('open-radio')">
          <div class="fo-sidebar-sub-main"><span class="fo-sidebar-sub-icon">📻</span><div class="fo-sidebar-sub-text"><strong>{{ t('bili.channel.radio') }}</strong><small>{{ t('bili.channel.radioSub') }}</small></div></div>
          <span class="fo-sidebar-sub-badge">RADIO</span>
        </button>
      </div>
    </div>

    <div class="fo-sidebar-favorite-hub">
      <div class="fo-sidebar-sub-main"><span class="fo-sidebar-sub-icon">📁</span><div class="fo-sidebar-sub-text"><strong>{{ t('bili.channel.foldersHub') }}</strong><small>{{ t('bili.channel.foldersHubSub') }}</small></div></div>
      <button class="fo-sidebar-hub-add" type="button" :title="t('bili.channel.createFolderTip')" :aria-label="t('bili.channel.createFolderTip')" @click="dispatch('create-bili-folder')">＋</button>
    </div>

    <div v-if="organizer.isTargetPickMode" class="fo-move-target-banner">
      <div class="fo-move-target-tip">
        <span class="fo-move-target-dot"></span>
        <span>请点击<strong>自建收藏夹</strong>移入</span>
      </div>
      <button
        type="button"
        class="fo-move-target-cancel"
        title="取消移动 (按 Esc 也可取消)"
        @click="dispatch('organizer-cancel-move-target')"
      >
        <AppIcon name="close" :size="11" />
        <span>取消</span>
      </button>
    </div>

    <nav class="fo-bili-folder-list" aria-label="B站收藏夹">
      <template v-for="(folder, index) in organizer.folders" :key="`${folder.group ? 'group' : 'folder'}:${folder.id}`">
        <div v-if="index > 0 && organizer.folders[index - 1]?.kind !== folder.kind" class="fo-bili-section-divider"></div>
        <div
          v-if="index === 0 || organizer.folders[index - 1]?.kind !== folder.kind"
          class="fo-bili-section-head fo-vue-section-head"
          :class="{ 'drag-into': folder.kind === 'created' && dragOverRoot }"
          @dragover="folder.kind === 'created' ? onRootDragOver($event) : undefined"
          @dragleave="folder.kind === 'created' ? onRootDragLeave($event) : undefined"
          @drop="folder.kind === 'created' ? dropOnRoot($event) : undefined"
        >
          <span class="fo-bili-section-title"><b>{{ folder.kind === 'collected' ? '我追的合集/收藏夹' : folder.kind === 'other' ? '其他收藏' : '我创建的收藏夹' }}</b></span>
          <button
            v-if="folder.kind === 'created'"
            class="fo-bili-section-add-btn"
            type="button"
            title="新建插件分组"
            aria-label="新建插件分组"
            @click.stop="dispatch('create-local-group')"
          >＋</button>
        </div>
        <div
          v-if="!folder.group"
          role="button"
          tabindex="0"
          class="fo-bili-folder"
          :class="{
            on: folder.selected,
            dragging: draggingFolderId === folder.id,
            'drag-before': dragOverFolderId === folder.id && dragOverMode === 'before',
            'drag-after': dragOverFolderId === folder.id && dragOverMode === 'after',
            'drag-into': dragOverFolderId === folder.id && dragOverMode === 'into',
            'target-candidate': organizer.isTargetPickMode && folder.kind === 'created' && !folder.selected
          }"
          :data-folder-id="folder.id"
          :data-folder-kind="folder.kind"
          :style="{ '--fo-depth': folder.depth }"
          :draggable="folder.kind === 'created'"
          @click="selectFolder(folder)"
          @keydown.enter.prevent="selectFolder(folder)"
          @keydown.space.prevent="selectFolder(folder)"
          @dragstart="beginFolderDrag($event, folder)"
          @dragover="onFolderDragOver($event, folder)"
          @dragleave="onFolderDragLeave($event, folder)"
          @drop="dropOnFolder($event, folder)"
          @dragend="endFolderDrag"
        >
          <i class="fo-folder-icon" aria-hidden="true"></i><span>{{ folder.title }}</span><small>{{ folder.count }}</small>
        </div>
        <div
          v-else
          class="fo-bili-group-label"
          :class="{
            collapsed: folder.collapsed,
            dragging: draggingFolderId === folder.id,
            'drag-before': dragOverFolderId === folder.id && dragOverMode === 'before',
            'drag-after': dragOverFolderId === folder.id && dragOverMode === 'after',
            'drag-into': dragOverFolderId === folder.id && dragOverMode === 'into'
          }"
          :style="{ '--fo-depth': folder.depth }"
          role="button"
          tabindex="0"
          :aria-expanded="!folder.collapsed"
          :draggable="true"
          @click="selectFolder(folder)"
          @keydown.enter.prevent="selectFolder(folder)"
          @keydown.space.prevent="selectFolder(folder)"
          @dragstart="beginFolderDrag($event, folder)"
          @dragover="onFolderDragOver($event, folder)"
          @dragleave="onFolderDragLeave($event, folder)"
          @drop="dropOnFolder($event, folder)"
          @dragend="endFolderDrag"
        >
          <i class="fo-group-caret" aria-hidden="true">{{ folder.collapsed ? '›' : '⌄' }}</i><i class="fo-folder-icon" aria-hidden="true"></i><span>{{ folder.title }}</span><small>{{ folder.count }}</small>
        </div>
      </template>
      <p v-if="!organizer.loading && !organizer.error && !organizer.folders.length" class="muted small">暂无可用收藏夹。</p>
    </nav>
  </aside>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { AppIcon } from "../sdk/ui";
import { t } from "../i18n";
import type { BiliOrganizerFolderView } from "./bili-favorites-store";
import { useBiliWorkspaceSession } from "./bili-workspace-session";

const { organizer, dispatch, search } = useBiliWorkspaceSession();

const isFeaturesCollapsed = ref<boolean>(
  typeof localStorage !== "undefined" && localStorage.getItem("bili_sidebar_features_collapsed") === "true"
);

function toggleFeatures(): void {
  isFeaturesCollapsed.value = !isFeaturesCollapsed.value;
  try {
    localStorage.setItem("bili_sidebar_features_collapsed", String(isFeaturesCollapsed.value));
  } catch {}
}

function selectFolder(folder: BiliOrganizerFolderView): void {
  if (!folder.group) search.closeSearchPage();
  dispatch(folder.group ? "toggle-folder-group" : "select-folder", { id: folder.id, kind: folder.kind });
}

const draggingFolderId = ref<string>("");
const dragOverFolderId = ref<string>("");
const dragOverMode = ref<"before" | "after" | "into">("before");
const dragOverRoot = ref<boolean>(false);

function beginFolderDrag(event: DragEvent, folder: BiliOrganizerFolderView): void {
  if (folder.kind !== "created") return;
  draggingFolderId.value = folder.id;
  event.dataTransfer?.setData("application/x-logicweaver-favorite-node", folder.id);
  event.dataTransfer?.setData("text/plain", folder.id);
  if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
}

function onFolderDragOver(event: DragEvent, folder: BiliOrganizerFolderView): void {
  if (folder.kind !== "created") return;
  if (!draggingFolderId.value || draggingFolderId.value === folder.id) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
  const target = event.currentTarget as HTMLElement | null;
  if (!target) return;
  const bounds = target.getBoundingClientRect();
  const ratio = (event.clientY - bounds.top) / Math.max(1, bounds.height);
  const mode = folder.group && ratio > 0.25 && ratio < 0.75 ? "into" : (ratio >= 0.5 ? "after" : "before");
  dragOverFolderId.value = folder.id;
  dragOverMode.value = mode;
}

function onFolderDragLeave(event: DragEvent, folder: BiliOrganizerFolderView): void {
  const related = event.relatedTarget as HTMLElement | null;
  const current = event.currentTarget as HTMLElement | null;
  if (current && related && current.contains(related)) return;
  if (dragOverFolderId.value === folder.id) dragOverFolderId.value = "";
}

function endFolderDrag(): void {
  draggingFolderId.value = "";
  dragOverFolderId.value = "";
  dragOverRoot.value = false;
}

function dropOnFolder(event: DragEvent, folder: BiliOrganizerFolderView): void {
  event.preventDefault();
  const sourceId = draggingFolderId.value || event.dataTransfer?.getData("application/x-logicweaver-favorite-node") || "";
  const mode = dragOverMode.value || (folder.group ? "into" : "after");
  endFolderDrag();
  if (!sourceId || sourceId === folder.id || folder.kind !== "created") return;
  dispatch("move-folder-node", { sourceId, targetId: folder.id, mode });
}

function onRootDragOver(event: DragEvent): void {
  if (!draggingFolderId.value) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
  dragOverRoot.value = true;
}

function onRootDragLeave(event: DragEvent): void {
  const related = event.relatedTarget as HTMLElement | null;
  const current = event.currentTarget as HTMLElement | null;
  if (current && related && current.contains(related)) return;
  dragOverRoot.value = false;
}

function dropOnRoot(event: DragEvent): void {
  event.preventDefault();
  const sourceId = draggingFolderId.value || event.dataTransfer?.getData("application/x-logicweaver-favorite-node") || "";
  endFolderDrag();
  if (!sourceId) return;
  dispatch("move-folder-node", { sourceId, targetId: "root", mode: "into" });
}
</script>
