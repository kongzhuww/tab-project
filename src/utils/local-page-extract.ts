import { hasOriginPermission } from "../core/origin-permissions";

declare const chrome: any;

const DEFAULT_MAX_CHARS = 2500;
const DEFAULT_FETCH_TIMEOUT_MS = 10_000;

const HTML_ENTITY_MAP: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  mdash: "—",
  ndash: "–",
  hellip: "…",
};

function decodeHtmlEntities(input: string): string {
  return input.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (full, entity: string) => {
    if (entity.startsWith("#x") || entity.startsWith("#X")) {
      const code = Number.parseInt(entity.slice(2), 16);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : full;
    }
    if (entity.startsWith("#")) {
      const code = Number.parseInt(entity.slice(1), 10);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : full;
    }
    return HTML_ENTITY_MAP[entity.toLowerCase()] ?? full;
  });
}

function stripNonContentBlocks(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|template|svg|iframe|object|embed)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<(nav|footer|aside)\b[^>]*>[\s\S]*?<\/\1>/gi, " ");
}

function htmlFragmentToText(fragment: string): string {
  const withBreaks = fragment
    .replace(/<(?:br|hr)\b[^>]*\/?>/gi, "\n")
    .replace(/<\/(?:p|div|section|article|main|li|h[1-6]|blockquote|tr|pre)>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  return decodeHtmlEntities(withBreaks)
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/\s*\n+\s*/g, "\n")
    .trim();
}

function extractMetaContent(html: string, names: readonly string[]): string {
  for (const name of names) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const patterns = [
      new RegExp(`<meta\\b[^>]*\\b(?:name|property)=["']${escaped}["'][^>]*\\bcontent=["']([^"']*)["'][^>]*>`, "i"),
      new RegExp(`<meta\\b[^>]*\\bcontent=["']([^"']*)["'][^>]*\\b(?:name|property)=["']${escaped}["'][^>]*>`, "i"),
    ];
    for (const re of patterns) {
      const match = html.match(re);
      if (match?.[1]) {
        const cleaned = decodeHtmlEntities(match[1]).replace(/\s+/g, " ").trim();
        if (cleaned) return cleaned;
      }
    }
  }
  return "";
}

/**
 * Extract readable title, meta description, and main body text from raw HTML locally.
 */
export function extractTextFromHtml(html: string, maxChars = DEFAULT_MAX_CHARS): string {
  const raw = String(html || "");
  if (!raw.trim()) return "";

  const titleMatch = raw.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch?.[1] ? decodeHtmlEntities(titleMatch[1].replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim() : "";
  const description = extractMetaContent(raw, ["description", "og:description", "twitter:description"]);

  const cleanedHtml = stripNonContentBlocks(raw);
  const articleMatch = cleanedHtml.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i);
  const mainMatch = cleanedHtml.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  const bodyMatch = cleanedHtml.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);

  const candidateTexts = [articleMatch?.[1], mainMatch?.[1]]
    .filter((block): block is string => Boolean(block))
    .map(htmlFragmentToText)
    .filter(text => text.length >= 120);

  const mainText = candidateTexts[0] || htmlFragmentToText(bodyMatch?.[1] || cleanedHtml);

  const parts: string[] = [];
  if (title) parts.push(`Title: ${title}`);
  if (description) parts.push(`Description: ${description}`);
  if (mainText) parts.push(mainText);

  const combined = parts.join("\n").trim();
  if (combined.length <= maxChars) return combined;
  return combined.slice(0, maxChars);
}

function normalizeUrlWithoutHash(rawUrl: string): string {
  try {
    const u = new URL(String(rawUrl || "").trim());
    if (u.protocol !== "https:" && u.protocol !== "http:") return "";
    u.hash = "";
    return u.href;
  } catch {
    return "";
  }
}

function isRestrictedStoreUrl(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl);
    if (u.hostname === "chrome.google.com" && u.pathname.startsWith("/webstore")) return true;
    if (u.hostname === "chromewebstore.google.com") return true;
    if (u.hostname === "microsoftedge.microsoft.com" && u.pathname.startsWith("/addons")) return true;
    return false;
  } catch {
    return true;
  }
}

async function tryExtractFromOpenTab(normalizedUrl: string, maxChars: number): Promise<string> {
  if (typeof chrome === "undefined" || !chrome.tabs?.query || !chrome.scripting?.executeScript) return "";
  try {
    const tabs = await chrome.tabs.query({});
    const matched = Array.isArray(tabs)
      ? tabs.find((t: any) => t?.id && t?.url && normalizeUrlWithoutHash(t.url) === normalizedUrl)
      : null;
    if (!matched?.id || !matched.url || isRestrictedStoreUrl(matched.url)) return "";
    if (!(await hasOriginPermission(matched.url))) return "";

    const results = await chrome.scripting.executeScript({
      target: { tabId: matched.id },
      func: () => {
        const title = String(document.title || "").trim();
        const desc = document.querySelector('meta[name="description"], meta[property="og:description"]')?.getAttribute("content")?.trim() || "";
        const root = (document.querySelector("article, main, [role='main']") || document.body) as HTMLElement | null;
        const body = String(root?.innerText || document.body?.innerText || "").replace(/\s+/g, " ").trim();
        const parts: string[] = [];
        if (title) parts.push(`Title: ${title}`);
        if (desc) parts.push(`Description: ${desc}`);
        if (body) parts.push(body);
        return parts.join("\n").trim();
      },
    });
    const text = String(results?.[0]?.result || "").trim();
    return text.slice(0, maxChars);
  } catch {
    return "";
  }
}

/**
 * Extracts webpage content locally (open-tab DOM extraction first, then direct fetch + local HTML parser),
 * without routing user URLs through third-party reader relays.
 */
export async function extractBookmarkPageSnippet(
  targetUrl: string,
  options: { maxChars?: number; timeoutMs?: number } = {}
): Promise<string> {
  const maxChars = Math.max(200, options.maxChars ?? DEFAULT_MAX_CHARS);
  const timeoutMs = Math.max(1000, options.timeoutMs ?? DEFAULT_FETCH_TIMEOUT_MS);
  const normalizedUrl = normalizeUrlWithoutHash(targetUrl);
  if (!normalizedUrl || isRestrictedStoreUrl(normalizedUrl)) return "";

  const fromOpenTab = await tryExtractFromOpenTab(normalizedUrl, maxChars);
  if (fromOpenTab) return fromOpenTab;

  if (!(await hasOriginPermission(normalizedUrl))) return "";

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(normalizedUrl, {
      credentials: "omit",
      redirect: "follow",
      headers: { Accept: "text/html,application/xhtml+xml,text/plain;q=0.9" },
      signal: controller.signal,
    });
    if (!response.ok) return "";
    const contentType = (response.headers?.get?.("content-type") || "").toLowerCase();
    if (contentType && !/text\/html|application\/xhtml\+xml|text\/plain/.test(contentType)) {
      return "";
    }
    const raw = await response.text();
    if (!raw.trim()) return "";
    if (contentType.includes("text/plain") && !/<html\b|<body\b|<title\b/i.test(raw)) {
      return raw.replace(/\s+/g, " ").trim().slice(0, maxChars);
    }
    return extractTextFromHtml(raw, maxChars);
  } catch {
    return "";
  } finally {
    clearTimeout(timer);
  }
}
