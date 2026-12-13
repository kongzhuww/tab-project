import { hasOriginPermission } from "../core/origin-permissions";

declare const chrome: any;

const EMBED_KEY = "webSideDrawer:";
const EMBED_TOKEN_KEY = "webSideDrawerToken:";
const EMBED_GRANT_TTL_MS = 60_000;
const PENDING_AI_RELAY_KEY = "webSideDrawerPendingAiRelay:";
const PENDING_AI_RELAY_TTL_MS = 5 * 60_000;

interface WebSideDrawerGrant {
  token: string;
  tabId: number;
  issuedAt: number;
  parentOrigin?: string;
}

const fallbackEmbedGrantsByTab = new Map<number, WebSideDrawerGrant>();
const fallbackEmbedGrantsByToken = new Map<string, WebSideDrawerGrant>();

function parseHttpOrigin(rawUrl: unknown): string {
  if (typeof rawUrl !== "string" || !/^https?:\/\//i.test(rawUrl)) return "";
  try {
    return new URL(rawUrl).origin;
  } catch {
    return "";
  }
}

async function saveEmbedGrant(grant: WebSideDrawerGrant): Promise<void> {
  const prev = fallbackEmbedGrantsByTab.get(grant.tabId);
  if (prev && prev.token !== grant.token) {
    fallbackEmbedGrantsByToken.delete(prev.token);
  }
  fallbackEmbedGrantsByTab.set(grant.tabId, grant);
  fallbackEmbedGrantsByToken.set(grant.token, grant);
  if (chrome.storage?.session?.set) {
    await chrome.storage.session
      .set({
        [EMBED_KEY + grant.tabId]: grant,
        [EMBED_TOKEN_KEY + grant.token]: grant
      })
      .catch(() => {});
  }
}

async function clearEmbedGrant(tabId?: number, token?: string): Promise<void> {
  const keys: string[] = [];
  if (Number.isInteger(tabId)) {
    const existing = fallbackEmbedGrantsByTab.get(tabId!);
    if (existing) {
      fallbackEmbedGrantsByToken.delete(existing.token);
      keys.push(EMBED_TOKEN_KEY + existing.token);
    }
    fallbackEmbedGrantsByTab.delete(tabId!);
    keys.push(EMBED_KEY + tabId!);
  }
  if (token) {
    const existing = fallbackEmbedGrantsByToken.get(token);
    if (existing && Number.isInteger(existing.tabId)) {
      fallbackEmbedGrantsByTab.delete(existing.tabId);
      keys.push(EMBED_KEY + existing.tabId);
    }
    fallbackEmbedGrantsByToken.delete(token);
    keys.push(EMBED_TOKEN_KEY + token);
  }
  if (keys.length && chrome.storage?.session?.remove) {
    await chrome.storage.session.remove(Array.from(new Set(keys))).catch(() => {});
  }
}

async function loadEmbedGrant(tabId: number | undefined, token: string): Promise<WebSideDrawerGrant | null> {
  if (Number.isInteger(tabId)) {
    const key = EMBED_KEY + tabId!;
    if (chrome.storage?.session?.get) {
      try {
        const stored = await chrome.storage.session.get(key);
        const grant = stored?.[key] as WebSideDrawerGrant | undefined;
        if (grant && typeof grant.token === "string" && (!token || grant.token === token)) return grant;
      } catch {}
    }
    const mem = fallbackEmbedGrantsByTab.get(tabId!);
    if (mem && (!token || mem.token === token)) return mem;
  }
  if (token) {
    const tokenKey = EMBED_TOKEN_KEY + token;
    if (chrome.storage?.session?.get) {
      try {
        const stored = await chrome.storage.session.get(tokenKey);
        const grant = stored?.[tokenKey] as WebSideDrawerGrant | undefined;
        if (grant && typeof grant.token === "string") return grant;
      } catch {}
    }
    const mem = fallbackEmbedGrantsByToken.get(token);
    if (mem) return mem;
  }
  return null;
}

// Executed in the isolated content-script world, only after an explicit action.
function toggleWebDrawer(frameUrl: string, token: string, openOnly = false): { open: boolean } {
  const scope = globalThis as any;
  const key = "__tabProjectWebDrawer";
  if (scope[key]) {
    if (openOnly) return { open: true };
    scope[key].close();
    return { open: false };
  }
  const host = document.createElement("div");
  host.setAttribute("popover", "manual");
  host.setAttribute("aria-label", "tab-project 侧栏");
  const styles: Record<string, string> = {
    all: "initial", position: "fixed", inset: "0 0 0 auto", margin: "0", padding: "0",
    width: "min(380px, 90vw)", height: "100dvh", border: "0", display: "block",
    overflow: "hidden", background: "transparent", "z-index": "2147483647",
    "box-shadow": "-8px 0 28px color-mix(in srgb, CanvasText 15%, transparent)"
  };
  for (const [name, value] of Object.entries(styles)) host.style.setProperty(name, value, "important");
  const shadow = host.attachShadow({ mode: "closed" });
  const frame = document.createElement("iframe");
  frame.title = "网页工具与收集箱";
  frame.allow = "display-capture; microphone";
  frame.src = frameUrl;
  frame.style.cssText = "display:block;width:100%;height:100%;border:0;background:transparent;color-scheme:normal";
  shadow.append(frame);
  function close() {
    window.removeEventListener("message", onMessage);
    window.removeEventListener("keydown", onKeyDown);
    host.remove();
    delete scope[key];
  }
  function onMessage(event: MessageEvent) {
    if (event.source !== frame.contentWindow || event.origin !== frameUrl.split("/").slice(0, 3).join("/") ||
        event.data?.token !== token) return;
    if (event.data.type === "TAB_PROJECT_CLOSE_DRAWER") close();
  }
  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape" && !event.defaultPrevented) close();
  }
  scope[key] = { close };
  window.addEventListener("message", onMessage);
  window.addEventListener("keydown", onKeyDown);
  document.documentElement.append(host);
  try {
    // Top layer avoids host-page stacking contexts without a modal backdrop.
    host.showPopover();
  } catch (error) {
    close();
    throw error;
  }
  return { open: true };
}

export async function toggleWebSideDrawer(tabId: number, openOnly = false, tabUrlHint?: string): Promise<void> {
  const token = crypto.randomUUID();
  let parentOrigin = parseHttpOrigin(tabUrlHint);
  if (!parentOrigin && chrome.tabs?.get) {
    try {
      const tab = await chrome.tabs.get(tabId);
      parentOrigin = parseHttpOrigin(tab?.url || tab?.pendingUrl);
    } catch {}
  }
  await saveEmbedGrant({
    token,
    tabId,
    issuedAt: Date.now(),
    ...(parentOrigin ? { parentOrigin } : {})
  });
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId, frameIds: [0] },
      world: "ISOLATED",
      func: toggleWebDrawer,
      args: [chrome.runtime.getURL("sidepanel.html") + "#embed=" + token, token, openOnly]
    });
    if (results?.[0]?.result?.open === false) {
      await clearEmbedGrant(tabId, token);
    }
  } catch (error) {
    await clearEmbedGrant(tabId, token);
    throw error;
  }
}

async function isAutoOpenOnAiNavEnabled(): Promise<boolean> {
  try {
    const stored = await chrome.storage.local.get("autoOpenSideDrawerOnAiNav");
    return stored?.autoOpenSideDrawerOnAiNav === true;
  } catch {
    return false;
  }
}

export function initWebSideDrawer(): void {
  const fallbackPendingAiRelayTabs = new Set<number>();

  async function markPendingAiRelayTab(tabId: number): Promise<void> {
    fallbackPendingAiRelayTabs.add(tabId);
    if (chrome.storage?.session?.set) {
      await chrome.storage.session.set({ [PENDING_AI_RELAY_KEY + tabId]: Date.now() }).catch(() => {});
    }
  }

  async function clearPendingAiRelayTab(tabId: number): Promise<void> {
    fallbackPendingAiRelayTabs.delete(tabId);
    if (chrome.storage?.session?.remove) {
      await chrome.storage.session.remove(PENDING_AI_RELAY_KEY + tabId).catch(() => {});
    }
  }

  async function consumePendingAiRelayTab(tabId: number): Promise<boolean> {
    const key = PENDING_AI_RELAY_KEY + tabId;
    if (chrome.storage?.session?.get) {
      try {
        const stored = await chrome.storage.session.get(key);
        const markedAt = Number(stored?.[key] || 0);
        if (markedAt > 0) {
          await clearPendingAiRelayTab(tabId);
          return Date.now() - markedAt <= PENDING_AI_RELAY_TTL_MS;
        }
      } catch {}
    }
    if (fallbackPendingAiRelayTabs.has(tabId)) {
      fallbackPendingAiRelayTabs.delete(tabId);
      return true;
    }
    return false;
  }

  chrome.runtime.onMessage.addListener((message: any, sender: any, respond: (reply: any) => void) => {
    if (message?.type === "OPEN_AI_RELAY_DRAWER") {
      const extPrefix = chrome.runtime?.getURL?.("") || "";
      if (
        sender.id !== chrome.runtime.id ||
        !extPrefix ||
        typeof sender.url !== "string" ||
        !sender.url.startsWith(extPrefix) ||
        !Number.isInteger(message.tabId)
      ) {
        respond({ ok: false });
        return;
      }
      void isAutoOpenOnAiNavEnabled().then(async (enabled) => {
        if (!enabled) {
          await clearPendingAiRelayTab(message.tabId);
          respond({ ok: false });
          return;
        }
        if (message.waitForLoad) {
          await markPendingAiRelayTab(message.tabId);
          respond({ ok: true });
          return;
        }
        const tab = await chrome.tabs?.get?.(message.tabId).catch(() => null);
        if (tab?.url && !(await hasOriginPermission(tab.url))) {
          respond({ ok: false });
          return;
        }
        await toggleWebSideDrawer(message.tabId, true, tab?.url || tab?.pendingUrl);
        respond({ ok: true });
      }).catch(() => respond({ ok: false }));
      return true;
    }
    if (message?.type !== "AUTHORIZE_SIDE_DRAWER_EMBED") return;
    // A web page cannot authorize an arbitrary privileged extension iframe.
    const expectedSidepanelUrl = chrome.runtime?.getURL?.("sidepanel.html") || "";
    const extOrigin = expectedSidepanelUrl ? expectedSidepanelUrl.split("/").slice(0, 3).join("/") : "";
    const senderUrlBase = typeof sender?.url === "string" ? sender.url.split(/[?#]/, 1)[0] : "";
    const senderOrigin = typeof sender?.origin === "string" ? sender.origin : "";
    const token = typeof message?.token === "string" ? message.token : "";
    if (sender?.id !== chrome.runtime.id) {
      respond({ ok: false, reason: "sender_id_mismatch" });
      return;
    }
    if (!expectedSidepanelUrl) {
      respond({ ok: false, reason: "missing_ext_url" });
      return;
    }
    const urlTrusted =
      senderUrlBase === expectedSidepanelUrl ||
      (!senderUrlBase && Boolean(extOrigin) && senderOrigin === extOrigin);
    if (!urlTrusted) {
      respond({ ok: false, reason: "sender_url_mismatch" });
      return;
    }
    // Reject top-level extension tab hijack (frameId === 0 on an extension tab),
    // while allowing Chromium's kInvalidFrameId (-1) or omitted frameId on subframes.
    const senderTabUrl = typeof sender?.tab?.url === "string" ? sender.tab.url : "";
    if (sender.frameId === 0 && (!senderTabUrl || senderTabUrl.startsWith(extOrigin))) {
      respond({ ok: false, reason: "top_level_frame" });
      return;
    }
    if (!/^[a-f0-9-]{36}$/i.test(token)) {
      respond({ ok: false, reason: "invalid_token_format" });
      return;
    }
    const senderTabId =
      Number.isInteger(sender.tab?.id) && (sender.tab.id as number) >= 0
        ? (sender.tab.id as number)
        : undefined;
    void loadEmbedGrant(senderTabId, token).then(async (grant) => {
      if (!grant || grant.token !== token) {
        respond({ ok: false, reason: "grant_missing" });
        return;
      }
      if (Date.now() - grant.issuedAt > EMBED_GRANT_TTL_MS) {
        respond({ ok: false, reason: "grant_expired" });
        return;
      }
      if (senderTabId !== undefined && Number.isInteger(grant.tabId) && grant.tabId !== senderTabId) {
        respond({ ok: false, reason: "tab_mismatch" });
        return;
      }
      let parentOrigin = parseHttpOrigin(sender.tab?.url || sender.tab?.pendingUrl);
      if (!parentOrigin && Number.isInteger(grant.tabId) && chrome.tabs?.get) {
        try {
          const hostTab = await chrome.tabs.get(grant.tabId);
          parentOrigin = parseHttpOrigin(hostTab?.url || hostTab?.pendingUrl);
        } catch {}
      }
      if (!parentOrigin && grant.parentOrigin) {
        parentOrigin = parseHttpOrigin(grant.parentOrigin);
      }
      if (!parentOrigin) {
        respond({ ok: false, reason: "invalid_parent_origin" });
        return;
      }
      if (grant.parentOrigin && parseHttpOrigin(grant.parentOrigin) && parentOrigin !== parseHttpOrigin(grant.parentOrigin)) {
        respond({ ok: false, reason: "origin_mismatch" });
        return;
      }
      // One-time bootstrap grant; no account data is exposed through postMessage.
      await clearEmbedGrant(grant.tabId, token);
      respond({ ok: true, parentOrigin });
    }).catch(() => respond({ ok: false, reason: "storage_error" }));
    return true;
  });
  chrome.tabs.onUpdated?.addListener((tabId: number, info: { status?: string }, tab: any) => {
    if (info?.status === "complete") {
      void consumePendingAiRelayTab(tabId).then(async (wasPending) => {
        if (!wasPending) return;
        if (!tab?.url || !/^https?:\/\//i.test(tab.url)) return;
        const enabled = await isAutoOpenOnAiNavEnabled();
        if (!enabled) return;
        if (!(await hasOriginPermission(tab.url))) return;
        return toggleWebSideDrawer(tabId, true, tab.url);
      }).catch(() => {});
    }
  });
  chrome.tabs.onRemoved.addListener((tabId: number) => {
    void clearPendingAiRelayTab(tabId);
    void clearEmbedGrant(tabId);
  });
}
