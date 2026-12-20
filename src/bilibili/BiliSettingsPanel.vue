<script setup lang="ts">
import { ref, watch, onBeforeUnmount, onMounted } from "vue";
import { AppButton, AppIcon } from "../sdk/ui";
import { getConfiguredCacheDirectory, saveConfiguredCacheDirectory, type CacheDirectoryHandle } from "./cache-directory";

const props = defineProps<{ active: boolean }>();
const busy = ref(false);
const loading = ref(false);
const message = ref("");
const isError = ref(false);
const directory = ref<CacheDirectoryHandle | null>(null);
const directoryName = ref("尚未选择缓存目录");
let alive = true;
let readVersion = 0;

async function readDirectory() {
  if (!props.active || busy.value) return;
  const version = ++readVersion;
  loading.value = true;
  try {
    const handle = await getConfiguredCacheDirectory();
    if (!alive || version !== readVersion) return;
    directory.value = handle;
    directoryName.value = handle?.name || "尚未选择缓存目录";
  } catch {
    if (alive && version === readVersion) {
      directory.value = null;
      directoryName.value = "缓存目录读取失败，请重试";
    }
  } finally {
    if (alive && version === readVersion) loading.value = false;
  }
}

async function chooseDirectory() {
  if (busy.value || !props.active) return;
  const picker = (window as any).showDirectoryPicker;
  if (typeof picker !== "function") {
    message.value = "当前浏览器不支持目录选择，请使用支持此功能的 Edge 或 Chrome。";
    isError.value = true;
    return;
  }
  ++readVersion;
  loading.value = false;
  busy.value = true;
  message.value = "";
  try {
    // Invoke directly from the click: do not spend the user gesture on an async read first.
    const handle: CacheDirectoryHandle = await picker.call(window, {
      id: "logicweaver-bili-cache", mode: "readwrite", startIn: directory.value || "videos"
    });
    await saveConfiguredCacheDirectory(handle);
    if (!alive) return;
    directory.value = handle;
    directoryName.value = handle.name;
    isError.value = false;
    message.value = "目录已保存，新缓存将存入这里；已有视频不会移动或删除。";
  } catch (error: any) {
    if (alive && error?.name !== "AbortError") {
      isError.value = true;
      message.value = "目录选择或保存未确认，请重读目录核对后再试。";
    }
  } finally { if (alive) busy.value = false; }
}

watch(() => props.active, active => {
  if (active) void readDirectory();
  else ++readVersion;
}, { immediate: true });
onMounted(() => window.addEventListener("focus", readDirectory));
onBeforeUnmount(() => {
  alive = false;
  ++readVersion;
  window.removeEventListener("focus", readDirectory);
});
</script>

<template>
  <div class="settings-subgroup bili-cache-settings" :aria-busy="busy || loading">
    <div class="field full-width">
      <div class="cache-dir-box" :class="{ 'is-configured': Boolean(directory) }">
        <div class="cache-dir-info">
          <span class="cache-dir-icon" :class="{ 'is-configured': Boolean(directory) }" aria-hidden="true">
            <AppIcon name="folder" :size="18" />
          </span>
          <div class="cache-dir-meta">
            <div class="cache-dir-label-row">
              <span class="cache-dir-label">当前缓存目录</span>
              <span class="cache-dir-badge" :class="directory ? 'is-ready' : 'is-empty'">
                {{ loading ? '读取中' : directory ? '已配置' : '未配置' }}
              </span>
            </div>
            <p class="cache-directory-name" :class="{ 'is-muted': !directory && !loading }">
              {{ loading ? '正在读取缓存目录…' : directoryName }}
            </p>
          </div>
        </div>

        <div class="cache-directory-actions">
          <AppButton
            variant="primary"
            size="sm"
            class="cache-primary-btn"
            :disabled="!props.active || busy || loading"
            @click="chooseDirectory"
          >
            <AppIcon name="folder" :size="14" />
            <span>{{ busy ? '正在保存…' : '选择或重新授权目录' }}</span>
          </AppButton>
          <AppButton
            variant="secondary"
            size="sm"
            :disabled="!props.active || busy || loading"
            @click="readDirectory"
          >
            <AppIcon name="refresh" :size="14" />
            <span>重读目录</span>
          </AppButton>
        </div>
      </div>

      <div class="cache-hint-callout">
        <span class="cache-hint-badge" aria-hidden="true">i</span>
        <p class="hint">仅更改之后的缓存位置；新缓存保留原目录关联，旧版记录需选择其实际所在目录后播放。不会自动扫描或搬移已有文件。</p>
      </div>

      <div
        v-if="message"
        class="cache-directory-message"
        :class="isError ? 'is-error' : 'is-success'"
        role="status"
      >
        <AppIcon :name="isError ? 'alert-triangle' : 'check'" :size="14" />
        <span>{{ message }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.bili-cache-settings {
  margin-top: 4px;
}

.cache-dir-box {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 16px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--surface);
  transition: border-color 0.16s ease, background-color 0.16s ease;
}

.cache-dir-box.is-configured {
  border-color: color-mix(in srgb, #00aeec 32%, var(--border));
  background: color-mix(in srgb, #00aeec 5%, var(--surface));
}

.cache-dir-info {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.cache-dir-icon {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: var(--muted);
  background: var(--panel);
  border: 1px solid var(--border);
}

.cache-dir-icon.is-configured {
  color: #00aeec;
  border-color: color-mix(in srgb, #00aeec 30%, var(--border));
  background: color-mix(in srgb, #00aeec 12%, var(--panel));
}

.cache-dir-meta {
  flex: 1;
  min-width: 0;
}

.cache-dir-label-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 3px;
}

.cache-dir-label {
  font-size: 11.5px;
  color: var(--muted);
  font-weight: 500;
}

.cache-dir-badge {
  display: inline-flex;
  align-items: center;
  height: 18px;
  padding: 0 7px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 600;
}

.cache-dir-badge.is-ready {
  color: var(--tp-status-success-fg);
  background: rgba(16, 185, 129, 0.14);
}

.cache-dir-badge.is-empty {
  color: var(--muted);
  background: color-mix(in srgb, var(--border) 60%, transparent);
}

.cache-directory-name {
  margin: 0;
  color: var(--heading);
  font-size: 14px;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.cache-directory-name.is-muted {
  color: var(--muted);
  font-weight: 500;
}

.cache-directory-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.cache-primary-btn {
  --btn-primary-bg: #00aeec;
  --btn-primary-hover: #009bd6;
}

.cache-hint-callout {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--surface);
  border: 1px solid color-mix(in srgb, var(--border) 75%, transparent);
  color: var(--muted);
}

.cache-hint-badge {
  width: 16px;
  height: 16px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 2px;
  font-size: 11px;
  font-weight: 700;
  font-style: normal;
  color: var(--brand-accent);
  background: rgba(2, 132, 199, 0.14);
}

.hint {
  margin: 0;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
}

.cache-directory-message {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-top: 10px;
  padding: 9px 12px;
  border-radius: 9px;
  font-size: 12px;
  font-weight: 500;
  line-height: 1.5;
}

.cache-directory-message.is-success {
  color: var(--tp-status-success-fg);
  background: rgba(16, 185, 129, 0.11);
  border: 1px solid rgba(16, 185, 129, 0.25);
}

.cache-directory-message.is-error {
  color: var(--tp-surface-danger);
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.25);
}
</style>
