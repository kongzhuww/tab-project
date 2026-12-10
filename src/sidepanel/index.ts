import { INITIAL_EMBED_TOKEN, readEmbedTokenFromLocation } from "./embed-token";
import { createApp } from "vue";
import { ensureImeDocumentTracker } from "../core/ime-keyboard";
ensureImeDocumentTracker();
import SidePanelApp from "./SidePanelApp.vue";
import "../assets/styles.css";
import { ensureMarkdownContentStyles } from "../styles/lazy-loaders";
import { sendRuntimeMessage } from "../core/runtime-protocol";

function requestEmbedAuthorization(token: string): Promise<{ ok?: boolean; parentOrigin?: string; reason?: string }> {
  return sendRuntimeMessage({ type: "AUTHORIZE_SIDE_DRAWER_EMBED", token }, { throwOnError: true })
    .then((reply) => reply || {})
    .catch((err) => {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg === "RUNTIME_UNAVAILABLE") throw new Error("runtime_unavailable");
      throw new Error(`runtime_error:${msg || "unknown"}`);
    });
}

async function mountSidePanel(): Promise<void> {
  const root = document.getElementById("vue-sidepanel-root");
  if (!root) return;
  void ensureMarkdownContentStyles();
  if (window.parent === window) {
    createApp(SidePanelApp).mount(root);
    return;
  }
  // Web-accessible resources are not permission to embed privileged account UI.
  // Only the background's one-time, tab-bound grant may mount an iframe instance.
  const token = INITIAL_EMBED_TOKEN || readEmbedTokenFromLocation();
  root.textContent = "正在验证侧栏…";
  let parentOrigin = "";
  try {
    if (!token || !/^[a-f0-9-]{36}$/i.test(token)) throw new Error("token_missing");
    let reply: { ok?: boolean; parentOrigin?: string; reason?: string } | undefined;
    let lastError: unknown;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        reply = await requestEmbedAuthorization(token);
        if (reply?.ok) break;
      } catch (err) {
        lastError = err;
      }
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 180));
      }
    }
    const resolvedOrigin = typeof reply?.parentOrigin === "string" ? reply.parentOrigin : "";
    if (!reply?.ok || !/^https?:\/\//i.test(resolvedOrigin)) {
      const reason =
        reply?.reason ||
        (lastError instanceof Error ? lastError.message : "") ||
        "empty_reply";
      throw new Error(reason);
    }
    parentOrigin = resolvedOrigin;
  } catch (err) {
    const code = err instanceof Error ? err.message : "unknown";
    console.warn("[SidePanel] Embed authorization failed:", code);
    root.textContent = `侧栏未获授权（${code}），请关闭后通过扩展图标或快捷键重新打开。`;
    return;
  }

  const close = () => window.parent.postMessage({ type: "TAB_PROJECT_CLOSE_DRAWER", token }, parentOrigin);
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !event.defaultPrevented) close();
  });
  try {
    createApp(SidePanelApp, { inDrawer: true, onClose: close }).mount(root);
  } catch (err) {
    console.error("[SidePanel] Failed to mount sidepanel UI:", err);
    root.textContent = "侧栏初始化失败，请关闭后重试。";
  }
}

void mountSidePanel();
