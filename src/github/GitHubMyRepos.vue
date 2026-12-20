<script setup lang="ts">
import { repositoryGridOptions } from "../sdk/ui/repository-grid";
import { ref, reactive, computed, onMounted, watch, nextTick } from "vue";
import { useActiveListeners } from "./useActiveListeners";
import { onImeEnter } from "../core/ime-keyboard";
import { myReposState, myReposController, type MyRepoItem } from "./my-repos-store";
import { notifications } from "../sdk/notifications";
import { githubTaskModalController } from "./github-task-modal-store";
import { AppIcon, AppPromptModal, type CreationPromptState, ContextMenuSurface, EmptyState, PaginationBar, SearchInput, WorkspaceFolderCover, useViewportGridPageSize } from "../sdk/ui";
import ContextMoveSubmenu from "../launcher/ContextMoveSubmenu.vue";
import type { MoveTreeNode } from "../launcher/move-tree";
import { t } from "../i18n";

const props = withDefaults(defineProps<{
  active?: boolean;
  sidebarTarget?: string;
  externalSearch?: string;
  sortMode?: "updated" | "stars" | "name";
}>(), {
  active: true,
});

const emit = defineEmits<{
  "title-change": [title: string];
}>();

const ALL_FILTER = "__all__";
const UNCAT_FILTER = "__uncat__";

const selectedFilter = ref<string>(ALL_FILTER);
const searchQuery = ref("");
const currentPage = ref(1);

const gridViewportRef = ref<HTMLElement | null>(null);
const gridLayout = useViewportGridPageSize(gridViewportRef, repositoryGridOptions);

const newGroupInput = ref("");
const isCreatingGroup = ref(false);
const creationBusy = ref(false);
const creationError = ref("");
function openCreate() {
  if (creationBusy.value) return;
  newGroupInput.value = "";
  creationError.value = "";
  isCreatingGroup.value = true;
}
defineExpose({ openCreate });
const creation: CreationPromptState = {
  get isOpen() { return Boolean(props.active) && isCreatingGroup.value; },
  title: "新建仓库分组", message: "只在本机整理「我的仓库」，不修改 GitHub 仓库。",
  type: "prompt", inputType: "text", danger: false, placeholder: "输入分组名称", cancelText: "取消",
  get confirmText() { return creationBusy.value ? "创建中…" : "创建分组"; },
  get busy() { return creationBusy.value; },
  get status() { return creationError.value; },
  get error() { return Boolean(creationError.value); },
  get value() { return newGroupInput.value; },
  set value(text) { newGroupInput.value = text; creationError.value = ""; },
};
const activeMenuGroup = ref<string | null>(null);
const groupMenuAnchor = ref<{ x: number; y: number } | null>(null);
const renameGroupInput = ref("");
const renamingGroup = ref<string | null>(null);

function toggleGroupMenu(group: string, event: MouseEvent): void {
  if (activeMenuGroup.value === group) {
    activeMenuGroup.value = null;
    groupMenuAnchor.value = null;
    return;
  }
  const el = event.currentTarget as HTMLElement | null;
  const rect = el?.getBoundingClientRect();
  groupMenuAnchor.value = rect ? { x: rect.left, y: rect.bottom + 4 } : { x: event.clientX, y: event.clientY };
  activeMenuGroup.value = group;
}

// 拖拽状态
const activeDragRepo = ref<MyRepoItem | null>(null);
const activeDragFromGroup = ref<string | null>(null);
const hoverTargetGroup = ref<string | null>(null);

// 右键上下文菜单
const contextMenuState = reactive<{
  visible: boolean;
  x: number;
  y: number;
  repo: MyRepoItem | null;
  fromGroup: string | null;
}>({
  visible: false,
  x: 0,
  y: 0,
  repo: null,
  fromGroup: null
});

const DEFAULT_GROUP_TARGET_ID = "__myrepos_default__";

function closeContextMenu(): void {
  contextMenuState.visible = false;
}

function handleOpenContextMenu(e: MouseEvent, repo: MyRepoItem, fromGroup: string): void {
  e.preventDefault();
  e.stopPropagation();

  contextMenuState.x = e.clientX;
  contextMenuState.y = e.clientY;
  contextMenuState.repo = repo;
  contextMenuState.fromGroup = fromGroup;
  contextMenuState.visible = true;
}

const repoMoveNodes = computed<MoveTreeNode[]>(() => {
  const repo = contextMenuState.repo;
  if (!repo) return [];
  const isUncat = !repo.localGroups.length;
  return [
    {
      id: DEFAULT_GROUP_TARGET_ID,
      name: "设为未分类",
      selectable: true,
      disabled: isUncat,
      current: isUncat,
      icon: "folder",
    },
    ...activeGroupColumns.value.map((grp) => {
      const inGroup = repo.localGroups.includes(grp);
      return {
        id: grp,
        name: grp,
        selectable: true,
        disabled: false,
        current: inGroup,
        icon: "folder" as const,
      };
    }),
  ];
});

async function handleMoveSelect(targetGroup: string): Promise<void> {
  const repo = contextMenuState.repo;
  closeContextMenu();
  if (!repo) return;
  await myReposController.moveRepoToGroup(repo, targetGroup === DEFAULT_GROUP_TARGET_ID ? null : targetGroup);
}

async function handleCopyRepoUrl(): Promise<void> {
  const repo = contextMenuState.repo;
  closeContextMenu();
  if (!repo) return;
  try {
    await navigator.clipboard.writeText(repo.htmlUrl);
    notifications.show({
      appName: "GitHub",
      title: t("github.myRepos.copiedUrlTitle"),
      message: t("github.myRepos.copiedUrlMsg", { name: repo.name })
    });
  } catch {}
}

async function handleCopyCloneCommand(): Promise<void> {
  const repo = contextMenuState.repo;
  closeContextMenu();
  if (!repo) return;
  try {
    const cmd = `git clone ${repo.htmlUrl}.git`;
    await navigator.clipboard.writeText(cmd);
    notifications.show({
      appName: "GitHub",
      title: t("github.myRepos.copiedCloneTitle"),
      message: cmd
    });
  } catch {}
}

function handleOpenInGitHub(): void {
  const repo = contextMenuState.repo;
  closeContextMenu();
  if (!repo) return;
  openRepoUrl(repo.htmlUrl);
}

function handleCreateTask(): void {
  const repo = contextMenuState.repo;
  closeContextMenu();
  if (!repo) return;
  githubTaskModalController.open({
    fullName: repo.fullName,
    description: repo.description || "",
    stars: repo.stargazersCount,
    language: repo.language || undefined,
    updated: repo.pushedAt
  });
}

function onGlobalKeyDown(event: KeyboardEvent): void {
  if (event.key === "Escape") {
    if (isCreatingGroup.value) isCreatingGroup.value = false;
    if (renamingGroup.value) renamingGroup.value = null;
  }
}

// 数据过滤与分页
const activeGroupColumns = computed(() => myReposState.customGroups);
const allRepos = computed(() => myReposState.repos);
const uncatRepos = computed(() => allRepos.value.filter(r => !r.localGroups.length));

function getReposForGroup(group: string): MyRepoItem[] {
  return allRepos.value.filter(r => r.localGroups.includes(group));
}

const displayedRepos = computed(() => {
  let base: MyRepoItem[];
  if (selectedFilter.value === ALL_FILTER) {
    base = allRepos.value;
  } else if (selectedFilter.value === UNCAT_FILTER) {
    base = uncatRepos.value;
  } else {
    base = getReposForGroup(selectedFilter.value);
  }
  const q = (props.externalSearch !== undefined ? props.externalSearch : searchQuery.value).trim().toLowerCase();
  const filtered = !q
    ? base
    : base.filter(
        r =>
          r.name.toLowerCase().includes(q) ||
          r.fullName.toLowerCase().includes(q) ||
          Boolean(r.description && r.description.toLowerCase().includes(q)) ||
          Boolean(r.language && r.language.toLowerCase().includes(q)) ||
          r.topics.some(topic => topic.toLowerCase().includes(q))
      );
  const mode = props.sortMode || "updated";
  if (filtered.length <= 1) return filtered;
  if (mode === "stars") {
    return [...filtered].sort((a, b) => (b.stargazersCount ?? 0) - (a.stargazersCount ?? 0));
  }
  if (mode === "name") {
    return [...filtered].sort((a, b) => a.fullName.localeCompare(b.fullName));
  }
  return [...filtered].sort((a, b) => (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0));
});

const heroTitle = computed(() => {
  if (selectedFilter.value === ALL_FILTER) return "默认";
  if (selectedFilter.value === UNCAT_FILTER) return "未分组";
  return selectedFilter.value;
});

watch(heroTitle, (title) => emit("title-change", title), { immediate: true });

const totalPages = computed(() =>
  Math.max(1, Math.ceil(displayedRepos.value.length / gridLayout.pageSize.value))
);
const safePage = computed(() => Math.min(currentPage.value, totalPages.value));
const pagedRepos = computed(() => {
  const size = gridLayout.pageSize.value;
  const start = (safePage.value - 1) * size;
  return displayedRepos.value.slice(start, start + size);
});

function goToPage(page: number): void {
  currentPage.value = Math.max(1, Math.min(page, totalPages.value));
}

watch([selectedFilter, searchQuery, () => props.externalSearch, () => props.sortMode], () => {
  currentPage.value = 1;
});

watch(activeGroupColumns, (groups) => {
  if (
    selectedFilter.value !== ALL_FILTER &&
    selectedFilter.value !== UNCAT_FILTER &&
    !groups.includes(selectedFilter.value)
  ) {
    selectedFilter.value = ALL_FILTER;
  }
});

// 分组 CRUD
async function handleCreateGroup(): Promise<void> {
  if (creationBusy.value) return;
  const name = newGroupInput.value.trim();
  if (!name) { creationError.value = "请输入分组名称"; return; }
  if (activeGroupColumns.value.includes(name)) { creationError.value = "该分组已存在"; return; }
  creationBusy.value = true;
  try {
    const created = await myReposController.createGroup(name);
    if (created) {
      newGroupInput.value = "";
      isCreatingGroup.value = false;
      selectedFilter.value = created;
    } else creationError.value = "无法创建，请检查分组名称";
  } catch (error) {
    creationError.value = error instanceof Error ? error.message : "创建失败，请重试";
  } finally {
    creationBusy.value = false;
  }
}

function startRenameGroup(group: string): void {
  renamingGroup.value = group;
  renameGroupInput.value = group;
  activeMenuGroup.value = null;
}

async function handleConfirmRename(oldGroup: string): Promise<void> {
  const newName = renameGroupInput.value.trim();
  if (!newName || newName === oldGroup) {
    renamingGroup.value = null;
    return;
  }
  const ok = await myReposController.renameGroup(oldGroup, newName);
  if (ok) {
    if (selectedFilter.value === oldGroup) {
      selectedFilter.value = newName;
    }
    renamingGroup.value = null;
  }
}

async function handleDeleteGroup(group: string): Promise<void> {
  activeMenuGroup.value = null;
  if (selectedFilter.value === group) {
    selectedFilter.value = ALL_FILTER;
  }
  await myReposController.deleteGroup(group);
}

async function handleRemoveRepoFromGroup(repo: MyRepoItem, group: string): Promise<void> {
  await myReposController.removeRepoFromGroup(repo, group);
}

// 拖拽到分组标签
function onDragStart(event: DragEvent, repo: MyRepoItem): void {
  closeContextMenu();
  const fromGroup =
    selectedFilter.value !== ALL_FILTER && selectedFilter.value !== UNCAT_FILTER
      ? selectedFilter.value
      : repo.localGroups[0] || "default";
  activeDragRepo.value = repo;
  activeDragFromGroup.value = fromGroup;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", `${repo.id}:${fromGroup}`);
  }
}

function onDragEnd(): void {
  activeDragRepo.value = null;
  activeDragFromGroup.value = null;
  hoverTargetGroup.value = null;
}

function onTargetDragOver(event: DragEvent, targetId: string): void {
  if (!activeDragRepo.value) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
  hoverTargetGroup.value = targetId;
}

function onTargetDragLeave(event: DragEvent, targetId: string): void {
  const cur = event.currentTarget as HTMLElement | null;
  const rel = event.relatedTarget as Node | null;
  if (cur?.contains(rel)) return;
  if (hoverTargetGroup.value === targetId) {
    hoverTargetGroup.value = null;
  }
}

async function onDropToGroup(event: DragEvent, targetGroup: string): Promise<void> {
  event.preventDefault();
  const repo = activeDragRepo.value;
  const fromGroup = activeDragFromGroup.value;
  onDragEnd();
  if (!repo) return;

  if (targetGroup === UNCAT_FILTER) {
    if (fromGroup && fromGroup !== "default") {
      await myReposController.removeRepoFromGroup(repo, fromGroup);
    } else {
      await myReposController.moveRepoToGroup(repo, null);
    }
  } else {
    await myReposController.addRepoToGroup(repo, targetGroup);
    if (fromGroup && fromGroup !== "default" && fromGroup !== targetGroup) {
      await myReposController.removeRepoFromGroup(repo, fromGroup);
    }
  }
}

function openRepoUrl(url: string): void {
  window.open(url, "_blank", "noopener,noreferrer");
}

function formatDate(iso: string): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  } catch {
    return "";
  }
}

watch(
  () => props.active,
  (visible) => {
    closeContextMenu();
    if (visible) {
      void myReposController.load();
      void nextTick(() => gridLayout.measure());
    }
  }
);

const windowTarget = typeof window !== "undefined" ? window : null;

useActiveListeners(
  () => props.active,
  [{ target: windowTarget, type: "keydown", listener: onGlobalKeyDown as EventListener }],
  onDragEnd
);

onMounted(() => {
  void myReposController.load();
});
</script>

<template>
  <div class="my-repos-workspace">
    <!-- 错误横幅提示 -->
    <div v-if="myReposState.errorMessage" class="error-banner">
      <span>⚠️ {{ myReposState.errorMessage }}</span>
      <button type="button" class="btn-retry" @click="myReposController.load(true)">重试</button>
    </div>

    <!-- 独立模式才渲染自身顶栏；嵌入工作台时共用 GitHubWorkspaceCard 的统一 Hero 与工具栏 -->
    <header v-if="!sidebarTarget" class="myrepos-header">
      <div class="myrepos-head-left">
        <WorkspaceFolderCover class="myrepos-hero-cover" />
        <div class="myrepos-hero-info">
          <h3 class="myrepos-title">{{ heroTitle }}</h3>
          <p class="myrepos-subtitle">共 {{ displayedRepos.length }} 个仓库</p>
        </div>
      </div>

      <div class="myrepos-head-right">
        <SearchInput
          v-model="searchQuery"
          class="myrepos-search-input"
          size="sm"
          placeholder="请输入关键词"
          aria-label="筛选我的仓库"
        />

        <button type="button" class="myrepos-btn primary" @click="openCreate">＋ 新建分组</button>
      </div>
    </header>
    <AppPromptModal :model="creation" @submit="handleCreateGroup" @cancel="isCreatingGroup = false" />

    <!-- 分组筛选与拖拽归类条 -->
    <Teleport :to="sidebarTarget || 'body'" :disabled="!sidebarTarget" defer>
    <nav class="myrepos-group-bar" :class="{ 'in-sidebar': sidebarTarget }" aria-label="我的仓库分组筛选">
      <button
        type="button"
        class="myrepos-group-pill"
        :class="{ active: selectedFilter === ALL_FILTER }"
        @click="selectedFilter = ALL_FILTER"
      >
        <i class="fo-folder-icon myrepos-pill-ico" aria-hidden="true"></i>
        <span>默认</span>
        <small>{{ allRepos.length }}</small>
      </button>

      <button
        type="button"
        class="myrepos-group-pill"
        :class="{
          active: selectedFilter === UNCAT_FILTER,
          'drop-active': hoverTargetGroup === UNCAT_FILTER
        }"
        title="查看未分类仓库；拖入此处可取消分组"
        @click="selectedFilter = UNCAT_FILTER"
        @dragover="onTargetDragOver($event, UNCAT_FILTER)"
        @dragleave="onTargetDragLeave($event, UNCAT_FILTER)"
        @drop="onDropToGroup($event, UNCAT_FILTER)"
      >
        <i class="fo-folder-icon myrepos-pill-ico" aria-hidden="true"></i>
        <span>仅看未分组</span>
        <small>{{ uncatRepos.length }}</small>
      </button>

      <div
        v-for="group in activeGroupColumns"
        :key="group"
        class="myrepos-group-pill-wrap"
        @dragover="onTargetDragOver($event, group)"
        @dragleave="onTargetDragLeave($event, group)"
        @drop="onDropToGroup($event, group)"
      >
        <div v-if="renamingGroup === group" class="myrepos-inline-rename">
          <input
            v-model="renameGroupInput"
            type="text"
            class="myrepos-inline-input"
            autofocus
            @keydown="onImeEnter($event, () => handleConfirmRename(group))"
            @keydown.esc="renamingGroup = null"
          />
          <button type="button" class="myrepos-btn primary" @click="handleConfirmRename(group)"><AppIcon name="check" :size="12" /></button>
          <button type="button" class="myrepos-btn" @click="renamingGroup = null"><AppIcon name="close" :size="12" /></button>
        </div>

        <button
          v-else
          type="button"
          class="myrepos-group-pill"
          :class="{
            active: selectedFilter === group,
            'drop-active': hoverTargetGroup === group
          }"
          @click="selectedFilter = group"
        >
          <i class="fo-folder-icon myrepos-pill-ico" aria-hidden="true"></i>
          <span>{{ group }}</span>
          <small>{{ getReposForGroup(group).length }}</small>
          <span
            class="myrepo-pill-more"
            role="button"
            tabindex="0"
            title="管理分组"
            @pointerdown.stop
            @click.stop="toggleGroupMenu(group, $event)"
          ><AppIcon name="more-vertical" :size="12" /></span>
        </button>

        <ContextMenuSurface
          v-if="activeMenuGroup === group && groupMenuAnchor"
          teleport
          :anchor="groupMenuAnchor"
          :min-width="136"
          :z-index="10010"
          class="myrepo-group-menu"
          @click.stop
          @close="activeMenuGroup = null; groupMenuAnchor = null"
        >
          <button type="button" class="menu-item" @click="startRenameGroup(group)">重命名分组</button>
          <button type="button" class="menu-item danger" @click="handleDeleteGroup(group)">删除分组</button>
        </ContextMenuSurface>
      </div>
    </nav>
    </Teleport>

    <!-- 免滚轮按屏自适应卡片网格 -->
    <div ref="gridViewportRef" class="myrepos-grid-viewport">
      <div
        v-if="pagedRepos.length"
        class="myrepos-cards-grid"
        :style="{ gridTemplateColumns: `repeat(${gridLayout.columns.value}, minmax(0, 1fr))` }"
      >
        <article
          v-for="repo in pagedRepos"
          :key="repo.id"
          class="myrepo-card"
          :class="{ 'card-dragging': activeDragRepo?.id === repo.id }"
          draggable="true"
          @click="openRepoUrl(repo.htmlUrl)"
          @dragstart="onDragStart($event, repo)"
          @dragend="onDragEnd"
          @contextmenu="handleOpenContextMenu($event, repo, repo.localGroups[0] || 'default')"
        >
          <div class="myrepo-card-head">
            <span class="myrepo-name" :title="repo.fullName">{{ repo.name }}</span>
            <span v-if="repo.isPrivate" class="badge-repo-visibility private">私有</span>
            <span v-if="repo.isFork" class="badge-repo-visibility fork">Fork</span>
            <button
              type="button"
              class="myrepo-card-more"
              aria-label="更多操作"
              title="更多操作"
              @click.stop="handleOpenContextMenu($event, repo, repo.localGroups[0] || 'default')"
            ><AppIcon name="more-vertical" :size="14" /></button>
          </div>

          <div v-if="repo.localGroups.length" class="myrepo-badges">
            <span
              v-for="grp in repo.localGroups.slice(0, 2)"
              :key="grp"
              class="myrepo-group-chip"
              :title="grp"
            >
              <i class="fo-folder-icon myrepos-chip-ico" aria-hidden="true"></i>
              <span class="myrepo-group-label">{{ grp }}</span>
              <span
                class="remove-chip-btn"
                title="从该分组移出"
                role="button"
                tabindex="0"
                @click.stop="handleRemoveRepoFromGroup(repo, grp)"
              ><AppIcon name="close" :size="10" /></span>
            </span>
          </div>

          <p class="myrepo-desc allow-copy" :class="{ 'is-empty': !repo.description, 'is-roomy': !repo.localGroups.length }" :title="repo.description || ''">
            {{ repo.description || "暂无描述" }}
          </p>

          <div class="myrepo-footer">
            <div class="myrepo-meta-left">
              <span class="myrepo-stars">★ {{ (repo.stargazersCount ?? 0).toLocaleString() }}</span>
              <span v-if="repo.language" class="myrepo-lang" :title="repo.language">{{ repo.language }}</span>
              <span v-if="repo.forksCount" class="myrepo-meta-item">⑂ {{ repo.forksCount }}</span>
            </div>
            <span class="myrepo-date">更新 {{ formatDate(repo.pushedAt || repo.updatedAt) }}</span>
          </div>
        </article>
      </div>

      <EmptyState
        v-else
        compact
        icon-name="folder"
        :title="searchQuery ? '没有匹配的个人仓库' : '当前分组暂无仓库'"
      />
    </div>

    <footer v-if="totalPages > 1" class="myrepos-foot">
      <PaginationBar
        aria-label="我的仓库分页"
        :current-page="safePage"
        :total-pages="totalPages"
        show-jumper
        :jumper-prefix="`共 ${totalPages} 页 / ${displayedRepos.length} 个，跳至`"
        jumper-aria-label="跳转页码"
        @page="goToPage"
      />
    </footer>

    <!-- 右键上下文菜单 -->
    <ContextMenuSurface
      v-if="contextMenuState.visible && contextMenuState.repo"
      teleport
      :anchor="contextMenuState"
      :min-width="170"
      :z-index="10000"
      class="fo-cover-context-menu gh-repo-context-menu"
      @click.stop
      @close="closeContextMenu"
    >
      <ContextMoveSubmenu
        :visible="contextMenuState.visible"
        :nodes="repoMoveNodes"
        label="移动到分组"
        button-class="fo-cover-menu-item"
        :show-icon="false"
        @select="handleMoveSelect"
      />

      <button
        class="fo-cover-menu-item"
        type="button"
        @click="handleCopyRepoUrl"
      >
        {{ t('github.myRepos.copyRepoUrl') }}
      </button>

      <button
        class="fo-cover-menu-item"
        type="button"
        @click="handleCopyCloneCommand"
      >
        {{ t('github.myRepos.copyCloneCmd') }}
      </button>

      <button
        class="fo-cover-menu-item"
        type="button"
        @click="handleCreateTask"
      >
        创建任务
      </button>

      <button
        class="fo-cover-menu-item"
        type="button"
        @click="handleOpenInGitHub"
      >
        {{ t('github.myRepos.openInGitHub') }}
      </button>
    </ContextMenuSurface>
  </div>
</template>

<style scoped>
.my-repos-workspace {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--panel, #ffffff);
  color: var(--text);
}

.error-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 18px;
  background: rgba(239, 68, 68, 0.08);
  border-bottom: 1px solid rgba(239, 68, 68, 0.2);
  color: var(--tp-surface-danger);
  font-size: 12px;
  flex-shrink: 0;
}

.btn-retry {
  padding: 3px 10px;
  border-radius: 6px;
  border: 1px solid rgba(239, 68, 68, 0.3);
  background: var(--panel);
  color: var(--tp-surface-danger);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}

.myrepos-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 56px;
  padding: 0 0 14px;
  box-sizing: content-box;
  background: transparent;
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}

.myrepos-head-left {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.myrepos-hero-info {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 2px;
}

.myrepos-title {
  margin: 0;
  font-size: 16px;
  line-height: 1.25;
  font-weight: 700;
  color: var(--heading);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.myrepos-subtitle {
  margin: 0;
  color: var(--dim);
  font-size: 10px;
  white-space: nowrap;
}

.myrepos-head-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.myrepos-search-input {
  width: 196px;
  flex-shrink: 0;
}


.myrepos-inline-rename {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.myrepos-inline-input {
  width: 140px;
  height: 28px;
  padding: 0 8px;
  border-radius: 7px;
  border: 1px solid var(--brand-accent);
  background: var(--panel);
  color: var(--heading);
  font-size: 12px;
  outline: none;
}

.myrepos-btn {
  height: 30px;
  padding: 0 12px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--text);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.14s ease;
}

.myrepos-btn:hover {
  border-color: rgba(2, 132, 199, 0.45);
  color: var(--brand-accent);
}

.myrepos-btn.primary {
  border-color: var(--brand-success);
  background: linear-gradient(135deg, var(--brand-success), #059669);
  color: #ffffff;
  box-shadow: 0 2px 6px rgba(16, 185, 129, 0.26);
}

.myrepos-btn.primary:hover {
  border-color: var(--tp-status-success-fg);
  color: #ffffff;
  filter: brightness(1.04);
}

.myrepos-group-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding: 10px 18px;
  background: var(--panel, #ffffff);
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}

.myrepos-group-pill-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.myrepos-group-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 11px;
  border-radius: 999px;
  border: 1px solid transparent;
  background: var(--surface);
  color: var(--text);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.14s ease;
}

.myrepos-group-pill:hover {
  border-color: rgba(2, 132, 199, 0.35);
  background: rgba(2, 132, 199, 0.08);
  color: var(--brand-accent);
}

.myrepos-group-pill.active {
  border-color: var(--brand-accent);
  background: var(--brand-accent);
  color: #ffffff;
  font-weight: 700;
  box-shadow: 0 2px 6px rgba(2, 132, 199, 0.28);
}

.myrepos-group-pill.drop-active {
  border-style: dashed;
  border-color: var(--window-focus-color, #0ea5e9);
  background: rgba(2, 132, 199, 0.14);
}

.myrepos-group-pill small {
  color: var(--dim);
  font-size: 11px;
}

.myrepos-group-pill.active small {
  color: rgba(255, 255, 255, 0.88);
}

.myrepos-pill-ico {
  width: 14px !important;
  height: 11px !important;
}

.myrepo-pill-more {
  margin-left: 1px;
  padding: 0 3px;
  border-radius: 4px;
  color: inherit;
  font-size: 12px;
  opacity: 0;
  transition: opacity 0.12s ease;
}

.myrepos-group-pill:hover .myrepo-pill-more,
.myrepos-group-pill.active .myrepo-pill-more {
  opacity: 0.78;
}

.myrepo-pill-more:hover {
  opacity: 1 !important;
  background: rgba(128, 128, 128, 0.18);
}

.myrepo-group-menu {
  position: absolute;
  top: calc(100% + 4px);
  right: 0;
  z-index: 40;
  min-width: 120px;
  padding: 4px;
  border-radius: 9px;
  border: 1px solid var(--border);
  background: var(--panel);
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.14);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.myrepo-group-menu .menu-item {
  width: 100%;
  padding: 6px 10px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--text);
  font-size: 12px;
  text-align: left;
  cursor: pointer;
}

.myrepo-group-menu .menu-item:hover {
  background: var(--surface-hover, var(--surface));
}

.myrepo-group-menu .menu-item.danger {
  color: var(--tp-control-danger);
}

.myrepos-grid-viewport {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  padding: 10px 16px;
}

.myrepos-cards-grid {
  display: grid;
  grid-auto-rows: 132px;
  gap: 14px;
  align-items: stretch;
}

.myrepo-card {
  box-sizing: border-box;
  height: 132px;
  min-height: 0;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--panel, #ffffff);
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
  display: flex;
  flex-direction: column;
  gap: 6px;
  cursor: pointer;
  overflow: hidden;
  transition: border-color 0.16s ease, box-shadow 0.16s ease, transform 0.16s ease;
}

.myrepo-card:hover {
  transform: translateY(-1px);
  border-color: color-mix(in srgb, #00aeec 52%, var(--border));
  box-shadow: 0 8px 20px rgba(15, 23, 42, 0.07);
}

.myrepo-card.card-dragging {
  opacity: 0.45;
  border-style: dashed;
  border-color: var(--window-focus-color, #0ea5e9);
}

.myrepo-card-head {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  min-height: 22px;
}

.myrepo-name {
  font-size: 13px;
  font-weight: 700;
  color: var(--heading);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
}

.badge-repo-visibility {
  font-size: 10px;
  padding: 1px 6px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--muted);
  flex-shrink: 0;
}

.myrepo-card-more {
  width: 22px;
  height: 22px;
  display: inline-grid;
  place-items: center;
  padding: 0;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
  flex-shrink: 0;
  opacity: 0;
  transition: opacity 0.14s ease, background-color 0.14s ease, color 0.14s ease;
}

.myrepo-card:hover .myrepo-card-more,
.myrepo-card-more:focus-visible {
  opacity: 1;
}

.myrepo-card-more:hover {
  background: var(--surface-hover, var(--surface));
  color: var(--heading);
}

.myrepo-badges {
  display: flex;
  align-items: center;
  gap: 5px;
  overflow: hidden;
  flex-wrap: nowrap;
}

.myrepo-group-chip {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  max-width: 100%;
  min-width: 0;
  padding: 1px 7px;
  border-radius: 6px;
  background: rgba(16, 185, 129, 0.1);
  border: 1px solid rgba(16, 185, 129, 0.28);
  color: var(--tp-status-success-fg);
  font-size: 10.5px;
  font-weight: 600;
  white-space: nowrap;
}

.myrepo-group-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.myrepos-chip-ico {
  width: 12px !important;
  height: 10px !important;
  flex-shrink: 0;
}

.remove-chip-btn {
  margin-left: 2px;
  opacity: 0.7;
  cursor: pointer;
  flex-shrink: 0;
}

.remove-chip-btn:hover {
  opacity: 1;
}

.myrepo-uncat-chip {
  padding: 1px 6px;
  border-radius: 5px;
  background: var(--surface);
  border: 1px solid var(--border);
  color: var(--muted);
  font-size: 10px;
  white-space: nowrap;
}

.myrepo-desc {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  overflow-wrap: anywhere;
  flex: 1;
}

.myrepo-desc.is-roomy {
  -webkit-line-clamp: 3;
}

.myrepo-desc.is-empty {
  color: var(--dim, #94a3b8);
  font-style: italic;
}

.myrepo-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: auto;
  padding-top: 7px;
  border-top: 1px solid color-mix(in srgb, var(--border) 68%, transparent);
  font-size: 11px;
  color: var(--dim);
  line-height: 15px;
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}

.myrepo-meta-left {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  overflow: hidden;
}

.myrepo-stars {
  color: var(--heading);
  font-weight: 600;
  flex-shrink: 0;
}

.myrepo-lang {
  position: relative;
  padding-inline-start: 8px;
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.myrepo-lang::before {
  content: "";
  position: absolute;
  inset-block-start: calc(50% - 1.5px);
  inset-inline-start: 0;
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: var(--dim);
}

.myrepo-date {
  flex-shrink: 0;
  white-space: nowrap;
}

.myrepos-foot {
  flex-shrink: 0;
  padding: 6px 18px 14px;
  border-top: 1px solid var(--border);
  background: var(--panel, #ffffff);
}
.myrepos-group-bar.in-sidebar { display:grid; padding:0; border:0; background:transparent; gap:2px; }
.in-sidebar .myrepos-group-pill-wrap { display:block; min-width:0; }
.in-sidebar .myrepos-group-pill { display:flex; align-items:center; width:100%; box-sizing:border-box; min-height:34px; gap:9px; padding:8px 10px; border:0; border-radius:7px; background:transparent; color:var(--text); font-weight:500; box-shadow:none; }
.in-sidebar .myrepos-group-pill:hover { background:var(--surface-hover, rgba(15, 23, 42, 0.055)); color:var(--heading); border-color:transparent; }
.in-sidebar .myrepos-group-pill small { margin-inline-start:auto; font-size:10px; color:var(--dim); font-variant-numeric:tabular-nums; }
.in-sidebar .myrepos-group-pill.active { background:#00aeec; color:#fff; font-weight:600; box-shadow:0 5px 14px rgba(0, 174, 236, 0.22); }
.in-sidebar .myrepos-group-pill.active small { color:rgba(255, 255, 255, 0.92); }
.in-sidebar .myrepo-pill-more { display:none; opacity:1; padding:0 2px; }
.in-sidebar .myrepos-group-pill:hover .myrepo-pill-more,
.in-sidebar .myrepo-pill-more:focus-visible { display:inline-flex; align-items:center; }
.in-sidebar .myrepos-inline-rename { min-width:0; }
.in-sidebar .myrepos-inline-input { min-width:0; }
</style>
