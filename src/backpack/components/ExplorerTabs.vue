<script setup lang="ts">
import { AppIcon } from "../../sdk/ui";
import type { ExplorerTab } from "../types";

defineProps<{
  tabs: ExplorerTab[];
  activeTabId: string;
  getLocationLabel: (tab: ExplorerTab) => string;
}>();

const emit = defineEmits<{
  (e: "select", id: string): void;
  (e: "close", id: string): void;
  (e: "add"): void;
}>();
</script>

<template>
  <div class="win-tab-strip" role="tablist" aria-label="资料库标签页">
    <div
      v-for="tab in tabs"
      :key="tab.id"
      class="win-tab no-drag"
      :class="{ active: tab.id === activeTabId }"
      role="tab"
      :aria-selected="tab.id === activeTabId"
      @click="emit('select', tab.id)"
      @auxclick.middle.prevent="emit('close', tab.id)"
    >
      <span class="win-tab-icon" aria-hidden="true">
        <svg v-if="tab.section === 'prompts'" viewBox="0 0 18 18" fill="none">
          <path d="M2.5 5A1.5 1.5 0 0 1 4 3.5h3.1l1.55 1.55H14A1.5 1.5 0 0 1 15.5 6.55v6.95A1.5 1.5 0 0 1 14 15H4a1.5 1.5 0 0 1-1.5-1.5V5Z" fill="#38bdf8" fill-opacity="0.22" stroke="#0284c7" stroke-width="1.25" />
          <path d="M6.2 9.2h5.6M6.2 11.7h3.6" stroke="#0284c7" stroke-width="1.2" stroke-linecap="round" />
        </svg>
        <svg v-else-if="tab.section === 'articles'" viewBox="0 0 18 18" fill="none">
          <path d="M2.5 5A1.5 1.5 0 0 1 4 3.5h3.1l1.55 1.55H14A1.5 1.5 0 0 1 15.5 6.55v6.95A1.5 1.5 0 0 1 14 15H4a1.5 1.5 0 0 1-1.5-1.5V5Z" fill="#34d399" fill-opacity="0.22" stroke="#059669" stroke-width="1.25" />
          <path d="M6.2 9.2h5.6M6.2 11.7h4.2" stroke="#059669" stroke-width="1.2" stroke-linecap="round" />
        </svg>
        <svg v-else-if="tab.section === 'stickers'" viewBox="0 0 18 18" fill="none">
          <path d="M2.5 5A1.5 1.5 0 0 1 4 3.5h3.1l1.55 1.55H14A1.5 1.5 0 0 1 15.5 6.55v6.95A1.5 1.5 0 0 1 14 15H4a1.5 1.5 0 0 1-1.5-1.5V5Z" fill="#818cf8" fill-opacity="0.24" stroke="#6366f1" stroke-width="1.25" />
          <circle cx="7" cy="9.3" r="1.1" fill="#6366f1" />
          <path d="m5.5 12.8 2.4-2.2 1.8 1.6 1.6-1.5 1.7 2.1" stroke="#6366f1" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <svg v-else viewBox="0 0 18 18" fill="none">
          <path d="M2.5 5A1.5 1.5 0 0 1 4 3.5h3.2l1.6 1.6H14A1.5 1.5 0 0 1 15.5 6.6v6.9A1.5 1.5 0 0 1 14 15H4a1.5 1.5 0 0 1-1.5-1.5V5Z" fill="#facc15" stroke="#ca8a04" stroke-width="1.15" />
        </svg>
      </span>
      <span class="win-tab-title">{{ getLocationLabel(tab) }}</span>
      <button
        v-if="tabs.length > 1"
        type="button"
        class="win-tab-close"
        title="关闭标签页"
        aria-label="关闭标签页"
        @click.stop="emit('close', tab.id)"
      >
        <AppIcon name="close" :size="11" />
      </button>
    </div>
    <button
      type="button"
      class="win-tab-add"
      title="新建标签页"
      aria-label="新建标签页"
      @click="emit('add')"
    >
      <AppIcon name="plus" :size="13" />
    </button>
  </div>
</template>
