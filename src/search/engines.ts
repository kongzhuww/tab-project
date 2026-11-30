export interface SearchEngineDef {
  id: string;
  name: string;
  shortName: string;
  badgeClass: string;
  buildUrl: (keyword: string) => string;
}

export const SUPPORTED_SEARCH_ENGINES: Record<string, SearchEngineDef> = {
  bing: {
    id: "bing",
    name: "Bing 必应",
    shortName: "Bing",
    badgeClass: "badge-bing",
    buildUrl: (kw) => `https://www.bing.com/search?q=${encodeURIComponent(kw)}`
  },
  google: {
    id: "google",
    name: "Google 谷歌",
    shortName: "Google",
    badgeClass: "badge-google",
    buildUrl: (kw) => `https://www.google.com/search?q=${encodeURIComponent(kw)}`
  },
  baidu: {
    id: "baidu",
    name: "Baidu 百度",
    shortName: "百度",
    badgeClass: "badge-baidu",
    buildUrl: (kw) => `https://www.baidu.com/s?wd=${encodeURIComponent(kw)}`
  },
  duckduckgo: {
    id: "duckduckgo",
    name: "DuckDuckGo",
    shortName: "DDG",
    badgeClass: "badge-ddg",
    buildUrl: (kw) => `https://duckduckgo.com/?q=${encodeURIComponent(kw)}`
  }
};

export function getActiveSearchEngine(): SearchEngineDef {
  try {
    const key = (typeof localStorage !== "undefined" ? localStorage.getItem("searchEngine") : null) || "bing";
    if (key && SUPPORTED_SEARCH_ENGINES[key]) return SUPPORTED_SEARCH_ENGINES[key];
  } catch {}
  return SUPPORTED_SEARCH_ENGINES.bing;
}
