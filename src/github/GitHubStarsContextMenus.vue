<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { AppIcon, ContextMenuSurface } from '../sdk/ui';
import type { GitHubRawRepo } from '../services/github.service';
import MoveMenuTree from '../launcher/MoveMenuTree.vue';
import { buildGitHubRepoMoveTree } from './github-move-tree';
import { buildBookMenuTree, initBookmarkBooksStore } from '../bookmarks/bookmark-books';

const props = defineProps<{
  contextMenuState: {
    visible: boolean;
    x: number;
    y: number;
    repo: GitHubRawRepo | null;
    fromList?: string | null;
  };
  listMenuState: {
    visible: boolean;
    x: number;
    y: number;
    list: any;
  };
  lists: any[];
  allLists?: any[];
  defaultFolderName?: string;
  activeSubMenu: string | null;
  isFlyoutLeft: boolean;
  getRepoFolders: (fullName: string) => string[];
}>();

const emit = defineEmits<{
  'update:activeSubMenu': [val: string | null];
  'move-to-default': [];
  'move-to-list': [listName: string];
  'add-to-book': [bookId: string];
  'create-task': [];
  'unstar': [];
  'create-sub-list': [];
  'rename-list': [];
  'pin-list': [];
  'delete-list': [];
}>();

const bookTreeNodes = computed(() => buildBookMenuTree());
onMounted(() => { void initBookmarkBooksStore(); });

const moveTreeNodes = computed(() => {
  const repo = props.contextMenuState.repo;
  if (!repo) return [];
  const existing = props.getRepoFolders(repo.full_name);
  const currentNames = props.contextMenuState.fromList
    ? [...existing, props.contextMenuState.fromList]
    : existing;
  return buildGitHubRepoMoveTree({
    lists: props.allLists ?? props.lists,
    currentNames,
    idOf: (list) => list.name,
  });
});
</script>

<template>
  <ContextMenuSurface
    v-if="contextMenuState.visible && contextMenuState.repo"
    teleport
    :min-width="170"
    :z-index="10000"
    :overflow-visible="true"
    class="fo-cover-context-menu gh-repo-context-menu"
    :style="{ left: `${contextMenuState.x}px`, top: `${contextMenuState.y}px` }"
    @click.stop
  >
      <!-- 移动到 -->
      <div
        class="gh-menu-has-sub"
        :class="{ 'is-active': activeSubMenu === 'folder' }"
        @mouseenter="emit('update:activeSubMenu', 'folder')"
      >
        <button
          class="fo-cover-menu-item with-sub-arrow"
          type="button"
          @click.stop="emit('update:activeSubMenu', activeSubMenu === 'folder' ? null : 'folder')"
        >
          <span>移动到</span>
          <span class="sub-arrow">›</span>
        </button>

        <div
          class="gh-sub-flyout gh-sub-flyout-sections"
          :class="{ 'flyout-left': isFlyoutLeft }"
          @click.stop
        >
          <button
            v-if="getRepoFolders(contextMenuState.repo.full_name).length > 0"
            class="fo-cover-menu-item"
            type="button"
            @click="emit('move-to-default')"
          >
            <span>移回{{ defaultFolderName || "默认" }}（移出分组）</span>
          </button>
          <MoveMenuTree
            v-if="moveTreeNodes.length"
            :nodes="moveTreeNodes"
            @select="emit('move-to-list', $event)"
          />
          <p v-else-if="getRepoFolders(contextMenuState.repo.full_name).length === 0" class="gh-move-empty">
            暂无可移动分组
          </p>
        </div>
      </div>

      <!-- 书籍 -->
      <div
        class="gh-menu-has-sub"
        :class="{ 'is-active': activeSubMenu === 'books' }"
        @mouseenter="emit('update:activeSubMenu', 'books')"
      >
        <button
          class="fo-cover-menu-item with-sub-arrow"
          type="button"
          @click.stop="emit('update:activeSubMenu', activeSubMenu === 'books' ? null : 'books')"
        >
          <span>书籍</span>
          <span class="sub-arrow">›</span>
        </button>

        <div
          class="gh-sub-flyout gh-sub-flyout-sections"
          :class="{ 'flyout-left': isFlyoutLeft }"
          @click.stop
        >
          <MoveMenuTree
            :nodes="bookTreeNodes"
            @select="emit('add-to-book', $event)"
          />
        </div>
      </div>

      <button
        class="fo-cover-menu-item"
        type="button"
        @mouseenter="emit('update:activeSubMenu', null)"
        @click="emit('create-task')"
      >
        创建任务
      </button>

      <div class="gh-context-divider"></div>
      <button
        class="fo-cover-menu-item danger"
        type="button"
        @mouseenter="emit('update:activeSubMenu', null)"
        @click="emit('unstar')"
      >
        <span>取消 Star</span>
      </button>
  </ContextMenuSurface>

  <!-- 分组列更多操作菜单 (创建子分类、重命名、置顶、删除) -->
  <ContextMenuSurface
    v-if="listMenuState.visible && listMenuState.list"
    teleport
    :min-width="140"
    :z-index="10000"
    class="fo-cover-context-menu gh-list-col-menu"
    :style="{ left: `${listMenuState.x}px`, top: `${listMenuState.y}px` }"
    @click.stop
  >
      <button
        class="fo-cover-menu-item"
        type="button"
        @click="emit('create-sub-list')"
      >
        <AppIcon name="plus" :size="13" />
        <span>创建子分类</span>
      </button>
      <button
        class="fo-cover-menu-item"
        type="button"
        @click="emit('rename-list')"
      >
        <AppIcon name="edit" :size="13" />
        <span>重命名分组</span>
      </button>
      <button
        class="fo-cover-menu-item"
        type="button"
        @click="emit('pin-list')"
      >
        <AppIcon name="pin" :size="13" />
        <span>{{ listMenuState.list?.pinned ? '取消置顶' : '置顶此分组' }}</span>
      </button>
      <button
        class="fo-cover-menu-item danger"
        type="button"
        @click="emit('delete-list')"
      >
        <AppIcon name="trash" :size="13" />
        <span>删除分组</span>
      </button>
  </ContextMenuSurface>
</template>

<style scoped>
.gh-list-col-menu {
  min-width: 140px;
}
.gh-list-col-menu .fo-cover-menu-item {
  justify-content: flex-start;
  gap: 7px;
}
.gh-list-col-menu .fo-cover-menu-item.danger {
  color: var(--danger, #ef4444);
}
.gh-list-col-menu .fo-cover-menu-item.danger:hover {
  background: rgba(239, 68, 68, 0.08);
  color: #dc2626;
}
.fo-cover-context-menu {
  position: fixed;
  z-index: 10000;
  background: var(--panel, #ffffff);
  border: 1px solid var(--border, rgba(0, 0, 0, 0.1));
  border-radius: 8px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  padding: 4px 0;
  min-width: 170px;
}
.fo-cover-menu-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 7px 12px;
  background: none;
  border: none;
  font-size: 12px;
  color: var(--text, #1e293b);
  cursor: pointer;
  text-align: left;
}
.fo-cover-menu-item:hover {
  background: var(--surface, #f1f5f9);
}
.fo-cover-menu-item.danger {
  color: var(--danger, #ef4444);
}
.fo-cover-menu-item.danger:hover {
  background: rgba(239, 68, 68, 0.08);
  color: #dc2626;
}
.gh-context-divider {
  height: 1px;
  margin: 4px 0;
  background: var(--border, rgba(0, 0, 0, 0.08));
}
.fo-cover-menu-item.primary {
  color: #0284c7;
  font-weight: 600;
}
.fo-cover-menu-item:disabled {
  opacity: 0.48;
  cursor: default;
}
.gh-move-option {
  display: flex;
  align-items: center;
  gap: 7px;
}
.gh-move-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.gh-move-current {
  font-size: 10px;
  color: var(--muted, #94a3b8);
  font-weight: 500;
}
.gh-menu-has-sub {
  position: relative;
}
.sub-arrow {
  font-size: 14px;
  color: var(--muted, #94a3b8);
}
.gh-sub-flyout {
  position: absolute;
  left: 100%;
  top: 0;
  background: var(--panel, #ffffff);
  border: 1px solid var(--border, rgba(0, 0, 0, 0.1));
  border-radius: 8px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  padding: 4px 0;
  min-width: 160px;
  max-height: 260px;
  overflow-y: auto;
  z-index: 10001;
}
.gh-sub-flyout.flyout-left {
  left: auto;
  right: 100%;
}
.gh-sub-flyout-sections {
  overflow: visible;
  padding: 4px;
  min-width: 190px;
}
.gh-move-empty {
  margin: 0;
  padding: 8px 12px;
  font-size: 11px;
  color: var(--muted, #94a3b8);
}
</style>
