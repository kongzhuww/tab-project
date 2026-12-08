<script setup lang="ts">
import { computed, ref } from "vue";
import AppIcon from "../components/AppIcon.vue";
import { webPluginController, webPluginState } from "./web-plugin-store";

const props = withDefaults(
  defineProps<{
    searchQuery?: string;
  }>(),
  { searchQuery: "" }
);

const sourceInput = ref("");
const customName = ref("");

const filteredExternalPlugins = computed(() => {
  const q = props.searchQuery.trim().toLowerCase();
  return webPluginState.plugins.filter((item) => {
    if (!q) return true;
    return [item.manifest.name, item.manifest.id, item.manifest.origin, item.manifest.description || "", item.repoSlug || ""]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });
});

async function handleAddExternal() {
  const installed = await webPluginController.installFromInput(sourceInput.value, customName.value);
  if (installed) {
    sourceInput.value = "";
    customName.value = "";
  }
}
</script>

<template>
  <section class="pm-ext-box" aria-label="外部网页插件容器">
    <header class="pm-ext-head">
      <div class="pm-ext-title-row">
        <AppIcon name="external-link" :size="14" />
        <strong>外部网页插件（沙箱 iframe）</strong>
        <span class="pm-ext-beta-badge">测试中</span>
      </div>
      <span class="pm-ext-hint">合规隔离运行，不注入主扩展上下文；支持读取仓库 `tab-project-plugin.json` 或托管网页</span>
    </header>

    <form class="pm-ext-form" @submit.prevent="handleAddExternal">
      <input
        v-model="sourceInput"
        type="text"
        class="pm-ext-input"
        placeholder="输入 GitHub 仓库 (如 MSLTeam/MSLX)、清单 URL 或 HTTPS 网址…"
        aria-label="外部网页插件地址或 GitHub 仓库"
        :disabled="webPluginState.resolving"
      />
      <input
        v-model="customName"
        type="text"
        class="pm-ext-input pm-ext-name-input"
        placeholder="显示名称（可选）"
        maxlength="40"
        aria-label="外部插件名称"
        :disabled="webPluginState.resolving"
      />
      <button
        type="submit"
        class="pm-ext-submit"
        :disabled="webPluginState.resolving || !sourceInput.trim()"
      >
        {{ webPluginState.resolving ? "解析中…" : "添加插件" }}
      </button>
    </form>

    <p v-if="webPluginState.error" class="pm-ext-error" role="alert">{{ webPluginState.error }}</p>

    <div v-if="filteredExternalPlugins.length" class="pm-ext-grid">
      <article
        v-for="item in filteredExternalPlugins"
        :key="item.manifest.id"
        class="pm-ext-card"
        :class="{ 'is-enabled': item.enabled }"
      >
        <div class="pm-ext-card-top">
          <div class="pm-ext-icon">
            <img v-if="item.manifest.icon" :src="item.manifest.icon" :alt="item.manifest.name" />
            <span v-else>🧩</span>
          </div>
          <div class="pm-ext-meta">
            <div class="pm-ext-name-row">
              <h4>{{ item.manifest.name }}</h4>
              <span class="pm-ext-ver">{{ item.manifest.version }}</span>
              <span class="pm-ext-badge">外部网页</span>
            </div>
            <div class="pm-ext-origin">{{ item.repoSlug || item.manifest.origin }}</div>
          </div>
        </div>

        <p v-if="item.manifest.description" class="pm-ext-desc">{{ item.manifest.description }}</p>

        <div class="pm-ext-foot">
          <button
            type="button"
            class="pm-ext-open-btn"
            :disabled="!item.enabled"
            @click="webPluginController.open(item.manifest.id)"
          >
            打开窗口
          </button>
          <div class="pm-ext-ops">
            <button
              type="button"
              class="pm-ext-del-btn"
              title="移除此外部插件"
              @click="webPluginController.remove(item.manifest.id)"
            >
              移除
            </button>
            <button
              type="button"
              class="pm-ext-switch"
              :class="{ on: item.enabled }"
              role="switch"
              :aria-checked="item.enabled"
              :aria-label="`切换 ${item.manifest.name} 在 Dock 中显示`"
              @click="webPluginController.toggleEnabled(item.manifest.id)"
            >
              <span />
            </button>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>

<style scoped>
.pm-ext-box {
  margin-bottom: 14px;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--surface);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.pm-ext-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px;
}
.pm-ext-title-row {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--heading);
}
.pm-ext-beta-badge {
  display: inline-flex;
  align-items: center;
  height: 18px;
  padding: 0 7px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, #f59e0b 38%, transparent);
  background: color-mix(in srgb, #f59e0b 14%, var(--panel));
  color: #d97706;
  font-size: 10.5px;
  font-weight: 600;
  line-height: 1;
}
:global(html[data-theme="dark"]) .pm-ext-beta-badge {
  color: #fbbf24;
}
.pm-ext-hint {
  font-size: 11px;
  color: var(--muted);
}
.pm-ext-form {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.pm-ext-input {
  flex: 1 1 240px;
  height: 32px;
  padding: 0 10px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--text);
  font-family: inherit;
  font-size: 12px;
  outline: none;
}
.pm-ext-input:focus {
  border-color: var(--window-focus-color, #0ea5e9);
}
.pm-ext-name-input {
  flex: 0 1 150px;
}
.pm-ext-submit {
  height: 32px;
  padding: 0 14px;
  border: 0;
  border-radius: 8px;
  background: var(--window-focus-color, #0ea5e9);
  color: #ffffff;
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.pm-ext-submit:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.pm-ext-error {
  margin: 0;
  font-size: 11.5px;
  color: #ef4444;
}
.pm-ext-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 10px;
}
.pm-ext-card {
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--panel);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.pm-ext-card.is-enabled {
  border-color: color-mix(in srgb, var(--window-focus-color, #0ea5e9) 35%, var(--border));
}
.pm-ext-card-top {
  display: flex;
  align-items: center;
  gap: 10px;
}
.pm-ext-icon {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--surface);
  display: grid;
  place-items: center;
  flex: none;
  overflow: hidden;
}
.pm-ext-icon img {
  width: 22px;
  height: 22px;
  object-fit: contain;
}
.pm-ext-meta {
  min-width: 0;
  flex: 1;
}
.pm-ext-name-row {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}
.pm-ext-name-row h4 {
  margin: 0;
  font-size: 12.5px;
  color: var(--heading);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pm-ext-ver,
.pm-ext-badge {
  font-size: 9.5px;
  padding: 1px 5px;
  border-radius: 4px;
  font-weight: 600;
}
.pm-ext-ver {
  background: color-mix(in srgb, var(--window-focus-color, #0ea5e9) 12%, transparent);
  color: var(--window-focus-color, #0ea5e9);
}
.pm-ext-badge {
  background: color-mix(in srgb, #10b981 12%, transparent);
  color: #10b981;
}
.pm-ext-origin {
  font-size: 11px;
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pm-ext-desc {
  margin: 0;
  font-size: 11px;
  color: var(--muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.pm-ext-foot {
  margin-top: auto;
  padding-top: 6px;
  border-top: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.pm-ext-open-btn,
.pm-ext-del-btn {
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 3px 9px;
  background: var(--surface);
  color: var(--text);
  font-family: inherit;
  font-size: 11px;
  cursor: pointer;
}
.pm-ext-open-btn:hover:not(:disabled) {
  border-color: var(--window-focus-color, #0ea5e9);
  color: var(--window-focus-color, #0ea5e9);
}
.pm-ext-open-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.pm-ext-del-btn:hover {
  border-color: #ef4444;
  color: #ef4444;
}
.pm-ext-ops {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.pm-ext-switch {
  position: relative;
  width: 34px;
  height: 18px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: color-mix(in srgb, var(--muted) 45%, transparent);
  cursor: pointer;
}
.pm-ext-switch.on {
  background: #10b981;
}
.pm-ext-switch span {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #ffffff;
  transition: transform 0.18s ease;
}
.pm-ext-switch.on span {
  transform: translateX(16px);
}
</style>
