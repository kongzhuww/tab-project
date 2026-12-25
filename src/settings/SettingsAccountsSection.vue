<template>
  <section class="settings-panel">
    <!-- GitHub 账号与访问令牌 -->
    <div class="settings-subgroup">
      <div class="settings-subgroup-title">
        <span>GitHub 账号</span>
      </div>

      <p class="hint" style="margin: 0 0 12px;">
        用于读取 Star 收藏、通知及提高 API 请求额度；本地分组分类无需 Lists 写权限。
      </p>

      <div v-if="!ghReady" class="gh-settings-retry-row">
        <button type="button" class="btn-secondary" :disabled="ghLoading || !active" @click="readGitHubSettings">
          {{ ghLoading ? "正在读取设置…" : "重试读取设置" }}
        </button>
      </div>

      <div class="fields-grid">
        <div class="field">
          <label for="settings-gh-user">用户名</label>
          <input
            id="settings-gh-user"
            v-model="ghForm.ghUser"
            type="text"
            placeholder="例如：octocat（Token 可单独使用）"
            autocomplete="off"
            :disabled="!ghReady || ghSaving || ghTesting"
          />
          <p class="hint">仅填写用户名可公开读取 Star；配合 Token 可获得更高额度及通知读取权限。</p>
        </div>

        <div class="field">
          <label for="settings-gh-token">个人访问令牌</label>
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
              :aria-label="showGhToken ? '隐藏 GitHub 令牌' : '显示 GitHub 令牌'"
              :aria-pressed="showGhToken"
              :disabled="!ghReady || ghSaving || ghTesting"
              @click="showGhToken = !showGhToken"
            >
              {{ showGhToken ? "隐藏" : "显示" }}
            </button>
          </div>
          <p class="hint">
            <a href="https://github.com/settings/tokens" target="_blank" rel="noopener noreferrer" class="account-ext-link">
              前往 GitHub 管理 Token ↗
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
          {{ ghTesting ? "验证连接中…" : "测试连接" }}
        </button>

        <button
          type="button"
          class="btn-save-green"
          :disabled="!ghReady || ghSaving || ghTesting"
          @click="saveGitHub"
        >
          {{ ghSaving ? "保存中…" : "保存 GitHub 凭据" }}
        </button>
      </div>

      <div v-if="ghTestResult" class="account-feedback" :class="ghTestResult.success ? 'is-success' : 'is-error'" role="status">
        <span>{{ ghTestResult.message }}</span>
        <span v-if="ghTestResult.rateLimit" class="account-rate">
          （剩余额度 {{ ghTestResult.rateLimit.remaining }}/{{ ghTestResult.rateLimit.limit }}）
        </span>
      </div>

      <p v-if="ghMessage" class="account-save-msg" role="status">{{ ghMessage }}</p>
    </div>

    <!-- Todoist API Token -->
    <div class="settings-subgroup">
      <div class="settings-subgroup-title">
        <span>Todoist 账号</span>
      </div>

      <p class="hint" style="margin: 0 0 12px;">
        配置保存于本地浏览器；连接 Todoist 服务同步任务时，必要的请求凭据会发送给 Todoist 官方接口。
      </p>

      <div v-if="!todoReady" class="gh-settings-retry-row">
        <button type="button" class="btn-secondary" :disabled="todoLoading || !active" @click="readTodoistSettings">
          {{ todoLoading ? "正在读取设置…" : "重试读取设置" }}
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
              placeholder="粘贴 Todoist 开发者集成 API Token..."
              autocomplete="off"
              :disabled="!todoReady || todoSaving"
            />
            <button
              type="button"
              class="token-toggle-btn"
              :aria-label="showTodoToken ? '隐藏 Todoist 令牌' : '显示 Todoist 令牌'"
              :aria-pressed="showTodoToken"
              :disabled="!todoReady || todoSaving"
              @click="showTodoToken = !showTodoToken"
            >
              {{ showTodoToken ? "隐藏" : "显示" }}
            </button>
          </div>
          <p class="hint">
            <a
              href="https://app.todoist.com/app/settings/integrations/developer"
              target="_blank"
              rel="noopener noreferrer"
              class="account-ext-link"
            >
              前往获取 Todoist Token ↗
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
          {{ todoSaving ? "保存中…" : "保存 Todoist 凭据" }}
        </button>
      </div>

      <p v-if="todoMessage" class="account-save-msg" role="status">{{ todoMessage }}</p>
    </div>

    <!-- 自备语音转写 (ASR) API -->
    <div class="settings-subgroup">
      <div class="settings-subgroup-title">
        <span>语音转写 (ASR) API</span>
      </div>

      <p class="hint" style="margin: 0 0 12px;">
        仅在你显式触发转写、且视频既无字幕也无 B站官方 AI 总结时作为兜底调用；默认关闭，绝不自动运行或消耗额度，凭据仅保存于本地浏览器。
      </p>

      <div v-if="!asrReady" class="gh-settings-retry-row">
        <button type="button" class="btn-secondary" :disabled="asrLoading || !active" @click="readAsrSettings">
          {{ asrLoading ? "正在读取设置…" : "重试读取设置" }}
        </button>
      </div>

      <div class="fields-grid">
        <div class="field full-width">
          <label class="asr-enable-row" for="settings-asr-enabled">
            <input
              id="settings-asr-enabled"
              v-model="asrForm.enabled"
              type="checkbox"
              :disabled="!asrReady || asrSaving"
            />
            <span>允许在手动触发时调用自备 ASR 接口转写无字幕视频</span>
          </label>
        </div>

        <div class="field">
          <label for="settings-asr-endpoint">接口地址（兼容 OpenAI 转写格式）</label>
          <input
            id="settings-asr-endpoint"
            v-model="asrForm.endpoint"
            type="url"
            placeholder="例如：https://api.openai.com/v1/audio/transcriptions"
            autocomplete="off"
            :disabled="!asrReady || asrSaving"
          />
        </div>

        <div class="field">
          <label for="settings-asr-model">模型名称</label>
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
              placeholder="sk-...（仅保存于本地浏览器，不会通过只读 IPC 暴露）"
              autocomplete="off"
              :disabled="!asrReady || asrSaving"
            />
            <button
              type="button"
              class="token-toggle-btn"
              :aria-label="showAsrKey ? '隐藏 ASR API Key' : '显示 ASR API Key'"
              :aria-pressed="showAsrKey"
              :disabled="!asrReady || asrSaving"
              @click="showAsrKey = !showAsrKey"
            >
              {{ showAsrKey ? "隐藏" : "显示" }}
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
          清除配置
        </button>
        <button
          type="button"
          class="btn-save-green"
          :disabled="!asrReady || asrSaving"
          @click="saveAsr"
        >
          {{ asrSaving ? "保存中…" : "保存 ASR 设置" }}
        </button>
      </div>

      <p v-if="asrMessage" class="account-save-msg" role="status">{{ asrMessage }}</p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { onBeforeUnmount, reactive, ref, watch } from "vue";
import { gitHubService } from "../services/github.service";
import { todoistService } from "../services/todoist.service";
import { clearAsrConfig, DEFAULT_ASR_CONFIG, loadAsrConfig, saveAsrConfig } from "../services/asr-config";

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
const asrReady = ref(false);
const asrLoading = ref(false);
const asrSaving = ref(false);
const asrMessage = ref("");
const asrForm = reactive({ ...DEFAULT_ASR_CONFIG });
let asrReadVersion = 0;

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
      ghMessage.value = "读取 GitHub 设置失败，已禁止保存；请重试读取。";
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
      todoMessage.value = "读取 Todoist Token 失败，请重试读取。";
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
    ghTestResult.value = { success: false, message: "已取消验证。" };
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
    }
  },
  { immediate: true, flush: "sync" }
);

onBeforeUnmount(() => {
  disposed = true;
  ++ghReadVersion;
  ++todoReadVersion;
  pauseTests();
});

async function testConnection() {
  if (disposed || !props.active || !ghReady.value || ghTesting.value || ghSaving.value) return;
  const user = ghForm.ghUser.trim();
  const token = ghForm.ghToken.trim();
  if (!user && !token) {
    ghMessage.value = "请填写用户名或 Token。";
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
      message: `连接成功：@${result.login}`,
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
        message: error instanceof Error && error.message ? error.message : "连接已取消或超时，请重试。",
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
    ghMessage.value = "请至少填写用户名或 Token；如需清除请留空旧配置后再试。";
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
      ? "GitHub 账号设置已保存并同步刷新。"
      : "GitHub 账号设置已保存。";
  } catch (error) {
    ghMessage.value = error instanceof Error && error.message
      ? error.message
      : "保存失败，请重试。";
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
      todoMessage.value = "Todoist 凭据已保存并同步刷新。";
    } else {
      todoMessage.value = "Todoist Token 未变动。";
    }
  } catch (error: any) {
    todoMessage.value = error?.message || "保存失败，请检查输入的 Token。";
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
      asrMessage.value = "读取 ASR 设置失败，请重试读取。";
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
    asrMessage.value = "ASR 设置已保存于本地浏览器。";
  } catch (error: any) {
    asrMessage.value = error?.message || "保存失败，请检查输入的接口地址。";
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
    asrMessage.value = "已清除本地 ASR 配置。";
  } catch {
    asrMessage.value = "清除失败，请重试。";
  } finally {
    asrSaving.value = false;
  }
}
</script>

<style scoped>
.gh-settings-retry-row {
  margin-bottom: 12px;
}

.asr-enable-row {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  color: var(--text);
  font-weight: 500;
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
