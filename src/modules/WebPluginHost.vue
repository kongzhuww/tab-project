<script setup lang="ts">
import { computed } from "vue";
import WebPluginFrame from "./WebPluginFrame.vue";
import { webPluginController, webPluginState } from "./web-plugin-store";

const activePlugins = computed(() =>
  webPluginState.plugins.filter(
    (item) => item.enabled && Boolean(webPluginState.mountedMap[item.manifest.id])
  )
);
</script>

<template>
  <WebPluginFrame
    v-for="item in activePlugins"
    :key="item.manifest.id"
    :manifest="item.manifest"
    :visible="Boolean(webPluginState.openMap[item.manifest.id])"
    @close="webPluginController.close(item.manifest.id)"
    @minimize="webPluginController.minimize(item.manifest.id)"
    @activate="webPluginState.openMap[item.manifest.id] = true"
  />
</template>
