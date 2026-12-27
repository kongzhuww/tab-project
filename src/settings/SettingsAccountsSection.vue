<template>
  <section class="settings-panel">
    <!-- GitHub 账号与访问令牌 -->
    <div class="settings-subgroup">
      <div class="settings-subgroup-title">
        <span>{{ t('settings.accounts.github.title') }}</span>
      </div>

      <p class="hint" style="margin: 0 0 12px;">
        {{ t('settings.accounts.github.desc') }}
      </p>

      <div v-if="!ghReady" class="gh-settings-retry-row">
        <button type="button" class="btn-secondary" :disabled="ghLoading || !active" @click="readGitHubSettings">
          {{ ghLoading ? t('settings.accounts.common.loading') : t('settings.accounts.common.retry') }}
        </button>
      </div>

      <div class="fields-grid">
        <div class="field">
          <label for="settings-gh-user">{{ t('settings.accounts.github.userLabel') }}</label>
          <input
            id="settings-gh-user"
            v-model="ghForm.ghUser"
            type="text"
            :placeholder="t('settings.accounts.github.userPlaceholder')"
            autocomplete="off"
            :disabled="!ghReady || ghSaving || ghTesting"
          />
          <p class="hint">{{ t('settings.accounts.github.userHint') }}</p>
        </div>

        <div class="field">
          <label for="settings-gh-token">{{ t('settings.accounts.github.tokenLabel') }}</label>
          <div class="token-input-wrap">
            <input
              id="settings-gh-token"
              v-model="ghForm.ghToken"
              :type="showGhToken ? 'text' : 'password'"
              placeholder="ghp_... / github_pat_..."
              autocomplete="off"
              :disabled="!ghReady || ghSaving || ghTesting"
            />
            <button
              type="button"
              class="token-toggle-btn"
              :aria-label="showGhToken ? t('settings.accounts.github.hideToken') : t('settings.accounts.github.showToken')"
              :aria-pressed="showGhToken"
              :disabled="!ghReady || ghSaving || ghTesting"
              @click="showGhToken = !showGhToken"
            >
              {{ showGhToken ? t('settings.accounts.common.hide') : t('settings.accounts.common.show') }}
            </button>
          </div>
          <p class="hint">
            <a href="https://github.com/settings/tokens" target="_blank" rel="noopener noreferrer" class="account-ext-link">
              {{ t('settings.accounts.github.manageToken') }}
            </a>
          </p>
        </div>
      </div>

      <div class="account-actions-row">
        <button
          type="button"
          class="btn-secondary"
          :disabled="!ghReady || ghSaving || ghTesting"
          @click="testConnection"
        >
          {{ ghTesting ? t('settings.accounts.github.testing') : t('settings.accounts.github.test') }}
        </button>

        <button
          type="button"
          class="btn-save-green"
          :disabled="!ghReady || ghSaving || ghTesting"
          @click="saveGitHub"
        >
          {{ ghSaving ? t('settings.accounts.common.saving') : t('settings.accounts.github.save') }}
        </button>
      </div>

      <div v-if="ghTestResult" class="account-feedback" :class="ghTestResult.success ? 'is-success' : 'is-error'" role="status">
        <span>{{ ghTestResult.message }}</span>
        <span v-if="ghTestResult.rateLimit" class="account-rate">
          {{ t('settings.accounts.github.rateLimit', { remaining: ghTestResult.rateLimit.remaining, limit: ghTestResult.rateLimit.limit }) }}
        </span>
      </div>

      <p v-if="ghMessage" class="account-save-msg" role="status">{{ ghMessage }}</p>
    </div>

    <!-- Todoist API Token -->
    <div class="settings-subgroup">
      <div class="settings-subgroup-title">
        <span>{{ t('settings.accounts.todoist.title') }}</span>
      </div>

      <p class="hint" style="margin: 0 0 12px;">
        {{ t('settings.accounts.todoist.desc') }}
      </p>

      <div v-if="!todoReady" class="gh-settings-retry-row">
        <button type="button" class="btn-secondary" :disabled="todoLoading || !active" @click="readTodoistSettings">
          {{ todoLoading ? t('settings.accounts.common.loading') : t('settings.accounts.common.retry') }}
        </button>
      </div>

      <div class="fields-grid">
        <div class="field full-width">
          <label for="settings-todoist-token">Todoist API Token</label>
          <div class="token-input-wrap">
            <input
              id="settings-todoist-token"
              v-model="todoToken"
              :type="showTodoToken ? 'text' : 'password'"
              :placeholder="t('settings.accounts.todoist.tokenPlaceholder')"
              autocomplete="off"
              :disabled="!todoReady || todoSaving"
            />
            <button
              type="button"
              class="token-toggle-btn"
              :aria-label="showTodoToken ? t('settings.accounts.todoist.hideToken') : t('settings.accounts.todoist.showToken')"
              :aria-pressed="showTodoToken"
              :disabled="!todoReady || todoSaving"
              @click="showTodoToken = !showTodoToken"
            >
              {{ showTodoToken ? t('settings.accounts.common.hide') : t('settings.accounts.common.show') }}
            </button>
          </div>
          <p class="hint">
            <a
              href="https://app.todoist.com/app/settings/integrations/developer"
              target="_blank"
              rel="noopener noreferrer"
              class="account-ext-link"
            >
              {{ t('settings.accounts.todoist.getToken') }}
            </a>
          </p>
        </div>
      </div>

      <div class="account-actions-row">
        <button
          type="button"
          class="btn-save-green"
          :disabled="!todoReady || todoSaving"
          @click="saveTodoist"
        >
          {{ todoSaving ? t('settings.accounts.common.saving') : t('settings.accounts.todoist.save') }}
        </button>
      </div>

      <p v-if="todoMessage" class="account-save-msg" role="status">{{ todoMessage }}</p>
    </div>

    <!-- 自备语音转写 (ASR) API -->
    <div class="settings-subgroup">
      <div class="settings-subgroup-title asr-title-row">
        <span>{{ t('settings.accounts.asr.title') }}</span>
        <div ref="asrHelpRef" class="asr-help-anchor">
          <button
            type="button"
            class="asr-help-btn"
            :aria-label="t('settings.accounts.asr.helpAria')"
            :aria-expanded="showAsrHelp"
            :title="t('settings.accounts.asr.helpTitle')"
            @click="showAsrHelp = !showAsrHelp"
          >
            ?
          </button>
          <div v-if="showAsrHelp" class="asr-help-popover" role="region" :aria-label="t('settings.accounts.asr.helpRegionAria')">
            <div class="asr-help-head">
              <strong>{{ t('settings.accounts.asr.helpHead') }}</strong>
              <span class="asr-help-note">{{ t('settings.accounts.asr.helpNote') }}</span>
            </div>
            <div v-for="preset in ASR_PRESETS" :key="preset.id" class="asr-preset-item">
              <div class="asr-preset-info">
                <a :href="preset.url" target="_blank" rel="noopener noreferrer" class="account-ext-link">
                  {{ preset.name }} ↗
                </a>
                <small>{{ preset.model }} · {{ preset.note }}</small>
              </div>
              <button
                type="button"
                class="btn-secondary asr-preset-apply"
                :disabled="!asrReady || asrSaving"
                @click="applyAsrPreset(preset)"
              >
                {{ t('settings.accounts.asr.apply') }}
              </button>
            </div>
            <p class="asr-help-foot">{{ t('settings.accounts.asr.helpFootPrefix') }} <code>mlx-whisper</code> / <code>whisper.cpp</code> {{ t('settings.accounts.asr.helpFootSuffix') }}</p>
          </div>
        </div>
      </div>

      <p class="hint" style="margin: 0 0 12px;">
        {{ t('settings.accounts.asr.desc') }}
      </p>

      <div v-if="!asrReady" class="gh-settings-retry-row">
        <button type="button" class="btn-secondary" :disabled="asrLoading || !active" @click="readAsrSettings">
          {{ asrLoading ? t('settings.accounts.common.loading') : t('settings.accounts.common.retry') }}
        </button>
      </div>

      <SettingsRow
        class="asr-switch-row"
        :title="t('settings.accounts.asr.enableTitle')"
        :description="t('settings.accounts.asr.enableDesc')"
      >
        <AppSwitch
          v-model="asrForm.enabled"
          :aria-label="t('settings.accounts.asr.enableTitle')"
          :disabled="!asrReady || asrSaving"
        />
      </SettingsRow>

      <div class="fields-grid">

        <div class="field">
          <label for="settings-asr-endpoint">{{ t('settings.accounts.asr.endpointLabel') }}</label>
          <input
            id="settings-asr-endpoint"
            v-model="asrForm.endpoint"
            type="url"
            :placeholder="t('settings.accounts.asr.endpointPlaceholder')"
            autocomplete="off"
            :disabled="!asrReady || asrSaving"
          />
        </div>

        <div class="field">
          <label for="settings-asr-model">{{ t('settings.accounts.asr.modelLabel') }}</label>
          <input
            id="settings-asr-model"
            v-model="asrForm.model"
            type="text"
            placeholder="whisper-1"
            autocomplete="off"
            :disabled="!asrReady || asrSaving"
          />
        </div>

        <div class="field full-width">
          <label for="settings-asr-key">API Key</label>
          <div class="token-input-wrap">
            <input
              id="settings-asr-key"
              v-model="asrForm.apiKey"
              :type="showAsrKey ? 'text' : 'password'"
              :placeholder="t('settings.accounts.asr.keyPlaceholder')"
              autocomplete="off"
              :disabled="!asrReady || asrSaving"
            />
            <button
              type="button"
              class="token-toggle-btn"
              :aria-label="showAsrKey ? t('settings.accounts.asr.hideKey') : t('settings.accounts.asr.showKey')"
              :aria-pressed="showAsrKey"
              :disabled="!asrReady || asrSaving"
              @click="showAsrKey = !showAsrKey"
            >
              {{ showAsrKey ? t('settings.accounts.common.hide') : t('settings.accounts.common.show') }}
            </button>
          </div>
        </div>
      </div>

      <div class="account-actions-row">
        <button
          type="button"
          class="btn-secondary"
          :disabled="!asrReady || asrSaving"
          @click="resetAsr"
        >
          {{ t('settings.accounts.asr.clear') }}
        </button>
        <button
          type="button"
          class="btn-save-green"
          :disabled="!asrReady || asrSaving"
          @click="saveAsr"
        >
          {{ asrSaving ? t('settings.accounts.common.saving') : t('settings.accounts.asr.save') }}
        </button>
      </div>

      <p v-if="asrMessage" class="account-save-msg" role="status">{{ asrMessage }}</p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";
import { t } from "../i18n";
import { gitHubService } from "../services/github.service";
import { todoistService } from "../services/todoist.service";
import { clearAsrConfig, DEFAULT_ASR_CONFIG, loadAsrConfig, saveAsrConfig } from "../services/asr-config";
import { AppSwitch } from "../sdk/ui";
import SettingsRow from "./SettingsRow.vue";

const props = withDefaults(defineProps<{ active?: boolean }>(), { active: false });

// ---------------- GitHub Account State ----------------
const showGhToken = ref(false);
const ghReady = ref(false);
const ghLoading = ref(false);
const ghTesting = ref(false);
const ghSaving = ref(false);
const ghMessage = ref("");
const ghTestResult = ref<{
  success: boolean;
  message: string;
  rateLimit?: { remaining: number; limit: number };
} | null>(null);

const ghForm = reactive({ ghUser: "", ghToken: "" });

let ghInitial: { ghUser: string; ghToken: string } | undefined;
let disposed = false;
let testRequest: AbortController | undefined;
let testTimeout: number | undefined;
let ghReadVersion = 0;

// ---------------- Todoist Account State ----------------
const showTodoToken = ref(false);
const todoReady = ref(false);
const todoLoading = ref(false);
const todoSaving = ref(false);
const todoMessage = ref("");
const todoToken = ref("");
let todoInitial = "";
let todoReadVersion = 0;

// ---------------- ASR API State ----------------
const showAsrKey = ref(false);
const showAsrHelp = ref(false);
const asrHelpRef = ref<HTMLElement | null>(null);
const asrReady = ref(false);
const asrLoading = ref(false);
const asrSaving = ref(false);
const asrMessage = ref("");
const asrForm = reactive({ ...DEFAULT_ASR_CONFIG });
let asrReadVersion = 0;

interface AsrPreset {
  id: string;
  name: string;
  url: string;
  endpoint: string;
  model: string;
  note: string;
}

const ASR_PRESETS = computed<AsrPreset[]>(() => [
  {
    id: "siliconflow",
    name: t("settings.accounts.asr.preset.siliconflow.name"),
    url: "https://cloud.siliconflow.cn/account/ak",
    endpoint: "https://api.siliconflow.cn/v1/audio/transcriptions",
    model: "FunAudioLLM/SenseVoiceSmall",
    note: t("settings.accounts.asr.preset.siliconflow.note")
  },
  {
    id: "groq",
    name: "Groq",
    url: "https://console.groq.com/keys",
    endpoint: "https://api.groq.com/openai/v1/audio/transcriptions",
    model: "whisper-large-v3-turbo",
    note: t("settings.accounts.asr.preset.groq.note")
  },
  {
    id: "openai",
    name: "OpenAI",
    url: "https://platform.openai.com/api-keys",
    endpoint: "https://api.openai.com/v1/audio/transcriptions",
    model: "whisper-1",
    note: t("settings.accounts.asr.preset.openai.note")
  }
]);

function applyAsrPreset(preset: AsrPreset) {
  asrForm.endpoint = preset.endpoint;
  asrForm.model = preset.model;
  showAsrHelp.value = false;
  asrMessage.value = t("settings.accounts.asr.presetApplied", { name: preset.name });
}

function handleAsrHelpOutside(event: MouseEvent) {
  if (!showAsrHelp.value) return;
  const target = event.target as Node | null;
  if (asrHelpRef.value && target && !asrHelpRef.value.contains(target)) {
    showAsrHelp.value = false;
  }
}

function handleAsrHelpEsc(event: KeyboardEvent) {
  if (event.key === "Escape" && showAsrHelp.value) {
    showAsrHelp.value = false;
  }
}

async function readGitHubSettings() {
  if (disposed || !props.active || ghLoading.value || ghSaving.value) return;
  const version = ++ghReadVersion;
  ghLoading.value = true;
  try {
    const creds = await gitHubService.loadAccountCredentials();
    if (disposed || !props.active || version !== ghReadVersion) return;
    ghForm.ghUser = creds.ghUser;
    ghForm.ghToken = creds.ghToken;
    ghInitial = { ...creds };
    ghReady.value = true;
    ghMessage.value = "";
  } catch {
    if (!disposed && props.active && version === ghReadVersion) {
      ghReady.value = false;
      ghMessage.value = t("settings.accounts.github.readFailed");
    }
  } finally {
    if (version === ghReadVersion) ghLoading.value = false;
  }
}

async function readTodoistSettings() {
  if (disposed || !props.active || todoLoading.value || todoSaving.value) return;
  const version = ++todoReadVersion;
  todoLoading.value = true;
  try {
    const value = await todoistService.loadAccountToken();
    if (disposed || !props.active || version !== todoReadVersion) return;
    todoInitial = value;
    todoToken.value = value;
    todoReady.value = true;
    todoMessage.value = "";
  } catch {
    if (!disposed && props.active && version === todoReadVersion) {
      todoReady.value = false;
      todoMessage.value = t("settings.accounts.todoist.readFailed");
    }
  } finally {
    if (version === todoReadVersion) todoLoading.value = false;
  }
}

function pauseTests() {
  clearTimeout(testTimeout);
  testTimeout = undefined;
  testRequest?.abort();
  testRequest = undefined;
  if (ghTesting.value) {
    ghTesting.value = false;
    ghTestResult.value = { success: false, message: t("settings.accounts.github.testCancelled") };
  }
}

watch(
  () => props.active,
  (visible) => {
    if (visible) {
      void readGitHubSettings();
      void readTodoistSettings();
      void readAsrSettings();
    } else {
      ++ghReadVersion;
      ++todoReadVersion;
      ++asrReadVersion;
      ghLoading.value = false;
      todoLoading.value = false;
      asrLoading.value = false;
      pauseTests();
      showGhToken.value = false;
      showTodoToken.value = false;
      showAsrKey.value = false;
      showAsrHelp.value = false;
    }
  },
  { immediate: true, flush: "sync" }
);

onMounted(() => {
  document.addEventListener("mousedown", handleAsrHelpOutside);
  document.addEventListener("keydown", handleAsrHelpEsc);
});

onBeforeUnmount(() => {
  disposed = true;
  ++ghReadVersion;
  ++todoReadVersion;
  ++asrReadVersion;
  document.removeEventListener("mousedown", handleAsrHelpOutside);
  document.removeEventListener("keydown", handleAsrHelpEsc);
  pauseTests();
});

async function testConnection() {
  if (disposed || !props.active || !ghReady.value || ghTesting.value || ghSaving.value) return;
  const user = ghForm.ghUser.trim();
  const token = ghForm.ghToken.trim();
  if (!user && !token) {
    ghMessage.value = t("settings.accounts.github.missingInput");
    return;
  }
  ghTesting.value = true;
  ghTestResult.value = null;
  ghMessage.value = "";
  const request = new AbortController();
  testRequest = request;
  const timeout = window.setTimeout(() => request.abort(), 10000);
  testTimeout = timeout;
  try {
    const result = await gitHubService.verifyAccountCredentials(user, token, request.signal);
    if (disposed || !props.active || testRequest !== request) return;
    ghTestResult.value = {
      success: true,
      message: t("settings.accounts.github.connectOk", { login: result.login }),
      rateLimit: result.rateLimit
        ? { remaining: result.rateLimit.remaining ?? 0, limit: result.rateLimit.limit ?? 0 }
        : undefined,
    };
    if (!user && !ghForm.ghUser.trim() && ghForm.ghToken.trim() === token && result.login) {
      ghForm.ghUser = result.login;
    }
  } catch (error) {
    if (!disposed && props.active && testRequest === request) {
      ghTestResult.value = {
        success: false,
        message: error instanceof Error && error.message ? error.message : t("settings.accounts.github.connectFailed"),
      };
    }
  } finally {
    clearTimeout(timeout);
    if (testRequest === request) {
      testRequest = undefined;
      testTimeout = undefined;
      ghTesting.value = false;
    }
  }
}

async function saveGitHub() {
  if (disposed || !props.active || !ghReady.value || !ghInitial || ghSaving.value || ghTesting.value) return;
  const accountEdited = ghForm.ghUser !== ghInitial.ghUser || ghForm.ghToken !== ghInitial.ghToken;
  if (accountEdited && !ghForm.ghUser.trim() && !ghForm.ghToken.trim()) {
    ghMessage.value = t("settings.accounts.github.saveEmpty");
    return;
  }
  ghSaving.value = true;
  try {
    const result = await gitHubService.saveAccountCredentials(
      { ghUser: ghForm.ghUser, ghToken: ghForm.ghToken },
      ghInitial
    );
    if (disposed) return;
    ghInitial = { ...result.credentials };
    ghForm.ghUser = result.credentials.ghUser;
    ghForm.ghToken = result.credentials.ghToken;
    ghMessage.value = result.accountChanged
      ? t("settings.accounts.github.savedSynced")
      : t("settings.accounts.github.saved");
  } catch (error) {
    ghMessage.value = error instanceof Error && error.message
      ? error.message
      : t("settings.accounts.github.saveFailed");
  } finally {
    ghSaving.value = false;
  }
}

async function saveTodoist() {
  if (disposed || !props.active || !todoReady.value || todoSaving.value) return;
  todoSaving.value = true;
  todoMessage.value = "";
  try {
    if (todoToken.value !== todoInitial) {
      await todoistService.saveAccountToken(todoToken.value);
      todoInitial = todoToken.value.trim();
      todoToken.value = todoInitial;
      todoMessage.value = t("settings.accounts.todoist.savedSynced");
    } else {
      todoMessage.value = t("settings.accounts.todoist.unchanged");
    }
  } catch (error: any) {
    todoMessage.value = error?.message || t("settings.accounts.todoist.saveFailed");
  } finally {
    todoSaving.value = false;
  }
}

async function readAsrSettings() {
  if (disposed || !props.active || asrLoading.value || asrSaving.value) return;
  const version = ++asrReadVersion;
  asrLoading.value = true;
  try {
    const cfg = await loadAsrConfig();
    if (disposed || !props.active || version !== asrReadVersion) return;
    Object.assign(asrForm, cfg);
    asrReady.value = true;
    asrMessage.value = "";
  } catch {
    if (!disposed && props.active && version === asrReadVersion) {
      asrReady.value = false;
      asrMessage.value = t("settings.accounts.asr.readFailed");
    }
  } finally {
    if (version === asrReadVersion) asrLoading.value = false;
  }
}

async function saveAsr() {
  if (disposed || !props.active || !asrReady.value || asrSaving.value) return;
  asrSaving.value = true;
  asrMessage.value = "";
  try {
    const saved = await saveAsrConfig({ ...asrForm });
    Object.assign(asrForm, saved);
    asrMessage.value = t("settings.accounts.asr.saved");
  } catch (error: any) {
    asrMessage.value = error?.message || t("settings.accounts.asr.saveFailed");
  } finally {
    asrSaving.value = false;
  }
}

async function resetAsr() {
  if (disposed || !props.active || !asrReady.value || asrSaving.value) return;
  asrSaving.value = true;
  asrMessage.value = "";
  try {
    await clearAsrConfig();
    Object.assign(asrForm, DEFAULT_ASR_CONFIG);
    showAsrKey.value = false;
    asrMessage.value = t("settings.accounts.asr.cleared");
  } catch {
    asrMessage.value = t("settings.accounts.asr.clearFailed");
  } finally {
    asrSaving.value = false;
  }
}
</script>

<style scoped>
.gh-settings-retry-row {
  margin-bottom: 12px;
}

.asr-switch-row {
  margin-bottom: 14px;
}

.asr-title-row {
  align-items: center;
}

.asr-help-anchor {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.asr-help-btn {
  display: inline-grid;
  width: 18px;
  height: 18px;
  padding: 0;
  place-items: center;
  border: 1px solid var(--border);
  border-radius: 50%;
  background: var(--surface);
  color: var(--muted);
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  transition: color 0.15s ease, border-color 0.15s ease;
}

.asr-help-btn:hover,
.asr-help-btn[aria-expanded="true"] {
  color: var(--brand-accent);
  border-color: var(--brand-accent);
}

.asr-help-popover {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  z-index: 40;
  width: min(360px, 78vw);
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--panel);
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.16);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.asr-help-head {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.asr-help-head strong {
  font-size: 12.5px;
  color: var(--heading);
}

.asr-help-note,
.asr-help-foot {
  margin: 0;
  font-size: 11px;
  font-weight: 400;
  color: var(--muted);
  line-height: 1.4;
}

.asr-preset-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: 9px;
  background: var(--surface);
}

.asr-preset-info {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 12px;
}

.asr-preset-info small {
  font-size: 11px;
  font-weight: 400;
  color: var(--muted);
}

.asr-preset-apply {
  flex-shrink: 0;
  height: 28px;
  padding: 0 10px;
  font-size: 11.5px;
}

.token-input-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.token-input-wrap input {
  padding-right: 54px !important;
}

.token-toggle-btn {
  position: absolute;
  right: 6px;
  top: 50%;
  transform: translateY(-50%);
  height: 26px;
  padding: 0 8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--muted);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}

.token-toggle-btn:hover:not(:disabled) {
  color: var(--brand-accent);
  background: rgba(2, 132, 199, 0.1);
}

.account-ext-link {
  color: var(--brand-accent);
  text-decoration: none;
  font-weight: 600;
}

.account-ext-link:hover {
  text-decoration: underline;
}

.account-actions-row {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 14px;
}

.account-feedback {
  margin-top: 12px;
  padding: 9px 12px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 500;
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  border: 1px solid var(--border);
}

.account-feedback.is-success {
  color: #15803d;
  background: rgba(22, 163, 74, 0.09);
  border-color: rgba(22, 163, 74, 0.25);
}

.account-feedback.is-error {
  color: var(--tp-surface-danger);
  background: rgba(220, 38, 38, 0.08);
  border-color: rgba(220, 38, 38, 0.25);
}

.account-rate {
  color: var(--muted);
}

.account-save-msg {
  margin: 10px 0 0;
  font-size: 12px;
  color: var(--text);
}
</style>
