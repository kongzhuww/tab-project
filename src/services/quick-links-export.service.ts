import { sendRuntimeMessage } from "../core/runtime-protocol";
import { listBookmarkBarSections, saveUrlToBookmarks } from "../bookmarks/save-bookmark";

declare const chrome: any;

// Historical type name reused by the current sidepanel/sticker tools; no Popup page is required.
export interface PopupTab { id?: number; url?: string; title?: string; favIconUrl?: string }

export function isWebTab(tab: PopupTab | null): boolean {
  return !!tab?.id && /^https?:\/\//i.test(tab.url || "");
}

export function tabHost(tab: PopupTab | null): string {
  try {
    const raw = tab?.url || "";
    if (!raw) return "";
    const u = new URL(raw);
    if (u.protocol.includes("extension")) return "tab-project";
    return u.hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export async function getActiveWebTab(): Promise<PopupTab | null> {
  for (const query of [{ active: true, lastFocusedWindow: true }, { active: true, currentWindow: true }]) {
    try {
      const tabs = await chrome.tabs.query(query);
      if (tabs?.[0]?.url) return tabs[0];
    } catch { /* Fall through to the next tab lookup. */ }
  }
  return null;
}

type SaveResult = { ok: boolean; existed?: boolean; error?: string };

export async function loadLauncherPages(): Promise<{ pages: string[]; labels: Record<string, string> }> {
  try {
    const { rootId, rootTitle, sections } = await listBookmarkBarSections();
    const pages: string[] = [];
    const labels: Record<string, string> = {};
    for (const section of sections) {
      pages.push(section.id);
      labels[section.id] = section.title;
    }
    pages.push(rootId);
    labels[rootId] = rootTitle;
    return { pages, labels };
  } catch {}
  return { pages: ["1"], labels: { "1": "书签栏" } };
}

export async function saveQuickLink(tab: PopupTab, targetSection = ""): Promise<SaveResult> {
  try {
    const result = await sendRuntimeMessage({ type: "bookmarkCurrentPage", tab: tab as Record<string, unknown>, targetPage: targetSection });
    if (result?.ok) return { ok: true, existed: result.existed, error: result.error };
  } catch { /* Service worker may be unavailable; fallback to direct bookmark save. */ }
  return saveUrlToBookmarks({ url: tab.url || "", title: tab.title, targetSection });
}
