import { ref, type Ref } from "vue";
import type { ChatMessage } from "../services/byok.service";
import type { MessageUsageMetrics } from "../ai-workspace/token-hud";
import type { BrowserAction } from "./browser-agent";

declare const chrome: any;

export interface SidePanelChatMsg extends ChatMessage {
  id: string;
  pendingAction?: BrowserAction;
  actionStatus?: { state: "done" | "error" | "cancelled"; summary: string };
  usage?: MessageUsageMetrics | null;
  durationMs?: number;
  modelLabel?: string;
  toolCalls?: number;
  toolNames?: string[];
}

export const CHAT_SESSION_STORAGE_KEY = "lw_sidepanel_ai_chat_v1";

export function useSidepanelSession(streaming: Ref<boolean>) {
  const messages = ref<SidePanelChatMsg[]>([]);
  let nativeSessionId: string | undefined;
  let lastSentPageKey = "";
  let lastPiPageUrl = "";
  const instanceId = `sp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  function applyRestoredSession(parsed: any) {
    if (!parsed || typeof parsed !== "object") return;
    if (Array.isArray(parsed.messages)) {
      messages.value = parsed.messages.filter(
        (m: any) =>
          m &&
          typeof m.id === "string" &&
          (m.role === "user" || m.role === "assistant") &&
          typeof m.content === "string"
      );
    }
    if (typeof parsed.nativeSessionId === "string" && parsed.nativeSessionId) {
      nativeSessionId = parsed.nativeSessionId;
    } else if (parsed.nativeSessionId === undefined) {
      nativeSessionId = undefined;
    }
    lastSentPageKey = typeof parsed.lastSentPageKey === "string" ? parsed.lastSentPageKey : "";
    lastPiPageUrl = typeof parsed.lastPiPageUrl === "string" ? parsed.lastPiPageUrl : "";
  }

  async function restoreChatSession() {
    if (typeof chrome !== "undefined" && chrome.storage?.session) {
      try {
        const stored = await chrome.storage.session.get(CHAT_SESSION_STORAGE_KEY);
        if (stored?.[CHAT_SESSION_STORAGE_KEY]) {
          applyRestoredSession(stored[CHAT_SESSION_STORAGE_KEY]);
          return;
        }
      } catch {}
    }
    try {
      const raw = sessionStorage.getItem(CHAT_SESSION_STORAGE_KEY);
      if (!raw) return;
      applyRestoredSession(JSON.parse(raw));
    } catch {}
  }

  function persistChatSession() {
    const payload = {
      writerId: instanceId,
      messages: messages.value.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        ...(m.reasoning ? { reasoning: m.reasoning } : {}),
        incomplete: Boolean(m.incomplete),
        ...(m.pendingAction ? { pendingAction: m.pendingAction } : {}),
        ...(m.actionStatus ? { actionStatus: m.actionStatus } : {}),
        ...(m.usage ? { usage: m.usage } : {}),
        ...(typeof m.durationMs === "number" ? { durationMs: m.durationMs } : {}),
        ...(m.modelLabel ? { modelLabel: m.modelLabel } : {}),
        ...(typeof m.toolCalls === "number" ? { toolCalls: m.toolCalls } : {}),
        ...(Array.isArray(m.toolNames) && m.toolNames.length ? { toolNames: m.toolNames } : {})
      })),
      nativeSessionId,
      lastSentPageKey,
      lastPiPageUrl
    };
    if (typeof chrome !== "undefined" && chrome.storage?.session) {
      void chrome.storage.session.set({ [CHAT_SESSION_STORAGE_KEY]: payload }).catch(() => {});
    }
    try {
      sessionStorage.setItem(CHAT_SESSION_STORAGE_KEY, JSON.stringify(payload));
    } catch {}
  }

  function onChromeSessionChanged(changes: Record<string, any>, areaName: string) {
    if (areaName !== "session" || streaming.value) return;
    if (Object.hasOwn(changes, CHAT_SESSION_STORAGE_KEY)) {
      const nextVal = changes[CHAT_SESSION_STORAGE_KEY]?.newValue;
      if (nextVal?.writerId === instanceId) return;
      if (nextVal) applyRestoredSession(nextVal);
      else {
        messages.value = [];
        nativeSessionId = undefined;
      }
    }
  }

  return {
    messages,
    getNativeSessionId: () => nativeSessionId,
    setNativeSessionId: (id?: string) => {
      nativeSessionId = id;
    },
    getLastSentPageKey: () => lastSentPageKey,
    setLastSentPageKey: (key: string) => {
      lastSentPageKey = key;
    },
    getLastPiPageUrl: () => lastPiPageUrl,
    setLastPiPageUrl: (url: string) => {
      lastPiPageUrl = url;
    },
    restoreChatSession,
    persistChatSession,
    onChromeSessionChanged
  };
}
