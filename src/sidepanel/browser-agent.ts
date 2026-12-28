import { getActiveWebTab } from "../services/quick-links-export.service";
import { isRestrictedWebUrl } from "./page-context";
import { cdpClickAt, cdpTypeText, detachCdp } from "./cdp-driver";
import { sendRuntimeMessage } from "../core/runtime-protocol";
import { hasExtensionLocalStorage, readExtensionStorage } from "../core/storage-repo";

export { detachCdp };

declare const chrome: any;

export interface InteractiveElementInfo {
  id: number;
  tag: string;
  role?: string;
  text: string;
  type?: string;
  placeholder?: string;
  href?: string;
}

export type BrowserAction =
  | { action: "locate"; id: number; continue?: false }
  | { action: "open_tab"; url: string; reason?: string; continue?: boolean }
  | { action: "navigate"; url: string; reason?: string; continue?: boolean }
  | { action: "switch_tab"; query: string; reason?: string; continue?: boolean }
  | { action: "scroll"; direction: "up" | "down" | "top" | "bottom"; reason?: string; continue?: boolean }
  | { action: "click"; id: number; expectedText?: string; reason?: string; continue?: boolean }
  | { action: "type"; id: number; text: string; expectedText?: string; submit?: boolean; reason?: string; continue?: boolean };

export interface BrowserActionResult {
  ok: boolean;
  summary: string;
  tabId?: number;
}

const MAX_ELEMENTS = 80;

export function isMutatingBrowserAction(action: BrowserAction): boolean {
  return action.action === "click" || action.action === "type";
}

export function isElementLabelMatch(expectedText?: string, actualLabel?: string): boolean {
  const normExp = String(expectedText || "").replace(/\s+/g, " ").trim().slice(0, 24);
  const normCur = String(actualLabel || "").replace(/\s+/g, " ").trim().slice(0, 24);
  if (!normExp || !normCur) return true;
  return normCur.includes(normExp) || normExp.includes(normCur);
}

export function isSafeHttpUrl(raw: string): string | null {
  const trimmed = String(raw || "").trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;
  try {
    return new URL(trimmed).href;
  } catch {
    return null;
  }
}

export async function scanInteractiveElements(tabId?: number, documentId?: string, scanId = ""): Promise<InteractiveElementInfo[]> {
  if (typeof chrome === "undefined" || !chrome.scripting?.executeScript) return [];
  const targetTab = tabId ? { id: tabId } : await getActiveWebTab();
  if (!targetTab?.id) return [];
  if ("url" in targetTab && targetTab.url && isRestrictedWebUrl(targetTab.url)) return [];

  try {
    const res = await chrome.scripting.executeScript({
      target: { tabId: targetTab.id, ...(documentId ? { documentIds: [documentId] } : {}) },
      func: (limit: number, token: string) => {
        const selector = [
          "a[href]",
          "button",
          "input:not([type='hidden'])",
          "textarea",
          "select",
          "[role='button']",
          "[role='link']",
          "[role='tab']",
          "[contenteditable='true']"
        ].join(",");

        document.querySelectorAll("[data-tab-ai-id]").forEach((el) => {
          el.removeAttribute("data-tab-ai-id");
        });

        const nodes = Array.from(document.querySelectorAll(selector));
        const seen = new Set<HTMLElement>(nodes as HTMLElement[]);
        const inViewport: HTMLElement[] = [];
        const offViewport: HTMLElement[] = [];
        const vh = window.innerHeight || 900;
        const vw = window.innerWidth || 1440;

        for (const node of nodes) {
          const el = node as HTMLElement;
          const rect = el.getBoundingClientRect();
          if (rect.width < 4 || rect.height < 4) continue;
          const style = window.getComputedStyle(el);
          if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") continue;
          const visibleInView = rect.bottom >= 0 && rect.top <= vh && rect.right >= 0 && rect.left <= vw;
          if (visibleInView) inViewport.push(el);
          else offViewport.push(el);
        }

        // Generic discovery for compact clickable icon/action controls (e.g. div/span + svg with cursor:pointer)
        const pointerCandidates = document.querySelectorAll("div, span, i, svg, img");
        for (const node of pointerCandidates) {
          if (inViewport.length >= 90) break;
          const el = node as HTMLElement;
          if (seen.has(el)) continue;
          const rect = el.getBoundingClientRect();
          if (rect.width < 14 || rect.height < 14 || rect.width > 280 || rect.height > 120) continue;
          if (rect.bottom < 0 || rect.top > vh || rect.right < 0 || rect.left > vw) continue;
          const style = window.getComputedStyle(el);
          if (style.cursor !== "pointer" || style.display === "none" || style.visibility === "hidden" || style.opacity === "0") continue;
          if (el.closest(selector)) continue;
          if (el.querySelector(selector)) continue;
          const hasIcon = Boolean(el.querySelector("svg, img, i") || el.tagName.toLowerCase() === "svg");
          const rawText = (el.innerText || "").replace(/\s+/g, " ").trim();
          const hasLabel = Boolean(
            el.getAttribute("aria-label") ||
            el.getAttribute("title") ||
            el.getAttribute("data-title") ||
            el.getAttribute("data-tooltip") ||
            el.querySelector("title")?.textContent?.trim()
          );
          if (!hasIcon && !hasLabel) continue;
          if (rawText.length > 30) continue;
          seen.add(el);
          inViewport.push(el);
        }

        const ordered = [...inViewport.slice(0, 65), ...offViewport.slice(0, 15)];
        const items: any[] = [];
        let idx = 1;

        for (const el of ordered) {
          if (items.length >= limit) break;
          const tag = el.tagName.toLowerCase();
          const aria = el.getAttribute("aria-label") || el.querySelector("[aria-label]")?.getAttribute("aria-label") || "";
          const titleAttr = el.getAttribute("title") || el.getAttribute("data-title") || el.getAttribute("data-tooltip") || el.querySelector("[title]")?.getAttribute("title") || "";
          const svgTitle = el.querySelector("svg title")?.textContent?.trim() || "";
          const imgAlt = el.querySelector("img")?.getAttribute("alt") || "";
          if (el.matches('input[type="password"],input[type="file"],[autocomplete="one-time-code"]')) continue;
          const inner = (el.isContentEditable || tag === "textarea" ? "" : el.innerText || "").replace(/\s+/g, " ").trim();
          const text = (aria || titleAttr || svgTitle || inner || imgAlt).slice(0, 60);
          const placeholder = (el as HTMLInputElement).placeholder ? String((el as HTMLInputElement).placeholder).slice(0, 40) : undefined;
          const type = (el as HTMLInputElement).type ? String((el as HTMLInputElement).type) : undefined;
          const role = el.getAttribute("role") || undefined;
          const href = tag === "a" ? (el as HTMLAnchorElement).href?.slice(0, 100) : undefined;
          if (!text && !placeholder && !href) continue;

          el.setAttribute("data-tab-ai-id", String(idx));
          // Keep identity in the isolated world. Replacing the node or re-scanning invalidates it.
          if (token) {
            const identity = () => [el.getAttribute("aria-label"), el.title, el.innerText,
              el.getAttribute("href"), el.getAttribute("type"), el.getAttribute("placeholder"), el.getAttribute("name")].join("\n");
            const before = identity();
            (el as any).__tabAiMatch = (key: string) => key === token && el.isConnected && identity() === before;
          }
          items.push({ id: idx, tag, ...(role ? { role } : {}), text, ...(type ? { type } : {}), ...(placeholder ? { placeholder } : {}), ...(href ? { href } : {}) });
          idx += 1;
        }
        return items;
      },
      args: [MAX_ELEMENTS, scanId]
    });
    return Array.isArray(res?.[0]?.result) ? res[0].result : [];
  } catch {
    return [];
  }
}

export function formatInteractiveElementsForPrompt(elements: readonly InteractiveElementInfo[]): string {
  if (!elements.length) return "（当前页未扫描到可交互元素）";
  return elements
    .map((el) => {
      const attrs: string[] = [];
      if (el.type && el.tag === "input") attrs.push(`type=${el.type}`);
      if (el.placeholder) attrs.push(`placeholder="${el.placeholder}"`);
      if (el.role) attrs.push(`role=${el.role}`);
      const attrStr = attrs.length ? `(${attrs.join(", ")})` : "";
      const label = el.text ? `"${el.text}"` : "";
      return `[${el.id}] ${el.tag}${attrStr} ${label}`.trim();
    })
    .join("\n");
}



export function buildBrowserControlSystemBlock(elements: readonly InteractiveElementInfo[], locateOnly = false): string {
  const elBlock = formatInteractiveElementsForPrompt(elements);
  const locate = '指出位置时仅高亮：{"action":"locate","id":1}，不要点击或继续。';
  if (locateOnly) return ["仅定位模式：只允许一个 ```browser-action 代码块，不能操作页面。", locate, elBlock].join("\n");
  return [
    "【浏览器操作能力已开启】",
    locate,
    "当用户明确要求你打开网页、切换标签页、滚动页面、点击按钮或在页面输入框填字时，请在回复末尾附带一个 ```browser-action 代码块（每次最多输出一个动作 JSON）：",
    "支持动作：",
    '1. 打开新标签页：{"action":"open_tab","url":"https://github.com/"}',
    '2. 当前页跳转：{"action":"navigate","url":"https://..."}',
    '3. 切换到已打开标签页：{"action":"switch_tab","query":"关键词"}',
    '4. 滚动页面：{"action":"scroll","direction":"down"} （可选 up / down / top / bottom）',
    '5. 点击页面元素：{"action":"click","id":1,"reason":"点击搜索按钮"}',
    '6. 在输入框填字：{"action":"type","id":2,"text":"关键词","submit":true,"reason":"搜索内容"}',
    '多步任务提示：如果执行完本动作后还需要继续下一步（例如先打开网站再搜索），请在 JSON 中加上 "continue":true；如果本动作已经是最后一步，不要加 continue。',
    "注意：如果只是普通聊天或总结网页内容，请不要输出 browser-action 代码块。",
    "",
    "当前页面可交互元素编号：",
    elBlock
  ].join("\n");
}

export function parseBrowserActionFromReply(replyText: string): {
  action: BrowserAction | null;
  cleanText: string;
} {
  const raw = String(replyText || "");
  const match = raw.match(/```browser-action\s*([\s\S]*?)```/i);
  if (!match) return { action: null, cleanText: raw };

  const cleanText = raw.replace(match[0], "").trim();
  try {
    const parsed = JSON.parse(match[1].trim());
    if (!parsed || typeof parsed !== "object") return { action: null, cleanText: raw };
    const act = parsed.action;
    const cont = Boolean(parsed.continue);
    if ((act === "open_tab" || act === "navigate") && typeof parsed.url === "string") {
      const safe = isSafeHttpUrl(parsed.url);
      if (!safe) return { action: null, cleanText: raw };
      return { action: { action: act, url: safe, reason: parsed.reason, continue: cont }, cleanText };
    }
    if (act === "switch_tab" && typeof parsed.query === "string" && parsed.query.trim()) {
      return { action: { action: "switch_tab", query: parsed.query.trim(), reason: parsed.reason, continue: cont }, cleanText };
    }
    if (act === "scroll" && ["up", "down", "top", "bottom"].includes(parsed.direction)) {
      return { action: { action: "scroll", direction: parsed.direction, reason: parsed.reason, continue: cont }, cleanText };
    }
    if (act === "locate" && Number.isSafeInteger(parsed.id) && parsed.id > 0) {
      return { action: { action: "locate", id: parsed.id }, cleanText };
    }
    if (act === "click" && Number.isInteger(parsed.id) && parsed.id > 0) {
      return { action: { action: "click", id: parsed.id, reason: parsed.reason, continue: cont }, cleanText };
    }
    if (act === "type" && Number.isInteger(parsed.id) && parsed.id > 0 && typeof parsed.text === "string") {
      return {
        action: { action: "type", id: parsed.id, text: parsed.text, submit: Boolean(parsed.submit), reason: parsed.reason, continue: cont },
        cleanText
      };
    }
  } catch {}
  return { action: null, cleanText: raw };
}

export async function highlightTargetElement(elementId: number, tabId?: number, documentId?: string, scanId = ""): Promise<boolean> {
  if (typeof chrome === "undefined" || !chrome.scripting?.executeScript) return false;
  const targetTab = tabId ? { id: tabId } : await getActiveWebTab();
  if (!targetTab?.id) return false;
  try {
    const [out] = await chrome.scripting.executeScript({
      target: { tabId: targetTab.id, ...(documentId ? { documentIds: [documentId] } : {}) },
      func: (id: number, token: string) => {
        const el = document.querySelector(`[data-tab-ai-id="${id}"]`) as HTMLElement | null;
        if (!el || (token && !(el as any).__tabAiMatch?.(token))) return false;
        el.scrollIntoView({ block: "nearest", behavior: "smooth" });
        const prevOutline = el.style.outline;
        const prevOffset = el.style.outlineOffset;
        el.style.outline = "3px solid #0284c7";
        el.style.outlineOffset = "2px";
        setTimeout(() => {
          el.style.outline = prevOutline;
          el.style.outlineOffset = prevOffset;
        }, 3500);
        return true;
      },
      args: [elementId, scanId]
    });
    return out?.result === true;
  } catch { return false; }
}

export async function waitForTabReady(tabId: number, timeoutMs = 10_000): Promise<void> {
  if (typeof chrome === "undefined" || !chrome.tabs?.get) return;
  try {
    const tab = await chrome.tabs.get(tabId);
    if (tab?.status === "complete") return;
  } catch {
    return;
  }
  await new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { chrome.tabs.onUpdated?.removeListener(onUpdated); } catch {}
      resolve();
    };
    const onUpdated = (updatedId: number, info: { status?: string }) => {
      if (updatedId === tabId && info?.status === "complete") {
        finish();
      }
    };
    const timer = setTimeout(finish, timeoutMs);
    try {
      chrome.tabs.onUpdated?.addListener(onUpdated);
    } catch {
      finish();
    }
  });
}

async function relaySideDrawerToTab(tabId?: number, waitForLoad = false): Promise<void> {
  if (!tabId) return;
  try {
    if (hasExtensionLocalStorage()) {
      const stored = await readExtensionStorage("autoOpenSideDrawerOnAiNav");
      if (stored?.autoOpenSideDrawerOnAiNav !== true) return;
    }
    await sendRuntimeMessage({ type: "OPEN_AI_RELAY_DRAWER", tabId, waitForLoad });
  } catch {}
}


export async function executeBrowserAction(action: BrowserAction, tabId?: number,
  scope?: { documentId: string; scanId: string; useCdp: boolean }): Promise<BrowserActionResult> {
  if (typeof chrome === "undefined") {
    return { ok: false, summary: "当前环境不支持 Chrome 扩展接口" };
  }

  if (action.action === "open_tab") {
    const created = await chrome.tabs.create({ url: action.url });
    if (created?.id) {
      await relaySideDrawerToTab(created.id, true);
      await waitForTabReady(created.id);
    }
    return { ok: true, summary: `已打开新标签页：${action.url}`, tabId: created?.id };
  }

  if (action.action === "navigate") {
    const target = tabId ? { id: tabId } : await getActiveWebTab();
    if (!target?.id) {
      const created = await chrome.tabs.create({ url: action.url });
      if (created?.id) {
        await relaySideDrawerToTab(created.id, true);
        await waitForTabReady(created.id);
      }
      return { ok: true, summary: `已在新标签页打开：${action.url}`, tabId: created?.id };
    }
    await relaySideDrawerToTab(target.id, true);
    await chrome.tabs.update(target.id, { url: action.url });
    await waitForTabReady(target.id);
    return { ok: true, summary: `已跳转到：${action.url}`, tabId: target.id };
  }

  if (action.action === "switch_tab") {
    const q = action.query.toLowerCase();
    const tabs: any[] = await chrome.tabs.query({});
    const matched = tabs.find(
      (t) => (t.title || "").toLowerCase().includes(q) || (t.url || "").toLowerCase().includes(q)
    );
    if (!matched?.id) {
      return { ok: false, summary: `未找到包含「${action.query}」的已打开标签页` };
    }
    await chrome.tabs.update(matched.id, { active: true });
    if (matched.windowId) {
      await chrome.windows.update(matched.windowId, { focused: true }).catch(() => {});
    }
    return { ok: true, summary: `已切换到标签页：${matched.title || matched.url}`, tabId: matched.id };
  }

  const target = tabId ? { id: tabId } : await getActiveWebTab();
  if (!target?.id || !chrome.scripting?.executeScript) {
    return { ok: false, summary: "当前页面不支持脚本操作（可能是受保护页面）" };
  }

  const injection = { tabId: target.id, ...(scope ? { documentIds: [scope.documentId] } : {}) };
  if (action.action === "scroll") {
    await chrome.scripting.executeScript({
      target: injection,
      func: (dir: string) => {
        if (dir === "top") window.scrollTo({ top: 0, behavior: "smooth" });
        else if (dir === "bottom") window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
        else if (dir === "up") window.scrollBy({ top: -Math.round(window.innerHeight * 0.75), behavior: "smooth" });
        else window.scrollBy({ top: Math.round(window.innerHeight * 0.75), behavior: "smooth" });
      },
      args: [action.direction]
    });
    return { ok: true, summary: `已向${action.direction === "up" ? "上" : action.direction === "top" ? "顶部" : action.direction === "bottom" ? "底部" : "下"}滚动页面`, tabId: target.id };
  }

  if (action.action === "click") {
    const res = await chrome.scripting.executeScript({
      target: injection,
      func: (id: number, expectedText: string, token: string) => {
        const el = document.querySelector(`[data-tab-ai-id="${id}"]`) as HTMLElement | null;
        if (!el || (token && !(el as any).__tabAiMatch?.(token))) return { ok: false, mismatch: true, label: "", openUrl: "", x: 0, y: 0, clickedInDom: false };
        const tag = el.tagName.toLowerCase();
        const isControl = ["button", "input", "select", "textarea"].includes(tag);
        const label = (
          el.getAttribute("aria-label") ||
          el.getAttribute("title") ||
          el.getAttribute("data-title") ||
          el.getAttribute("data-tooltip") ||
          el.querySelector("svg title")?.textContent?.trim() ||
          el.innerText ||
          el.querySelector("img")?.getAttribute("alt") ||
          el.tagName
        ).replace(/\s+/g, " ").trim().slice(0, 60);
        if (expectedText) {
          const normExp = expectedText.replace(/\s+/g, " ").trim().slice(0, 24);
          const normCur = label.slice(0, 24);
          if (normExp && normCur && !normCur.includes(normExp) && !normExp.includes(normCur)) {
            return { ok: false, mismatch: true, label, openUrl: "", x: 0, y: 0, clickedInDom: false };
          }
        }
        const anchor = (
          tag === "a"
            ? el
            : !isControl
              ? el.closest("a[href]") || el.querySelector("a[href]")
              : null
        ) as HTMLAnchorElement | null;
        const href = anchor?.href || "";
        const samePageHash = href.includes("#") && href.split("#")[0] === window.location.href.split("#")[0];
        const isNavUrl = /^https?:\/\//i.test(href) && !samePageHash && href !== window.location.href;
        const baseBlank = document.querySelector("base")?.getAttribute("target") === "_blank";
        if (anchor && isNavUrl && (anchor.target === "_blank" || (!anchor.target && baseBlank))) {
          return { ok: true, label, openUrl: href, x: 0, y: 0 };
        }
        el.scrollIntoView({ block: "center", behavior: "auto" });
        const drawerHost = document.querySelector('div[aria-label="tab-project 侧栏"]') as HTMLElement | null;
        if (drawerHost) drawerHost.style.setProperty("pointer-events", "none", "important");
        const rect = el.getBoundingClientRect();
        const x = Math.round(rect.left + rect.width / 2);
        const y = Math.round(rect.top + rect.height / 2);
        const hit = document.elementFromPoint(x, y);
        const canCdpClick = Boolean(hit && (hit === el || el.contains(hit) || hit.contains(el)));
        if (!canCdpClick) {
          if (drawerHost) drawerHost.style.removeProperty("pointer-events");
          el.click();
          return { ok: true, label, openUrl: "", x: 0, y: 0, clickedInDom: true };
        }
        return { ok: true, label, openUrl: "", x, y, clickedInDom: false };
      },
      args: [action.id, action.expectedText || "", scope?.scanId || ""]
    });
    const info = res?.[0]?.result;
    if (!info?.ok) {
      if (info?.mismatch) {
        return {
          ok: false,
          summary: `页面元素已变化：编号 [${action.id}] 原为「${action.expectedText}」，当前为「${info.label}」，已取消点击，请重新发送指令`
        };
      }
      return { ok: false, summary: `未找到编号为 [${action.id}] 的元素，请重新读取页面` };
    }
    if (info.openUrl) {
      const created = await chrome.tabs.create({ url: info.openUrl });
      if (created?.id) {
        await relaySideDrawerToTab(created.id, true);
        await waitForTabReady(created.id);
      }
      return { ok: true, summary: `已打开 [${action.id}] ${info.label}`, tabId: created?.id };
    }
    if (info.clickedInDom) {
      return { ok: true, summary: `已点击 [${action.id}] ${info.label}`, tabId: target.id };
    }
    const cdpOk = scope?.useCdp !== false && await cdpClickAt(target.id, info.x, info.y);
    const fallback = await chrome.scripting.executeScript({
      target: injection,
      func: (id: number, needFallback: boolean, token: string) => {
        const drawerHost = document.querySelector('div[aria-label="tab-project 侧栏"]') as HTMLElement | null;
        if (drawerHost) drawerHost.style.removeProperty("pointer-events");
        if (!needFallback) return;
        const el = document.querySelector(`[data-tab-ai-id="${id}"]`) as HTMLElement | null;
        if (!el || (token && !(el as any).__tabAiMatch?.(token))) return false;
        el.click();
        return true;
      },
      args: [action.id, !cdpOk, scope?.scanId || ""]
    }).catch(() => []);
    if (!cdpOk && !fallback?.[0]?.result) return { ok: false, summary: "目标已变化，未点击" };
    return { ok: true, summary: `已${cdpOk ? "真实" : ""}点击 [${action.id}] ${info.label}`, tabId: target.id };
  }

  if (action.action === "type") {
    const prep = await chrome.scripting.executeScript({
      target: injection,
      func: (id: number, token: string) => {
        const el = document.querySelector(`[data-tab-ai-id="${id}"]`) as HTMLInputElement | HTMLTextAreaElement | HTMLElement | null;
        if (!el || (token && !(el as any).__tabAiMatch?.(token))) return { ok: false };
        if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el.isContentEditable)) return { ok: false };
        el.scrollIntoView({ block: "nearest", behavior: "auto" });
        el.focus();
        if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
          el.select?.();
        } else if (el.isContentEditable) {
          const range = document.createRange();
          range.selectNodeContents(el);
          window.getSelection()?.removeAllRanges();
          window.getSelection()?.addRange(range);
        }
        return { ok: true };
      },
      args: [action.id, scope?.scanId || ""]
    });
    if (!prep?.[0]?.result?.ok) {
      return { ok: false, summary: `未找到编号为 [${action.id}] 的输入框，请重新读取页面` };
    }
    const cdpOk = scope?.useCdp !== false && await cdpTypeText(target.id, action.text, Boolean(action.submit));
    if (cdpOk) {
      return { ok: true, summary: `已向 [${action.id}] 输入「${action.text.slice(0, 20)}」`, tabId: target.id };
    }
    const res = await chrome.scripting.executeScript({
      target: injection,
      func: (id: number, text: string, submit: boolean, token: string) => {
        const el = document.querySelector(`[data-tab-ai-id="${id}"]`) as HTMLInputElement | HTMLTextAreaElement | HTMLElement | null;
        if (!el || (token && !(el as any).__tabAiMatch?.(token))) return { ok: false };
        el.focus();
        if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
          const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
          const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
          if (setter) setter.call(el, text);
          else el.value = text;
          el.dispatchEvent(new Event("input", { bubbles: true }));
          el.dispatchEvent(new Event("change", { bubbles: true }));
          if (submit) {
            el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", keyCode: 13, bubbles: true }));
            el.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter", code: "Enter", keyCode: 13, bubbles: true }));
            el.form?.requestSubmit?.();
          }
          return { ok: true };
        }
        if ((el as HTMLElement).isContentEditable) {
          el.textContent = text;
          el.dispatchEvent(new Event("input", { bubbles: true }));
          return { ok: true };
        }
        return { ok: false };
      },
      args: [action.id, action.text, Boolean(action.submit), scope?.scanId || ""]
    });
    if (!res?.[0]?.result?.ok) return { ok: false, summary: `未能向 [${action.id}] 输入文字，请重新读取页面` };
    return { ok: true, summary: `已在 [${action.id}] 输入「${action.text.slice(0, 24)}」${action.submit ? "并提交" : ""}`, tabId: target.id };
  }

  return { ok: false, summary: "未知操作" };
}
