import { getActiveWebTab } from "../services/quick-links-export.service";
import { readActivePageContext, type SidePanelPageContext } from "./page-context";
import { ensureCdpAttached } from "./cdp-driver";
import { executeBrowserAction, highlightTargetElement, isMutatingBrowserAction,
  type BrowserAction, type BrowserActionResult } from "./browser-agent";

// Bind actions to what the model saw, never to whichever tab is active when it replies.
export async function executePageAction(action: BrowserAction, page: SidePanelPageContext | null, locateOnly = false): Promise<BrowserActionResult> {
  const stale = { ok: false, summary: "页面或目标已变化，操作已取消，请重新提问。" };
  if (locateOnly && action.action !== "locate") return { ok: false, summary: "仅定位模式已阻止操作。" };
  if (!page?.ok || !page.tabId || !page.documentId || !page.scanId) return stale;
  try {
    const matches = async () => {
      const active = await getActiveWebTab();
      if (active?.id !== page.tabId || active?.url !== page.url) return false;
      const now = await readActivePageContext(active);
      return now.ok && now.documentId === page.documentId && now.url === page.url &&
        now.title === page.title && now.textContent === page.textContent;
    };
    if (!await matches()) return stale;
    if (action.action === "locate") {
      const ok = await highlightTargetElement(action.id, page.tabId, page.documentId, page.scanId);
      return ok ? { ok, summary: "已高亮目标，未点击。", tabId: page.tabId } : stale;
    }
    // A permission prompt can outlive the page. Resolve it before the last context check.
    const useCdp = isMutatingBrowserAction(action) && await ensureCdpAttached(page.tabId);
    if (isMutatingBrowserAction(action) && !await matches()) return stale;
    return await executeBrowserAction(action, page.tabId, { documentId: page.documentId, scanId: page.scanId, useCdp });
  } catch { return stale; }
}
