<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { attachNestedWheelScroll } from "../toolkit";
import { CustomSelect } from "../sdk/ui";
import { onImeEnter } from "../core/ime-keyboard";
import {
  fetchOpenAiCompatibleModels,
  listEnabledModelPool,
  loadConfig,
  resolveProviderEndpoint,
  streamOpenAiCompatible,
  type ByokConfig,
  type ChatMessage,
  type ModelPoolEntry
} from "../services/byok.service";
import {
  listPiModels,
  loadNativeBridgeConfig,
  pingNativeHost,
  runLocalAgent,
  type AcpProfile,
  type DiscoveredLocalAgent,
  type NativeBridgeConfig,
  type PiModelInfo
} from "../services/native-bridge.service";
import { saveArticleFromBackground } from "../backpack/article-background";
import { defineResilientAsyncComponent } from "../core/resilient-async-component";
import MessageMarkdown from "../ai-workspace/MessageMarkdown.vue";
import {
  buildApiTargetOptions,
  buildNativeTargetOptions,
  isApiTarget,
  parseAiTarget,
  resolveTargetContextWindow,
  resolveTargetDisplayModel,
  resolveTargetProviderLabel,
  type AiTargetOption
} from "../ai-workspace/ai-target-catalog";
import {
  buildSessionTelemetry,
  type HudTurnInput,
  type MessageUsageMetrics
} from "../ai-workspace/token-hud";
const TokenHudPopover = defineResilientAsyncComponent(() => import("../ai-workspace/TokenHudPopover.vue"));
import {
  buildPiCrossPageHandoff,
  buildSidepanelAiPrompt,
  computePageContextFingerprint,
  normalizeBasePageUrl,
  readActivePageContext,
  trimApiHistoryMessages,
  type SidePanelPageContext
} from "./page-context";
import {
  buildBrowserControlSystemBlock,
  detachCdp,
  executeBrowserAction,
  highlightTargetElement,
  isMutatingBrowserAction,
  parseBrowserActionFromReply,
  scanInteractiveElements,
  type BrowserAction,
  type InteractiveElementInfo
} from "./browser-agent";
import {
  useSidePanelSession,
  type SidePanelChatMsg
} from "./useSidePanelSession";

const TARGET_STORAGE_KEY = "lw_sidepanel_ai_target_v1";

const props = defineProps<{ active: boolean }>();
const emit = defineEmits<{ (e: "notify", message: string, isError?: boolean): void }>();

const byokConfig = ref<ByokConfig | null>(null);
const modelPool = ref<ModelPoolEntry[]>([]);
const availableApiModels = ref<string[]>([]);
const nativeConfig = ref<NativeBridgeConfig | null>(null);
const nativeConnected = ref(false);
const piAvailable = ref(false);
const piModels = ref<PiModelInfo[]>([]);
const nativeAgents = ref<DiscoveredLocalAgent[]>([]);
const acpProfiles = ref<AcpProfile[]>([]);

// Format: "pool::<providerId>::<modelId>" | "pi::<modelId>" | "native::<agentId>" | legacy "api::<modelId>"
const selectedTarget = ref("");
const loadingModels = ref(false);
const pageCtx = ref<SidePanelPageContext | null>(null);
const pageElements = ref<InteractiveElementInfo[]>([]);
const readingPage = ref(false);

const inputDraft = ref("");
const streaming = ref(false);
const chatListRef = ref<HTMLElement | null>(null);
const hudOpen = ref(false);
const hudBtnRef = ref<HTMLElement | null>(null);
const hudAnchorRect = ref<{ left: number; right: number; top: number; bottom: number } | null>(null);
const hudAlign = ref<"left" | "right">("right");
let abortCtrl: AbortController | null = null;
const {
  messages,
  getNativeSessionId,
  setNativeSessionId,
  getLastSentPageKey,
  setLastSentPageKey,
  getLastPiPageUrl,
  setLastPiPageUrl,
  restoreChatSession,
  persistChatSession,
  onChromeSessionChanged
} = useSidePanelSession(streaming);

const nativeTargetOptions = computed<AiTargetOption[]>(() =>
  buildNativeTargetOptions({
    connected: nativeConnected.value,
    piAvailable: piAvailable.value,
    piModels: piModels.value,
    agents: nativeAgents.value,
    acpProfiles: acpProfiles.value
  })
);

const apiTargetOptions = computed<AiTargetOption[]>(() =>
  buildApiTargetOptions({
    modelPool: modelPool.value,
    byokConfig: byokConfig.value,
    availableApiModels: availableApiModels.value
  })
);

const hasAnyEngine = computed(() => nativeTargetOptions.value.length > 0 || apiTargetOptions.value.length > 0);

const pageStatusText = computed(() => {
  if (readingPage.value) return "正在读取当前网页…";
  if (!pageCtx.value) return "点击「读取」附带网页内容";
  if (pageCtx.value.ok) {
    const title = pageCtx.value.title || pageCtx.value.url;
    return pageCtx.value.selection
      ? `已读取：${title}（含划选 ${pageCtx.value.selection.length} 字）`
      : `已读取：${title}（${pageCtx.value.charCount} 字）`;
  }
  return pageCtx.value.error || "当前页面不可读取，仍可直接聊天";
});

async function refreshModelsAndProviders(fetchRemote = false) {
  loadingModels.value = true;
  try {
    const [cfg, pool, nCfg, ping] = await Promise.all([
      loadConfig().catch(() => null),
      listEnabledModelPool().catch(() => []),
      loadNativeBridgeConfig().catch(() => null),
      pingNativeHost().catch(() => null)
    ]);

    byokConfig.value = cfg;
    modelPool.value = pool;
    if (cfg?.models?.length) availableApiModels.value = [...cfg.models];

    nativeConfig.value = nCfg;
    nativeConnected.value = Boolean(ping?.ok);
    piAvailable.value = Boolean(ping?.piAvailable || ping?.agents?.some((a) => a.id === "pi" && a.installed));
    nativeAgents.value = Array.isArray(ping?.agents) ? ping.agents : [];
    acpProfiles.value = Array.isArray(nCfg?.acpProfiles) ? nCfg.acpProfiles : [];

    if (nativeConnected.value && piAvailable.value) {
      const models = await listPiModels().catch(() => []);
      piModels.value = models;
    } else {
      piModels.value = [];
    }

    if (cfg?.configured && (fetchRemote || availableApiModels.value.length <= 1)) {
      try {
        const list = await fetchOpenAiCompatibleModels(cfg);
        if (list.length) availableApiModels.value = list;
      } catch {}
    }

    const allValid = new Set([
      ...nativeTargetOptions.value.map((o) => o.value),
      ...apiTargetOptions.value.map((o) => o.value)
    ]);

    let saved = "";
    try { saved = localStorage.getItem(TARGET_STORAGE_KEY) || ""; } catch {}

    if (selectedTarget.value && allValid.has(selectedTarget.value)) {
      return;
    }
    if (saved && allValid.has(saved)) {
      selectedTarget.value = saved;
      return;
    }

    // Prefer connected local Pi / Agent Workspace first, then fallback to configured API model
    if (nativeTargetOptions.value.length > 0) {
      const preferredAgent = nCfg?.selectedAgentId || "pi";
      if (preferredAgent === "pi" && piAvailable.value) {
        const piPreferred = nCfg?.piModel ? `pi::${nCfg.piModel}` : "pi::";
        selectedTarget.value = allValid.has(piPreferred) ? piPreferred : "pi::";
      } else {
        const nativeCandidate = `native::${preferredAgent}`;
        selectedTarget.value = allValid.has(nativeCandidate) ? nativeCandidate : nativeTargetOptions.value[0].value;
      }
      return;
    }
    if (apiTargetOptions.value.length > 0) {
      selectedTarget.value = apiTargetOptions.value[0].value;
    }
  } finally {
    loadingModels.value = false;
  }
}

function onTargetChange() {
  setNativeSessionId(undefined);
  setLastSentPageKey("");
  setLastPiPageUrl("");
  persistChatSession();
  try {
    if (selectedTarget.value) localStorage.setItem(TARGET_STORAGE_KEY, selectedTarget.value);
  } catch {}
}

async function refreshPageContext(silent = false, tabId?: number) {
  readingPage.value = true;
  try {
    let tabOverride: any;
    if (tabId && typeof chrome !== "undefined" && chrome.tabs?.get) {
      tabOverride = await chrome.tabs.get(tabId).catch(() => undefined);
    }
    pageCtx.value = await readActivePageContext(tabOverride);
    pageElements.value = pageCtx.value.ok ? await scanInteractiveElements(tabId) : [];
    if (!silent && !pageCtx.value.ok && pageCtx.value.error) {
      emit("notify", pageCtx.value.error, !pageCtx.value.restricted);
    }
  } finally {
    readingPage.value = false;
  }
}

function buildEffectivePrompt(userText: string, omitBody = false): string {
  if (userText.trim().startsWith("/compact")) return userText.trim();
  const base = buildSidepanelAiPrompt(userText, pageCtx.value, true, { omitBody });
  return `${buildBrowserControlSystemBlock(pageElements.value)}\n\n${base}`;
}

function formatActionConfirmLabel(act: BrowserAction): string {
  if (act.action === "click") {
    const el = pageElements.value.find((e) => e.id === act.id);
    const label = el?.text ? `「${el.text}」` : "";
    return `点击 [${act.id}] ${el?.tag || "元素"}${label}`;
  }
  if (act.action === "type") {
    return `向 [${act.id}] 输入「${act.text.slice(0, 24)}」${act.submit ? "并提交" : ""}`;
  }
  return act.reason || act.action;
}

async function handleParsedBrowserAction(assistantMsg: SidePanelChatMsg): Promise<{ shouldContinue: boolean; nextObservation?: string; targetTabId?: number }> {
  if (!assistantMsg.content) return { shouldContinue: false };
  const { action, cleanText } = parseBrowserActionFromReply(assistantMsg.content);
  if (!action) return { shouldContinue: false };

  assistantMsg.content = cleanText || (isMutatingBrowserAction(action) ? "请确认以下浏览器操作：" : "正在执行浏览器操作…");
  if (isMutatingBrowserAction(action)) {
    if ("id" in action) {
      const matchedEl = pageElements.value.find((e) => e.id === action.id);
      if (matchedEl?.text) {
        (action as { expectedText?: string }).expectedText = matchedEl.text;
      }
      void highlightTargetElement(action.id);
    }
    assistantMsg.pendingAction = action;
    return { shouldContinue: false };
  }

  assistantMsg.toolCalls = (assistantMsg.toolCalls || 0) + 1;
  assistantMsg.toolNames = [...(assistantMsg.toolNames || []), `browser:${action.action}`];
  const result = await executeBrowserAction(action);
  assistantMsg.actionStatus = {
    state: result.ok ? "done" : "error",
    summary: result.summary
  };
  if (result.ok) {
    emit("notify", result.summary);
    await refreshPageContext(true, result.tabId);
    if (action.continue) {
      return {
        shouldContinue: true,
        targetTabId: result.tabId,
        nextObservation: `上一步浏览器操作已成功：${result.summary}。请基于当前最新的页面内容与元素编号继续完成用户的任务。`
      };
    }
  } else {
    emit("notify", result.summary, true);
  }
  return { shouldContinue: false };
}

async function confirmPendingAction(msg: SidePanelChatMsg) {
  const act = msg.pendingAction;
  if (!act) return;
  msg.pendingAction = undefined;
  msg.toolCalls = (msg.toolCalls || 0) + 1;
  msg.toolNames = [...(msg.toolNames || []), `browser:${act.action}`];
  const result = await executeBrowserAction(act);
  msg.actionStatus = {
    state: result.ok ? "done" : "error",
    summary: result.summary
  };
  persistChatSession();
  emit("notify", result.summary, !result.ok);
  if (result.ok) {
    clearTimeout(actionSettleTimer);
    actionSettleTimer = setTimeout(() => {
      if (!chatMounted) return;
      void (async () => {
        await refreshPageContext(true, result.tabId);
        if (!chatMounted) return;
        if (act.continue) {
          void sendMessage(`上一步操作已确认执行：${result.summary}。请继续下一步。`, true);
        }
      })();
    }, 450);
  }
}

function cancelPendingAction(msg: SidePanelChatMsg) {
  msg.pendingAction = undefined;
  msg.actionStatus = { state: "cancelled", summary: "已取消本次操作" };
  persistChatSession();
}

function scrollToBottom() {
  void nextTick(() => {
    const el = chatListRef.value;
    if (el) el.scrollTop = el.scrollHeight;
  });
}

const MAX_AGENT_STEPS = 5;

function raceWithAbort<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) {
    return Promise.reject(new DOMException("已停止生成。", "AbortError"));
  }
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(new DOMException("已停止生成。", "AbortError"));
    signal.addEventListener("abort", onAbort, { once: true });
    promise.then(
      (val) => {
        signal.removeEventListener("abort", onAbort);
        resolve(val);
      },
      (err) => {
        signal.removeEventListener("abort", onAbort);
        reject(err);
      }
    );
  });
}

async function runSingleModelTurn(
  promptText: string,
  assistantMsg: SidePanelChatMsg,
  signal: AbortSignal,
  isInternalContinue = false
) {
  const target = selectedTarget.value;
  const parsedTarget = parseAiTarget(target);
  const turnStartMs = Date.now();
  const curPageKey = computePageContextFingerprint(pageCtx.value);
  const curBaseUrl = normalizeBasePageUrl(pageCtx.value?.url || "");
  const isSamePageBody = Boolean(curPageKey && curPageKey === getLastSentPageKey());

  if (parsedTarget.kind === "pi" || parsedTarget.kind === "native") {
    const switchedPage = Boolean(curBaseUrl && getLastPiPageUrl() && curBaseUrl !== getLastPiPageUrl());
    let handoff = "";
    if (switchedPage) {
      setNativeSessionId(undefined);
      const priorMessages = isInternalContinue ? messages.value.slice(0, -1) : messages.value.slice(0, -2);
      handoff = buildPiCrossPageHandoff(priorMessages);
    }
    const corePrompt = buildEffectivePrompt(promptText, isSamePageBody && !switchedPage);
    const promptWithPage = handoff ? `${handoff}\n\n${corePrompt}` : corePrompt;
    const isPi = parsedTarget.kind === "pi";
    const modelId = isPi ? (parsedTarget.modelId || undefined) : undefined;
    const rawAgentId = isPi ? "pi" : parsedTarget.agentId;
    const isAcp = rawAgentId.startsWith("acp:");
    const acpProf = isAcp ? acpProfiles.value.find((p) => p.id === rawAgentId.slice(4)) : undefined;

    const res = await raceWithAbort(
      runLocalAgent({
        agentId: rawAgentId,
        ...(acpProf ? { acpCommand: acpProf.command, agentName: acpProf.name } : {}),
        ...(modelId ? { model: modelId } : {}),
        thinking: nativeConfig.value?.piThinking || "medium",
        toolsEnabled: false,
        sessionId: getNativeSessionId(),
        prompt: promptWithPage
      }),
      signal
    );
    if (signal.aborted) {
      if (!assistantMsg.content) assistantMsg.content = "（已停止生成）";
    } else {
      setNativeSessionId(res.sessionId || getNativeSessionId());
      if (curPageKey) setLastSentPageKey(curPageKey);
      if (curBaseUrl) setLastPiPageUrl(curBaseUrl);
      assistantMsg.content = (res.text || "").trim() || "（本机 Agent 未返回文本）";
      if (res.thinking) assistantMsg.reasoning = res.thinking;
      assistantMsg.durationMs = res.durationMs || Math.max(1, Date.now() - turnStartMs);
      assistantMsg.modelLabel = modelId || rawAgentId;
      assistantMsg.usage = res.usage || {
        input: Math.ceil(promptWithPage.length / 3),
        output: Math.ceil(assistantMsg.content.length / 3)
      };
      if (Array.isArray(res.toolSteps) && res.toolSteps.length) {
        assistantMsg.toolCalls = (assistantMsg.toolCalls || 0) + res.toolSteps.length;
        assistantMsg.toolNames = [...(assistantMsg.toolNames || []), ...res.toolSteps.map((s) => s.name)];
      }
    }
    assistantMsg.incomplete = false;
    return;
  }

  let cfg = byokConfig.value;
  let apiModel = cfg?.model || "deepseek-chat";
  if (parsedTarget.kind === "pool") {
    cfg = await resolveProviderEndpoint(parsedTarget.providerId || undefined);
    apiModel = parsedTarget.modelId || cfg.model;
  } else if (parsedTarget.kind === "api") {
    apiModel = parsedTarget.modelId || apiModel;
  }
  if (!cfg?.configured) throw new Error("模型服务未配置");
  const trimmed = trimApiHistoryMessages(messages.value.slice(0, -1));
  const lastIsUser = trimmed.length > 0 && trimmed[trimmed.length - 1].role === "user";
  const effectiveUser = { role: "user" as const, content: buildEffectivePrompt(promptText, isSamePageBody) };
  const historyPayload: ChatMessage[] = lastIsUser
    ? trimmed.map((m, idx) => (idx === trimmed.length - 1 ? effectiveUser : m))
    : [...trimmed, effectiveUser];
  let liveUsage: MessageUsageMetrics | null = null;

  await streamOpenAiCompatible(
    cfg,
    apiModel,
    historyPayload,
    signal,
    (chunk) => {
      assistantMsg.content += chunk;
      scrollToBottom();
    },
    undefined,
    (rChunk) => {
      assistantMsg.reasoning = (assistantMsg.reasoning || "") + rChunk;
    },
    (usage) => {
      liveUsage = usage;
    }
  );
  if (!signal.aborted && curPageKey) {
    setLastSentPageKey(curPageKey);
  }
  assistantMsg.durationMs = Math.max(1, Date.now() - turnStartMs);
  assistantMsg.modelLabel = apiModel;
  const inputChars = historyPayload.reduce((acc, m) => acc + m.content.length, 0);
  assistantMsg.usage = liveUsage || {
    input: Math.ceil(inputChars / 3),
    output: Math.ceil(assistantMsg.content.length / 3),
    ...(assistantMsg.reasoning ? { reasoning: Math.ceil(assistantMsg.reasoning.length / 3) } : {})
  };
  assistantMsg.incomplete = false;
}

async function sendMessage(customPrompt?: string, isInternalContinue = false) {
  const text = (customPrompt ?? inputDraft.value).trim();
  if (!text || streaming.value) return;

  if (!hasAnyEngine.value) {
    await refreshModelsAndProviders(false);
  }
  if (!hasAnyEngine.value || !selectedTarget.value) {
    emit("notify", "未检测到可用的本机 Pi / 终端或模型服务，请先在「AI 设置」配置", true);
    return;
  }

  if (!isInternalContinue) {
    await refreshPageContext(true);
  }

  if (!customPrompt) inputDraft.value = "";

  if (!isInternalContinue) {
    messages.value.push({
      id: `u-${Date.now()}`,
      role: "user",
      content: text
    });
  }

  streaming.value = true;
  abortCtrl = new AbortController();

  try {
    let currentPrompt = text;
    for (let step = 0; step < MAX_AGENT_STEPS; step++) {
      if (abortCtrl.signal.aborted) break;
      const assistantMsg: SidePanelChatMsg = {
        id: `a-${Date.now()}-${step}`,
        role: "assistant",
        content: "",
        incomplete: true
      };
      messages.value.push(assistantMsg);
      scrollToBottom();

      try {
        await runSingleModelTurn(currentPrompt, assistantMsg, abortCtrl.signal, isInternalContinue || step > 0);
      } catch (err: any) {
        assistantMsg.incomplete = false;
        if (abortCtrl.signal.aborted) {
          if (!assistantMsg.content) assistantMsg.content = "（已停止生成）";
        } else {
          const msg = err?.message || "请求失败";
          if (!assistantMsg.content) assistantMsg.content = `请求失败：${msg}`;
          emit("notify", msg, true);
        }
        break;
      }

      if (abortCtrl.signal.aborted) break;
      const stepOutcome = await handleParsedBrowserAction(assistantMsg);
      if (!stepOutcome.shouldContinue || !stepOutcome.nextObservation) break;
      currentPrompt = stepOutcome.nextObservation;
    }
  } finally {
    streaming.value = false;
    abortCtrl = null;
    persistChatSession();
    scrollToBottom();
  }
}

function stopStreaming() {
  abortCtrl?.abort();
}

function copyText(text: string) {
  navigator.clipboard?.writeText(text).then(
    () => emit("notify", "已复制到剪贴板"),
    () => emit("notify", "复制失败", true)
  );
}

async function saveToLibrary(content: string) {
  const clean = content.trim();
  if (!clean) return;
  try {
    const title = pageCtx.value?.ok && pageCtx.value.title
      ? `【网页摘录】${pageCtx.value.title}`
      : `【侧边栏 AI 笔记】${new Date().toLocaleDateString("zh-CN")}`;
    await saveArticleFromBackground({
      title,
      url: pageCtx.value?.url || undefined,
      sourceName: "侧边栏 AI 助手",
      tags: [],
      content: clean
    });
    emit("notify", "已保存到「资料库 → 文章」");
  } catch (err: any) {
    emit("notify", err?.message || "保存失败", true);
  }
}

function handleEnterSend(e: KeyboardEvent) {
  if (e.shiftKey) return;
  onImeEnter(e, () => void sendMessage());
}

const activeModelLabel = computed(() =>
  resolveTargetDisplayModel(selectedTarget.value, byokConfig.value?.model || "AI")
);

const activeProviderLabel = computed(() =>
  resolveTargetProviderLabel(selectedTarget.value, modelPool.value, byokConfig.value)
);

const activeMaxContext = computed(() =>
  resolveTargetContextWindow(selectedTarget.value, piModels.value, byokConfig.value?.model || "")
);

const sessionTelemetry = computed(() => {
  const turns: HudTurnInput[] = [];
  let lastUserText = "";
  let turnIndex = 0;
  for (const m of messages.value) {
    if (m.role === "user") {
      lastUserText = m.content;
    } else if (m.role === "assistant" && !m.incomplete) {
      turnIndex += 1;
      turns.push({
        turn: turnIndex,
        model: m.modelLabel || activeModelLabel.value,
        userPreview: lastUserText.replace(/\s+/g, " ").trim().slice(0, 60),
        durationMs: m.durationMs || 0,
        toolCalls: m.toolCalls || 0,
        toolNames: m.toolNames || [],
        usage: m.usage || null
      });
    }
  }
  return buildSessionTelemetry({
    modelName: activeModelLabel.value,
    maxContext: activeMaxContext.value,
    draftText: inputDraft.value,
    turns
  });
});

function toggleHudPopover() {
  if (hudOpen.value) {
    hudOpen.value = false;
    return;
  }
  const rect = hudBtnRef.value?.getBoundingClientRect();
  hudAnchorRect.value = rect
    ? { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom }
    : null;
  hudAlign.value = "right";
  hudOpen.value = true;
}

function handleHudCompact() {
  hudOpen.value = false;
  if (!selectedTarget.value.startsWith("pi::")) return;
  inputDraft.value = "/compact";
  void sendMessage();
}

watch(() => props.active, (val) => {
  if (val) {
    void refreshModelsAndProviders(false);
    void refreshPageContext(true);
  }
});

let tabRefreshTimer: any = null;
let actionSettleTimer: any = null;
let chatMounted = true;
function scheduleActiveTabRefresh() {
  if (!props.active || streaming.value || messages.value.some((m) => Boolean(m.pendingAction))) return;
  clearTimeout(tabRefreshTimer);
  tabRefreshTimer = setTimeout(() => {
    void refreshPageContext(true);
  }, 220);
}

function onChromeTabUpdated(_tabId: number, info: { status?: string }, tab: any) {
  if (info?.status === "complete" && tab?.active) {
    scheduleActiveTabRefresh();
  }
}

function onChromeTabActivated() {
  scheduleActiveTabRefresh();
}

let detachChatWheel: (() => void) | null = null;
onMounted(() => {
  void restoreChatSession();
  if (chatListRef.value) {
    detachChatWheel = attachNestedWheelScroll(chatListRef.value);
  }
  if (typeof chrome !== "undefined") {
    chrome.tabs?.onActivated?.addListener(onChromeTabActivated);
    chrome.tabs?.onUpdated?.addListener(onChromeTabUpdated);
    chrome.storage?.onChanged?.addListener(onChromeSessionChanged);
  }
  if (props.active) {
    void refreshModelsAndProviders(false);
    void refreshPageContext(true);
  }
});

onUnmounted(() => {
  detachChatWheel?.();
  detachChatWheel = null;
  chatMounted = false;
  clearTimeout(tabRefreshTimer);
  clearTimeout(actionSettleTimer);
  if (typeof chrome !== "undefined") {
    chrome.tabs?.onActivated?.removeListener(onChromeTabActivated);
    chrome.tabs?.onUpdated?.removeListener(onChromeTabUpdated);
    chrome.storage?.onChanged?.removeListener(onChromeSessionChanged);
  }
  abortCtrl?.abort();
  void detachCdp();
});
</script>

<template>
  <div class="sp-ai-root">
    <!-- 1. 对话消息流 -->
    <div ref="chatListRef" class="sp-ai-messages">
      <div v-if="!messages.length" class="sp-ai-empty">
        <div class="sp-ai-empty-title">✨ 侧边栏 AI 伴读助手</div>
        <p>已支持本机 Pi / 终端与模型服务切换，并自动读取当前网页正文与划选文本（受浏览器保护的内部页面除外）。</p>
      </div>
      <div
        v-for="msg in messages"
        :key="msg.id"
        class="sp-ai-msg"
        :class="msg.role"
      >
        <div v-if="msg.actionStatus" class="sp-ai-action-status" :class="msg.actionStatus.state">
          <span class="sp-ai-step-icon">{{ msg.actionStatus.state === 'done' ? '✓' : msg.actionStatus.state === 'cancelled' ? '•' : '!' }}</span>
          <span>{{ msg.actionStatus.summary }}</span>
        </div>
        <details v-if="msg.role === 'assistant' && msg.reasoning" class="sp-ai-reasoning">
          <summary>{{ msg.incomplete && !msg.content ? '思考中…' : '查看思考过程' }}</summary>
          <pre>{{ msg.reasoning }}</pre>
        </details>
        <div v-if="msg.role === 'assistant' && msg.content" class="sp-ai-msg-body sp-ai-markdown">
          <MessageMarkdown :content="msg.content" />
        </div>
        <div v-else class="sp-ai-msg-body">{{ msg.content || (msg.incomplete ? "思考中…" : "") }}</div>
        <div v-if="msg.pendingAction" class="sp-ai-action-confirm">
          <span>🕹 准备{{ formatActionConfirmLabel(msg.pendingAction) }}</span>
          <div class="sp-ai-action-btns">
            <button type="button" class="sp-ai-act-yes" @click="confirmPendingAction(msg)">确认执行</button>
            <button type="button" class="sp-ai-act-no" @click="cancelPendingAction(msg)">取消</button>
          </div>
        </div>
        <div v-if="msg.role === 'assistant' && msg.content && !msg.incomplete" class="sp-ai-msg-tools">
          <button type="button" class="sp-ai-msg-btn" @click="copyText(msg.content)">复制</button>
          <button type="button" class="sp-ai-msg-btn" @click="saveToLibrary(msg.content)">存入资料库</button>
        </div>
      </div>
    </div>

    <!-- 4. 底部输入栏 -->
    <div class="sp-ai-composer-wrap">
      <div class="sp-ai-composer">
        <textarea
          v-model="inputDraft"
          rows="2"
          class="sp-ai-input"
          placeholder="针对当前网页提问，或直接聊天… (Enter 发送，Shift+Enter 换行)"
          @keydown.enter="handleEnterSend"
        />
        <button v-if="streaming" type="button" class="sp-ai-send-btn stop" @click="stopStreaming">停止</button>
        <button v-else type="button" class="sp-ai-send-btn" :disabled="!inputDraft.trim()" @click="() => sendMessage()">发送</button>
      </div>
      <div class="sp-ai-composer-footer">
        <div class="sp-ai-ctx-status" :class="{ ok: pageCtx?.ok }" :title="pageStatusText">
          {{ pageStatusText }}
        </div>
        <CustomSelect
          v-if="hasAnyEngine"
          class="sp-ai-model-select"
          size="xs"
          :grouped="nativeTargetOptions.length > 0 && apiTargetOptions.length > 0"
          :model-value="selectedTarget"
          :options="[
            ...nativeTargetOptions.map((opt) => ({ value: opt.value, label: opt.label, group: '本机终端' })),
            ...apiTargetOptions.map((opt) => ({ value: opt.value, label: opt.label, group: '模型服务' }))
          ]"
          :disabled="streaming || loadingModels"
          aria-label="选择 AI 模型或本机终端"
          @update:model-value="(val) => { selectedTarget = String(val); onTargetChange(); }"
        />
        <span v-else class="sp-ai-provider-badge warn">未配置模型</span>
        <button
          ref="hudBtnRef"
          type="button"
          class="sp-ai-hud-btn"
          :class="{ open: hudOpen }"
          title="上下文窗口与 Token 监控"
          aria-label="上下文窗口与 Token 监控"
          @click="toggleHudPopover"
        >
          <svg class="sp-ai-hud-ring" viewBox="0 0 18 18" aria-hidden="true">
            <circle cx="9" cy="9" r="7" fill="none" stroke="currentColor" stroke-opacity="0.2" stroke-width="2.2" />
            <circle
              cx="9"
              cy="9"
              r="7"
              fill="none"
              :stroke="sessionTelemetry.ringColor"
              stroke-width="2.2"
              stroke-linecap="round"
              :stroke-dasharray="`${Math.max(2, (Math.min(100, sessionTelemetry.usedPct) / 100) * 43.98)} 43.98`"
              transform="rotate(-90 9 9)"
            />
          </svg>
          <span>{{ Math.round(sessionTelemetry.usedPct) }}%</span>
        </button>
      </div>
    </div>
    <TokenHudPopover
      v-if="hudOpen"
      :telemetry="sessionTelemetry"
      :can-compact="selectedTarget.startsWith('pi::')"
      :service="isApiTarget(selectedTarget) ? 'deepseek' : 'native'"
      :provider-label="activeProviderLabel"
      :pi-models="piModels"
      :deepseek-models="availableApiModels"
      :anchor-rect="hudAnchorRect"
      :align="hudAlign"
      @close="hudOpen = false"
      @compact="handleHudCompact"
      @refresh="() => refreshModelsAndProviders(true)"
    />
  </div>
</template>

<style scoped>
.sp-ai-root {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 0;
  gap: 8px;
  padding: 2px 2px 6px;
  box-sizing: border-box;
  user-select: text;
}
.sp-ai-provider-badge {
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 4px;
  background: var(--panel);
  border: 1px solid var(--border);
  color: var(--muted);
  white-space: nowrap;
}
.sp-ai-provider-badge.warn {
  color: var(--tp-control-danger);
}
.sp-ai-model-select {
  max-width: 145px;
  min-width: 0;
  padding: 2px 4px;
  font-size: 10.5px;
  border-radius: 5px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--text);
  cursor: pointer;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sp-ai-ctx-status {
  font-size: 10.5px;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sp-ai-ctx-status.ok {
  color: var(--brand-success);
}
.sp-ai-messages {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 4px 4px 4px 2px;
}
.sp-ai-empty {
  margin: auto 0;
  padding: 14px;
  text-align: center;
  color: var(--muted);
  font-size: 11.5px;
  line-height: 1.5;
}
.sp-ai-reasoning {
  margin: 0 0 6px;
  padding: 6px 8px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--surface);
  font-size: 11px;
  color: var(--muted);
}
.sp-ai-reasoning summary {
  cursor: pointer;
  user-select: none;
  font-weight: 600;
}
.sp-ai-reasoning pre {
  margin: 6px 0 0;
  max-height: 180px;
  overflow-y: auto;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  font: 11px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace;
  color: var(--text);
}
.sp-ai-empty-title {
  font-size: 13px;
  font-weight: 700;
  color: var(--heading);
  margin-bottom: 6px;
}
.sp-ai-msg {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.sp-ai-msg.user {
  align-self: flex-end;
  max-width: 86%;
  padding: 7px 11px;
  border-radius: 12px 12px 4px 12px;
  background: color-mix(in srgb, var(--surface) 82%, #38bdf8 18%);
}
.sp-ai-msg.assistant {
  padding: 2px 2px;
}
.sp-ai-msg-body {
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--text);
  white-space: pre-wrap;
  word-break: break-word;
}
.sp-ai-markdown {
  white-space: normal;
}
.sp-ai-msg-tools {
  display: flex;
  gap: 8px;
  margin-top: 1px;
  opacity: 0.6;
  transition: opacity 0.15s ease;
}
.sp-ai-msg.assistant:hover .sp-ai-msg-tools {
  opacity: 1;
}
.sp-ai-msg-btn {
  padding: 1px 4px;
  font-size: 10.5px;
  border-radius: 4px;
  border: none;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
}
.sp-ai-msg-btn:hover {
  background: var(--surface);
  color: var(--text);
}
.sp-ai-action-confirm {
  margin-top: 4px;
  padding: 6px 8px;
  border-radius: 6px;
  border: 1px solid var(--brand-accent);
  background: color-mix(in srgb, var(--panel) 85%, var(--brand-accent) 15%);
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 11px;
  color: var(--heading);
}
.sp-ai-action-btns {
  display: flex;
  gap: 6px;
}
.sp-ai-act-yes {
  padding: 3px 10px;
  border-radius: 5px;
  border: none;
  background: var(--brand-accent);
  color: #fff;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}
.sp-ai-act-no {
  padding: 3px 10px;
  border-radius: 5px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--text);
  font-size: 11px;
  cursor: pointer;
}
.sp-ai-action-status {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  line-height: 1.4;
  padding: 1px 0;
  color: var(--muted);
}
.sp-ai-step-icon {
  font-weight: 700;
  font-size: 11px;
}
.sp-ai-action-status.done .sp-ai-step-icon {
  color: var(--brand-success);
}
.sp-ai-action-status.error .sp-ai-step-icon {
  color: var(--tp-control-danger);
}
.sp-ai-composer-wrap {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.sp-ai-composer {
  display: flex;
  gap: 6px;
  align-items: flex-end;
}
.sp-ai-composer-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.sp-ai-composer-footer .sp-ai-ctx-status {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.sp-ai-composer-footer .sp-ai-model-select {
  flex: 0 0 auto;
  max-width: 44%;
}
.sp-ai-hud-btn {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 6px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--text);
  font-size: 10.5px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}
.sp-ai-hud-btn:hover,
.sp-ai-hud-btn.open {
  border-color: var(--brand-accent);
  color: var(--heading);
}
.sp-ai-hud-ring {
  width: 13px;
  height: 13px;
  flex-shrink: 0;
}
.sp-ai-input {
  flex: 1;
  resize: none;
  padding: 7px 9px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font-size: 12px;
  font-family: inherit;
  line-height: 1.4;
}
.sp-ai-send-btn {
  padding: 8px 12px;
  border-radius: 8px;
  border: none;
  background: var(--brand-accent);
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}
.sp-ai-send-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.sp-ai-send-btn.stop {
  background: var(--tp-control-danger);
}
</style>
