
export const SEARCH_LINK_CHANGED = "tab-project:search-module-link-changed";
export const LINK_PREFIX = "tab-project:search-module-epoch:";
const links: Readonly<Record<string,{ module:string; widgets:readonly string[] }>> = {
  github:{module:"card-github",widgets:["home-github"]},
  bilibili:{module:"daily-bilibili",widgets:[]},
  netease:{module:"music",widgets:["home-player"]},
};
export function linkedSearchAvailable(id:string, isInstalled:(id:string)=>boolean): boolean {
  const link = links[id];
  return !link || (isInstalled(link.module) && link.widgets.every(isInstalled));
}
export function readSearchEpoch(id:string): string {
  try { return localStorage.getItem(LINK_PREFIX+id) || "initial"; } catch { return "initial"; }
}
export function noteSearchModuleDisabled(id:string): void {
  for (const [mode,link] of Object.entries(links)) {
    if (id !== "*" && id !== link.module && !link.widgets.includes(id)) continue;
    try { localStorage.setItem(LINK_PREFIX+mode, globalThis.crypto?.randomUUID?.() || (Date.now()+"-"+Math.random())); } catch { continue; }
    if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(SEARCH_LINK_CHANGED,{detail:{mode}}));
  }
}
