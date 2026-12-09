<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from "vue";
import { starBoardData, getStarBoardRepoFolders } from "./stars-board-data";
import { starBoardController as controller, starBoardState } from "./stars-board-store";
import { parseFolderHierarchy } from "./github-stars-helpers";
import { UNGROUPED_SECTION_NAME } from "./local-star-groups";
import { REPOSITORY_DRAG_TYPE, readRepositoryDrag } from "./repository-drag";
import { gitHubService } from "../services/github.service";
import type { GitHubUserList } from "./lists-client";

const props = withDefaults(defineProps<{ active?: boolean }>(), { active: true });

const emit = defineEmits<{
  "ensure-stars-channel": [];
}>();

const FOLDER_DRAG_TYPE = "application/x-gh-sidebar-folder-id";

const isUngroupedSection = computed(() => starBoardData.activeSection === UNGROUPED_SECTION_NAME);
const expandedParents = ref<Record<string, boolean>>({});
const hoverDropFolder = ref<string | null>(null);
const draggingFolderId = ref<string | null>(null);
const hoverReorderFolderId = ref<string | null>(null);

const menuState = reactive<{
  visible: boolean;
  x: number;
  y: number;
  list: GitHubUserList | null;
}>({
  visible: false,
  x: 0,
  y: 0,
  list: null
});

const sectionTotalRepoCount = computed(() => controller.getReposForActiveSection().length);

interface SidebarFolderSectionGroup {
  section: string;
  topLists: GitHubUserList[];
}

function getListsInSection(section: string): GitHubUserList[] {
  return starBoardData.lists.filter(l => (l.section || "默认") === section);
}

function getParentInPool(name: string, pool: GitHubUserList[]): string | null {
  const parsed = parseFolderHierarchy(name);
  if (!parsed) return null;
  const target = parsed.parentPrefix.toLowerCase();
  const parent = pool.find(l => l.name.trim().toLowerCase() === target);
  return parent ? parent.name : null;
}

function getChildrenInPool(parentName: string, pool: GitHubUserList[]): GitHubUserList[] {
  const target = parentName.trim().toLowerCase();
  return pool.filter(l => {
    const parsed = parseFolderHierarchy(l.name);
    return parsed !== null && parsed.parentPrefix.toLowerCase() === target;
  });
}

function getDisplayChildLabel(listName: string): string {
  return parseFolderHierarchy(listName)?.childName || listName;
}

const sectionGroups = computed<SidebarFolderSectionGroup[]>(() => {
  if (!isUngroupedSection.value) {
    const sec = starBoardData.activeSection || "默认";
    const pool = getListsInSection(sec);
    return [{ section: sec, topLists: pool.filter(l => getParentInPool(l.name, pool) === null) }];
  }
  const userSections = starBoardData.sections.filter(s => s !== UNGROUPED_SECTION_NAME);
  return userSections.map(sec => {
    const pool = getListsInSection(sec);
    return {
      section: sec,
      topLists: pool.filter(l => getParentInPool(l.name, pool) === null)
    };
  });
});

function getFolderRepoCount(listName: string, section: string): number {
  const pool = getListsInSection(section);
  const visited = new Set<string>();
  const queue = [listName];
  const branchNames = new Set<string>();
  while (queue.length) {
    const cur = queue.shift()!;
    const key = cur.toLowerCase();
    if (visited.has(key)) continue;
    visited.add(key);
    branchNames.add(cur);
    for (const child of getChildrenInPool(cur, pool)) {
      queue.push(child.name);
    }
  }
  return starBoardData.repos.filter(repo =>
    getStarBoardRepoFolders(repo.full_name).some(f => branchNames.has(f))
  ).length;
}

function isParentExpanded(listName: string, section: string): boolean {
  if (expandedParents.value[listName] !== undefined) {
    return expandedParents.value[listName];
  }
  if (starBoardData.activeSection !== section) return false;
  const sel = starBoardState.selectedFolder;
  if (!sel) return false;
  if (sel === listName) return true;
  const parsed = parseFolderHierarchy(sel);
  return parsed !== null && parsed.parentPrefix.toLowerCase() === listName.trim().toLowerCase();
}

function toggleExpand(listName: string, section: string): void {
  const next = !isParentExpanded(listName, section);
  expandedParents.value = { ...expandedParents.value, [listName]: next };
}

function handleSelectAll(): void {
  emit("ensure-stars-channel");
  controller.selectFolder(null);
}

async function handleSelectFolder(listName: string, section: string): Promise<void> {
  emit("ensure-stars-channel");
  if (starBoardData.activeSection !== section) {
    await gitHubService.switchSection(section);
  }
  controller.selectFolder(listName);
  const pool = getListsInSection(section);
  if (getChildrenInPool(listName, pool).length > 0) {
    expandedParents.value = { ...expandedParents.value, [listName]: true };
  }
}

function isRepoDrag(event: DragEvent): boolean {
  return Array.from(event.dataTransfer?.types || []).includes(REPOSITORY_DRAG_TYPE);
}

function isFolderDrag(event: DragEvent): boolean {
  return Boolean(draggingFolderId.value) || Array.from(event.dataTransfer?.types || []).includes(FOLDER_DRAG_TYPE);
}

function onFolderDragStart(event: DragEvent, list: GitHubUserList): void {
  draggingFolderId.value = list.id;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData(FOLDER_DRAG_TYPE, list.id);
  }
}

function onFolderDragEnd(): void {
  draggingFolderId.value = null;
  hoverReorderFolderId.value = null;
}

function onRowDragOver(event: DragEvent, list: GitHubUserList): void {
  if (!props.active) return;
  if (isRepoDrag(event)) {
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    hoverDropFolder.value = list.name;
    return;
  }
  if (isFolderDrag(event) && draggingFolderId.value && draggingFolderId.value !== list.id) {
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    hoverReorderFolderId.value = list.id;
  }
}

function onRowDragLeave(event: DragEvent, list: GitHubUserList): void {
  const current = event.currentTarget as HTMLElement | null;
  if (current && event.relatedTarget instanceof Node && current.contains(event.relatedTarget)) return;
  if (hoverDropFolder.value === list.name) hoverDropFolder.value = null;
  if (hoverReorderFolderId.value === list.id) hoverReorderFolderId.value = null;
}

function readDragFromList(event: DragEvent): string | null {
  const plain = event.dataTransfer?.getData("text/plain") || "";
  const idx = plain.indexOf(":");
  if (idx < 0) return null;
  const from = plain.slice(idx + 1).trim();
  if (!from || from === "uncategorized") return null;
  return from;
}

async function onRowDrop(event: DragEvent, list: GitHubUserList): Promise<void> {
  hoverDropFolder.value = null;
  hoverReorderFolderId.value = null;
  if (!props.active) return;

  if (isRepoDrag(event)) {
    const fullName = readRepositoryDrag(event.dataTransfer);
    if (!fullName) return;
    event.preventDefault();
    event.stopPropagation();
    const fromList = readDragFromList(event);
    await controller.moveRepoToList(fullName, list.name, fromList);
    return;
  }

  if (draggingFolderId.value && draggingFolderId.value !== list.id) {
    event.preventDefault();
    event.stopPropagation();
    const fromId = draggingFolderId.value;
    onFolderDragEnd();
    await gitHubService.reorderFolders(fromId, list.id);
  }
}

function openFolderMenu(event: MouseEvent, list: GitHubUserList): void {
  event.preventDefault();
  event.stopPropagation();
  const menuW = 160;
  const menuH = 164;
  menuState.visible = true;
  menuState.x = Math.min(event.clientX, window.innerWidth - menuW - 10);
  menuState.y = Math.min(event.clientY, window.innerHeight - menuH - 10);
  menuState.list = list;
}

function closeFolderMenu(): void {
  menuState.visible = false;
  menuState.list = null;
}

async function handleCreateSubList(): Promise<void> {
  const target = menuState.list;
  closeFolderMenu();
  if (!target) return;
  await gitHubService.promptCreateFolder(target.name);
}

async function handleRenameList(): Promise<void> {
  const target = menuState.list;
  closeFolderMenu();
  if (!target) return;
  await gitHubService.renameFolder(target.id, target.name);
}

async function handlePinList(): Promise<void> {
  const target = menuState.list;
  closeFolderMenu();
  if (!target) return;
  await gitHubService.pinFolder(target.id);
}

async function handleDeleteList(): Promise<void> {
  const target = menuState.list;
  closeFolderMenu();
  if (!target) return;
  if (starBoardState.selectedFolder === target.name) {
    controller.selectFolder(null);
  }
  await gitHubService.deleteFolder(target.name);
}

function onGlobalPointerDown(event: PointerEvent): void {
  const target = event.target as HTMLElement | null;
  if (!target?.closest(".gh-sf-context-menu")) {
    closeFolderMenu();
  }
}

function onGlobalKeyDown(event: KeyboardEvent): void {
  if (event.key === "Escape" && menuState.visible) {
    closeFolderMenu();
  }
}

function onGlobalDragEnd(): void {
  hoverDropFolder.value = null;
  hoverReorderFolderId.value = null;
  draggingFolderId.value = null;
}

watch(
  () => [starBoardData.activeSection, starBoardData.lists.length],
  () => {
    const sel = starBoardState.selectedFolder;
    if (!sel) return;
    if (!controller.lists.some(l => l.name === sel)) {
      controller.selectFolder(null);
    }
  }
);

onMounted(() => {
  window.addEventListener("pointerdown", onGlobalPointerDown);
  window.addEventListener("keydown", onGlobalKeyDown);
  window.addEventListener("dragend", onGlobalDragEnd);
  window.addEventListener("drop", onGlobalDragEnd);
});

onUnmounted(() => {
  window.removeEventListener("pointerdown", onGlobalPointerDown);
  window.removeEventListener("keydown", onGlobalKeyDown);
  window.removeEventListener("dragend", onGlobalDragEnd);
  window.removeEventListener("drop", onGlobalDragEnd);
});
</script>

<template>
  <div class="gh-sf-tree">
    <!-- 全部已分组（非未分组板块时显示） -->
    <button
      v-if="!isUngroupedSection"
      type="button"
      class="gh-sf-row gh-sf-all-row"
      :class="{ active: starBoardState.selectedFolder === null }"
      title="查看当前板块下全部已分组仓库"
      @click="handleSelectAll"
    >
      <span class="gh-sf-chevron-spacer" aria-hidden="true"></span>
      <span class="gh-sf-label">
        <i class="fo-folder-icon" aria-hidden="true"></i>
        <span class="gh-sf-name">全部已分组</span>
      </span>
      <small class="gh-sf-count">{{ sectionTotalRepoCount }}</small>
    </button>

    <p v-else class="gh-sf-drop-tip">
      点选进入分组 · 可把右侧未分组卡片拖到下方任意文件夹归类
    </p>

    <div class="gh-sf-scroll">
      <template v-for="group in sectionGroups" :key="group.section">
        <div v-if="isUngroupedSection" class="gh-sf-section-label">
          <span>{{ group.section }}</span>
          <small class="gh-sf-section-count">{{ group.topLists.length }}</small>
        </div>

        <template v-for="list in group.topLists" :key="list.id">
          <div class="gh-sf-node">
            <div
              class="gh-sf-row"
              :class="{
                'is-parent': getChildrenInPool(list.name, getListsInSection(group.section)).length > 0,
                active: !isUngroupedSection && starBoardState.selectedFolder === list.name,
                'is-drop-target': hoverDropFolder === list.name,
                'is-reorder-target': hoverReorderFolderId === list.id,
                'is-dragging': draggingFolderId === list.id
              }"
              draggable="true"
              :title="list.description || `文件夹：${list.name}（点击查看，右键管理，可拖入仓库）`"
              @click="handleSelectFolder(list.name, group.section)"
              @contextmenu="openFolderMenu($event, list)"
              @dragstart="onFolderDragStart($event, list)"
              @dragend="onFolderDragEnd"
              @dragover="onRowDragOver($event, list)"
              @dragleave="onRowDragLeave($event, list)"
              @drop="onRowDrop($event, list)"
            >
              <button
                v-if="getChildrenInPool(list.name, getListsInSection(group.section)).length"
                type="button"
                class="gh-sf-chevron"
                :aria-expanded="isParentExpanded(list.name, group.section)"
                aria-label="展开或收起子分组"
                @click.stop="toggleExpand(list.name, group.section)"
              >
                {{ isParentExpanded(list.name, group.section) ? "⌄" : "›" }}
              </button>
              <span v-else class="gh-sf-chevron-spacer" aria-hidden="true"></span>

              <span class="gh-sf-label">
                <i class="fo-folder-icon" aria-hidden="true"></i>
                <span class="gh-sf-name">{{ list.name }}</span>
                <span v-if="list.pinned" class="gh-sf-pin col-pinned-icon" title="已置顶">📌</span>
              </span>

              <span class="gh-sf-right">
                <small class="gh-sf-count">{{ getFolderRepoCount(list.name, group.section) }}</small>
                <button
                  type="button"
                  class="gh-sf-more"
                  aria-label="分组操作"
                  title="重命名 / 子分组 / 删除"
                  @click.stop="openFolderMenu($event, list)"
                >⋮</button>
              </span>
            </div>

            <!-- 子分组（对齐 B站 收藏夹纯洁缩进树） -->
            <div
              v-if="getChildrenInPool(list.name, getListsInSection(group.section)).length && isParentExpanded(list.name, group.section)"
              class="gh-sf-children"
            >
              <div
                v-for="child in getChildrenInPool(list.name, getListsInSection(group.section))"
                :key="child.id"
                class="gh-sf-row gh-sf-child-row"
                :class="{
                  active: !isUngroupedSection && starBoardState.selectedFolder === child.name,
                  'is-drop-target': hoverDropFolder === child.name,
                  'is-reorder-target': hoverReorderFolderId === child.id
                }"
                :title="`子分组：${child.name}`"
                @click="handleSelectFolder(child.name, group.section)"
                @contextmenu="openFolderMenu($event, child)"
                @dragover="onRowDragOver($event, child)"
                @dragleave="onRowDragLeave($event, child)"
                @drop="onRowDrop($event, child)"
              >
                <span class="gh-sf-label">
                  <i class="fo-folder-icon" aria-hidden="true"></i>
                  <span class="gh-sf-name">{{ getDisplayChildLabel(child.name) }}</span>
                </span>
                <span class="gh-sf-right">
                  <small class="gh-sf-count">{{ getFolderRepoCount(child.name, group.section) }}</small>
                  <button
                    type="button"
                    class="gh-sf-more"
                    aria-label="子分组操作"
                    title="更多操作"
                    @click.stop="openFolderMenu($event, child)"
                  >⋮</button>
                </span>
              </div>
            </div>
          </div>
        </template>
      </template>

      <div v-if="!sectionGroups.some(g => g.topLists.length)" class="gh-sf-empty">
        <p>当前板块暂无文件夹</p>
        <button type="button" class="gh-sf-empty-add" @click="gitHubService.promptCreateFolder()">
          ＋ 新建本地分组
        </button>
      </div>
    </div>

    <!-- 分组右键/更多菜单 -->
    <Teleport to="body">
      <div
        v-if="menuState.visible && menuState.list"
        class="gh-sf-context-menu"
        :style="{ left: `${menuState.x}px`, top: `${menuState.y}px` }"
        role="menu"
      >
        <button type="button" class="gh-sf-menu-item" role="menuitem" @click="handleCreateSubList">
          <span>📂</span><span>新建子分组</span>
        </button>
        <button type="button" class="gh-sf-menu-item" role="menuitem" @click="handleRenameList">
          <span>✏️</span><span>重命名</span>
        </button>
        <button type="button" class="gh-sf-menu-item" role="menuitem" @click="handlePinList">
          <span>📌</span><span>{{ menuState.list.pinned ? "取消置顶" : "置顶分组" }}</span>
        </button>
        <div class="gh-sf-menu-sep"></div>
        <button type="button" class="gh-sf-menu-item danger" role="menuitem" @click="handleDeleteList">
          <span>🗑️</span><span>删除分组</span>
        </button>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.gh-sf-tree {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-height: 0;
  height: 100%;
}

.gh-sf-drop-tip {
  margin: 0;
  padding: 5px 8px;
  border-radius: 8px;
  background: var(--surface);
  border: 1px solid var(--border);
  color: var(--muted);
  font-size: 10.5px;
  line-height: 1.4;
  flex-shrink: 0;
}

.gh-sf-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding-right: 2px;
}

.gh-sf-section-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 6px 2px;
  font-size: 10.5px;
  font-weight: 700;
  color: var(--muted);
  letter-spacing: 0.02em;
}

.gh-sf-section-count {
  font-weight: 600;
  opacity: 0.8;
}

.gh-sf-node {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.gh-sf-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 7px;
  width: 100%;
  padding: 8px 9px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text);
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  user-select: none;
  text-align: left;
  transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease;
}

.gh-sf-row.is-parent {
  color: var(--heading);
  font-weight: 700;
}

.gh-sf-all-row {
  flex-shrink: 0;
  color: var(--heading);
  font-weight: 600;
}

.gh-sf-row:hover {
  background: var(--surface-hover, rgba(15, 23, 42, 0.055));
  color: var(--heading);
}

.gh-sf-row.active {
  background: var(--surface-hover, rgba(15, 23, 42, 0.08));
  color: var(--heading);
  font-weight: 700;
}

.gh-sf-row.active .gh-sf-count {
  color: #0284c7;
  font-weight: 700;
}

.gh-sf-row.is-drop-target {
  border-color: var(--window-focus-color, #0ea5e9);
  border-style: dashed;
  background: color-mix(in srgb, var(--window-focus-color, #0ea5e9) 12%, var(--panel));
  color: var(--heading);
}

.gh-sf-row.is-reorder-target {
  border-top: 2px solid var(--window-focus-color, #0ea5e9);
}

.gh-sf-row.is-dragging {
  opacity: 0.45;
}

.gh-sf-chevron {
  width: 14px;
  height: 14px;
  padding: 0;
  border: none;
  background: transparent;
  color: var(--dim, #94a3b8);
  font-size: 15px;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
}

.gh-sf-chevron-spacer {
  width: 14px;
  flex-shrink: 0;
}

.gh-sf-label {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1;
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
  font-size: 11px;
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

.gh-sf-children {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.gh-sf-child-row {
  padding: 7px 9px 7px 31px;
  font-size: 12px;
  color: var(--muted, #64748b);
}

.gh-sf-empty {
  padding: 20px 10px;
  text-align: center;
  color: var(--muted);
  font-size: 11.5px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.gh-sf-empty p {
  margin: 0;
}

.gh-sf-empty-add {
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px dashed var(--border);
  background: var(--panel);
  color: var(--heading);
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
}

.gh-sf-empty-add:hover {
  border-color: var(--window-focus-color, #0ea5e9);
  color: var(--window-focus-color, #0ea5e9);
}

.gh-sf-context-menu {
  position: fixed;
  z-index: 10050;
  min-width: 152px;
  padding: 5px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--panel);
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.16);
  display: flex;
  flex-direction: column;
  gap: 2px;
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
