<template>
  <div class="group-card ws-section">
    <div class="group-card-head">
      <div class="group-card-title">
        <AppIcon name="link" :size="15" />
        <h3 class="ws-section-title">RSS / Atom 订阅</h3>
      </div>
      <span class="group-card-badge">共 {{ channels.length }} 个</span>
    </div>
    <p class="group-card-desc">
      订阅源可在主页 AI HOT 资讯卡片切换阅读。
    </p>

    <form class="rss-settings-form" @submit.prevent="addChannel">
      <input
        v-model="name"
        type="text"
        class="rss-settings-input rss-settings-name"
        :placeholder="t('rss.name')"
        :aria-label="t('rss.name')"
      />
      <input
        v-model="address"
        type="url"
        required
        class="rss-settings-input rss-settings-url"
        :placeholder="t('rss.url')"
        :aria-label="t('rss.url')"
      />
      <button type="submit" class="rss-settings-add-btn" :disabled="saving">
        {{ t('rss.add') }}
      </button>
    </form>

    <p v-if="error" class="rss-settings-error" role="alert">{{ error }}</p>

    <div v-if="channels.length" class="rss-settings-list">
      <div v-for="channel in channels" :key="channel.url" class="rss-settings-item">
        <div class="rss-settings-item-copy">
          <strong>{{ channel.name }}</strong>
          <small>{{ channel.url }}</small>
        </div>
        <button
          type="button"
          class="rss-settings-del-btn"
          :title="`删除 ${channel.name}`"
          @click="removeChannel(channel.url)"
        >
          {{ t('rss.remove') }}
        </button>
      </div>
    </div>
    <p v-else class="rss-settings-empty">暂未添加自定义 RSS 频道</p>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import AppIcon from "../components/AppIcon.vue";
import { t } from "../i18n";
import { rssUrl } from "../core/rss-url";
import { ensureOriginPermission } from "../core/origin-permissions";
import { hasExtensionLocalStorage, readExtensionStorage, writeExtensionStorage } from "../core/storage-repo";

interface RssChannel {
  name: string;
  url: string;
}

const CHANNELS_KEY = "lw-rss-channels-v1";
const SELECTED_KEY = "lw-rss-selected-v1";

function readChannels(): RssChannel[] {
  try {
    const data = JSON.parse(localStorage.getItem(CHANNELS_KEY) || "[]");
    return Array.isArray(data)
      ? data.filter((entry: any) => typeof entry?.name === "string" && rssUrl(entry.url) === entry.url)
      : [];
  } catch {
    return [];
  }
}

const channels = ref<RssChannel[]>(readChannels());
const name = ref("");
const address = ref("");
const error = ref("");
const saving = ref(false);

function notifyChannelsChanged() {
  window.dispatchEvent(new CustomEvent("logicweaver:rss-channels-updated"));
}

async function persistChannels(next: RssChannel[], removedUrl?: string): Promise<boolean> {
  try {
    localStorage.setItem(CHANNELS_KEY, JSON.stringify(next));
    if (removedUrl && localStorage.getItem(SELECTED_KEY) === removedUrl) {
      localStorage.setItem(SELECTED_KEY, "");
    }
  } catch {
    error.value = t("rss.saveError");
    return false;
  }
  if (hasExtensionLocalStorage()) {
    const patch: Record<string, unknown> = { [CHANNELS_KEY]: next };
    if (removedUrl && localStorage.getItem(SELECTED_KEY) === "") {
      patch[SELECTED_KEY] = "";
    }
    await writeExtensionStorage(patch).catch(() => {});
  }
  channels.value = next;
  notifyChannelsChanged();
  return true;
}

async function addChannel() {
  error.value = "";
  const url = rssUrl(address.value.trim());
  if (!url) {
    error.value = t("rss.invalidUrl");
    return;
  }
  if (channels.value.some((c) => c.url === url)) {
    error.value = t("rss.duplicate");
    return;
  }
  saving.value = true;
  try {
    const granted = await ensureOriginPermission(url, { request: true, label: "RSS 订阅地址" });
    if (!granted) {
      error.value = "未授予该 RSS 站点访问权限，已取消添加";
      return;
    }
    const channel = { name: name.value.trim() || new URL(url).hostname, url };
    const ok = await persistChannels([...channels.value, channel]);
    if (ok) {
      name.value = "";
      address.value = "";
    }
  } finally {
    saving.value = false;
  }
}

async function removeChannel(url: string) {
  error.value = "";
  const next = channels.value.filter((c) => c.url !== url);
  await persistChannels(next, url);
}

async function hydrateFromExtensionStorage() {
  if (!hasExtensionLocalStorage()) return;
  try {
    const stored = await readExtensionStorage([CHANNELS_KEY]);
    const extChannels = Array.isArray(stored[CHANNELS_KEY])
      ? (stored[CHANNELS_KEY] as any[]).filter((entry) => typeof entry?.name === "string" && rssUrl(entry.url) === entry.url)
      : null;
    if (extChannels && extChannels.length > 0 && channels.value.length === 0) {
      channels.value = extChannels;
      try {
        localStorage.setItem(CHANNELS_KEY, JSON.stringify(extChannels));
      } catch {}
    }
  } catch {}
}

function onSyncRestored(event: Event) {
  const settings = (event as CustomEvent).detail;
  if (settings && Object.hasOwn(settings, CHANNELS_KEY)) {
    channels.value = readChannels();
  }
}

onMounted(() => {
  window.addEventListener("logicweaver:sync-restored", onSyncRestored);
  void hydrateFromExtensionStorage();
});

onBeforeUnmount(() => {
  window.removeEventListener("logicweaver:sync-restored", onSyncRestored);
});
</script>

<style scoped>
.group-card-head,
.group-card-title {
  display: flex;
  align-items: center;
  gap: 8px;
}
.group-card-head {
  justify-content: space-between;
}
.group-card-badge,
.group-card-desc {
  color: var(--muted);
  font-size: 12px;
}
.group-card-desc {
  margin: 6px 0 12px;
}
.rss-settings-form {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}
.rss-settings-input {
  min-width: 0;
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 7px 10px;
  font-size: 12.5px;
}
.rss-settings-name {
  flex: 1 1 100px;
}
.rss-settings-url {
  flex: 2 1 175px;
}
.rss-settings-add-btn {
  padding: 7px 14px;
  border-radius: 8px;
  border: 1px solid rgba(2, 132, 199, 0.45);
  background: rgba(2, 132, 199, 0.12);
  color: var(--brand-accent);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}
.rss-settings-add-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.rss-settings-error {
  margin: 8px 0 0;
  font-size: 12px;
  color: var(--tp-control-danger);
}
.rss-settings-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 10px;
}
.rss-settings-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 9px;
  border: 1px solid var(--border);
  background: var(--panel);
}
.rss-settings-item-copy {
  display: flex;
  flex-direction: column;
  min-width: 0;
  flex: 1;
  gap: 2px;
}
.rss-settings-item-copy strong {
  font-size: 12.5px;
  color: var(--heading);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rss-settings-item-copy small {
  font-size: 11px;
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rss-settings-del-btn {
  flex-shrink: 0;
  padding: 4px 10px;
  border-radius: 7px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--muted);
  font-size: 12px;
  cursor: pointer;
}
.rss-settings-del-btn:hover {
  color: var(--tp-control-danger);
  border-color: color-mix(in srgb, var(--tp-control-danger) 45%, var(--border));
}
.rss-settings-empty {
  margin: 10px 0 0;
  font-size: 12px;
  color: var(--muted);
}
</style>
