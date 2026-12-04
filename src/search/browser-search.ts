declare const chrome: any;

/**
 * Execute general web search via the Chrome Search API so queries always
 * respect the user's browser default search engine setting.
 */
export function runBrowserSearch(query: string): boolean {
  const text = query.trim();
  if (!text) return false;
  if (typeof chrome !== "undefined" && typeof chrome.search?.query === "function") {
    try {
      const maybePromise = chrome.search.query({ text, disposition: "NEW_TAB" });
      if (maybePromise && typeof maybePromise.catch === "function") {
        maybePromise.catch((err: unknown) => {
          console.warn("[BrowserSearch] chrome.search.query failed:", err);
        });
      }
      return true;
    } catch (err) {
      console.warn("[BrowserSearch] chrome.search.query error:", err);
    }
  }
  return false;
}
