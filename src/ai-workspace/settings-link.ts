/** 仅定位既有授权面板；不修改任何授权、账号或资料。 */
export function readAiSettingsLink(href: string): "mcp" | undefined {
  try {
    const url = new URL(href);
    return url.pathname.endsWith("/newtab.html") && url.hash === "#multica" && url.searchParams.get("aiSettings") === "mcp" ? "mcp" : undefined;
  } catch { return undefined; }
}
