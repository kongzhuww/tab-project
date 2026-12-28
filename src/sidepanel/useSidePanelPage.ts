import { computed, onUnmounted, ref } from "vue";
import type { SidePanelChatMsg } from "./useSidePanelSession";
import { routingPrompt, type PageRead } from "./page-tool";
import { buildSidepanelAiPrompt, readActivePageContext, type SidePanelPageContext } from "./page-context";
import { buildBrowserControlSystemBlock, scanInteractiveElements,
  type BrowserAction, type InteractiveElementInfo } from "./browser-agent";

export function useSidePanelPage(emit: (event: "notify", message: string, isError?: boolean) => void) {
  let readVersion = 0;
  onUnmounted(clearPage);
  const pageCtx = ref<SidePanelPageContext | null>(null);
  const pageElements = ref<InteractiveElementInfo[]>([]);
  const readingPage = ref(false);
  let scope: PageRead | undefined;

  function clearPage() {
    readVersion++;
    scope = undefined;
    readingPage.value = false;
    pageCtx.value = null;
    pageElements.value = [];
  }

  const pageStatusText = computed(() => {
    if (readingPage.value) return "正在读取当前网页…";
    if (!pageCtx.value) return "按需读取";
    if (pageCtx.value.ok) {
      const title = [pageCtx.value.site, pageCtx.value.title || pageCtx.value.url].filter(Boolean).join(" · ");
      return pageCtx.value.selection
        ? `已读取：${title}（含划选 ${pageCtx.value.selection.length} 字）`
        : `已读取：${title}（${pageCtx.value.charCount} 字）`;
    }
    return pageCtx.value.error || "当前页面不可读取，仍可直接聊天";
  });

  async function refreshPageContext(request: PageRead) {
    const version = ++readVersion;
    readingPage.value = true;
    try {
      const page = await readActivePageContext();
      page.scanId = crypto.randomUUID();
      const elements = request !== "content" && page.ok && page.tabId && page.documentId
        ? await scanInteractiveElements(page.tabId, page.documentId, page.scanId) : [];
      if (version !== readVersion) return;
      scope = request;
      pageCtx.value = page;
      pageElements.value = elements;
      return page.ok ? page : undefined;
    } catch {
      if (version !== readVersion) return;
      pageCtx.value = null;
      pageElements.value = [];
      emit("notify", "无法读取目标页面", true);
    } finally {
      if (version === readVersion) readingPage.value = false;
    }
  }

  async function runPageTool(msg: SidePanelChatMsg, request: PageRead, valid: () => boolean) {
    msg.content = "";
    msg.incomplete = true;
    msg.toolNames = [...(msg.toolNames ?? []), request !== "content" ? "read_page · 页面与控件" : "read_page · 页面正文"];
    msg.toolCalls = (msg.toolCalls ?? 0) + 1;
    const result = await refreshPageContext(request);
    msg.incomplete = false;
    const ok = !!result && valid();
    msg.actionStatus = ok
      ? { state: "done", summary: `${result.charCount} 字${request !== "content" ? " · " + pageElements.value.length + " 个控件" : ""}` }
      : valid() ? { state: "error", summary: "未能读取当前页，未附加内容。" }
      : { state: "cancelled", summary: "已取消，未附加内容。" };
    if (!ok) clearPage();
    return ok;
  }

  function buildEffectivePrompt(userText: string): string {
    if (userText.trim().startsWith("/compact")) return userText.trim();
    if (!scope || !pageCtx.value?.ok) return routingPrompt(userText);
    const base = buildSidepanelAiPrompt(userText, pageCtx.value, true);
    if (scope === "content") return base;
    return `${buildBrowserControlSystemBlock(pageElements.value, scope === "locate")}\n\n${base}`;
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
    return ("reason" in act && act.reason) || act.action;
  }

  return { clearPage, pageCtx, pageElements, readingPage, pageStatusText, runPageTool, buildEffectivePrompt, formatActionConfirmLabel };
}
