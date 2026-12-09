import { hasOriginPermission } from "../core/origin-permissions";

declare const chrome: any;

const EMBED_KEY = "webSideDrawer:";
const PENDING_AI_RELAY_KEY = "webSideDrawerPendingAiRelay:";
const PENDING_AI_RELAY_TTL_MS = 5 * 60_000;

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

export async function toggleWebSideDrawer(tabId: number, openOnly = false): Promise<void> {
  const token = crypto.randomUUID();
  const key = EMBED_KEY + tabId;
  await chrome.storage.session.set({ [key]: { token, issuedAt: Date.now() } });
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId, frameIds: [0] },
      world: "ISOLATED",
      func: toggleWebDrawer,
      args: [chrome.runtime.getURL("sidepanel.html") + "#embed=" + token, token, openOnly]
    });
    if (!results?.[0]?.result?.open) {
      await chrome.storage.session.remove(key);
    }
  } catch (error) {
    await chrome.storage.session.remove(key);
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
        await toggleWebSideDrawer(message.tabId, true);
        respond({ ok: true });
      }).catch(() => respond({ ok: false }));
      return true;
    }
    if (message?.type !== "AUTHORIZE_SIDE_DRAWER_EMBED") return;
    // A web page cannot authorize an arbitrary privileged extension iframe.
    if (sender.id !== chrome.runtime.id || !Number.isInteger(sender.tab?.id) || sender.frameId <= 0 ||
        sender.url?.split("#")[0] !== chrome.runtime.getURL("sidepanel.html")) {
      respond({ ok: false });
      return;
    }
    const key = EMBED_KEY + sender.tab.id;
    void chrome.storage.session.get(key).then(async (stored: any) => {
      const grant = stored[key];
      if (!grant || grant.token !== message.token || Date.now() - grant.issuedAt > 30000 ||
          !/^https?:\/\//i.test(sender.tab.url || "")) {
        respond({ ok: false });
        return;
      }
      // One-time bootstrap grant; no account data is exposed through postMessage.
      await chrome.storage.session.remove(key);
      respond({ ok: true, parentOrigin: new URL(sender.tab.url).origin });
    }).catch(() => respond({ ok: false }));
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
        return toggleWebSideDrawer(tabId, true);
      }).catch(() => {});
    }
  });
  chrome.tabs.onRemoved.addListener((tabId: number) => {
    void clearPendingAiRelayTab(tabId);
    void chrome.storage.session?.remove?.(EMBED_KEY + tabId);
  });
}
