<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import {
  baseUrlRequiresKey,
  clearConfig,
  fetchOpenAiCompatibleModels,
  findOpenAiCompatPreset,
  isLocalBaseUrl,
  isValidModelId,
  loadConfig,
  normalizeBaseUrl,
  OPENAI_COMPAT_PRESETS,
  saveConfig,
  type OpenAiCompatPresetId,
} from '../services/byok.service';
import { ensureOriginPermission } from '../core/origin-permissions';
import AppIcon from '../components/AppIcon.vue';
import CustomSelect from '../core/CustomSelect.vue';
import { getGlassSurfaceProps } from '../toolkit';
import NativeSettings from './NativeSettings.vue';

const dialogGlass = getGlassSurfaceProps({ role: 'modal', active: true, radius: 20 });

const props = withDefaults(defineProps<{
  initialTab: 'choose' | 'deepseek' | 'native';
  activeService?: 'deepseek' | 'native';
  nativeConnected?: boolean;
  nativeAgentLabel?: string;
}>(), {
  activeService: 'native',
  nativeConnected: false,
  nativeAgentLabel: '本机终端',
});
const emit = defineEmits<{
  close: [];
  selectService: [service: 'deepseek' | 'native'];
  connectionChanged: [];
  configChanged: [];
  busyChanged: [busy: boolean];
}>();

const tab = ref<'choose' | 'deepseek' | 'native'>(props.initialTab);
const showGuide = ref(false);

function chooseMode(mode: 'native' | 'deepseek') {
  if (busy.value) return;
  emit('selectService', mode);
  tab.value = mode;
}
const presetId = ref<OpenAiCompatPresetId>('deepseek');
const baseUrl = ref('https://api.deepseek.com');
const key = ref('');
const model = ref('');
const discoveredModels = ref<string[]>([]);
const configured = ref(false);
const savedLabel = ref('');
const savedModel = ref('');
const savedBaseUrl = ref('');
const savedHasKey = ref(false);
const busy = ref(false);
const note = ref('');

const currentPreset = computed(() => findOpenAiCompatPreset(presetId.value));
const isLocalEndpoint = computed(() => isLocalBaseUrl(baseUrl.value));
const requiresKey = computed(() => baseUrlRequiresKey(presetId.value, baseUrl.value));

const isSameSavedEndpoint = computed(() => {
  if (!configured.value || !savedBaseUrl.value) return false;
  try {
    return normalizeBaseUrl(baseUrl.value) === savedBaseUrl.value;
  } catch {
    return false;
  }
});

const effectiveHasKey = computed(() => Boolean(key.value.trim()) || (isSameSavedEndpoint.value && savedHasKey.value));

const availableModelOptions = computed(() => {
  const merged = [
    ...discoveredModels.value,
    ...currentPreset.value.suggestedModels,
    ...(isValidModelId(model.value) ? [model.value.trim()] : []),
  ];
  return [...new Set(merged.filter(Boolean))];
});

const canDiscover = computed(() => !busy.value && Boolean(baseUrl.value.trim()) && (!requiresKey.value || effectiveHasKey.value));
const canSave = computed(() => !busy.value && Boolean(baseUrl.value.trim()) && isValidModelId(model.value) && (!requiresKey.value || effectiveHasKey.value));

const presetGroups = computed(() => [
  { id: 'cn', title: '国内 / 直连', items: OPENAI_COMPAT_PRESETS.filter(p => p.group === 'cn') },
  { id: 'global', title: '全球 / 聚合', items: OPENAI_COMPAT_PRESETS.filter(p => p.group === 'global') },
  { id: 'local', title: '本机免费（免 Key）', items: OPENAI_COMPAT_PRESETS.filter(p => p.group === 'local') },
  { id: 'custom', title: '其他', items: OPENAI_COMPAT_PRESETS.filter(p => p.group === 'custom') },
]);

onMounted(async () => {
  try {
    const c = await loadConfig();
    presetId.value = c.presetId;
    baseUrl.value = c.baseUrl;
    model.value = c.model;
    discoveredModels.value = c.models;
    configured.value = c.configured;
    savedLabel.value = c.label;
    savedModel.value = c.model;
    savedBaseUrl.value = c.baseUrl;
    savedHasKey.value = Boolean(c.key);
    if (c.configured && (!requiresKey.value || c.key)) {
      void discover(true);
    }
  } catch {
    note.value = '读取本机设置失败。';
  }
});

function selectPreset(id: OpenAiCompatPresetId) {
  if (busy.value) return;
  const preset = findOpenAiCompatPreset(id);
  presetId.value = preset.id;
  note.value = '';
  if (preset.baseUrl) {
    baseUrl.value = preset.baseUrl;
  } else if (id === 'custom' && presetId.value === 'custom' && OPENAI_COMPAT_PRESETS.some(p => p.id !== 'custom' && p.baseUrl === baseUrl.value)) {
    baseUrl.value = '';
  }
  discoveredModels.value = [];
  if (!isSameSavedEndpoint.value) {
    key.value = '';
  }
  model.value = preset.defaultModel || preset.suggestedModels[0] || '';
}

function resolveKeyToUse(oldConfig: Awaited<ReturnType<typeof loadConfig>>): string {
  const typed = key.value.trim();
  if (typed) return typed;
  try {
    if (normalizeBaseUrl(baseUrl.value) === oldConfig.baseUrl) {
      return oldConfig.key;
    }
  } catch { /* ignore */ }
  return '';
}

async function discover(silent = false) {
  if (busy.value) return;
  busy.value = true;
  if (!silent) note.value = '';
  try {
    const cleanBaseUrl = normalizeBaseUrl(baseUrl.value);
    baseUrl.value = cleanBaseUrl;
    if (!silent) {
      const granted = await ensureOriginPermission(cleanBaseUrl, { request: true, label: 'AI 接口地址' });
      if (!granted) throw new Error('未授予该 AI 服务域名的网络访问权限，未发起请求。');
    }
    const old = await loadConfig();
    const usedKey = resolveKeyToUse(old);
    const label = presetId.value === 'custom' ? '自定义服务' : currentPreset.value.name;
    const result = await fetchOpenAiCompatibleModels({
      baseUrl: cleanBaseUrl,
      key: usedKey,
      label,
      requiresKey: baseUrlRequiresKey(presetId.value, cleanBaseUrl),
    });
    discoveredModels.value = result;
    if (!result.includes(model.value.trim())) {
      const preferred = currentPreset.value.defaultModel;
      model.value = preferred && result.includes(preferred) ? preferred : result[0];
    }
    if (!key.value.trim() && isSameSavedEndpoint.value && old.configured) {
      await saveConfig({
        presetId: presetId.value,
        label: presetId.value === 'custom' ? undefined : currentPreset.value.name,
        baseUrl: cleanBaseUrl,
        key: usedKey,
        model: model.value.trim(),
        models: result,
      });
      savedModel.value = model.value.trim();
      emit('configChanged');
    }
    if (!silent) note.value = `已获取 ${result.length} 个可用模型。`;
  } catch (e) {
    if (!silent) note.value = e instanceof Error ? e.message : '获取模型失败';
  } finally {
    busy.value = false;
  }
}

async function save() {
  if (busy.value) return;
  busy.value = true;
  note.value = '';
  try {
    const cleanBaseUrl = normalizeBaseUrl(baseUrl.value);
    baseUrl.value = cleanBaseUrl;
    const granted = await ensureOriginPermission(cleanBaseUrl, { request: true, label: 'AI 接口地址' });
    if (!granted) {
      throw new Error('未授予该 AI 服务域名的网络访问权限，未保存配置。');
    }
    const old = await loadConfig();
    const usedKey = resolveKeyToUse(old);
    const chosenModel = model.value.trim();
    if (!isValidModelId(chosenModel)) {
      throw new Error('请选择或填写有效的模型 ID（例如 deepseek-chat / qwen2.5:7b / gpt-4o-mini）。');
    }
    const baseModels = discoveredModels.value.length
      ? discoveredModels.value
      : availableModelOptions.value;
    const modelCache = [...new Set([chosenModel, ...baseModels].filter(Boolean))];

    await saveConfig({
      presetId: presetId.value,
      label: presetId.value === 'custom' ? undefined : currentPreset.value.name,
      baseUrl: cleanBaseUrl,
      key: usedKey,
      model: chosenModel,
      models: modelCache,
    });
    const updated = await loadConfig();
    key.value = '';
    configured.value = updated.configured;
    savedLabel.value = updated.label;
    savedModel.value = updated.model;
    savedBaseUrl.value = updated.baseUrl;
    savedHasKey.value = Boolean(updated.key);
    note.value = `已保存设置：${updated.label}（${updated.model}）。`;
    emit('configChanged');
  } catch (e) {
    note.value = e instanceof Error ? e.message : '保存失败';
  } finally {
    busy.value = false;
  }
}

async function remove() {
  if (busy.value) return;
  busy.value = true;
  try {
    await clearConfig();
    key.value = '';
    configured.value = false;
    savedLabel.value = '';
    savedModel.value = '';
    savedBaseUrl.value = '';
    savedHasKey.value = false;
    note.value = '已清除本机保存的模型接入与 Key（不会删除聊天记录）。';
    emit('configChanged');
  } catch {
    note.value = '移除失败，请重试。';
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="ai-settings-overlay" @click.self="!busy && emit('close')" @keydown.esc.stop="!busy && emit('close')">
    <section class="ai-settings-dialog" :class="dialogGlass.class" :style="dialogGlass.style" role="dialog" aria-modal="true" aria-labelledby="ai-settings-title">
      <header class="mslx-topbar">
        <div class="mslx-topbar-left">
          <button
            v-if="tab !== 'choose'"
            type="button"
            class="mslx-back-btn"
            :disabled="busy"
            @click="tab = 'choose'"
          >
            <AppIcon name="chevron-left" :size="14" />
            <span>工作模式</span>
          </button>
          <div class="mslx-brand">
            <span class="mslx-brand-dot" aria-hidden="true">✦</span>
            <strong id="ai-settings-title">
              {{ tab === 'choose' ? 'AI 工作区设置' : (tab === 'native' ? '本机终端桥接' : '模型服务接入') }}
            </strong>
          </div>
        </div>

        <div class="mslx-topbar-right">
          <button
            v-if="tab === 'choose'"
            type="button"
            class="mslx-guide-btn"
            :class="{ active: showGuide }"
            @click="showGuide = !showGuide"
          >
            <AppIcon name="book-open" :size="13" />
            <span>使用说明</span>
          </button>
          <div v-else class="mslx-mode-switch" role="tablist" aria-label="切换配置模式">
            <button
              type="button"
              role="tab"
              :aria-selected="tab === 'native'"
              :class="{ active: tab === 'native' }"
              :disabled="busy"
              @click="tab = 'native'"
            >
              本机终端
            </button>
            <button
              type="button"
              role="tab"
              :aria-selected="tab === 'deepseek'"
              :class="{ active: tab === 'deepseek' }"
              :disabled="busy"
              @click="tab = 'deepseek'"
            >
              模型服务
            </button>
          </div>
          <button class="mslx-close-btn" type="button" :disabled="busy" aria-label="关闭设置" @click="emit('close')">
            <AppIcon name="close" :size="14" />
          </button>
        </div>
      </header>

      <main class="mslx-main">
        <!-- 模式选择主视图（MSLX 风格） -->
        <div v-if="tab === 'choose'" class="mslx-chooser">
          <div class="mslx-hero">
            <h3>选择 AI 助手工作模式</h3>
            <p>
              工作区支持两种不同的 AI 接入与执行方案。请根据使用习惯选择，后续可随时在界面中切换。
              <button type="button" class="mslx-hero-link" @click="showGuide = !showGuide">
                {{ showGuide ? '收起说明' : '查看对比说明 ↗' }}
              </button>
            </p>
          </div>

          <div v-if="showGuide" class="mslx-guide-callout">
            <div>
              <strong>本机终端模式：</strong>通过 Chrome Native Messaging 调用电脑本地已安装的 Pi / Claude Code / Codex / Gemini CLI 等工具，适合读写工作区文件、执行命令与无额外 API 费用场景。
            </div>
            <div>
              <strong>API Key / 本机模型模式：</strong>直连 DeepSeek、OpenAI、OpenRouter 等云端接口，或免 Key 连接本机 Ollama，无需安装命令行桥接即可开箱对话。
            </div>
          </div>

          <div class="mslx-cards">
            <button
              type="button"
              class="mslx-mode-card"
              :class="{ selected: activeService === 'native' }"
              @click="chooseMode('native')"
            >
              <span class="mslx-card-icon native" aria-hidden="true">&gt;_</span>
              <div class="mslx-card-body">
                <div class="mslx-card-title-row">
                  <strong>本机终端（Agent 模式）</strong>
                  <span class="mslx-pill recommend">推荐</span>
                  <span class="mslx-pill status" :class="{ on: nativeConnected }">
                    {{ nativeConnected ? `已连接 · ${nativeAgentLabel}` : '点击配置' }}
                  </span>
                </div>
                <p class="mslx-card-desc">
                  将本机已有的 Agent CLI（Pi、Claude Code、Codex、Gemini CLI、OpenCode 或 ACP）接入工作区，零消耗内置模型配额，直接驱动本地工具链与文件操作。
                </p>
                <div class="mslx-card-tags">
                  <span class="mslx-tag">零 Token 成本</span>
                  <span class="mslx-tag">支持 Claude / Codex / Pi</span>
                  <span class="mslx-tag">一键命令快速接入</span>
                </div>
              </div>
              <span class="mslx-card-chevron" aria-hidden="true">›</span>
            </button>

            <button
              type="button"
              class="mslx-mode-card"
              :class="{ selected: activeService === 'deepseek' }"
              @click="chooseMode('deepseek')"
            >
              <span class="mslx-card-icon cloud" aria-hidden="true">☁</span>
              <div class="mslx-card-body">
                <div class="mslx-card-title-row">
                  <strong>API Key 在线 / 本机 Ollama 模式</strong>
                  <span class="mslx-pill status" :class="{ on: configured }">
                    {{ configured ? `已就绪 · ${savedLabel}` : '免安装可用' }}
                  </span>
                </div>
                <p class="mslx-card-desc">
                  配置您的大模型 API Key（支持 DeepSeek、OpenAI、OpenRouter 等兼容接口），或免 Key 直连本机 Ollama / LM Studio，直接在工作区与侧边栏中开箱对话。
                </p>
                <div class="mslx-card-tags">
                  <span class="mslx-tag">内置交互界面</span>
                  <span class="mslx-tag">开箱即用实时对话</span>
                  <span class="mslx-tag">支持本机 Ollama 免 Key</span>
                </div>
              </div>
              <span class="mslx-card-chevron" aria-hidden="true">›</span>
            </button>
          </div>

          <footer class="mslx-chooser-foot">
            模式选择与配置将保存在当前浏览器本地存储中，后续可随时在顶部工具栏或此设置页切换。
          </footer>
        </div>

        <!-- 模型服务配置视图 -->
        <template v-else-if="tab === 'deepseek'">
          <p class="intro">
            支持 <strong>OpenAI 兼容接口</strong> 与 <strong>本机 Ollama / LM Studio</strong>：无需安装命令行桥接，对话与自动化任务都可直接调用。
          </p>

          <div class="status" :class="{ ready: configured }">
            <span></span>
            {{ configured ? `已在本机就绪：${savedLabel} · ${savedModel}` : '尚未配置可用模型服务' }}
          </div>

          <section class="presets-box" aria-label="常用模型服务预设">
            <div v-for="grp in presetGroups" :key="grp.id" class="preset-group">
              <span class="preset-group-label">{{ grp.title }}</span>
              <div class="preset-pills">
                <button
                  v-for="item in grp.items"
                  :key="item.id"
                  type="button"
                  class="preset-pill"
                  :class="{ active: presetId === item.id }"
                  :disabled="busy"
                  @click="selectPreset(item.id)"
                >
                  <span>{{ item.name }}</span>
                  <small>{{ item.shortTag }}</small>
                </button>
              </div>
            </div>
            <p class="preset-note">{{ currentPreset.note }}</p>
          </section>

          <section class="form-card">
            <label for="byok-base-url">接口地址（Base URL）</label>
            <input
              id="byok-base-url"
              v-model.trim="baseUrl"
              type="url"
              autocomplete="off"
              :disabled="busy"
              placeholder="例如 https://api.deepseek.com 或 http://localhost:11434/v1"
              @input="discoveredModels = []"
            />
            <p>
              {{ isLocalEndpoint ? '本机/局域网地址可直接 HTTP 直连；无需填写完整 /chat/completions 后缀。' : '支持官方地址或兼容 OpenAI 协议的中转网关（https://）。' }}
            </p>

            <label for="byok-key">
              API Key
              <span class="field-tag">{{ requiresKey ? '必填' : '本机/自定义可留空' }}</span>
            </label>
            <input
              id="byok-key"
              v-model="key"
              type="password"
              autocomplete="off"
              :disabled="busy"
              :placeholder="isSameSavedEndpoint && savedHasKey ? '已保存当前服务 Key；留空继续使用现有 Key' : currentPreset.keyPlaceholder"
            />
            <p>Key 仅保存在浏览器扩展本地存储，不进入普通同步备份。</p>

            <label for="byok-model-input">默认模型</label>
            <div class="model-row">
              <CustomSelect
                v-if="availableModelOptions.length"
                v-model="model"
                class="model-select"
                :options="availableModelOptions.includes(model) || !model ? availableModelOptions : [model, ...availableModelOptions]"
                placeholder="选择模型"
                aria-label="选择预设或已获取的模型"
                :disabled="busy"
              />
              <button type="button" :disabled="!canDiscover" @click="discover(false)">
                {{ busy ? '获取中…' : (isLocalEndpoint ? '探测本机模型' : '获取模型列表') }}
              </button>
            </div>
            <input
              id="byok-model-input"
              v-model.trim="model"
              type="text"
              autocomplete="off"
              :disabled="busy"
              placeholder="也可直接输入任意模型 ID，例如 qwen2.5:7b / deepseek-chat / gpt-4o-mini"
            />
            <p>若接口未开放 /models 列表，直接手动输入模型 ID 也可正常保存并使用。</p>

            <div class="actions">
              <button class="primary" type="button" :disabled="!canSave" @click="save">保存设置</button>
              <button v-if="configured" type="button" :disabled="busy" @click="remove">清除配置</button>
            </div>
          </section>

          <div class="info">
            {{ isLocalEndpoint ? '本机推理完全免费、数据不出电脑。' : '对话与自动化摘要会发送至你所选的模型服务，并按对应平台规则计费；聊天记录仅保存在本机。' }}
            <a v-if="currentPreset.docsUrl" :href="currentPreset.docsUrl" target="_blank" rel="noreferrer">{{ currentPreset.docsLabel }}</a>
          </div>
          <p v-if="note" class="note" role="status">{{ note }}</p>
        </template>

        <NativeSettings v-else @connection-changed="emit('connectionChanged')" @busy-changed="busy = $event; emit('busyChanged', $event)" />
      </main>
    </section>
  </div>
</template>

<style scoped>
/* 使用独立 ai-settings-* 类名，避免被 newtab-components.css 中的 .settings-dialog > header button 全局规则（32px 固定宽高）覆盖 */
.ai-settings-overlay{position:absolute;inset:0;z-index:2300;display:grid;place-items:center;padding:20px;background:rgba(15,23,42,.38);backdrop-filter:blur(6px)}
.ai-settings-dialog{display:flex;flex-direction:column;width:min(760px,100%);height:min(680px,92vh);min-height:0;overflow:hidden;border:1px solid var(--border,#e4e9f1);border-radius:20px;background:var(--panel,#ffffff);box-shadow:0 24px 72px rgba(15,23,42,.26);color:var(--text,#26334b)}
.mslx-topbar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 20px;border-bottom:1px solid var(--border,#e5e8ef);background:color-mix(in srgb,var(--panel,#ffffff) 92%,var(--surface,#f8fafc));flex:none}
.mslx-topbar-left,.mslx-topbar-right{display:flex;align-items:center;gap:10px;min-width:0}
.mslx-topbar-right{flex:none}
.mslx-brand{display:flex;align-items:center;gap:8px;min-width:0}
.mslx-brand-dot{display:grid;place-items:center;width:24px;height:24px;border-radius:8px;background:color-mix(in srgb,var(--window-focus-color,#0ea5e9) 14%,transparent);color:var(--window-focus-color,#0ea5e9);font-size:13px;font-weight:700;flex:none}
.mslx-brand strong{font-size:15px;font-weight:700;color:var(--heading,#0f172a);white-space:nowrap}
.mslx-back-btn{display:inline-flex;align-items:center;gap:4px;flex:none;white-space:nowrap;padding:5px 10px;border-radius:999px;border:1px solid var(--border,#dce3ed);background:var(--surface,#f8fafc);color:var(--text,#334155);font-size:12px;font-weight:500;cursor:pointer;transition:border-color .15s,background-color .15s}
.mslx-back-btn:hover{background:var(--surface-hover,#eef2f7);border-color:var(--window-focus-color,#0ea5e9)}
.mslx-guide-btn{display:inline-flex;align-items:center;gap:5px;flex:none;white-space:nowrap;padding:5px 10px;border:0;border-radius:8px;background:transparent;color:var(--window-focus-color,#0ea5e9);font-size:12.5px;font-weight:600;cursor:pointer;transition:background-color .15s}
.mslx-guide-btn:hover,.mslx-guide-btn.active{background:color-mix(in srgb,var(--window-focus-color,#0ea5e9) 11%,transparent)}
.mslx-mode-switch{display:inline-flex;align-items:center;gap:2px;flex:none;padding:3px;border-radius:10px;background:var(--surface,#f1f5f9);border:1px solid var(--border,#e2e8f0)}
.mslx-mode-switch button{flex:none;white-space:nowrap;border:0;border-radius:7px;padding:4px 11px;background:transparent;color:var(--muted,#64748b);font-size:12px;font-weight:550;cursor:pointer;transition:background-color .15s,color .15s}
.mslx-mode-switch button.active{background:var(--panel,#ffffff);color:var(--window-focus-color,#0ea5e9);font-weight:650;box-shadow:0 1px 3px rgba(15,23,42,.08)}
.mslx-close-btn{flex:none;width:30px;height:30px;border-radius:999px;border:1px solid transparent;background:var(--surface,#f1f5f9);color:var(--muted,#64748b);display:grid;place-items:center;cursor:pointer;transition:background-color .15s,color .15s}
.mslx-close-btn:hover{background:var(--surface-hover,#e2e8f0);color:var(--heading,#0f172a)}

.mslx-main{flex:1;min-height:0;overflow-y:auto;padding:22px 26px}
.mslx-chooser{display:flex;flex-direction:column;min-height:100%;max-width:620px;margin:0 auto}
.mslx-hero{text-align:center;margin:8px 0 22px}
.mslx-hero h3{margin:0 0 8px;font-size:21px;font-weight:700;color:var(--heading,#0f172a);letter-spacing:-.015em}
.mslx-hero p{margin:0;color:var(--muted,#64748b);font-size:13px;line-height:1.65}
.mslx-hero-link{border:0;background:transparent;padding:0 3px;margin-left:4px;color:var(--window-focus-color,#0ea5e9);font:inherit;font-weight:600;cursor:pointer}
.mslx-hero-link:hover{text-decoration:underline}
.mslx-guide-callout{display:flex;flex-direction:column;gap:8px;padding:12px 15px;margin-bottom:16px;border-radius:12px;border:1px solid color-mix(in srgb,var(--window-focus-color,#0ea5e9) 30%,var(--border));background:color-mix(in srgb,var(--window-focus-color,#0ea5e9) 7%,var(--surface,#f8fafc));font-size:12px;line-height:1.6;color:var(--text,#334155)}
.mslx-guide-callout strong{color:var(--heading,#0f172a)}
.mslx-cards{display:flex;flex-direction:column;gap:14px}
.mslx-mode-card{display:flex;align-items:flex-start;gap:16px;width:100%;padding:20px;border-radius:16px;border:1px solid var(--border,#e2e8f0);background:var(--panel,#ffffff);text-align:left;color:var(--text,#334155);cursor:pointer;box-shadow:0 2px 10px rgba(15,23,42,.03);transition:border-color .16s ease,box-shadow .16s ease,transform .16s ease,background-color .16s ease}
.mslx-mode-card:hover{transform:translateY(-1px);border-color:color-mix(in srgb,var(--window-focus-color,#0ea5e9) 55%,var(--border));box-shadow:0 10px 26px -12px rgba(15,23,42,.14)}
.mslx-mode-card.selected{border-color:color-mix(in srgb,var(--window-focus-color,#0ea5e9) 70%,var(--border));background:color-mix(in srgb,var(--panel,#ffffff) 95%,var(--window-focus-color,#0ea5e9) 5%);box-shadow:0 0 0 1px color-mix(in srgb,var(--window-focus-color,#0ea5e9) 24%,transparent)}
.mslx-card-icon{display:grid;place-items:center;width:44px;height:44px;flex:none;border-radius:12px;font-size:18px;font-weight:700}
.mslx-card-icon.native{background:color-mix(in srgb,#10b981 13%,transparent);color:#10b981;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:14px}
.mslx-card-icon.cloud{background:color-mix(in srgb,var(--window-focus-color,#0ea5e9) 13%,transparent);color:var(--window-focus-color,#0ea5e9)}
.mslx-card-body{flex:1;min-width:0}
.mslx-card-title-row{display:flex;align-items:center;flex-wrap:wrap;gap:7px;margin-bottom:6px}
.mslx-card-title-row strong{font-size:15px;font-weight:700;color:var(--heading,#0f172a)}
.mslx-pill{display:inline-flex;align-items:center;padding:1px 8px;border-radius:6px;font-size:11px;font-weight:600;line-height:1.45}
.mslx-pill.recommend{background:color-mix(in srgb,var(--window-focus-color,#0ea5e9) 14%,transparent);color:var(--window-focus-color,#0ea5e9)}
.mslx-pill.status{background:var(--surface,#f1f5f9);color:var(--muted,#64748b);border:1px solid var(--border)}
.mslx-pill.status.on{background:rgba(16,185,129,.12);color:#10b981;border-color:rgba(16,185,129,.25)}
.mslx-card-desc{margin:0 0 12px;font-size:12.5px;line-height:1.6;color:var(--muted,#64748b)}
.mslx-card-tags{display:flex;flex-wrap:wrap;gap:7px}
.mslx-tag{display:inline-flex;align-items:center;padding:3px 10px;border-radius:999px;border:1px solid var(--border,#e2e8f0);background:var(--surface,#f8fafc);color:var(--muted,#64748b);font-size:11.5px;line-height:1.25}
.mslx-card-chevron{flex:none;font-size:19px;color:var(--muted,#94a3b8);line-height:1;padding-top:10px}
.mslx-mode-card:hover .mslx-card-chevron{color:var(--window-focus-color,#0ea5e9)}
.mslx-chooser-foot{margin-top:auto;padding-top:18px;border-top:1px solid var(--border,#e5e8ef);text-align:center;font-size:11.5px;color:var(--muted,#94a3b8)}

.intro{margin:0 0 12px;color:var(--muted,#64748b);line-height:1.65;font-size:12.5px}
.status{display:inline-flex;align-items:center;padding:5px 12px;border-radius:999px;background:rgba(245,158,11,.1);color:#b45309;font-size:12px;font-weight:550;margin:0 0 14px}
.status span{display:inline-block;width:7px;height:7px;margin-right:7px;border-radius:50%;background:#f59e0b}
.status.ready{background:rgba(16,185,129,.12);color:#10b981}
.status.ready span{background:#10b981}
.presets-box{display:flex;flex-direction:column;gap:8px;padding:14px 16px;margin-bottom:14px;border:1px solid var(--border,#e4e9f1);border-radius:14px;background:var(--surface,#fafbfc)}
.preset-group{display:flex;align-items:flex-start;gap:8px;flex-wrap:wrap}
.preset-group-label{flex:none;width:105px;font-size:11px;color:var(--muted,#64748b);padding-top:5px}
.preset-pills{display:flex;flex-wrap:wrap;gap:6px;flex:1;min-width:0}
.preset-pill{display:inline-flex;align-items:center;gap:5px;padding:5px 10px;border:1px solid var(--border,#dce3ed);border-radius:8px;background:var(--panel,#fff);color:var(--text,#26334b);font-size:11.5px;cursor:pointer;transition:border-color .15s,background .15s}
.preset-pill:hover{border-color:color-mix(in srgb,var(--window-focus-color,#0ea5e9) 60%,var(--border))}
.preset-pill.active{border-color:var(--window-focus-color,#0ea5e9);background:color-mix(in srgb,var(--window-focus-color,#0ea5e9) 11%,transparent);color:var(--window-focus-color,#0ea5e9);font-weight:600}
.preset-pill small{font-size:10px;color:var(--muted,#94a3b8)}
.preset-pill.active small{color:var(--window-focus-color,#0ea5e9)}
.preset-note{margin:2px 0 0;font-size:11px;color:var(--muted,#5b677d);line-height:1.5}
.form-card{display:flex;flex-direction:column;gap:8px;padding:18px;border:1px solid var(--border,#e4e9f1);border-radius:14px;background:var(--surface,#fafbfc)}
label{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:650;color:var(--heading,#0f172a)}
.field-tag{font-size:10px;font-weight:500;padding:1px 7px;border-radius:99px;background:var(--panel,#fff);border:1px solid var(--border);color:var(--muted,#64748b)}
input,select{width:100%;box-sizing:border-box;border:1px solid var(--border,#dce3ed);border-radius:9px;padding:9px 11px;color:var(--text,#26334b);background:var(--panel,#fff);font:inherit;font-size:12.5px;transition:border-color .15s,box-shadow .15s}
input:focus,select:focus{outline:none;border-color:var(--window-focus-color,#0ea5e9);box-shadow:0 0 0 2px color-mix(in srgb,var(--window-focus-color,#0ea5e9) 18%,transparent)}
.form-card p{margin:0 0 6px;color:var(--muted,#8492a8);font-size:11px;line-height:1.5}
.model-row{display:flex;gap:8px}
.model-row :deep(.lw-custom-select),.model-row select{flex:1;min-width:0}
.model-row button{flex:none;border:1px solid var(--border,#dce3ed);border-radius:9px;background:var(--panel,#fff);color:var(--text,#26334b);padding:8px 12px;font-size:12px;cursor:pointer}
.model-row button:hover:not(:disabled){border-color:var(--window-focus-color,#0ea5e9);color:var(--window-focus-color,#0ea5e9)}
.actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:4px}
.actions button{padding:8px 15px;border:1px solid var(--border,#dce3ed);border-radius:9px;background:var(--panel,#fff);color:var(--text,#26334b);cursor:pointer;font-size:12.5px}
.actions .primary{background:var(--window-focus-color,#0ea5e9);color:#fff;border-color:var(--window-focus-color,#0ea5e9);font-weight:600}
button:disabled{opacity:.5;cursor:not-allowed}
.info{margin-top:12px;padding:10px 14px;border-radius:10px;background:color-mix(in srgb,var(--window-focus-color,#0ea5e9) 8%,transparent);color:var(--muted,#64748b);font-size:11.5px;line-height:1.6}
.info a{display:inline-block;margin-left:6px;color:var(--window-focus-color,#0ea5e9)}
.note{margin-top:10px;font-size:12px;color:var(--text,#334155)}
@media(max-width:660px){
  .mslx-main{padding:16px}
  .mslx-mode-card{padding:14px;gap:12px}
  .preset-group{flex-direction:column;gap:4px}
  .preset-group-label{width:auto;padding-top:0}
}
</style>
