<script setup lang="ts">
import { formatExplorerDateTime } from "../backpack-helpers";
import type { UnifiedExplorerItem, UnifiedFolderRow } from "../types";

defineProps<{
  selectedItem: UnifiedExplorerItem | null;
  selectedCount: number;
  selectedFolder: UnifiedFolderRow | null;
}>();

const emit = defineEmits<{
  (e: "open-item", item: UnifiedExplorerItem): void;
  (e: "copy-item", item: UnifiedExplorerItem): void;
  (e: "open-folder", folder: UnifiedFolderRow): void;
}>();
</script>

<template>
  <aside class="win-preview-pane" aria-label="文件预览窗格" @click.stop>
    <template v-if="selectedItem">
      <div class="win-preview-head" :class="selectedItem.kind === 'prompt' ? 'is-prompt' : 'is-article'">
        <span class="win-file-badge" :class="selectedItem.kind === 'prompt' ? 'is-prompt' : 'is-article'">
          {{ selectedItem.kind === 'prompt' ? '提示词' : '文章' }}
        </span>
        <h3 class="win-preview-title">{{ selectedItem.title }}</h3>
        <div class="win-preview-meta">
          <span>{{ formatExplorerDateTime(selectedItem.updatedAt) }}</span>
          <span>·</span>
          <span>{{ selectedItem.sizeText }}</span>
        </div>
        <div v-if="selectedItem.tags.length" class="win-preview-tags">
          <span v-for="tag in selectedItem.tags" :key="tag" class="win-preview-tag">#{{ tag }}</span>
        </div>
      </div>
      <div class="win-preview-body">
        <p v-if="selectedItem.description" class="win-preview-desc">{{ selectedItem.description }}</p>
        <pre class="win-preview-content">{{ selectedItem.content || '暂无正文内容' }}</pre>
      </div>
      <div class="win-preview-actions">
        <button type="button" class="win-preview-btn primary" @click="emit('open-item', selectedItem)">
          在记事本中打开
        </button>
        <button type="button" class="win-preview-btn" @click="emit('copy-item', selectedItem)">
          复制内容
        </button>
      </div>
    </template>
    <template v-else-if="selectedCount > 1">
      <div class="win-preview-empty">
        <span class="win-preview-placeholder-ico" aria-hidden="true">
          <svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.5">
            <rect x="6" y="7" width="24" height="18" rx="3" />
            <path d="M10 29h16M11 13h14M11 18h10" stroke-linecap="round" />
          </svg>
        </span>
        <strong>已选择 {{ selectedCount }} 个项目</strong>
        <p>可批量移动、拖拽或删除所选项目</p>
      </div>
    </template>
    <template v-else-if="selectedFolder">
      <div class="win-preview-empty">
        <svg class="win-preview-folder-ico" viewBox="0 0 48 48" fill="none">
          <path d="M5 14a4 4 0 0 1 4-4h9.2l4 4H39a4 4 0 0 1 4 4v17a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V14Z" fill="#eab308" />
          <path d="M5 19a3 3 0 0 1 3-3h32a3 3 0 0 1 3 3v16a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V19Z" fill="#fde047" stroke="#ca8a04" stroke-width="1.6" />
        </svg>
        <strong>{{ selectedFolder.name }}</strong>
        <p>{{ selectedFolder.count }} 个项目</p>
        <button type="button" class="win-preview-btn primary" @click="emit('open-folder', selectedFolder)">打开文件夹</button>
      </div>
    </template>
    <template v-else>
      <div class="win-preview-empty">
        <span class="win-preview-placeholder-ico" aria-hidden="true">
          <svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.5">
            <rect x="4" y="6" width="28" height="24" rx="4" />
            <path d="M19 6v24M23 13h5M23 18h4M23 23h5" stroke-linecap="round" />
          </svg>
        </span>
        <p>选择要预览的提示词或文章</p>
      </div>
    </template>
  </aside>
</template>
