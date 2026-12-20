<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import AppIcon from "../components/AppIcon.vue";
import { AppWindowFrame } from "../sdk/ui";
import { normalizeFocusColor } from "../theme/focus-color";
import { normalizeSystemTheme } from "../theme/system-theme";
import {
  createExtensionWebPluginKv,
  createWebPluginBridge,
  type WebPluginManifest,
  type WebPluginThemeName,
} from "./web-plugin-bridge";

const props = defineProps<{
  manifest: WebPluginManifest;
  visible: boolean;
}>();

const emit = defineEmits<{
  close: [];
  minimize: [];
  activate: [];
}>();

const iframeRef = ref<HTMLIFrameElement | null>(null);
const loaded = ref(false);

function readCurrentThemeSnapshot(): { theme: WebPluginThemeName; focusColor: string } {
  if (typeof document === "undefined") {
    return { theme: "light", focusColor: "#0ea5e9" };
  }
  const root = document.documentElement;
  const theme = normalizeSystemTheme(root.getAttribute("data-theme"));
  const inlineFocus = root.style.getPropertyValue("--window-focus-color").trim();
  const focusColor = normalizeFocusColor(inlineFocus || "#0ea5e9");
  return { theme, focusColor };
}

const kv = computed(() => createExtensionWebPluginKv(props.manifest.id));
let bridge = createWebPluginBridge({
  expectedOrigin: props.manifest.origin,
  getSourceWindow: () => iframeRef.value?.contentWindow,
  kv: kv.value,
  getThemeSnapshot: readCurrentThemeSnapshot,
});

watch(
  () => props.manifest.id + "|" + props.manifest.origin,
  () => {
    loaded.value = false;
    bridge = createWebPluginBridge({
      expectedOrigin: props.manifest.origin,
      getSourceWindow: () => iframeRef.value?.contentWindow,
      kv: kv.value,
      getThemeSnapshot: readCurrentThemeSnapshot,
    });
  }
);

function onWindowMessage(event: MessageEvent) {
  void bridge.handleMessage(event);
}

function onIframeLoad() {
  loaded.value = true;
  bridge.pushTheme();
}

let themeObserver: MutationObserver | null = null;

onMounted(() => {
  window.addEventListener("message", onWindowMessage);
  if (typeof MutationObserver !== "undefined" && typeof document !== "undefined") {
    themeObserver = new MutationObserver(() => {
      if (loaded.value) bridge.pushTheme();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "style"],
    });
  }
});

onUnmounted(() => {
  window.removeEventListener("message", onWindowMessage);
  themeObserver?.disconnect();
  themeObserver = null;
});
</script>

<template>
  <AppWindowFrame
    :window-id="`web-plugin-${manifest.id}`"
    :title="manifest.name"
    :visible="visible"
    :default-width="manifest.defaultWidth"
    :default-height="manifest.defaultHeight"
    :min-width="360"
    :min-height="280"
    custom-class="lw-web-plugin-window"
    @close="emit('close')"
    @minimize="emit('minimize')"
    @activate="emit('activate')"
  >
    <template #header-actions>
      <a
        class="wpf-ext-btn"
        :href="manifest.entry"
        target="_blank"
        rel="noopener noreferrer"
        title="在新标签页打开（若站点禁止 iframe 嵌入可直接使用）"
      >
        <AppIcon name="external-link" :size="13" />
      </a>
    </template>
    <div class="wpf-host">
      <div v-if="!loaded" class="wpf-loading">正在加载外部插件「{{ manifest.name }}」…</div>
      <iframe
        ref="iframeRef"
        class="wpf-iframe"
        :src="manifest.entry"
        :title="manifest.name"
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
        referrerpolicy="no-referrer"
        @load="onIframeLoad"
      />
    </div>
  </AppWindowFrame>
</template>

<style scoped>
.wpf-host {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  background: var(--panel);
}
.wpf-loading {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  color: var(--muted);
  font-size: 13px;
  pointer-events: none;
}
.wpf-iframe {
  width: 100%;
  height: 100%;
  border: 0;
  display: block;
  background: transparent;
}
.wpf-ext-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 7px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--muted);
  text-decoration: none;
  transition: color 0.15s ease, border-color 0.15s ease;
}
.wpf-ext-btn:hover {
  color: var(--brand-accent);
  border-color: var(--brand-accent);
}
</style>
