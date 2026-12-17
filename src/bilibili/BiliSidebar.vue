<template>
  <aside class="fo-bili-sidebar">
    <WorkspaceChannels :collapsed="isFeaturesCollapsed" :count="5" :items="channelItems"
      :title="t('bili.channel.title')"
      :action="isFeaturesCollapsed ? t('bili.channel.expand') : t('bili.channel.collapse')"
      :tip="isFeaturesCollapsed ? t('bili.channel.expandTip') : t('bili.channel.collapseTip')"
      @toggle="toggleFeatures" />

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
import { computed, ref } from "vue";
import { AppIcon, WorkspaceChannels, type WorkspaceChannelItem } from "../sdk/ui";
import { t } from "../i18n";
import type { BiliOrganizerFolderView } from "./bili-favorites-store";
import { useBiliWorkspaceSession } from "./bili-workspace-session";

const { organizer, dispatch, search } = useBiliWorkspaceSession();

const isFeaturesCollapsed = ref<boolean>(
  typeof localStorage !== "undefined" && localStorage.getItem("bili_sidebar_features_collapsed") === "true"
);

const channelItems = computed<WorkspaceChannelItem[]>(() => ([
  ["cache", "💾", "LOCAL", "cacheVideo", "cache", "open-cache"],
  ["following", "📺", "FEED", "following", "following", "open-following"],
  ["recommend", "✨", "FOR YOU", "forYou", "recommendations", "open-recommendations"],
  ["radio", "📻", "RADIO", "radio", "radio", "open-radio"],
] as const).map(([tone, icon, badge, text, mode, action]) => ({
  id: "fo-sidebar-" + tone + "-btn", tone, icon, badge, active: organizer.value.mode === mode,
  label: t(("bili.channel." + text) as Parameters<typeof t>[0]), detail: t(("bili.channel." + text + "Sub") as Parameters<typeof t>[0]),
  tip: t(("bili.channel." + text + "Tip") as Parameters<typeof t>[0]), select: () => dispatch(action),
})));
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
