<script setup lang="ts">
import { ref } from "vue";
import { onImeEnter } from "../../core/ime-keyboard";
import { EmptyState } from "../../sdk/ui";
import { InlineTitleInput } from "../../sdk/interactions";
import { VirtualList, type VirtualListHandle } from "../../sdk/virtual";
import { formatExplorerDateTime } from "../backpack-helpers";
import type {
  ExplorerSortDir,
  ExplorerSortKey,
  PromptItem,
  UnifiedExplorerItem,
  UnifiedFolderRow
} from "../types";

defineProps<{
  folders: UnifiedFolderRow[];
  items: UnifiedExplorerItem[];
  sortKey: ExplorerSortKey;
  sortDir: ExplorerSortDir;
  showInlineCreate: boolean;
  inlineFolderName: string;
  selectedFolderKey: string | null;
  dragOverTargetKey: string | null;
  renamingFolderKey: string | null;
  renamingFolderDraft: string;
  renamingItemKey: string | null;
  renamingDraft: string;
  isItemSelected: (key: string) => boolean;
  isOpenInNotepad: (item: UnifiedExplorerItem) => boolean;
  isItemCopied: (item: UnifiedExplorerItem) => boolean;
  scrollContainer: HTMLElement | null;
  pinnedDragKeys: string[];
  scrollKey: string;
  hasFilter: boolean;
  canCreateFolderHere: boolean;
}>();

const emit = defineEmits<{
  (e: "sort-column", key: ExplorerSortKey): void;
  (e: "update:inlineFolderName", val: string): void;
  (e: "submit-inline-create"): void;
  (e: "cancel-inline-create"): void;
  (e: "select-folder", folder: UnifiedFolderRow): void;
  (e: "open-folder", folder: UnifiedFolderRow): void;
  (
    e: "open-folder-menu",
    kind: "prompt" | "article",
    folder: { id: string; name: string; isProtected: boolean },
    event: MouseEvent
  ): void;
  (e: "folder-drag-over", targetKey: string, kind: "prompt" | "article", event: DragEvent): void;
  (e: "folder-drag-leave", targetKey: string): void;
  (e: "drop-to-folder", kind: "prompt" | "article", folderId: string): void;
  (e: "update:renamingFolderDraft", val: string): void;
  (e: "commit-folder-rename", folder: UnifiedFolderRow): void;
  (e: "cancel-folder-rename"): void;
  (e: "select-item", item: UnifiedExplorerItem, event: MouseEvent): void;
  (e: "open-item", item: UnifiedExplorerItem): void;
  (e: "open-item-menu", item: UnifiedExplorerItem, event: MouseEvent): void;
  (e: "item-drag-start", item: UnifiedExplorerItem, event: DragEvent): void;
  (e: "item-drag-end"): void;
  (e: "update:renamingDraft", val: string): void;
  (e: "commit-item-rename", item: UnifiedExplorerItem): void;
  (e: "cancel-item-rename"): void;
  (e: "open-variables", prompt: PromptItem): void;
  (e: "select-prompt-tag", tag: string): void;
  (e: "select-article-tag", tag: string): void;
  (e: "create-folder"): void;
  (e: "create-prompt"): void;
  (e: "create-article"): void;
}>();

const virtualListRef = ref<VirtualListHandle | null>(null);
const inlineCreateInputRef = ref<HTMLInputElement | null>(null);

defineExpose({
  virtualListRef,
  inlineCreateInputRef
});
</script>

<template>
  <div class="win-details-view">
    <div class="win-details-head" role="row">
      <button type="button" class="win-col-head win-col-name" @click.stop="emit('sort-column', 'name')">
        <span>名称</span>
        <svg v-if="sortKey === 'name'" class="win-sort-arrow" :class="{ desc: sortDir === 'desc' }" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6">
          <path d="M3 7.5 6 4.5l3 3" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      <button type="button" class="win-col-head win-col-date" @click.stop="emit('sort-column', 'date')">
        <span>修改日期</span>
        <svg v-if="sortKey === 'date'" class="win-sort-arrow" :class="{ desc: sortDir === 'desc' }" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6">
          <path d="M3 7.5 6 4.5l3 3" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      <button type="button" class="win-col-head win-col-type" @click.stop="emit('sort-column', 'type')">
        <span>类型</span>
        <svg v-if="sortKey === 'type'" class="win-sort-arrow" :class="{ desc: sortDir === 'desc' }" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6">
          <path d="M3 7.5 6 4.5l3 3" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      <button type="button" class="win-col-head win-col-size" @click.stop="emit('sort-column', 'size')">
        <span>大小</span>
        <svg v-if="sortKey === 'size'" class="win-sort-arrow" :class="{ desc: sortDir === 'desc' }" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6">
          <path d="M3 7.5 6 4.5l3 3" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
    </div>

    <!-- 行内新建文件夹 -->
    <div v-if="showInlineCreate" class="win-details-row win-new-folder-row" @click.stop>
      <div class="win-cell-name">
        <svg class="win-row-folder-svg" viewBox="0 0 24 24" fill="none">
          <path d="M3 7.2A2.2 2.2 0 0 1 5.2 5h4l1.8 1.9h7.8A2.2 2.2 0 0 1 21 9.1v8.7a2.2 2.2 0 0 1-2.2 2.2H5.2A2.2 2.2 0 0 1 3 17.8V7.2Z" fill="#f59e0b" />
          <path d="M3 9.6A1.6 1.6 0 0 1 4.6 8h14.8A1.6 1.6 0 0 1 21 9.6v8.2a2.2 2.2 0 0 1-2.2 2.2H5.2A2.2 2.2 0 0 1 3 17.8V9.6Z" fill="#facc15" stroke="#ca8a04" stroke-width="1" />
        </svg>
        <input
          ref="inlineCreateInputRef"
          :value="inlineFolderName"
          type="text"
          class="win-inline-input"
          placeholder="新建文件夹名称，按 Enter 确认"
          maxlength="32"
          @input="emit('update:inlineFolderName', ($event.target as HTMLInputElement).value)"
          @keydown="onImeEnter($event, () => emit('submit-inline-create'))"
          @keydown.esc.prevent="emit('cancel-inline-create')"
          @keydown.stop
        />
        <button type="button" class="win-inline-btn primary" :disabled="!inlineFolderName.trim()" @click="emit('submit-inline-create')">创建</button>
        <button type="button" class="win-inline-btn" @click="emit('cancel-inline-create')">取消</button>
      </div>
      <div class="win-cell-date">—</div>
      <div class="win-cell-type">文件夹</div>
      <div class="win-cell-size">—</div>
    </div>

    <!-- 文件夹行 -->
    <div
      v-for="folder in folders"
      :key="folder.key"
      :data-folder-key="folder.key"
      class="win-details-row explorer-folder-row"
      :class="{
        selected: selectedFolderKey === folder.key,
        'is-drop-target': dragOverTargetKey === folder.key
      }"
      role="row"
      @click.stop="emit('select-folder', folder)"
      @dblclick.stop="renamingFolderKey !== folder.key && emit('open-folder', folder)"
      @contextmenu.prevent.stop="folder.kind !== 'section' && (emit('select-folder', folder), emit('open-folder-menu', folder.kind === 'prompt-folder' ? 'prompt' : 'article', { id: folder.id, name: folder.name, isProtected: folder.isProtected }, $event))"
      @dragover.prevent="folder.kind !== 'section' && emit('folder-drag-over', folder.key, folder.kind === 'prompt-folder' ? 'prompt' : 'article', $event)"
      @dragleave="emit('folder-drag-leave', folder.key)"
      @drop.prevent="folder.kind !== 'section' && emit('drop-to-folder', folder.kind === 'prompt-folder' ? 'prompt' : 'article', folder.id)"
    >
      <div class="win-cell-name">
        <svg v-if="folder.accent === 'prompts'" class="win-row-folder-svg" viewBox="0 0 24 24" fill="none">
          <path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-7.2L6.6 19.6a.5.5 0 0 1-.8-.4v-2.7H6a2 2 0 0 1-2-2V6Z" stroke="#0284c7" stroke-width="1.5" fill="rgba(56, 189, 248, 0.2)" />
          <path d="M8 9.2h8M8 12.4h5.2" stroke="#0284c7" stroke-width="1.4" stroke-linecap="round" />
        </svg>
        <svg v-else-if="folder.accent === 'articles'" class="win-row-folder-svg" viewBox="0 0 24 24" fill="none">
          <path d="M6 4h8l4 4v12a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 20V5.5A1.5 1.5 0 0 1 6 4Z" stroke="#059669" stroke-width="1.5" fill="rgba(52, 211, 153, 0.2)" />
          <path d="M8 12h8M8 15.5h5.5" stroke="#059669" stroke-width="1.4" stroke-linecap="round" />
        </svg>
        <svg v-else-if="folder.accent === 'stickers'" class="win-row-folder-svg" viewBox="0 0 24 24" fill="none">
          <rect x="3.5" y="4.5" width="17" height="15" rx="2.2" stroke="#6366f1" stroke-width="1.5" fill="rgba(129, 140, 248, 0.2)" />
          <circle cx="8.8" cy="9.5" r="1.4" fill="#6366f1" />
          <path d="m5.5 17 4.2-4.2 3 2.8 2.4-2.4 3.4 3.8" stroke="#6366f1" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <svg v-else-if="folder.accent === 'books'" class="win-row-folder-svg" viewBox="0 0 24 24" fill="none">
          <path d="M5 4.5h12a2 2 0 0 1 2 2v13H6.5A1.5 1.5 0 0 1 5 18V4.5Z" stroke="#d97706" stroke-width="1.5" fill="rgba(251, 191, 36, 0.24)" />
          <path d="M8.5 4.5v15" stroke="#d97706" stroke-width="1.3" />
        </svg>
        <svg v-else class="win-row-folder-svg" viewBox="0 0 24 24" fill="none">
          <path d="M3 7.2A2.2 2.2 0 0 1 5.2 5h4l1.8 1.9h7.8A2.2 2.2 0 0 1 21 9.1v8.7a2.2 2.2 0 0 1-2.2 2.2H5.2A2.2 2.2 0 0 1 3 17.8V7.2Z" fill="#eab308" />
          <path d="M3 9.7A1.5 1.5 0 0 1 4.5 8.2h15a1.5 1.5 0 0 1 1.5 1.5v8.1a2.2 2.2 0 0 1-2.2 2.2H5.2A2.2 2.2 0 0 1 3 17.8V9.7Z" fill="#facc15" stroke="#ca8a04" stroke-width="0.9" />
        </svg>

        <InlineTitleInput
          v-if="renamingFolderKey === folder.key"
          :model-value="renamingFolderDraft"
          class="win-inline-input"
          maxlength="32"
          @update:model-value="emit('update:renamingFolderDraft', $event)"
          @click.stop
          @dblclick.stop
          @keydown.stop
          @commit="emit('commit-folder-rename', folder)"
          @cancel="emit('cancel-folder-rename')"
        />
        <span v-else class="win-name-text" :title="folder.name">{{ folder.name }}</span>
      </div>
      <div class="win-cell-date">—</div>
      <div class="win-cell-type">{{ folder.kind === 'section' ? '资料库文件夹' : '文件夹' }}</div>
      <div class="win-cell-size">
        <span class="win-count-pill">{{ folder.count }} 项</span>
      </div>
    </div>

    <!-- 统一提示词 & 文章条目行（虚拟列表） -->
    <VirtualList
      v-if="items.length > 0"
      ref="virtualListRef"
      :items="items"
      :item-key="(item) => item.key"
      :fixed-height="38"
      :overscan="8"
      :scroll-container="scrollContainer"
      :pinned-keys="pinnedDragKeys"
      :scroll-key="scrollKey"
    >
      <template #default="{ item }">
        <div
          class="win-details-row explorer-file-row"
          :class="{
            selected: isItemSelected(item.key),
            'is-active-drawer': isOpenInNotepad(item)
          }"
          role="row"
          draggable="true"
          @click.stop="emit('select-item', item, $event)"
          @dblclick.stop="renamingItemKey !== item.key && emit('open-item', item)"
          @contextmenu.prevent.stop="emit('open-item-menu', item, $event)"
          @dragstart="emit('item-drag-start', item, $event)"
          @dragend="emit('item-drag-end')"
        >
          <div class="win-cell-name">
            <span class="win-file-badge" :class="item.kind === 'prompt' ? 'is-prompt' : (item.kind === 'book' ? 'is-book' : 'is-article')" aria-hidden="true">
              <svg v-if="item.kind === 'prompt'" viewBox="0 0 16 16" fill="none">
                <path d="M2.5 4.2A1.7 1.7 0 0 1 4.2 2.5h7.6a1.7 1.7 0 0 1 1.7 1.7v5.4a1.7 1.7 0 0 1-1.7 1.7H7.2l-2.8 2a.35.35 0 0 1-.55-.28V11.3h-.65a1.7 1.7 0 0 1-1.7-1.7V4.2Z" stroke="currentColor" stroke-width="1.35" />
              </svg>
              <svg v-else-if="item.kind === 'book'" viewBox="0 0 16 16" fill="none">
                <path d="M3.5 2.5h8.2A1.3 1.3 0 0 1 13 3.8v9.7H4.8A1.3 1.3 0 0 1 3.5 12.2V2.5Z" stroke="currentColor" stroke-width="1.35" />
                <path d="M5.8 2.5v11" stroke="currentColor" stroke-width="1.2" />
              </svg>
              <svg v-else viewBox="0 0 16 16" fill="none">
                <path d="M4 2.5h5.2L12.5 5.8v7.7a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-10a1 1 0 0 1 1-1Z" stroke="currentColor" stroke-width="1.35" />
                <path d="M5.5 8.5h5M5.5 11h3.5" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" />
              </svg>
            </span>

            <InlineTitleInput
              v-if="renamingItemKey === item.key"
              :model-value="renamingDraft"
              class="win-inline-input"
              maxlength="128"
              select-stem
              @update:model-value="emit('update:renamingDraft', $event)"
              @click.stop
              @dblclick.stop
              @keydown.stop
              @commit="emit('commit-item-rename', item)"
              @cancel="emit('cancel-item-rename')"
            />
            <template v-else>
              <span class="win-name-text" :title="item.title">{{ item.title }}</span>
              <button
                v-if="item.variables.length > 0 && item.rawPrompt"
                type="button"
                class="win-row-var-pill"
                :title="`包含变量: ${item.variables.join(', ')}，点击填充并使用`"
                @click.stop="emit('open-variables', item.rawPrompt)"
              >&#123;&#123;{{ item.variables.length }}&#125;&#125;</button>
              <button
                v-for="tag in item.tags.slice(0, 2)"
                :key="tag"
                type="button"
                class="win-row-tag-pill"
                @click.stop="item.kind === 'prompt' ? emit('select-prompt-tag', tag) : emit('select-article-tag', tag)"
              >#{{ tag }}</button>
              <span v-if="isItemCopied(item)" class="win-copied-pill">已复制</span>
            </template>
          </div>
          <div class="win-cell-date">{{ formatExplorerDateTime(item.updatedAt) }}</div>
          <div class="win-cell-type" :title="item.typeLabel">{{ item.typeLabel }}</div>
          <div class="win-cell-size">{{ item.sizeText }}</div>
        </div>
      </template>
    </VirtualList>

    <!-- 空状态 -->
    <EmptyState
      v-if="folders.length === 0 && items.length === 0 && !showInlineCreate"
      class="win-empty-state"
      icon-name="folder"
      :title="hasFilter ? '没有匹配的资料' : '此文件夹为空'"
      :description="hasFilter ? '试试更换搜索关键词或清除标签筛选' : '右键空白处或点击下方快捷按钮开始整理资料'"
    >
      <template v-if="!hasFilter" #actions>
        <div class="win-empty-actions" @click.stop>
          <button v-if="canCreateFolderHere" type="button" class="win-empty-cta is-folder" @click="emit('create-folder')">
            新建文件夹
          </button>
          <button type="button" class="win-empty-cta is-prompt" @click="emit('create-prompt')">
            新建提示词
          </button>
          <button type="button" class="win-empty-cta is-article" @click="emit('create-article')">
            保存新文章
          </button>
        </div>
      </template>
    </EmptyState>
  </div>
</template>
