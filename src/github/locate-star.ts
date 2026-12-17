declare const chrome: any;
export const HOME_LOCATE_STAR = "tab-project:locate-home-star";
export const RETURN_SEARCH = "tab-project:return-search-results";
export const SEARCH_RETURN_CHANNEL = "tab-project-search-return";
export interface HomeLocateDetail { repo: string; respond(result: Promise<boolean>): void }
export function normalizeRepoName(name: unknown): string | null {
  return typeof name === "string" && /^[a-z0-9][a-z0-9-]{0,38}\/[a-z0-9_.-]{1,100}$/i.test(name) && !name.endsWith("/.") && !name.endsWith("/..") ? name.toLowerCase() : null;
}
export async function locateStarRepo(name:string, token:string): Promise<boolean> {
  const repo = normalizeRepoName(name);
  if (!repo) return false;
  let result: Promise<boolean> | undefined;
  const detail: HomeLocateDetail = { repo, respond(value) { result ??= value; } };
  window.dispatchEvent(new CustomEvent(HOME_LOCATE_STAR, { detail }));
  if (result && await result.catch(() => false)) return true;
  const url = new URL(chrome.runtime.getURL("github.html"));
  url.searchParams.set("locateStar",repo);
  try {
    const tab = await chrome.tabs.getCurrent();
    if (Number.isInteger(tab?.id) && ["/newtab.html","/newtab-search.html"].includes(location.pathname)) {
      url.searchParams.set("locateReturnTab",String(tab.id));
      url.searchParams.set("locateReturnToken",token);
    }
  } catch {}
  await chrome.tabs.create({url:url.href,active:true});
  return true;
}
export async function returnToStarSearch(): Promise<void> {
  const q = new URLSearchParams(location.search);
  const tabId=q.get("locateReturnTab"),token=q.get("locateReturnToken");
  if(!tabId || !/^\d{1,10}$/.test(tabId) || !token || !/^[a-f\d-]{36}$/i.test(token))return;
  try {
    const tab=await chrome.tabs.get(Number(tabId));
    const page=new URL(tab.url),root=new URL(chrome.runtime.getURL("/"));
    if(page.protocol!==root.protocol||page.host!==root.host||!["/newtab.html","/newtab-search.html"].includes(page.pathname))return;
    if(Number.isInteger(tab.windowId))await chrome.windows.update(tab.windowId,{focused:true});
    await chrome.tabs.update(Number(tabId),{active:true});
    const channel=new BroadcastChannel(SEARCH_RETURN_CHANNEL);
    channel.postMessage({token});channel.close();
  } catch {}
}
