<script setup lang="ts">
import CollectContextButton from '../ai-workspace/CollectContextButton.vue';
import { computed, onMounted } from 'vue';
import { AppIcon, ContextMenuSurface } from '../sdk/ui';
import type { GitHubRawRepo } from '../services/github.service';
import ContextMoveSubmenu from '../launcher/ContextMoveSubmenu.vue';
import type { MoveTreeNode } from '../launcher/move-tree';
import { buildGitHubRepoMoveTree } from './github-move-tree';
import { buildBookMenuTree, initBookmarkBooksStore } from '../bookmarks/bookmark-books';

const DEFAULT_MOVE_TARGET_ID = '__gh_move_default__';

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
  getRepoFolders: (fullName: string) => string[];
}>();

const emit = defineEmits<{
  'close-context': [];
  'close-list': [];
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

const moveTreeNodes = computed<MoveTreeNode[]>(() => {
  const repo = props.contextMenuState.repo;
  if (!repo) return [];
  const existing = props.getRepoFolders(repo.full_name);
  const currentNames = props.contextMenuState.fromList
    ? [...existing, props.contextMenuState.fromList]
    : existing;
  const nodes = buildGitHubRepoMoveTree({
    lists: props.allLists ?? props.lists,
    currentNames,
    idOf: (list) => list.name,
  });
  if (existing.length > 0) {
    return [
      {
        id: DEFAULT_MOVE_TARGET_ID,
        name: `移回${props.defaultFolderName || "默认"}（移出分组）`,
        selectable: true,
        icon: "folder",
      },
      ...nodes,
    ];
  }
  return nodes;
});

function handleMoveSelect(targetId: string): void {
  if (targetId === DEFAULT_MOVE_TARGET_ID) {
    emit('move-to-default');
    return;
  }
  emit('move-to-list', targetId);
}
</script>

<template>
  <ContextMenuSurface
    v-if="contextMenuState.visible && contextMenuState.repo"
    teleport
    :anchor="contextMenuState"
    :min-width="170"
    :z-index="10000"
    class="fo-cover-context-menu gh-repo-context-menu"
    @click.stop
    @close="emit('close-context')"
  >
      <ContextMoveSubmenu
        :visible="contextMenuState.visible"
        :nodes="moveTreeNodes"
        label="移动到"
        button-class="fo-cover-menu-item"
        :show-icon="false"
        @select="handleMoveSelect"
      />

      <ContextMoveSubmenu
        :visible="contextMenuState.visible"
        :nodes="bookTreeNodes"
        label="书籍"
        button-class="fo-cover-menu-item"
        :show-icon="false"
        @select="emit('add-to-book', $event)"
      >
        <template #label><span>书籍</span></template>
      </ContextMoveSubmenu>

      <CollectContextButton class="fo-cover-menu-item"
        :item="{kind:'github',repo:contextMenuState.repo.full_name}" @close="emit('close-context')" />
      <button
        class="fo-cover-menu-item"
        type="button"
        @click="emit('create-task')"
      >
        创建任务
      </button>

      <div class="gh-context-divider"></div>
      <button
        class="fo-cover-menu-item danger"
        type="button"
        @click="emit('unstar')"
      >
        <span>取消 Star</span>
      </button>
  </ContextMenuSurface>

  <!-- 分组列更多操作菜单 (创建子分类、重命名、置顶、删除) -->
  <ContextMenuSurface
    v-if="listMenuState.visible && listMenuState.list"
    teleport
    :anchor="listMenuState"
    :min-width="140"
    :z-index="10000"
    class="fo-cover-context-menu gh-list-col-menu"
    @click.stop
    @close="emit('close-list')"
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
.fo-cover-context-menu {
  min-width: 170px;
}
.fo-cover-context-menu :deep(.fo-cover-menu-item),
.fo-cover-menu-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 7px 12px;
  background: none;
  border: none;
  border-radius: 6px;
  font-size: 12px;
  color: var(--text);
  cursor: pointer;
  text-align: left;
  transition: background-color var(--tp-transition-fast), color var(--tp-transition-fast);
}
.fo-cover-context-menu :deep(.fo-cover-menu-item:hover:not(:disabled)),
.fo-cover-context-menu :deep(.fo-cover-menu-item.is-open:not(:disabled)),
.fo-cover-menu-item:hover:not(:disabled) {
  background: var(--surface-hover);
}
.fo-cover-context-menu :deep(.fo-cover-menu-item:focus-visible),
.fo-cover-menu-item:focus-visible {
  outline: 2px solid var(--tp-control-focus-ring);
  outline-offset: -2px;
}
.fo-cover-menu-item.danger {
  color: var(--tp-control-danger);
}
.fo-cover-menu-item.danger:hover:not(:disabled) {
  background: color-mix(in srgb, var(--tp-surface-danger) 10%, transparent);
  color: var(--tp-surface-danger-hover);
}
.gh-context-divider {
  height: 1px;
  margin: 4px 0;
  background: var(--border);
}
.fo-cover-menu-item.primary {
  color: var(--tp-control-accent);
  font-weight: 600;
}
.fo-cover-context-menu :deep(.fo-cover-menu-item:disabled),
.fo-cover-menu-item:disabled {
  opacity: var(--tp-control-disabled-opacity);
  cursor: default;
}
</style>
