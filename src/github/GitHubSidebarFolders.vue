<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from "vue";
import { AppIcon, ContextMenuSurface } from "../sdk/ui";
import { starBoardData, getStarBoardRepoFolders } from "./stars-board-data";
import { starBoardController as controller, starBoardState, UNGROUPED_FOLDER_KEY } from "./stars-board-store";
import {
  DEFAULT_STAR_FOLDER_NAME,
  flattenGitHubGroupTree,
  resolveGitHubGroupParentMap,
  type FlattenedGitHubGroupRow,
} from "./local-star-groups";
import { REPOSITORY_DRAG_TYPE, readRepositoryDrag } from "./repository-drag";
import { gitHubService } from "../services/github.service";
import type { GitHubUserList } from "./lists-client";

const props = withDefaults(defineProps<{ active?: boolean }>(), { active: true });

const emit = defineEmits<{
  "ensure-stars-channel": [];
}>();

const FOLDER_DRAG_TYPE = "application/x-gh-sidebar-folder-id";

const hoverDropFolder = ref<string | null>(null);
const hoverDefaultDrop = ref(false);
const draggingNodeId = ref<string | null>(null);
const dragOverNodeId = ref<string | null>(null);
const dragOverMode = ref<"before" | "after" | "into">("before");
const dragOverRoot = ref(false);

const menuState = reactive<{
  visible: boolean;
  x: number;
  y: number;
  isDefault?: boolean;
  row: FlattenedGitHubGroupRow<GitHubUserList> | null;
}>({
  visible: false,
  x: 0,
  y: 0,
  isDefault: false,
  row: null,
});

const defaultFolderName = computed(() => starBoardData.defaultFolderName || DEFAULT_STAR_FOLDER_NAME);

const ungroupedCount = computed(() =>
  starBoardData.repos.filter((r) => getStarBoardRepoFolders(r.full_name).length === 0).length
);

const treeRows = computed(() =>
  flattenGitHubGroupTree(starBoardData.lists, starBoardData.collapsedIds)
);

const parentById = computed(() => resolveGitHubGroupParentMap(starBoardData.lists));

function getBranchRepoCount(nodeId: string): number {
  const byId = new Map(starBoardData.lists.map((l) => [l.id, l]));
  const pMap = parentById.value;
  const folderNames = new Set<string>();
  const visited = new Set<string>();
  const queue = [nodeId];
  while (queue.length) {
    const cur = queue.shift()!;
    if (visited.has(cur)) continue;
    visited.add(cur);
    const node = byId.get(cur);
    if (node && node.kind !== "container") {
      folderNames.add(node.name);
    }
    for (const [childId, pId] of pMap.entries()) {
      if (pId === cur && !visited.has(childId)) {
        queue.push(childId);
      }
    }
  }
  if (!folderNames.size) return 0;
  return starBoardData.repos.filter((repo) =>
    getStarBoardRepoFolders(repo.full_name).some((f) => folderNames.has(f))
  ).length;
}

function handleSelectDefault(): void {
  if (starBoardState.isTargetPickMode) return;
  emit("ensure-stars-channel");
  controller.selectFolder(UNGROUPED_FOLDER_KEY);
}

function isTargetCandidate(row: FlattenedGitHubGroupRow<GitHubUserList>): boolean {
  if (!starBoardState.isTargetPickMode) return false;
  if (row.isContainer) return false;
  if (starBoardState.movingFromList && row.name === starBoardState.movingFromList) return false;
  return true;
}

async function handleClickRow(row: FlattenedGitHubGroupRow<GitHubUserList>): Promise<void> {
  if (starBoardState.isTargetPickMode) {
    if (row.isContainer) {
      await gitHubService.toggleCollapsedFolder(row.id);
      return;
    }
    if (isTargetCandidate(row)) {
      await controller.pickTargetFolder(row.name);
    }
    return;
  }

  if (row.isContainer) {
    await gitHubService.toggleCollapsedFolder(row.id);
    return;
  }

  emit("ensure-stars-channel");
  controller.selectFolder(row.name);
}

function isRepoDrag(event: DragEvent): boolean {
  return Array.from(event.dataTransfer?.types || []).includes(REPOSITORY_DRAG_TYPE);
}

function isFolderDrag(event: DragEvent): boolean {
  return Boolean(draggingNodeId.value) || Array.from(event.dataTransfer?.types || []).includes(FOLDER_DRAG_TYPE);
}

function readDragFromList(event: DragEvent): string | null {
  const plain = event.dataTransfer?.getData("text/plain") || "";
  const idx = plain.indexOf(":");
  if (idx < 0) return null;
  const from = plain.slice(idx + 1).trim();
  if (!from || from === "uncategorized") return null;
  return from;
}

function onDefaultDragOver(event: DragEvent): void {
  if (!props.active || !isRepoDrag(event)) return;
  event.preventDefault();
  event.stopPropagation();
  if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
  hoverDefaultDrop.value = true;
}

function onDefaultDragLeave(event: DragEvent): void {
  const current = event.currentTarget as HTMLElement | null;
  if (current && event.relatedTarget instanceof Node && current.contains(event.relatedTarget)) return;
  hoverDefaultDrop.value = false;
}

async function onDefaultDrop(event: DragEvent): Promise<void> {
  hoverDefaultDrop.value = false;
  if (!props.active || !isRepoDrag(event)) return;
  const fullName = readRepositoryDrag(event.dataTransfer);
  if (!fullName) return;
  event.preventDefault();
  event.stopPropagation();
  await controller.moveRepoToList(fullName, gitHubService.UNCAT);
}

function onNodeDragStart(event: DragEvent, row: FlattenedGitHubGroupRow<GitHubUserList>): void {
  draggingNodeId.value = row.id;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData(FOLDER_DRAG_TYPE, row.id);
    event.dataTransfer.setData("text/plain", row.id);
  }
}

function onNodeDragEnd(): void {
  draggingNodeId.value = null;
  dragOverNodeId.value = null;
  dragOverRoot.value = false;
}

function onRowDragOver(event: DragEvent, row: FlattenedGitHubGroupRow<GitHubUserList>): void {
  if (!props.active) return;
  if (isRepoDrag(event)) {
    if (row.isContainer) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    hoverDropFolder.value = row.name;
    return;
  }
  if (isFolderDrag(event) && draggingNodeId.value && draggingNodeId.value !== row.id) {
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    const target = event.currentTarget as HTMLElement | null;
    if (!target) return;
    const bounds = target.getBoundingClientRect();
    const ratio = (event.clientY - bounds.top) / Math.max(1, bounds.height);
    const mode = ratio > 0.25 && ratio < 0.75 ? "into" : ratio >= 0.5 ? "after" : "before";
    dragOverNodeId.value = row.id;
    dragOverMode.value = mode;
  }
}

function onRowDragLeave(event: DragEvent, row: FlattenedGitHubGroupRow<GitHubUserList>): void {
  const current = event.currentTarget as HTMLElement | null;
  if (current && event.relatedTarget instanceof Node && current.contains(event.relatedTarget)) return;
  if (hoverDropFolder.value === row.name) hoverDropFolder.value = null;
  if (dragOverNodeId.value === row.id) dragOverNodeId.value = null;
}

async function onRowDrop(event: DragEvent, row: FlattenedGitHubGroupRow<GitHubUserList>): Promise<void> {
  hoverDropFolder.value = null;
  if (!props.active) return;

  if (isRepoDrag(event)) {
    if (row.isContainer) return;
    const fullName = readRepositoryDrag(event.dataTransfer);
    if (!fullName) return;
    event.preventDefault();
    event.stopPropagation();
    const fromList = readDragFromList(event);
    await controller.moveRepoToList(fullName, row.name, fromList);
    return;
  }

  const sourceId = draggingNodeId.value || event.dataTransfer?.getData(FOLDER_DRAG_TYPE) || "";
  const mode = dragOverMode.value || (row.isContainer ? "into" : "after");
  onNodeDragEnd();
  if (!sourceId || sourceId === row.id) return;
  event.preventDefault();
  event.stopPropagation();
  await gitHubService.moveFolderNode(sourceId, row.id, mode);
}

function onRootDragOver(event: DragEvent): void {
  if (!props.active || !draggingNodeId.value) return;
  event.preventDefault();
  event.stopPropagation();
  if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
  dragOverRoot.value = true;
}

function onRootDragLeave(event: DragEvent): void {
  const current = event.currentTarget as HTMLElement | null;
  if (current && event.relatedTarget instanceof Node && current.contains(event.relatedTarget)) return;
  dragOverRoot.value = false;
}

async function onRootDrop(event: DragEvent): Promise<void> {
  const sourceId = draggingNodeId.value || event.dataTransfer?.getData(FOLDER_DRAG_TYPE) || "";
  onNodeDragEnd();
  if (!props.active || !sourceId) return;
  event.preventDefault();
  event.stopPropagation();
  await gitHubService.moveFolderNode(sourceId, "root", "into");
}

function openDefaultMenu(event: MouseEvent): void {
  event.preventDefault();
  event.stopPropagation();
  menuState.visible = true;
  menuState.x = event.clientX;
  menuState.y = event.clientY;
  menuState.isDefault = true;
  menuState.row = null;
}

function openNodeMenu(event: MouseEvent, row: FlattenedGitHubGroupRow<GitHubUserList>): void {
  event.preventDefault();
  event.stopPropagation();
  menuState.visible = true;
  menuState.x = event.clientX;
  menuState.y = event.clientY;
  menuState.isDefault = false;
  menuState.row = row;
}

function closeNodeMenu(): void {
  menuState.visible = false;
  menuState.isDefault = false;
  menuState.row = null;
}

async function handleRenameDefault(): Promise<void> {
  closeNodeMenu();
  await gitHubService.renameDefaultFolder();
}

async function handleCreateSubFolder(): Promise<void> {
  const target = menuState.row;
  closeNodeMenu();
  if (!target) return;
  await gitHubService.promptCreateFolder(target.name);
}

async function handleCreateSubContainer(): Promise<void> {
  const target = menuState.row;
  closeNodeMenu();
  if (!target) return;
  await gitHubService.promptCreateContainer(target.id);
}

async function handleRenameNode(): Promise<void> {
  const target = menuState.row;
  closeNodeMenu();
  if (!target) return;
  await gitHubService.renameFolder(target.id, target.name);
}

async function handlePinNode(): Promise<void> {
  const target = menuState.row;
  closeNodeMenu();
  if (!target) return;
  await gitHubService.pinFolder(target.id);
}

async function handleMoveToRoot(): Promise<void> {
  const target = menuState.row;
  closeNodeMenu();
  if (!target) return;
  await gitHubService.moveFolderNode(target.id, "root", "into");
}

async function handleUnwrapContainer(): Promise<void> {
  const target = menuState.row;
  closeNodeMenu();
  if (!target) return;
  await gitHubService.unwrapContainer(target.id);
}

async function handleDeleteNode(): Promise<void> {
  const target = menuState.row;
  closeNodeMenu();
  if (!target) return;
  if (starBoardState.selectedFolder === target.name) {
    controller.selectFolder(UNGROUPED_FOLDER_KEY);
  }
  await gitHubService.deleteFolder(target.name);
}

function onGlobalDragEnd(): void {
  hoverDropFolder.value = null;
  hoverDefaultDrop.value = false;
  dragOverNodeId.value = null;
  dragOverRoot.value = false;
  draggingNodeId.value = null;
}

watch(
  () => starBoardData.lists.length,
  () => {
    const sel = starBoardState.selectedFolder;
    if (!sel || sel === UNGROUPED_FOLDER_KEY) return;
    if (!controller.lists.some((l) => l.name === sel)) {
      controller.selectFolder(UNGROUPED_FOLDER_KEY);
    }
  }
);

onMounted(() => {
  window.addEventListener("dragend", onGlobalDragEnd);
  window.addEventListener("drop", onGlobalDragEnd);
});

onUnmounted(() => {
  window.removeEventListener("dragend", onGlobalDragEnd);
  window.removeEventListener("drop", onGlobalDragEnd);
});
</script>

<template>
  <div class="gh-sf-tree">
    <!-- B站同款目标选择横幅 -->
    <div v-if="starBoardState.isTargetPickMode" class="fo-move-target-banner">
      <div class="fo-move-target-tip">
        <span class="fo-move-target-dot"></span>
        <span>请点击<strong>目标收藏夹</strong>移入</span>
      </div>
      <button
        type="button"
        class="fo-move-target-cancel"
        title="取消移动 (按 Esc 也可取消)"
        @click="controller.cancelTargetPickMode()"
      >
        <AppIcon name="close" :size="11" />
        <span>取消</span>
      </button>
    </div>

    <!-- B站同款极简头部：标题 + 新建收藏夹 / 新建目录分组；拖动嵌套项到此回顶层 -->
    <div
      class="gh-sf-section-head"
      :class="{ 'drag-into': dragOverRoot }"
      title="拖动嵌套收藏夹到此处可回到顶层"
      @dragover="onRootDragOver"
      @dragleave="onRootDragLeave"
      @drop="onRootDrop"
    >
      <span class="gh-sf-section-title">我创建的收藏夹</span>
      <div class="gh-sf-head-actions">
        <button
          type="button"
          class="gh-sf-head-btn"
          title="新建目录分组（只整理左侧树，可拖入多个收藏夹收纳）"
          aria-label="新建目录分组"
          @click.stop="gitHubService.promptCreateContainer()"
        >
          <AppIcon name="folder" :size="13" />
        </button>
        <button
          id="gh-folder-add-btn"
          type="button"
          class="gh-sf-head-btn"
          title="新建本地收藏夹"
          aria-label="新建本地收藏夹"
          @click.stop="gitHubService.promptCreateFolder()"
        >
          ＋
        </button>
      </div>
    </div>

    <!-- 极简列表：首行为可改名的默认仓库（收纳全部未分类星标），其余为自建分组树 -->
    <div class="gh-sf-scroll">
      <div
        role="button"
        tabindex="0"
        class="gh-sf-row"
        :class="{
          active: starBoardState.selectedFolder === UNGROUPED_FOLDER_KEY,
          'is-drop-target': hoverDefaultDrop,
          'is-pick-disabled': starBoardState.isTargetPickMode,
        }"
        :title="`${defaultFolderName}（默认收纳未单独分组的 Star 仓库；右键可改名，可拖入仓库移回默认）`"
        @click="handleSelectDefault"
        @keydown.enter.prevent="handleSelectDefault"
        @keydown.space.prevent="handleSelectDefault"
        @contextmenu="openDefaultMenu($event)"
        @dragover="onDefaultDragOver"
        @dragleave="onDefaultDragLeave"
        @drop="onDefaultDrop"
      >
        <span class="gh-sf-label">
          <i class="fo-folder-icon" aria-hidden="true"></i>
          <span class="gh-sf-name">{{ defaultFolderName }}</span>
        </span>
        <span class="gh-sf-right">
          <small class="gh-sf-count">{{ ungroupedCount }}</small>
          <button
            v-if="!starBoardState.isTargetPickMode"
            type="button"
            class="gh-sf-more"
            aria-label="重命名默认仓库"
            title="重命名默认仓库"
            @click.stop="openDefaultMenu($event)"
          >
            <AppIcon name="more-vertical" :size="13" />
          </button>
        </span>
      </div>

      <div
        v-for="row in treeRows"
        :key="row.id"
        role="button"
        tabindex="0"
        class="gh-sf-row"
        :class="{
          'is-container': row.isContainer,
          'is-nested': row.depth > 0,
          active: !row.isContainer && starBoardState.selectedFolder === row.name,
          'is-drop-target': hoverDropFolder === row.name,
          'drag-before': dragOverNodeId === row.id && dragOverMode === 'before',
          'drag-after': dragOverNodeId === row.id && dragOverMode === 'after',
          'drag-into': dragOverNodeId === row.id && dragOverMode === 'into',
          'is-dragging': draggingNodeId === row.id,
          'target-candidate': isTargetCandidate(row),
          'is-pick-disabled': starBoardState.isTargetPickMode && !row.isContainer && !isTargetCandidate(row),
        }"
        :style="{ '--gh-depth': row.depth }"
        draggable="true"
        :title="
          row.isContainer
            ? `目录分组：${row.name}（点击展开/收起，可拖入收藏夹，右键管理）`
            : `收藏夹：${row.name}（点击查看，拖动排序或嵌套，可拖入仓库）`
        "
        @click="handleClickRow(row)"
        @keydown.enter.prevent="handleClickRow(row)"
        @keydown.space.prevent="handleClickRow(row)"
        @contextmenu="openNodeMenu($event, row)"
        @dragstart="onNodeDragStart($event, row)"
        @dragend="onNodeDragEnd"
        @dragover="onRowDragOver($event, row)"
        @dragleave="onRowDragLeave($event, row)"
        @drop="onRowDrop($event, row)"
      >
        <span class="gh-sf-label">
          <i
            v-if="row.hasChildren || row.isContainer"
            class="gh-sf-caret"
            aria-hidden="true"
            @click.stop="gitHubService.toggleCollapsedFolder(row.id)"
          >{{ row.collapsed ? "›" : "⌄" }}</i>
          <i class="fo-folder-icon" aria-hidden="true"></i>
          <span class="gh-sf-name">{{ row.displayName }}</span>
          <span v-if="row.pinned && !row.isContainer" class="gh-sf-pin col-pinned-icon" title="已置顶">
            <AppIcon name="pin" :size="11" />
          </span>
        </span>

        <span class="gh-sf-right">
          <small class="gh-sf-count">{{ getBranchRepoCount(row.id) }}</small>
          <button
            v-if="!starBoardState.isTargetPickMode"
            type="button"
            class="gh-sf-more"
            aria-label="操作菜单"
            title="新建子分组 / 重命名 / 删除"
            @click.stop="openNodeMenu($event, row)"
          >
            <AppIcon name="more-vertical" :size="13" />
          </button>
        </span>
      </div>
    </div>

    <!-- 默认仓库或自建分组右键/更多菜单 -->
    <ContextMenuSurface
      v-if="menuState.visible && (menuState.isDefault || menuState.row)"
      teleport
      :anchor="menuState"
      :min-width="164"
      :z-index="10050"
      class="gh-sf-context-menu"
      @close="closeNodeMenu"
    >
      <template v-if="menuState.isDefault">
        <button type="button" class="gh-sf-menu-item" role="menuitem" @click="handleRenameDefault">
          <AppIcon name="edit" :size="13" />
          <span>重命名</span>
        </button>
      </template>

      <template v-else-if="menuState.row">
        <button type="button" class="gh-sf-menu-item" role="menuitem" @click="handleCreateSubFolder">
          <AppIcon name="folder" :size="13" />
          <span>{{ menuState.row.isContainer ? "新建子收藏夹" : "新建子分类" }}</span>
        </button>
        <button
          v-if="menuState.row.isContainer"
          type="button"
          class="gh-sf-menu-item"
          role="menuitem"
          @click="handleCreateSubContainer"
        >
          <AppIcon name="plus" :size="13" />
          <span>新建子目录</span>
        </button>
        <button type="button" class="gh-sf-menu-item" role="menuitem" @click="handleRenameNode">
          <AppIcon name="edit" :size="13" />
          <span>重命名</span>
        </button>
        <button
          v-if="!menuState.row.isContainer"
          type="button"
          class="gh-sf-menu-item"
          role="menuitem"
          @click="handlePinNode"
        >
          <AppIcon name="pin" :size="13" />
          <span>{{ menuState.row.pinned ? "取消置顶" : "置顶分组" }}</span>
        </button>
        <button
          v-if="menuState.row.depth > 0"
          type="button"
          class="gh-sf-menu-item"
          role="menuitem"
          @click="handleMoveToRoot"
        >
          <AppIcon name="upload" :size="13" />
          <span>移到顶层</span>
        </button>
        <div class="gh-sf-menu-sep"></div>
        <button
          v-if="menuState.row.isContainer"
          type="button"
          class="gh-sf-menu-item"
          role="menuitem"
          @click="handleUnwrapContainer"
        >
          <AppIcon name="folder" :size="13" />
          <span>解散目录（保留下级）</span>
        </button>
        <button type="button" class="gh-sf-menu-item danger" role="menuitem" @click="handleDeleteNode">
          <AppIcon name="trash" :size="13" />
          <span>{{ menuState.row.isContainer ? "删除目录及子项" : "删除分组" }}</span>
        </button>
      </template>
    </ContextMenuSurface>
  </div>
</template>

<style scoped>
.gh-sf-tree {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-height: 0;
  height: 100%;
}

.fo-move-target-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 9px;
  background: rgba(0, 174, 236, 0.12);
  border: 1px solid rgba(0, 174, 236, 0.4);
  border-radius: 8px;
  gap: 6px;
  flex-shrink: 0;
}

.fo-move-target-tip {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: #00aeec;
  font-weight: 500;
}

.fo-move-target-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #00aeec;
  box-shadow: 0 0 6px #00aeec;
  flex-shrink: 0;
}

.fo-move-target-cancel {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  background: rgba(244, 63, 94, 0.14);
  border: 1px solid rgba(244, 63, 94, 0.35);
  color: #f43f5e;
  border-radius: 6px;
  font-size: 10.5px;
  font-weight: 600;
  padding: 2px 7px;
  cursor: pointer;
  flex-shrink: 0;
}

.fo-move-target-cancel:hover {
  background: #f43f5e;
  color: #fff;
}

/* 对齐 B 站 .fo-bili-section-head 极简顶部标题行 */
.gh-sf-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 4px 4px 6px 8px;
  border-radius: 7px;
  flex-shrink: 0;
  transition: background-color 0.14s ease, box-shadow 0.14s ease;
}

.gh-sf-section-head.drag-into {
  background: rgba(0, 174, 236, 0.12);
  box-shadow: inset 0 0 0 1px #00aeec;
}

.gh-sf-section-title {
  font-size: 11px;
  font-weight: 700;
  color: var(--heading);
}

.gh-sf-head-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.gh-sf-head-btn {
  width: 24px;
  height: 24px;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--surface);
  color: var(--muted);
  font-size: 14px;
  font-weight: 600;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: border-color 0.14s ease, color 0.14s ease, background-color 0.14s ease;
}

.gh-sf-head-btn:hover {
  border-color: #00aeec;
  color: #00aeec;
  background: rgba(0, 174, 236, 0.08);
}

.gh-sf-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-right: 2px;
}

/* 对齐 B 站 .fo-bili-folder：干净无边框行 + #00aeec 选中高亮 + 右侧紧凑计数 */
.gh-sf-row {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 6px;
  width: 100%;
  padding: 8px 10px 8px calc(10px + var(--gh-depth, 0) * 14px);
  border-radius: 7px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  user-select: none;
  text-align: left;
  transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease, transform 0.14s ease;
}

.gh-sf-row.is-container {
  color: var(--heading);
  font-weight: 700;
}

.gh-sf-row:hover {
  background: var(--surface-hover, rgba(15, 23, 42, 0.055));
  color: var(--heading);
}

.gh-sf-row.active {
  background: #00aeec;
  color: #ffffff;
  font-weight: 600;
  box-shadow: 0 5px 14px rgba(0, 174, 236, 0.22);
}

.gh-sf-row.active .gh-sf-count,
.gh-sf-row.active .gh-sf-caret,
.gh-sf-row.active .gh-sf-more {
  color: rgba(255, 255, 255, 0.92);
}

.gh-sf-row.is-drop-target,
.gh-sf-row.drag-into {
  border-color: #00aeec;
  border-style: dashed;
  background: rgba(0, 174, 236, 0.11);
  color: var(--heading);
}

.gh-sf-row.drag-before {
  box-shadow: inset 0 2px 0 0 #00aeec;
}

.gh-sf-row.drag-after {
  box-shadow: inset 0 -2px 0 0 #00aeec;
}

.gh-sf-row.is-dragging {
  opacity: 0.4;
}

.gh-sf-row.target-candidate {
  border: 1px dashed rgba(0, 174, 236, 0.65);
  background: rgba(0, 174, 236, 0.08);
  animation: ghTargetPulse 1.5s ease-in-out infinite alternate;
}

.gh-sf-row.target-candidate:hover {
  background: #00aeec !important;
  color: #ffffff !important;
  border-color: #00aeec;
  transform: translateX(4px);
  box-shadow: 0 4px 12px rgba(0, 174, 236, 0.35);
}

.gh-sf-row.target-candidate:hover * {
  color: #ffffff !important;
}

.gh-sf-row.target-candidate:hover::after {
  content: "移入 ➔";
  position: absolute;
  right: 9px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 10px;
  font-weight: 700;
  color: #fff;
  background: rgba(0, 0, 0, 0.22);
  padding: 1px 6px;
  border-radius: 999px;
  pointer-events: none;
}

.gh-sf-row.is-pick-disabled {
  opacity: 0.45;
  cursor: default;
}

@keyframes ghTargetPulse {
  from {
    border-color: rgba(0, 174, 236, 0.4);
  }
  to {
    border-color: #00aeec;
    box-shadow: 0 0 8px rgba(0, 174, 236, 0.28);
  }
}

.gh-sf-label {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.gh-sf-caret {
  width: 10px;
  color: var(--dim, #94a3b8);
  font-size: 14px;
  font-style: normal;
  line-height: 1;
  text-align: center;
  flex-shrink: 0;
  cursor: pointer;
}

.gh-sf-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.gh-sf-pin {
  font-size: 10px;
  flex-shrink: 0;
}

.gh-sf-right {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
}

.gh-sf-count {
  font-size: 10px;
  font-weight: 500;
  color: var(--dim, #94a3b8);
  font-variant-numeric: tabular-nums;
}

.gh-sf-more {
  width: 16px;
  height: 16px;
  padding: 0;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: var(--muted);
  font-size: 12px;
  cursor: pointer;
  opacity: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: opacity 0.12s ease, background-color 0.12s ease;
}

.gh-sf-row:hover .gh-sf-more,
.gh-sf-row.active .gh-sf-more,
.gh-sf-more:focus-visible {
  opacity: 1;
}

.gh-sf-more:hover {
  background: rgba(128, 128, 128, 0.16);
}

.gh-sf-menu-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 6px 10px;
  border: none;
  border-radius: 7px;
  background: transparent;
  color: var(--text);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  text-align: left;
}

.gh-sf-menu-item:hover {
  background: var(--surface-hover, var(--surface));
  color: var(--heading);
}

.gh-sf-menu-item.danger {
  color: #ef4444;
}

.gh-sf-menu-item.danger:hover {
  background: rgba(239, 68, 68, 0.1);
}

.gh-sf-menu-sep {
  height: 1px;
  margin: 3px 4px;
  background: var(--border);
}
</style>
