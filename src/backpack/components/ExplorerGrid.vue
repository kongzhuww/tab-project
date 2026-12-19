<script setup lang="ts">
import { ref } from "vue";
import { onImeEnter } from "../../core/ime-keyboard";
import { EmptyState } from "../../sdk/ui";
import { InlineTitleInput } from "../../sdk/interactions";
import { VirtualGrid, type VirtualGridHandle } from "../../sdk/virtual";
import { formatExplorerDateTime } from "../backpack-helpers";
import { getUnifiedItemExcerpt } from "../services/explorer-adapter";
import type {
  ExplorerViewMode,
  UnifiedExplorerItem,
  UnifiedFolderRow
} from "../types";

defineProps<{
  viewMode: Exclude<ExplorerViewMode, "details">;
  folders: UnifiedFolderRow[];
  items: UnifiedExplorerItem[];
  showInlineCreate: boolean;
  inlineFolderName: string;
  selectedFolderKey: string | null;
  dragOverTargetKey: string | null;
  renamingFolderKey: string | null;
  renamingFolderDraft: string;
  renamingItemKey: string | null;
  renamingDraft: string;
  isItemSelected: (key: string) => boolean;
  isItemCopied: (item: UnifiedExplorerItem) => boolean;
  scrollContainer: HTMLElement | null;
  pinnedDragKeys: string[];
  scrollKey: string;
  hasFilter: boolean;
  canCreateFolderHere: boolean;
}>();

const emit = defineEmits<{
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
  (e: "create-folder"): void;
  (e: "create-prompt"): void;
  (e: "create-article"): void;
}>();

const virtualGridRef = ref<VirtualGridHandle | null>(null);
const inlineCreateInputRef = ref<HTMLInputElement | null>(null);

defineExpose({
  virtualGridRef,
  inlineCreateInputRef
});
</script>

<template>
  <div class="win-icon-view" :class="`is-${viewMode}-icons`">
    <div v-if="showInlineCreate" class="win-grid-create-bar" @click.stop>
      <svg class="win-row-folder-svg" viewBox="0 0 24 24" fill="none">
        <path d="M3 7.2A2.2 2.2 0 0 1 5.2 5h4l1.8 1.9h7.8A2.2 2.2 0 0 1 21 9.1v8.7a2.2 2.2 0 0 1-2.2 2.2H5.2A2.2 2.2 0 0 1 3 17.8V7.2Z" fill="#eab308" />
        <path d="M3 9.7A1.5 1.5 0 0 1 4.5 8.2h15a1.5 1.5 0 0 1 1.5 1.5v8.1a2.2 2.2 0 0 1-2.2 2.2H5.2A2.2 2.2 0 0 1 3 17.8V9.7Z" fill="#facc15" stroke="#ca8a04" stroke-width="0.9" />
      </svg>
      <input
        ref="inlineCreateInputRef"
        :value="inlineFolderName"
        type="text"
        class="win-inline-input"
        placeholder="输入新建文件夹名称，按 Enter 确认"
        maxlength="32"
        @input="emit('update:inlineFolderName', ($event.target as HTMLInputElement).value)"
        @keydown="onImeEnter($event, () => emit('submit-inline-create'))"
        @keydown.esc.prevent="emit('cancel-inline-create')"
        @keydown.stop
      />
      <button type="button" class="win-inline-btn primary" :disabled="!inlineFolderName.trim()" @click="emit('submit-inline-create')">创建</button>
      <button type="button" class="win-inline-btn" @click="emit('cancel-inline-create')">取消</button>
    </div>

    <div class="win-icon-grid">
      <!-- 文件夹磁贴 -->
      <div
        v-for="folder in folders"
        :key="`g:${folder.key}`"
        :data-folder-key="folder.key"
        class="win-icon-tile explorer-folder-tile"
        :class="[
          folder.accent ? `is-accent-${folder.accent}` : 'is-folder-tile',
          {
            selected: selectedFolderKey === folder.key,
            'is-drop-target': dragOverTargetKey === folder.key
          }
        ]"
        @click.stop="emit('select-folder', folder)"
        @dblclick.stop="renamingFolderKey !== folder.key && emit('open-folder', folder)"
        @contextmenu.prevent.stop="folder.kind !== 'section' && (emit('select-folder', folder), emit('open-folder-menu', folder.kind === 'prompt-folder' ? 'prompt' : 'article', { id: folder.id, name: folder.name, isProtected: folder.isProtected }, $event))"
        @dragover.prevent="folder.kind !== 'section' && emit('folder-drag-over', folder.key, folder.kind === 'prompt-folder' ? 'prompt' : 'article', $event)"
        @dragleave="emit('folder-drag-leave', folder.key)"
        @drop.prevent="folder.kind !== 'section' && emit('drop-to-folder', folder.kind === 'prompt-folder' ? 'prompt' : 'article', folder.id)"
      >
        <div class="win-tile-head">
          <svg class="win-tile-folder-svg" viewBox="0 0 24 24" fill="none">
            <path d="M3 7.2A2.2 2.2 0 0 1 5.2 5h4l1.8 1.9h7.8A2.2 2.2 0 0 1 21 9.1v8.7a2.2 2.2 0 0 1-2.2 2.2H5.2A2.2 2.2 0 0 1 3 17.8V7.2Z" fill="#eab308" />
            <path d="M3 9.7A1.5 1.5 0 0 1 4.5 8.2h15a1.5 1.5 0 0 1 1.5 1.5v8.1a2.2 2.2 0 0 1-2.2 2.2H5.2A2.2 2.2 0 0 1 3 17.8V9.7Z" fill="#facc15" stroke="#ca8a04" stroke-width="0.9" />
          </svg>
          <span class="win-count-pill">{{ folder.count }} 项</span>
        </div>
        <InlineTitleInput
          v-if="renamingFolderKey === folder.key"
          :model-value="renamingFolderDraft"
          class="win-inline-input win-tile-input"
          maxlength="32"
          @update:model-value="emit('update:renamingFolderDraft', $event)"
          @click.stop
          @dblclick.stop
          @keydown.stop
          @commit="emit('commit-folder-rename', folder)"
          @cancel="emit('cancel-folder-rename')"
        />
        <div v-else class="win-tile-title" :title="folder.name">{{ folder.name }}</div>
        <div class="win-tile-meta">{{ folder.kind === 'section' ? '资料库文件夹' : '文件夹' }}</div>
      </div>
    </div>

    <!-- 提示词 / 文章磁贴（虚拟网格） -->
    <VirtualGrid
      v-if="items.length > 0"
      ref="virtualGridRef"
      :items="items"
      :item-key="(item) => item.key"
      :min-column-width="viewMode === 'large' ? 218 : 164"
      :item-height="viewMode === 'large' ? 148 : 112"
      :gap="12"
      :overscan-rows="2"
      :scroll-container="scrollContainer"
      :pinned-keys="pinnedDragKeys"
      :scroll-key="scrollKey"
    >
      <template #default="{ item }">
        <div
          class="win-icon-tile explorer-doc-tile"
          :class="[
            item.kind === 'prompt' ? 'is-prompt-tile' : 'is-article-tile',
            { selected: isItemSelected(item.key) }
          ]"
          draggable="true"
          @click.stop="emit('select-item', item, $event)"
          @dblclick.stop="renamingItemKey !== item.key && emit('open-item', item)"
          @contextmenu.prevent.stop="emit('open-item-menu', item, $event)"
          @dragstart="emit('item-drag-start', item, $event)"
          @dragend="emit('item-drag-end')"
        >
          <div class="win-tile-head">
            <span class="win-file-badge" :class="item.kind === 'prompt' ? 'is-prompt' : 'is-article'">
              {{ item.kind === 'prompt' ? 'Prompt' : '文章' }}
            </span>
            <span v-if="isItemCopied(item)" class="win-copied-pill">已复制</span>
          </div>
          <InlineTitleInput
            v-if="renamingItemKey === item.key"
            :model-value="renamingDraft"
            class="win-inline-input win-tile-input"
            maxlength="128"
            select-stem
            @update:model-value="emit('update:renamingDraft', $event)"
            @click.stop
            @dblclick.stop
            @keydown.stop
            @commit="emit('commit-item-rename', item)"
            @cancel="emit('cancel-item-rename')"
          />
          <div v-else class="win-tile-title" :title="item.title">{{ item.title }}</div>
          <p v-if="viewMode === 'large'" class="win-tile-excerpt">{{ getUnifiedItemExcerpt(item) }}</p>
          <div class="win-tile-meta">
            <span>{{ item.sizeText }}</span>
            <span>{{ formatExplorerDateTime(item.updatedAt) }}</span>
          </div>
        </div>
      </template>
    </VirtualGrid>

    <EmptyState
      v-if="folders.length === 0 && items.length === 0 && !showInlineCreate"
      class="win-empty-state"
      icon-name="folder"
      :title="hasFilter ? '没有匹配的资料' : '此文件夹为空'"
      :description="hasFilter ? '请尝试更换关键词' : '右键空白处或点击下方快捷按钮开始整理资料库'"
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
