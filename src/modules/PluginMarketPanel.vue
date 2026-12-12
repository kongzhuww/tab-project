<script setup lang="ts">
import { computed, reactive, ref, watch } from "vue";
import { AppIcon, AppSwitch, EmptyState, SearchInput, SegmentedTabs, type SegmentedTabOption } from "../sdk/ui";
import HomeSkinPicker from "./HomeSkinPicker.vue";
import ExternalWebPluginsSection from "./ExternalWebPluginsSection.vue";
import { openWidgetSettings } from "./widget-settings-store";
import { pluginMarketController, PLUGIN_CATALOG, type StoreItemKind } from "./market-store";
import { enterHeroGridEditMode, startAddHeroWidget } from "../launcher/hero-placement-store";
import { WIDGET_MARKET_TO_HERO_ID } from "../launcher/hero-grid";
import { t } from "../i18n";

const props = withDefaults(
  defineProps<{
    embedded?: boolean;
  }>(),
  { embedded: false }
);

const state = pluginMarketController.state;
const filterKind = ref<"all" | StoreItemKind>(props.embedded ? "all" : state.kindFilter);
const searchQuery = ref("");

watch(
  () => state.kindFilterRequest,
  () => {
    if (props.embedded) {
      filterKind.value = state.kindFilter;
    }
  }
);

const activeKind = computed({
  get: () => (props.embedded ? filterKind.value : state.kindFilter),
  set: (val: "all" | StoreItemKind) => {
    if (props.embedded) {
      filterKind.value = val;
    } else if (val !== "all") {
      pluginMarketController.setKindFilter(val);
    }
  }
});

const counts = computed(() => ({
  all: PLUGIN_CATALOG.length,
  plugin: PLUGIN_CATALOG.filter((p) => (p.kind || "module") === "plugin").length,
  module: PLUGIN_CATALOG.filter((p) => (p.kind || "module") === "module").length,
  widget: PLUGIN_CATALOG.filter((p) => p.kind === "widget").length,
  enabled: PLUGIN_CATALOG.filter((p) => pluginMarketController.isInstalled(p.id)).length
}));

const kindTabOptions = computed<SegmentedTabOption[]>(() => [
  { value: "all", label: t("market.tab.all"), count: counts.value.all },
  { value: "plugin", label: t("market.tab.plugins"), count: counts.value.plugin },
  { value: "module", label: t("market.tab.modules"), count: counts.value.module },
  { value: "widget", label: t("market.tab.widgets"), count: counts.value.widget },
]);

const filteredPlugins = computed(() => {
  const kind = activeKind.value;
  const q = searchQuery.value.trim().toLowerCase();
  return PLUGIN_CATALOG.filter((plugin) => {
    if (kind !== "all" && (plugin.kind || "module") !== kind) return false;
    if (!q) return true;
    const hay = [
      getItemTitle(plugin.id, plugin.title),
      getItemDesc(plugin.id, plugin.desc),
      getItemCategory(plugin.id, plugin.categoryLabel),
      ...getItemTags(plugin.id, plugin.tags)
    ]
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  });
});

function handleInstall(id: string) {
  pluginMarketController.install(id);
}

function handleUninstall(id: string) {
  pluginMarketController.uninstall(id);
}

const failedIcons = reactive<Record<string, boolean>>({});
function onIconError(id: string) {
  failedIcons[id] = true;
}

function getItemTitle(id: string, fallback: string): string {
  const key = `market.item.${id}.title` as const;
  try {
    return t(key as any);
  } catch {
    return fallback;
  }
}

function getItemCategory(id: string, fallback: string): string {
  const key = `market.item.${id}.category` as const;
  try {
    return t(key as any);
  } catch {
    return fallback;
  }
}

function getItemAuthor(id: string, fallback: string): string {
  const key = `market.item.${id}.author` as const;
  try {
    return t(key as any);
  } catch {
    return fallback;
  }
}

function getItemDesc(id: string, fallback: string): string {
  const key = `market.item.${id}.desc` as const;
  try {
    return t(key as any);
  } catch {
    return fallback;
  }
}

function getItemDevNotice(id: string, fallback?: string): string | undefined {
  if (!fallback) return undefined;
  const key = `market.item.${id}.devNotice` as const;
  try {
    return t(key as any);
  } catch {
    return fallback;
  }
}

function getItemTags(id: string, fallback: string[]): string[] {
  const key = `market.item.${id}.tags` as const;
  try {
    const raw = t(key as any);
    if (typeof raw === "string" && raw.includes(",")) {
      return raw.split(",");
    }
    return fallback;
  } catch {
    return fallback;
  }
}
</script>

<template>
  <div class="pm-panel" :class="{ 'is-embedded': embedded }">
    <div v-if="embedded" class="pm-toolbar">
      <SegmentedTabs
        v-model="activeKind"
        :options="kindTabOptions"
        size="sm"
        aria-label="插件与模块分类"
      />

      <div class="pm-toolbar-right">
        <span class="pm-enabled-summary">{{ counts.enabled }} / {{ counts.all }} 已启用</span>
        <div class="pm-search-box-wrap">
          <SearchInput
            v-model="searchQuery"
            size="sm"
            placeholder="筛选插件或模块…"
            aria-label="筛选插件或模块"
          />
        </div>
      </div>
    </div>

    <p v-if="state.isSaving" role="status" class="pm-operation-error">正在保存入口设置…</p>
    <p v-if="state.errorMessage" role="alert" class="pm-operation-error">{{ state.errorMessage }}</p>

    <div class="pm-body">
      <HomeSkinPicker v-if="activeKind === 'widget'" />
      <ExternalWebPluginsSection v-if="activeKind !== 'widget'" :search-query="searchQuery" />

      <EmptyState
        v-if="filteredPlugins.length === 0"
        class="pm-empty"
        icon-name="search"
        :title="t('market.empty')"
        :description="t('market.emptyHint')"
      />

      <div v-else class="pm-grid">
        <article
          v-for="item in filteredPlugins"
          :key="item.id"
          class="pm-card"
          :class="{ 'is-installed': pluginMarketController.isInstalled(item.id) }"
        >
          <div class="pm-card-top">
            <div class="pm-card-icon-box">
              <img
                v-if="item.icon && !failedIcons[item.id]"
                :src="item.icon"
                :alt="getItemTitle(item.id, item.title)"
                class="pm-card-icon-img"
                @error="onIconError(item.id)"
              />
              <span v-else class="pm-card-icon-emoji">{{ item.emoji || "📦" }}</span>
            </div>
            <div class="pm-card-title-col">
              <div class="pm-card-name-row">
                <h3 class="pm-card-title">{{ getItemTitle(item.id, item.title) }}</h3>
                <span class="pm-card-version">{{ item.version }}</span>
                <button
                  v-if="item.kind === 'widget'"
                  type="button"
                  class="pm-widget-gear-btn"
                  :title="`设置「${getItemTitle(item.id, item.title)}」`"
                  :aria-label="`设置 ${getItemTitle(item.id, item.title)}`"
                  @click.stop="openWidgetSettings(item.id)"
                >
                  <AppIcon name="settings" :size="14" />
                </button>
              </div>
              <div class="pm-card-meta-row">
                <span class="pm-card-kind-badge" :class="item.kind || 'module'">
                  {{ item.kind === 'widget' ? t('market.widgetBadge') : item.kind === 'plugin' ? t('market.pluginBadge') : t('market.moduleBadge') }}
                </span>
                <span v-if="item.isDev" class="pm-card-dev-badge">{{ t('market.experimentalBadge') }}</span>
                <span class="pm-card-cat-badge">{{ getItemCategory(item.id, item.categoryLabel) }}</span>
                <span class="pm-card-author">by {{ getItemAuthor(item.id, item.author) }}</span>
              </div>
            </div>
          </div>

          <p class="pm-card-desc">{{ getItemDesc(item.id, item.desc) }}</p>
          <p v-if="item.devNotice" class="pm-core-tip">{{ getItemDevNotice(item.id, item.devNotice) }}</p>

          <div class="pm-card-tags">
            <span v-for="tag in getItemTags(item.id, item.tags)" :key="tag" class="pm-card-tag">
              #{{ tag }}
            </span>
          </div>

          <footer class="pm-card-footer">
            <template v-if="item.kind === 'widget'">
              <span class="pm-installed-pill" :class="{ off: !pluginMarketController.isInstalled(item.id) }">
                {{ pluginMarketController.isInstalled(item.id) ? '已添加到首页' : '未添加' }}
              </span>
              <div class="pm-footer-right">
                <button
                  v-if="!pluginMarketController.isInstalled(item.id)"
                  type="button"
                  class="pm-widget-add-btn"
                  :disabled="state.isSaving"
                  @click.stop="startAddHeroWidget(item.id)"
                >
                  <AppIcon name="plus" :size="12" />
                  <span>添加</span>
                </button>
                <template v-else>
                  <button
                    type="button"
                    class="pm-widget-move-btn"
                    :disabled="state.isSaving"
                    @click.stop="enterHeroGridEditMode(WIDGET_MARKET_TO_HERO_ID[item.id] ?? null)"
                  >
                    调整位置
                  </button>
                  <button
                    type="button"
                    class="pm-widget-remove-btn"
                    :disabled="state.isSaving"
                    @click.stop="handleUninstall(item.id)"
                  >
                    移出
                  </button>
                </template>
              </div>
            </template>
            <template v-else>
              <span class="pm-installed-pill" :class="{ off: !pluginMarketController.isInstalled(item.id) }">
                {{ pluginMarketController.isInstalled(item.id) ? '已开启' : '已关闭' }}
              </span>
              <div class="pm-footer-right">
                <a
                  v-if="item.downloadUrl"
                  :href="item.downloadUrl"
                  target="_blank"
                  rel="noreferrer"
                  class="pm-card-download-link"
                  @click.stop
                >
                  <span>{{ t('market.runtime') }}</span>
                  <AppIcon name="external-link" :size="11" />
                </a>
                <AppSwitch
                  :model-value="pluginMarketController.isInstalled(item.id)"
                  size="sm"
                  :aria-label="`${item.title}开关`"
                  :disabled="state.isSaving"
                  @change="pluginMarketController.isInstalled(item.id) ? handleUninstall(item.id) : handleInstall(item.id)"
                />
              </div>
            </template>
          </footer>
        </article>
      </div>
    </div>

  </div>
</template>

<style scoped>
.pm-panel {
  display: flex;
  flex-direction: column;
  min-height: 0;
  flex: 1;
}
.pm-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 14px;
}
.pm-kind-tabs {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.pm-kind-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  font-size: 12px;
  font-weight: 600;
  border: 1px solid var(--border, rgba(148, 163, 184, 0.25));
  border-radius: 9px;
  background: var(--surface, rgba(0, 0, 0, 0.03));
  color: var(--muted, #64748b);
  cursor: pointer;
  transition: all 0.15s ease;
}
.pm-kind-tab small {
  font-size: 10px;
  padding: 1px 6px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--text, #334155) 8%, transparent);
  color: inherit;
}
.pm-kind-tab:hover {
  color: var(--heading, #0f172a);
  background: var(--surface-hover, rgba(0, 0, 0, 0.06));
}
.pm-kind-tab.active {
  color: #38bdf8;
  background: rgba(56, 189, 248, 0.12);
  border-color: rgba(56, 189, 248, 0.35);
}
.pm-toolbar-right {
  display: flex;
  align-items: center;
  gap: 10px;
}
.pm-enabled-summary {
  font-size: 11px;
  font-weight: 600;
  color: var(--muted, #64748b);
  white-space: nowrap;
}
.pm-search-box-wrap {
  width: 210px;
}
.pm-search-box {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 10px;
  border-radius: 9px;
  border: 1px solid var(--border, rgba(148, 163, 184, 0.25));
  background: var(--surface, rgba(0, 0, 0, 0.03));
  color: var(--muted, #64748b);
}
.pm-search-box:focus-within {
  border-color: rgba(56, 189, 248, 0.5);
  color: var(--heading, #0f172a);
}
.pm-search-box input {
  width: 150px;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--heading, #0f172a);
  font: inherit;
  font-size: 12px;
}
.pm-operation-error {
  margin: 0 0 12px;
  color: var(--text);
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 9px;
  padding: 8px 12px;
  font-size: 12px;
}
.pm-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 16px 22px;
}
.pm-panel.is-embedded .pm-body {
  padding: 0;
  overflow: visible;
}
.pm-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 48px 20px;
  color: var(--muted, #64748b);
  text-align: center;
  gap: 6px;
}
.pm-empty-icon {
  opacity: 0.45;
  margin-bottom: 4px;
}
.pm-empty p { margin: 0; font-size: 13px; font-weight: 600; color: var(--heading, #0f172a); }
.pm-empty small { font-size: 11.5px; }
.pm-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(256px, 1fr));
  gap: 12px;
}
.pm-card {
  display: flex;
  flex-direction: column;
  padding: 14px;
  border-radius: 12px;
  background: var(--surface, rgba(0, 0, 0, 0.02));
  border: 1px solid var(--border, rgba(0, 0, 0, 0.1));
  transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
}
.pm-card:hover {
  border-color: rgba(56, 189, 248, 0.35);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.06);
  transform: translateY(-1px);
}
.pm-card.is-installed {
  border-color: rgba(16, 185, 129, 0.32);
  background: color-mix(in srgb, #10b981 4%, var(--surface, rgba(0, 0, 0, 0.02)));
}
.pm-card-top { display: flex; align-items: flex-start; gap: 10px; }
.pm-card-icon-box {
  width: 38px;
  height: 38px;
  border-radius: 9px;
  background: var(--panel, #ffffff);
  border: 1px solid var(--border, rgba(0, 0, 0, 0.1));
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  overflow: hidden;
}
.pm-card-icon-img { width: 26px; height: 26px; object-fit: contain; }
.pm-card-icon-emoji { font-size: 20px; line-height: 1; }
.pm-card-title-col { flex: 1; min-width: 0; }
.pm-card-name-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.pm-widget-gear-btn {
  margin-left: auto;
  width: 26px;
  height: 26px;
  border-radius: 8px;
  border: 1px solid var(--border, rgba(148, 163, 184, 0.28));
  background: var(--panel, #ffffff);
  color: var(--muted, #64748b);
  display: inline-grid;
  place-items: center;
  cursor: pointer;
  flex: none;
  transition: all 0.15s ease;
}
.pm-widget-gear-btn:hover {
  border-color: #0284c7;
  color: #0284c7;
  background: rgba(2, 132, 199, 0.08);
}
.pm-card-title {
  margin: 0;
  font-size: 13.5px;
  font-weight: 700;
  color: var(--heading, #0f172a);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.pm-card-version {
  font-size: 10px;
  padding: 1px 5px;
  border-radius: 4px;
  background: rgba(2, 132, 199, 0.12);
  color: #0284c7;
  font-weight: 700;
  font-family: ui-monospace, SFMono-Regular, monospace;
}
.pm-card-meta-row { display: flex; align-items: center; flex-wrap: wrap; gap: 5px; margin-top: 3px; }
.pm-card-kind-badge {
  font-size: 9.5px;
  font-weight: 700;
  padding: 1px 5px;
  border-radius: 4px;
}
.pm-card-kind-badge.plugin { background: rgba(59, 130, 246, 0.12); color: #3b82f6; }
.pm-card-kind-badge.module { background: rgba(16, 185, 129, 0.12); color: #10b981; }
.pm-card-kind-badge.widget { background: rgba(2, 132, 199, 0.12); color: #0284c7; }
.pm-widget-hint {
  margin: 0 0 12px;
  padding: 8px 12px;
  border-radius: 9px;
  border: 1px solid var(--border, rgba(148, 163, 184, 0.25));
  background: var(--surface, rgba(0, 0, 0, 0.02));
  color: var(--muted, #64748b);
  font-size: 11.5px;
  line-height: 1.5;
}
.pm-card-dev-badge { font-size: 9.5px; font-weight: 700; padding: 1px 5px; border-radius: 4px; background: rgba(239, 68, 68, 0.12); color: #ef4444; }
.pm-card-cat-badge { font-size: 10.5px; color: var(--muted, #64748b); }
.pm-card-author { font-size: 10px; color: var(--dim, #94a3b8); }
.pm-card-desc {
  margin: 10px 0 8px;
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--muted, #475569);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 34px;
}
.pm-core-tip { margin: 0 0 8px; font-size: 11px; color: var(--muted, #94a3b8); }
.pm-card-tags { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 12px; }
.pm-card-tag {
  font-size: 10px;
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--surface-hover, rgba(0, 0, 0, 0.04));
  color: var(--muted, #64748b);
}
.pm-card-footer {
  margin-top: auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid color-mix(in srgb, var(--border, rgba(148, 163, 184, 0.2)) 60%, transparent);
}
.pm-installed-pill { font-size: 11px; font-weight: 700; color: #10b981; }
.pm-installed-pill.off { color: var(--muted, #94a3b8); font-weight: 500; }
.pm-footer-right { display: inline-flex; align-items: center; gap: 6px; margin-left: auto; }
.pm-widget-add-btn,
.pm-widget-move-btn,
.pm-widget-remove-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 5px 11px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid var(--border, rgba(148, 163, 184, 0.28));
  transition: all 0.15s ease;
}
.pm-widget-add-btn {
  background: #0284c7;
  border-color: #0284c7;
  color: #ffffff;
}
.pm-widget-add-btn:hover:not(:disabled) {
  background: #0369a1;
  border-color: #0369a1;
}
.pm-widget-move-btn {
  background: var(--panel, #ffffff);
  color: #0284c7;
  border-color: rgba(2, 132, 199, 0.35);
}
.pm-widget-move-btn:hover:not(:disabled) {
  background: rgba(2, 132, 199, 0.08);
  border-color: #0284c7;
}
.pm-widget-remove-btn {
  background: transparent;
  color: var(--muted, #64748b);
}
.pm-widget-remove-btn:hover:not(:disabled) {
  color: #ef4444;
  border-color: rgba(239, 68, 68, 0.45);
  background: rgba(239, 68, 68, 0.08);
}
.pm-widget-add-btn:disabled,
.pm-widget-move-btn:disabled,
.pm-widget-remove-btn:disabled {
  opacity: 0.6;
  cursor: wait;
}
.pm-card-download-link {
  font-size: 11px;
  color: #0284c7;
  text-decoration: none;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
.pm-card-download-link:hover { text-decoration: underline; opacity: 0.85; }
.pm-switch {
  position: relative;
  width: 36px;
  height: 20px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: color-mix(in srgb, var(--muted, #94a3b8) 45%, transparent);
  cursor: pointer;
  transition: background 0.2s;
}
.pm-switch.on { background: #10b981; }
.pm-switch span {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.18);
  transition: transform 0.2s;
}
.pm-switch.on span { transform: translateX(16px); }
.pm-switch:disabled { opacity: 0.6; cursor: wait; }
</style>
