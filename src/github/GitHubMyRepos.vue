<script setup lang="ts">
import { ref, reactive, computed, onMounted, onUnmounted, watch, nextTick } from "vue";
import { onImeEnter } from "../core/ime-keyboard";
import { myReposState, myReposController, type MyRepoItem } from "./my-repos-store";
import { notifications } from "../sdk/notifications";
import { githubTaskModalController } from "./github-task-modal-store";
import PaginationBar from "../sdk/ui/PaginationBar.vue";
import { useViewportGridPageSize } from "./useViewportGridPageSize";
import { t } from "../i18n";

const props = defineProps<{
  active?: boolean;
}>();

const ALL_FILTER = "__all__";
const UNCAT_FILTER = "__uncat__";

const selectedFilter = ref<string>(ALL_FILTER);
const searchQuery = ref("");
const currentPage = ref(1);

const gridViewportRef = ref<HTMLElement | null>(null);
const gridLayout = useViewportGridPageSize(gridViewportRef, {
  minCardWidth: 268,
  cardHeight: 120,
  gapX: 10,
  gapY: 10,
  minCols: 1,
  maxCols: 6,
  minRows: 1,
  defaultCols: 4,
  defaultRows: 4
});

const newGroupInput = ref("");
const isCreatingGroup = ref(false);
const activeMenuGroup = ref<string | null>(null);
const renameGroupInput = ref("");
const renamingGroup = ref<string | null>(null);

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

const activeSubMenu = ref<string | null>(null);
const isFlyoutLeft = ref(false);

function closeContextMenu(): void {
  contextMenuState.visible = false;
  activeSubMenu.value = null;
}

function handleOpenContextMenu(e: MouseEvent, repo: MyRepoItem, fromGroup: string): void {
  e.preventDefault();
  e.stopPropagation();

  let x = e.clientX;
  let y = e.clientY;
  if (x > window.innerWidth - 200) x = window.innerWidth - 210;
  if (y > window.innerHeight - 240) y = window.innerHeight - 245;

  contextMenuState.x = x;
  contextMenuState.y = y;
  contextMenuState.repo = repo;
  contextMenuState.fromGroup = fromGroup;
  contextMenuState.visible = true;
  activeSubMenu.value = "folder";
  isFlyoutLeft.value = x > window.innerWidth - 380;
}

async function handleMoveToDefault(): Promise<void> {
  const repo = contextMenuState.repo;
  closeContextMenu();
  if (!repo) return;
  await myReposController.moveRepoToGroup(repo, null);
}

async function handleMoveToGroup(targetGroup: string): Promise<void> {
  const repo = contextMenuState.repo;
  closeContextMenu();
  if (!repo) return;
  await myReposController.moveRepoToGroup(repo, targetGroup);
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

function onGlobalPointerDown(event: PointerEvent): void {
  const target = event.target as HTMLElement | null;
  if (!target?.closest(".gh-repo-context-menu")) {
    if (contextMenuState.visible) closeContextMenu();
  }
  if (!target?.closest(".myrepo-group-menu") && !target?.closest(".myrepo-pill-more")) {
    activeMenuGroup.value = null;
  }
}

function onGlobalKeyDown(event: KeyboardEvent): void {
  if (event.key === "Escape") {
    if (contextMenuState.visible) closeContextMenu();
    if (activeMenuGroup.value) activeMenuGroup.value = null;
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
  const q = searchQuery.value.trim().toLowerCase();
  if (!q) return base;
  return base.filter(
    r =>
      r.name.toLowerCase().includes(q) ||
      r.fullName.toLowerCase().includes(q) ||
      Boolean(r.description && r.description.toLowerCase().includes(q)) ||
      Boolean(r.language && r.language.toLowerCase().includes(q)) ||
      r.topics.some(topic => topic.toLowerCase().includes(q))
  );
});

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

watch([selectedFilter, searchQuery], () => {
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
  const name = newGroupInput.value.trim();
  if (!name) return;
  const created = await myReposController.createGroup(name);
  if (created) {
    newGroupInput.value = "";
    isCreatingGroup.value = false;
    selectedFilter.value = name;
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

onMounted(() => {
  window.addEventListener("pointerdown", onGlobalPointerDown);
  window.addEventListener("keydown", onGlobalKeyDown);
  void myReposController.load();
});

onUnmounted(() => {
  window.removeEventListener("pointerdown", onGlobalPointerDown);
  window.removeEventListener("keydown", onGlobalKeyDown);
});
</script>

<template>
  <div class="my-repos-workspace">
    <!-- 错误横幅提示 -->
    <div v-if="myReposState.errorMessage" class="error-banner">
      <span>⚠️ {{ myReposState.errorMessage }}</span>
      <button type="button" class="btn-retry" @click="myReposController.load(true)">重试</button>
    </div>

    <!-- 顶栏：标题 + 搜索 + 新建分组 -->
    <header class="myrepos-header">
      <div class="myrepos-head-left">
        <i class="fo-folder-icon" aria-hidden="true"></i>
        <h3 class="myrepos-title">我的仓库</h3>
        <span class="myrepos-badge">{{ displayedRepos.length }}</span>
        <span class="myrepos-tip">按屏自适应免滚轮分页 · 拖动卡片到上方分组标签即可归类</span>
      </div>

      <div class="myrepos-head-right">
        <div class="myrepos-search">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="筛选我的仓库..."
            aria-label="筛选我的仓库"
          />
          <button
            v-if="searchQuery"
            type="button"
            class="myrepos-search-clear"
            aria-label="清空筛选"
            @click="searchQuery = ''"
          >✕</button>
        </div>

        <div v-if="isCreatingGroup" class="myrepos-inline-create">
          <input
            v-model="newGroupInput"
            type="text"
            placeholder="输入分组名回车"
            class="myrepos-inline-input"
            autofocus
            @keydown="onImeEnter($event, handleCreateGroup)"
            @keydown.esc="isCreatingGroup = false"
          />
          <button type="button" class="myrepos-btn primary" @click="handleCreateGroup">创建</button>
          <button type="button" class="myrepos-btn" @click="isCreatingGroup = false">{{ t('common.cancel') }}</button>
        </div>
        <button
          v-else
          type="button"
          class="myrepos-btn primary"
          @click="isCreatingGroup = true"
        >
          ＋ 新建分组
        </button>
      </div>
    </header>

    <!-- 分组筛选与拖拽归类条 -->
    <nav class="myrepos-group-bar" aria-label="我的仓库分组筛选">
      <button
        type="button"
        class="myrepos-group-pill"
        :class="{ active: selectedFilter === ALL_FILTER }"
        @click="selectedFilter = ALL_FILTER"
      >
        <span>全部</span>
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
        <span>未分类</span>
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
          <button type="button" class="myrepos-btn primary" @click="handleConfirmRename(group)">✓</button>
          <button type="button" class="myrepos-btn" @click="renamingGroup = null">✕</button>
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
            @click.stop="activeMenuGroup = activeMenuGroup === group ? null : group"
          >⋮</span>
        </button>

        <div v-if="activeMenuGroup === group" class="myrepo-group-menu">
          <button type="button" class="menu-item" @click="startRenameGroup(group)">重命名分组</button>
          <button type="button" class="menu-item danger" @click="handleDeleteGroup(group)">删除分组</button>
        </div>
      </div>
    </nav>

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
            >⋮</button>
          </div>

          <div class="myrepo-badges">
            <span
              v-for="grp in repo.localGroups.slice(0, 2)"
              :key="grp"
              class="myrepo-group-chip"
            >
              <i class="fo-folder-icon myrepos-chip-ico" aria-hidden="true"></i>
              {{ grp }}
              <span
                class="remove-chip-btn"
                title="从该分组移出"
                role="button"
                tabindex="0"
                @click.stop="handleRemoveRepoFromGroup(repo, grp)"
              >×</span>
            </span>
            <span v-if="!repo.localGroups.length" class="myrepo-uncat-chip">未分类</span>
            <span
              v-for="topic in repo.topics.slice(0, 2)"
              :key="topic"
              class="myrepo-topic-chip"
            >
              #{{ topic }}
            </span>
          </div>

          <p class="myrepo-desc" :title="repo.description || ''">
            {{ repo.description || "暂无描述" }}
          </p>

          <div class="myrepo-footer">
            <div class="myrepo-meta-left">
              <span v-if="repo.language" class="myrepo-meta-item">{{ repo.language }}</span>
              <span class="myrepo-meta-item">★ {{ repo.stargazersCount }}</span>
              <span v-if="repo.forksCount" class="myrepo-meta-item">Fork {{ repo.forksCount }}</span>
            </div>
            <span class="myrepo-date">{{ formatDate(repo.pushedAt || repo.updatedAt) }}</span>
          </div>
        </article>
      </div>

      <p v-else class="myrepos-empty" role="status">
        {{ searchQuery ? "没有匹配的个人仓库" : "当前分组暂无仓库" }}
      </p>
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
    <Teleport to="body">
      <div
        v-if="contextMenuState.visible && contextMenuState.repo"
        class="fo-cover-context-menu gh-repo-context-menu"
        :style="{ left: `${contextMenuState.x}px`, top: `${contextMenuState.y}px` }"
        @click.stop
        @contextmenu.prevent
      >
        <div
          class="gh-menu-has-sub"
          :class="{ 'is-active': activeSubMenu === 'folder' }"
          @mouseenter="activeSubMenu = 'folder'"
        >
          <button
            class="fo-cover-menu-item with-sub-arrow"
            type="button"
            @click.stop="activeSubMenu = activeSubMenu === 'folder' ? null : 'folder'"
          >
            <span>移动到分组</span>
            <span class="sub-arrow">›</span>
          </button>

          <div
            class="gh-sub-flyout"
            :class="{ 'flyout-left': isFlyoutLeft }"
            @click.stop
          >
            <button
              class="fo-cover-menu-item"
              :class="{ primary: !contextMenuState.repo.localGroups.length }"
              type="button"
              @click="handleMoveToDefault"
            >
              {{ !contextMenuState.repo.localGroups.length ? "✓ " : "  " }}设为未分类
            </button>

            <button
              v-for="grp in activeGroupColumns"
              :key="grp"
              class="fo-cover-menu-item"
              :class="{ primary: contextMenuState.repo.localGroups.includes(grp) }"
              type="button"
              @click="handleMoveToGroup(grp)"
            >
              {{ contextMenuState.repo.localGroups.includes(grp) ? "✓ " : "  " }}{{ grp }}
            </button>
          </div>
        </div>

        <button
          class="fo-cover-menu-item"
          type="button"
          @mouseenter="activeSubMenu = null"
          @click="handleCopyRepoUrl"
        >
          {{ t('github.myRepos.copyRepoUrl') }}
        </button>

        <button
          class="fo-cover-menu-item"
          type="button"
          @mouseenter="activeSubMenu = null"
          @click="handleCopyCloneCommand"
        >
          {{ t('github.myRepos.copyCloneCmd') }}
        </button>

        <button
          class="fo-cover-menu-item"
          type="button"
          @mouseenter="activeSubMenu = null"
          @click="handleCreateTask"
        >
          创建任务
        </button>

        <button
          class="fo-cover-menu-item"
          type="button"
          @mouseenter="activeSubMenu = null"
          @click="handleOpenInGitHub"
        >
          {{ t('github.myRepos.openInGitHub') }}
        </button>
      </div>
    </Teleport>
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
  color: #dc2626;
  font-size: 12px;
  flex-shrink: 0;
}

.btn-retry {
  padding: 3px 10px;
  border-radius: 6px;
  border: 1px solid rgba(239, 68, 68, 0.3);
  background: var(--panel);
  color: #dc2626;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}

.myrepos-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 18px;
  background: var(--panel, #ffffff);
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}

.myrepos-head-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.myrepos-title {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  color: var(--heading);
}

.myrepos-badge {
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--surface);
  color: var(--muted);
  font-size: 11px;
  font-weight: 600;
}

.myrepos-tip {
  font-size: 11px;
  color: var(--dim);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.myrepos-head-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.myrepos-search {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.myrepos-search input {
  width: 180px;
  height: 30px;
  padding: 0 24px 0 10px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font-size: 12px;
  outline: none;
}

.myrepos-search input:focus {
  border-color: #0284c7;
  background: var(--panel);
  box-shadow: 0 0 0 2px rgba(2, 132, 199, 0.12);
}

.myrepos-search-clear {
  position: absolute;
  right: 6px;
  border: none;
  background: transparent;
  color: var(--muted);
  font-size: 11px;
  cursor: pointer;
}

.myrepos-inline-create,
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
  border: 1px solid #0284c7;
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
  color: #0284c7;
}

.myrepos-btn.primary {
  border-color: #10b981;
  background: linear-gradient(135deg, #10b981, #059669);
  color: #ffffff;
  box-shadow: 0 2px 6px rgba(16, 185, 129, 0.26);
}

.myrepos-btn.primary:hover {
  border-color: #059669;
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
  color: #0284c7;
}

.myrepos-group-pill.active {
  border-color: #0284c7;
  background: #0284c7;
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
  color: #ef4444;
}

.myrepos-grid-viewport {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  padding: 10px 16px;
}

.myrepos-cards-grid {
  display: grid;
  grid-auto-rows: 120px;
  gap: 10px;
  align-items: stretch;
}

.myrepo-card {
  height: 120px;
  padding: 8px 12px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--panel, #ffffff);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 4px;
  cursor: pointer;
  overflow: hidden;
  transition: border-color 0.14s ease, box-shadow 0.14s ease, transform 0.14s ease;
}

.myrepo-card:hover {
  border-color: rgba(2, 132, 199, 0.45);
  box-shadow: 0 4px 14px rgba(15, 23, 42, 0.06);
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
  color: var(--muted);
  flex-shrink: 0;
}

.myrepo-card-more {
  width: 20px;
  height: 20px;
  border: none;
  border-radius: 5px;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
  flex-shrink: 0;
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
  padding: 1px 7px;
  border-radius: 6px;
  background: rgba(16, 185, 129, 0.1);
  border: 1px solid rgba(16, 185, 129, 0.28);
  color: #059669;
  font-size: 10.5px;
  font-weight: 600;
  white-space: nowrap;
}

.myrepos-chip-ico {
  width: 12px !important;
  height: 10px !important;
}

.remove-chip-btn {
  margin-left: 2px;
  opacity: 0.7;
  cursor: pointer;
}

.remove-chip-btn:hover {
  opacity: 1;
}

.myrepo-uncat-chip,
.myrepo-topic-chip {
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
  font-size: 11px;
  line-height: 1.38;
  max-height: 31px;
  color: var(--muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  flex: 1;
}

.myrepo-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 4px;
  border-top: 1px solid var(--border);
  font-size: 10.5px;
  color: var(--dim);
  flex-shrink: 0;
}

.myrepo-meta-left {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.myrepos-empty {
  margin: 0;
  padding: 48px 16px;
  text-align: center;
  color: var(--muted);
  font-size: 13px;
}

.myrepos-foot {
  flex-shrink: 0;
  padding: 6px 18px 14px;
  border-top: 1px solid var(--border);
  background: var(--panel, #ffffff);
}
</style>
