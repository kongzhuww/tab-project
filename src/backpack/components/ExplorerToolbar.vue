<script setup lang="ts">
import { ref } from "vue";
import { AppIcon, SearchInput } from "../../sdk/ui";
import MoveMenuTree from "../../launcher/MoveMenuTree.vue";
import type { MoveTreeNode } from "../../launcher/move-tree";
import type { ExplorerBreadcrumb } from "../composables/useExplorerNavigation";
import type {
  ExplorerSection,
  ExplorerSortDir,
  ExplorerSortKey,
  ExplorerTopMenuId,
  ExplorerViewMode,
  PromptItem,
  UnifiedExplorerItem,
  UnifiedFolderRow
} from "../types";

defineProps<{
  canGoBack: boolean;
  canGoForward: boolean;
  canGoUp: boolean;
  breadcrumbs: ExplorerBreadcrumb[];
  search: string;
  currentLocationLabel: string;
  activeSection: ExplorerSection;
  openTopMenu: ExplorerTopMenuId;
  canCreateFolderHere: boolean;
  selectedItem: UnifiedExplorerItem | null;
  selectedCount: number;
  movableBatchKind: "prompt" | "article" | null;
  selectedFolder: UnifiedFolderRow | null;
  topMoveTreeNodes: MoveTreeNode[];
  canRenameSelected: boolean;
  canDeleteSelected: boolean;
  sortKey: ExplorerSortKey;
  sortDir: ExplorerSortDir;
  sortOptions: Array<{ key: ExplorerSortKey; label: string }>;
  viewMode: ExplorerViewMode;
  availableTags: string[];
  activeTagFilter: string | null;
  previewPaneOpen: boolean;
  dragOverTargetKey?: string | null;
}>();

const emit = defineEmits<{
  (e: "update:search", value: string): void;
  (e: "back"): void;
  (e: "forward"): void;
  (e: "up"): void;
  (e: "refresh"): void;
  (e: "toggle-menu", id: Exclude<ExplorerTopMenuId, null>): void;
  (e: "close-menus"): void;
  (e: "create-folder"): void;
  (e: "create-prompt"): void;
  (e: "create-article"): void;
  (e: "move-selected", targetFolderId: string): void;
  (e: "copy-selected"): void;
  (e: "rename-selected"): void;
  (e: "edit-selected"): void;
  (e: "delete-selected"): void;
  (e: "sort-key", key: ExplorerSortKey): void;
  (e: "sort-dir", dir: ExplorerSortDir): void;
  (e: "view-mode", mode: ExplorerViewMode): void;
  (e: "open-variables", prompt: PromptItem): void;
  (e: "select-tag", tag: string): void;
  (e: "clear-tag"): void;
  (e: "import-prompt"): void;
  (e: "export-prompt"): void;
  (e: "import-article"): void;
  (e: "export-article"): void;
  (e: "toggle-preview"): void;
  (e: "folder-drag-over", targetKey: string, kind: "prompt" | "article", event: DragEvent): void;
  (e: "folder-drag-leave", targetKey: string): void;
  (e: "drop-to-folder", kind: "prompt" | "article", folderId: string): void;
}>();

const stickerCmdTargetRef = ref<HTMLElement | null>(null);

defineExpose({
  stickerCmdTargetRef
});
</script>

<template>
  <!-- Row 2：独立导航栏 + 完整宽幅地址栏 + 搜索框（跨所有分组与图片目录统一） -->
  <div class="win-nav-toolbar" @click.stop>
    <div class="win-nav-arrows">
      <button
        type="button"
        class="win-nav-arrow-btn"
        title="后退 (Alt+←)"
        aria-label="后退"
        :disabled="!canGoBack"
        @click="emit('back')"
      >
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45">
          <path d="M13 8H3.5M7 4.5 3.5 8 7 11.5" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      <button
        type="button"
        class="win-nav-arrow-btn"
        title="前进 (Alt+→)"
        aria-label="前进"
        :disabled="!canGoForward"
        @click="emit('forward')"
      >
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45">
          <path d="M3 8h9.5M9 4.5 12.5 8 9 11.5" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      <button
        type="button"
        class="win-nav-arrow-btn"
        title="返回上一级 (Alt+↑)"
        aria-label="返回上一级"
        :disabled="!canGoUp"
        @click="emit('up')"
      >
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45">
          <path d="M8 13V3.5M4.5 7 8 3.5 11.5 7" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      <button
        type="button"
        class="win-nav-arrow-btn"
        title="刷新"
        aria-label="刷新"
        @click="emit('refresh')"
      >
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">
          <path d="M13 8a5 5 0 1 1-1.35-3.42M13 3.2v2.7h-2.7" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
    </div>

    <nav class="win-address-bar" aria-label="资料库路径">
      <span class="win-addr-root-ico" aria-hidden="true">
        <svg viewBox="0 0 18 18" fill="none">
          <path d="M2.5 5A1.5 1.5 0 0 1 4 3.5h3.2l1.6 1.6H14A1.5 1.5 0 0 1 15.5 6.6v6.9A1.5 1.5 0 0 1 14 15H4a1.5 1.5 0 0 1-1.5-1.5V5Z" stroke="#c89228" stroke-width="1.35" fill="rgba(234, 179, 8, 0.14)" />
        </svg>
      </span>
      <template v-for="(crumb, idx) in breadcrumbs" :key="`${idx}:${crumb.label}`">
        <svg class="win-addr-sep" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <path d="M4.5 2.8 7.8 6 4.5 9.2" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <button
          type="button"
          class="win-addr-crumb"
          :class="{
            current: idx === breadcrumbs.length - 1,
            'is-drop-target': Boolean(crumb.dropTarget && dragOverTargetKey === `crumb:${idx}`)
          }"
          :title="crumb.dropTarget ? `点击进入，或拖入移动到「${crumb.label}」` : crumb.label"
          @click="crumb.action()"
          @dragover.prevent="crumb.dropTarget && emit('folder-drag-over', `crumb:${idx}`, crumb.dropTarget.kind, $event)"
          @dragleave="crumb.dropTarget && emit('folder-drag-leave', `crumb:${idx}`)"
          @drop.prevent="crumb.dropTarget && emit('drop-to-folder', crumb.dropTarget.kind, crumb.dropTarget.folderId)"
        >{{ crumb.label }}</button>
      </template>
    </nav>

    <div class="win-search-box">
      <SearchInput
        :model-value="search"
        size="sm"
        :stop-keydown="true"
        :placeholder="`在${currentLocationLabel}中搜索`"
        :aria-label="`在${currentLocationLabel}中搜索`"
        @update:model-value="emit('update:search', $event)"
      />
    </div>
  </div>

  <!-- Row 3：独立命令栏（非图片视图由资料库渲染；图片视图由 StickerBoard 无缝投送到全宽槽位） -->
  <div v-show="activeSection === 'stickers'" ref="stickerCmdTargetRef" class="win-stickers-cmd-slot" @click.stop />
  <header v-if="activeSection !== 'stickers'" class="win-cmd-bar" @click.stop>
    <div class="win-cmd-group">
      <!-- + 新建 ▾ -->
      <div class="win-cmd-dropdown-wrap">
        <button
          type="button"
          class="win-cmd-btn win-cmd-primary"
          @click="emit('toggle-menu', 'new')"
        >
          <svg class="win-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M8 3.2v9.6M3.2 8h9.6" stroke-linecap="round" />
          </svg>
          <span>新建</span>
          <svg class="win-caret" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M3 4.5 6 7.5 9 4.5" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
        <div v-if="openTopMenu === 'new'" class="win-popover-menu win-new-menu">
          <button
            type="button"
            class="win-popover-item"
            :disabled="!canCreateFolderHere"
            :title="canCreateFolderHere ? '在当前目录下新建文件夹' : '请先进入「提示词」或「文章」目录后再新建文件夹'"
            @click="emit('create-folder')"
          >
            <span class="win-menu-ico is-folder" aria-hidden="true">
              <svg viewBox="0 0 20 20" fill="none">
                <path d="M2.5 5.6A1.6 1.6 0 0 1 4.1 4h3.5l1.65 1.65H15.9A1.6 1.6 0 0 1 17.5 7.25v7.15A1.6 1.6 0 0 1 15.9 16H4.1a1.6 1.6 0 0 1-1.6-1.6V5.6Z" fill="#facc15" stroke="#ca8a04" stroke-width="1.35" stroke-linejoin="round" />
                <path d="M2.8 8.3h14.4" stroke="#ca8a04" stroke-opacity="0.45" stroke-width="1.1" />
              </svg>
            </span>
            <span class="win-popover-label">新建文件夹</span>
          </button>
          <button type="button" class="win-popover-item" @click="emit('create-prompt')">
            <span class="win-menu-ico is-prompt" aria-hidden="true">
              <svg viewBox="0 0 20 20" fill="none">
                <path d="M3.5 5.2A1.7 1.7 0 0 1 5.2 3.5h9.6a1.7 1.7 0 0 1 1.7 1.7v7.1a1.7 1.7 0 0 1-1.7 1.7H8.8l-3.4 2.5a.4.4 0 0 1-.65-.32V14H5.2a1.7 1.7 0 0 1-1.7-1.7V5.2Z" fill="#38bdf8" fill-opacity="0.22" stroke="#0284c7" stroke-width="1.45" stroke-linejoin="round" />
                <path d="M6.8 7.7h6.4M6.8 10.4h4.2" stroke="#0284c7" stroke-width="1.35" stroke-linecap="round" />
              </svg>
            </span>
            <span class="win-popover-label">新建提示词</span>
          </button>
          <button type="button" class="win-popover-item" @click="emit('create-article')">
            <span class="win-menu-ico is-article" aria-hidden="true">
              <svg viewBox="0 0 20 20" fill="none">
                <path d="M5 3.3h6.4L15.6 7.5v8.9a1.6 1.6 0 0 1-1.6 1.6H5a1.6 1.6 0 0 1-1.6-1.6V4.9A1.6 1.6 0 0 1 5 3.3Z" fill="#34d399" fill-opacity="0.22" stroke="#059669" stroke-width="1.45" stroke-linejoin="round" />
                <path d="M11.2 3.5v4h4M6.8 10.7h6.4M6.8 13.7h4.4" stroke="#059669" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </span>
            <span class="win-popover-label">保存新文章</span>
          </button>
        </div>
      </div>

      <span class="win-cmd-sep" aria-hidden="true" />

      <!-- 剪切 / 移动到文件夹 -->
      <div class="win-cmd-dropdown-wrap">
        <button
          type="button"
          class="win-cmd-icon-btn"
          title="移动到文件夹"
          aria-label="移动到文件夹"
          :disabled="!movableBatchKind"
          @click="emit('toggle-menu', 'move')"
        >
          <svg class="win-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">
            <circle cx="4.5" cy="11.5" r="2" />
            <circle cx="11.5" cy="11.5" r="2" />
            <path d="M5.7 9.9 11 3M10.3 9.9 5 3" stroke-linecap="round" />
          </svg>
        </button>
        <div v-if="openTopMenu === 'move' && movableBatchKind" class="win-popover-menu win-popover-scroll" @click.stop>
          <div class="win-popover-title">移动到{{ movableBatchKind === 'prompt' ? '提示词' : '文章' }}文件夹</div>
          <MoveMenuTree
            v-if="topMoveTreeNodes.length"
            :nodes="topMoveTreeNodes"
            @select="emit('move-selected', $event)"
          />
          <div v-else class="win-popover-empty">暂无其他可移动文件夹</div>
        </div>
      </div>

      <!-- 复制内容 -->
      <button
        type="button"
        class="win-cmd-icon-btn"
        title="复制内容"
        aria-label="复制内容"
        :disabled="!selectedItem"
        @click="emit('copy-selected')"
      >
        <svg class="win-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">
          <rect x="5.5" y="5.5" width="7.5" height="8" rx="1.2" />
          <path d="M10.5 5.5V3.7A1.2 1.2 0 0 0 9.3 2.5H3.7A1.2 1.2 0 0 0 2.5 3.7v6.6a1.2 1.2 0 0 0 1.2 1.2h1.8" />
        </svg>
      </button>

      <!-- 重命名 (F2) -->
      <button
        type="button"
        class="win-cmd-icon-btn"
        title="重命名 (F2)"
        aria-label="重命名"
        :disabled="!canRenameSelected"
        @click="emit('rename-selected')"
      >
        <svg class="win-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35">
          <path d="M9.5 2.5h2M9.5 13.5h2M10.5 2.5v11" stroke-linecap="round" />
          <rect x="2" y="4.5" width="6.5" height="7" rx="1" />
          <path d="M12.5 4.5H14a.8.8 0 0 1 .8.8v5.4a.8.8 0 0 1-.8.8h-1.5" stroke-linecap="round" />
        </svg>
      </button>

      <!-- 编辑 -->
      <button
        type="button"
        class="win-cmd-icon-btn"
        title="编辑"
        aria-label="编辑"
        :disabled="!selectedItem"
        @click="emit('edit-selected')"
      >
        <AppIcon name="edit" :size="15" />
      </button>

      <!-- 删除（无模态内联确认弹层） -->
      <div class="win-cmd-dropdown-wrap">
        <button
          type="button"
          class="win-cmd-icon-btn win-cmd-danger"
          title="删除"
          aria-label="删除"
          :disabled="!canDeleteSelected"
          @click="emit('toggle-menu', 'delete')"
        >
          <svg class="win-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">
            <path d="M3 4.5h10M6 4.5V3.2c0-.4.3-.7.7-.7h2.6c.4 0 .7.3.7.7v1.3M4.5 4.5l.6 8.3c0 .4.4.7.8.7h4.2c.4 0 .8-.3.8-.7l.6-8.3" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
        <div v-if="openTopMenu === 'delete' && canDeleteSelected" class="win-popover-menu win-confirm-popover">
          <p class="win-confirm-text">
            {{ selectedCount > 1 ? `确定删除选中的 ${selectedCount} 个项目？` : `确定删除「${selectedItem ? selectedItem.title : selectedFolder?.name}」？` }}
          </p>
          <p v-if="selectedFolder && selectedCount === 0" class="win-confirm-sub">
            文件夹内的条目和子文件夹将保留并移至上一级或默认分组。
          </p>
          <div class="win-confirm-actions">
            <button type="button" class="win-confirm-btn danger" @click="emit('delete-selected')">确认删除</button>
            <button type="button" class="win-confirm-btn" @click="emit('close-menus')">取消</button>
          </div>
        </div>
      </div>

      <span class="win-cmd-sep" aria-hidden="true" />

      <!-- ⇅ 排序 ▾ -->
      <div class="win-cmd-dropdown-wrap">
        <button type="button" class="win-cmd-btn" @click="emit('toggle-menu', 'sort')">
          <svg class="win-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">
            <path d="M5 3v10M5 13l-2-2M5 13l2-2M11 13V3M11 3 9 5M11 3l2 2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <span>排序</span>
          <svg class="win-caret" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M3 4.5 6 7.5 9 4.5" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
        <div v-if="openTopMenu === 'sort'" class="win-popover-menu">
          <button
            v-for="opt in sortOptions"
            :key="opt.key"
            type="button"
            class="win-popover-item"
            :class="{ active: sortKey === opt.key }"
            @click="emit('sort-key', opt.key)"
          >
            <span class="win-radio-dot">{{ sortKey === opt.key ? '●' : '' }}</span>
            <span>{{ opt.label }}</span>
          </button>
          <div class="win-popover-sep" />
          <button type="button" class="win-popover-item" :class="{ active: sortDir === 'asc' }" @click="emit('sort-dir', 'asc')">
            <span class="win-radio-dot">{{ sortDir === 'asc' ? '●' : '' }}</span>
            <span>递增</span>
          </button>
          <button type="button" class="win-popover-item" :class="{ active: sortDir === 'desc' }" @click="emit('sort-dir', 'desc')">
            <span class="win-radio-dot">{{ sortDir === 'desc' ? '●' : '' }}</span>
            <span>递减</span>
          </button>
        </div>
      </div>

      <!-- ☰ 查看 ▾ -->
      <div class="win-cmd-dropdown-wrap">
        <button type="button" class="win-cmd-btn" @click="emit('toggle-menu', 'view')">
          <svg class="win-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">
            <path d="M2.5 4h11M2.5 8h11M2.5 12h11" stroke-linecap="round" />
          </svg>
          <span>查看</span>
          <svg class="win-caret" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M3 4.5 6 7.5 9 4.5" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
        <div v-if="openTopMenu === 'view'" class="win-popover-menu">
          <button type="button" class="win-popover-item" :class="{ active: viewMode === 'details' }" @click="emit('view-mode', 'details')">
            <span class="win-radio-dot">{{ viewMode === 'details' ? '●' : '' }}</span>
            <span>详细信息</span>
          </button>
          <button type="button" class="win-popover-item" :class="{ active: viewMode === 'large' }" @click="emit('view-mode', 'large')">
            <span class="win-radio-dot">{{ viewMode === 'large' ? '●' : '' }}</span>
            <span>大图标</span>
          </button>
          <button type="button" class="win-popover-item" :class="{ active: viewMode === 'medium' }" @click="emit('view-mode', 'medium')">
            <span class="win-radio-dot">{{ viewMode === 'medium' ? '●' : '' }}</span>
            <span>中图标</span>
          </button>
        </div>
      </div>

      <!-- ··· 更多 -->
      <div class="win-cmd-dropdown-wrap">
        <button type="button" class="win-cmd-icon-btn" title="更多操作" aria-label="更多操作" @click="emit('toggle-menu', 'more')">
          <svg class="win-ico" viewBox="0 0 16 16" fill="currentColor">
            <circle cx="3.5" cy="8" r="1.2" />
            <circle cx="8" cy="8" r="1.2" />
            <circle cx="12.5" cy="8" r="1.2" />
          </svg>
        </button>
        <div v-if="openTopMenu === 'more'" class="win-popover-menu win-popover-more">
          <template v-if="selectedItem?.rawPrompt && selectedItem.variables.length > 0">
            <button type="button" class="win-popover-item" @click="emit('open-variables', selectedItem.rawPrompt)">
              <span class="win-menu-ico is-amber is-sm" aria-hidden="true">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45">
                  <path d="M9.2 1.8 3.8 8.7h4.1l-1.1 5.5 5.4-6.9H8.1l1.1-5.5Z" stroke-linejoin="round" />
                </svg>
              </span>
              <span>填充变量并使用</span>
            </button>
            <div class="win-popover-sep" />
          </template>
          <template v-if="availableTags.length > 0">
            <div class="win-popover-title">按标签筛选</div>
            <div class="win-popover-tag-wrap">
              <button
                v-for="tag in availableTags.slice(0, 14)"
                :key="tag"
                type="button"
                class="win-popover-tag"
                :class="{ active: activeTagFilter === tag }"
                @click="emit('select-tag', tag)"
              >#{{ tag }}</button>
            </div>
            <div class="win-popover-sep" />
          </template>
          <div class="win-popover-title">备份与迁移</div>
          <button type="button" class="win-popover-item" @click="emit('import-prompt')">
            <span class="win-menu-ico is-prompt is-sm" aria-hidden="true">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45">
                <path d="M8 2.5v7.5m0 0 2.6-2.6M8 10 5.4 7.4M2.8 11.2v1.3a1 1 0 0 0 1 1h8.4a1 1 0 0 0 1-1v-1.3" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </span>
            <span>导入提示词 (.json)</span>
          </button>
          <button type="button" class="win-popover-item" @click="emit('export-prompt')">
            <span class="win-menu-ico is-prompt is-sm" aria-hidden="true">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45">
                <path d="M8 10V2.5m0 0 2.6 2.6M8 2.5 5.4 5.1M2.8 11.2v1.3a1 1 0 0 0 1 1h8.4a1 1 0 0 0 1-1v-1.3" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </span>
            <span>导出提示词备份</span>
          </button>
          <button type="button" class="win-popover-item" @click="emit('import-article')">
            <span class="win-menu-ico is-article is-sm" aria-hidden="true">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45">
                <path d="M8 2.5v7.5m0 0 2.6-2.6M8 10 5.4 7.4M2.8 11.2v1.3a1 1 0 0 0 1 1h8.4a1 1 0 0 0 1-1v-1.3" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </span>
            <span>导入文章 (.json)</span>
          </button>
          <button type="button" class="win-popover-item" @click="emit('export-article')">
            <span class="win-menu-ico is-article is-sm" aria-hidden="true">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45">
                <path d="M8 10V2.5m0 0 2.6 2.6M8 2.5 5.4 5.1M2.8 11.2v1.3a1 1 0 0 0 1 1h8.4a1 1 0 0 0 1-1v-1.3" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </span>
            <span>导出文章备份</span>
          </button>
        </div>
      </div>
    </div>

    <!-- 命令栏右侧：标签筛选胶囊 + Win11 预览窗格开关 -->
    <div class="win-cmd-right">
      <span v-if="activeTagFilter" class="win-filter-chip">
        <span>#{{ activeTagFilter }}</span>
        <button type="button" class="win-filter-chip-x" title="清除标签筛选" aria-label="清除标签筛选" @click="emit('clear-tag')">
          <AppIcon name="close" :size="10" />
        </button>
      </span>
      <button
        type="button"
        class="win-cmd-btn win-preview-toggle"
        :class="{ active: previewPaneOpen }"
        :aria-pressed="previewPaneOpen"
        title="显示或隐藏右侧预览窗格"
        @click="emit('toggle-preview')"
      >
        <svg class="win-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35">
          <rect x="2" y="2.5" width="12" height="11" rx="1.5" />
          <path d="M9.5 2.5v11" />
        </svg>
        <span>预览</span>
      </button>
    </div>
  </header>
</template>
