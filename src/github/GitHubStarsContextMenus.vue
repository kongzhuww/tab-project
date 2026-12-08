<script setup lang="ts">
import { computed } from 'vue';
import AppIcon from '../components/AppIcon.vue';
import type { GitHubRawRepo } from '../services/github.service';
import MoveMenuTree from '../launcher/MoveMenuTree.vue';
import { buildGitHubRepoMoveTree } from './github-move-tree';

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
  sections?: string[];
  activeSubMenu: string | null;
  isFlyoutLeft: boolean;
  getRepoFolders: (fullName: string) => string[];
}>();

const emit = defineEmits<{
  'update:activeSubMenu': [val: string | null];
  'move-to-default': [];
  'move-to-list': [listName: string];
  'create-task': [];
  'create-sub-list': [];
  'rename-list': [];
  'pin-list': [];
  'delete-list': [];
}>();

const moveTreeNodes = computed(() => {
  const repo = props.contextMenuState.repo;
  if (!repo) return [];
  const existing = props.getRepoFolders(repo.full_name);
  const currentNames = props.contextMenuState.fromList
    ? [...existing, props.contextMenuState.fromList]
    : existing;
  return buildGitHubRepoMoveTree({
    lists: props.allLists ?? props.lists,
    sections: props.sections || [],
    currentNames,
    idOf: (list) => list.name,
  });
});
</script>

<template>
  <Teleport to="body">
    <div
      v-if="contextMenuState.visible && contextMenuState.repo"
      class="fo-cover-context-menu gh-repo-context-menu"
      :style="{ left: `${contextMenuState.x}px`, top: `${contextMenuState.y}px` }"
      @click.stop
      @contextmenu.prevent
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
            <span>移出分组（未分类）</span>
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

      <button
        class="fo-cover-menu-item"
        type="button"
        @mouseenter="emit('update:activeSubMenu', null)"
        @click="emit('create-task')"
      >
        创建任务
      </button>
    </div>

    <!-- 分组列更多操作菜单 (创建子分类、重命名、置顶、删除) -->
    <div
      v-if="listMenuState.visible && listMenuState.list"
      class="fo-cover-context-menu gh-list-col-menu"
      :style="{ left: `${listMenuState.x}px`, top: `${listMenuState.y}px` }"
      @click.stop
      @contextmenu.prevent
    >
      <button
        class="fo-cover-menu-item"
        type="button"
        @click="emit('create-sub-list')"
      >
        ➕ 创建子分类
      </button>
      <button
        class="fo-cover-menu-item"
        type="button"
        @click="emit('rename-list')"
      >
        ✏️ 重命名分组
      </button>
      <button
        class="fo-cover-menu-item"
        type="button"
        @click="emit('pin-list')"
      >
        <span>{{ listMenuState.list?.pinned ? '📍 取消置顶' : '📌 置顶此分组' }}</span>
      </button>
      <button
        class="fo-cover-menu-item danger"
        type="button"
        @click="emit('delete-list')"
      >
        🗑️ 删除分组
      </button>
    </div>
  </Teleport>
</template>

<style scoped>
.gh-list-col-menu {
  min-width: 140px;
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
.fo-cover-menu-item.primary {
  color: var(--window-focus-color, #0ea5e9);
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
