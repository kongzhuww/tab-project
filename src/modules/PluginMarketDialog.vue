<script setup lang="ts">
import { computed } from "vue";
import { AppModalShell, SegmentedTabs, type SegmentedTabOption } from "../sdk/ui";
import { pluginMarketController, type StoreItemKind } from "./market-store";
import PluginMarketPanel from "./PluginMarketPanel.vue";
import { t } from "../i18n";

const state = pluginMarketController.state;
const topbarHeight = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--topbar-height")) || 48;
const width = Math.min(920, Math.max(1, window.innerWidth - 40));
const height = Math.min(680, Math.max(260, window.innerHeight - topbarHeight - 110));
const defaultLeft = Math.max(20, window.innerWidth - width - 20);
const kindTabOptions = computed<SegmentedTabOption[]>(() => [
  { value: "plugin", label: t("market.tab.plugins") },
  { value: "module", label: t("market.tab.modules") },
  { value: "widget", label: t("market.tab.widgets") },
]);
</script>

<template>
  <AppModalShell
    :open="state.isOpen"
    window-id="market"
    :aria-label="t('market.dialogLabel')"
    :aria-busy="state.isSaving"
    :default-width="width"
    :default-height="height"
    :default-left="defaultLeft"
    :default-top="topbarHeight + 12"
    :teleport="false"
    :radius="14"
    :no-body-padding="true"
    shell-class="plugin-market-window"
    header-class="pm-header"
    close-title="关闭 (Esc)"
    @close="pluginMarketController.close()"
  >
    <template #header-left>
      <div class="pm-header-left">
        <SegmentedTabs
          :model-value="state.kindFilter"
          :options="kindTabOptions"
          size="sm"
          aria-label="市场分类"
          @update:model-value="pluginMarketController.setKindFilter($event as StoreItemKind)"
        />
      </div>
    </template>

    <PluginMarketPanel />
  </AppModalShell>
</template>
