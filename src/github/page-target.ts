const RESERVED_GITHUB_OWNERS = new Set(["settings", "explore", "notifications", "marketplace", "topics", "login", "signup", "orgs", "users", "search", "features", "pricing", "enterprise", "about", "sponsors"]);
export function parseGitHubTab(tab: { url?: string; title?: string; active?: boolean }) {
  if (typeof tab?.url !== "string") return null;
  let parsed: URL;
  try { parsed = new URL(tab.url); } catch { return null; }
  if (!["https:", "http:"].includes(parsed.protocol) || parsed.hostname.toLowerCase() !== "github.com") return null;
  const parts = parsed.pathname.split("/").filter(Boolean);
  if (parts.length < 2) return null;
  const [owner, rawRepo, section, fourth, ...rest] = parts;
  const repo = rawRepo.replace(/\.git$/i, "");
  if (RESERVED_GITHUB_OWNERS.has(owner.toLowerCase()) || !/^[A-Za-z0-9_.-]+$/.test(owner) || !/^[A-Za-z0-9_.-]+$/.test(repo)) return null;
  const fullName = `${owner}/${repo}`;
  const baseUrl = `https://github.com/${owner}/${repo}`;
  if ((section === "issues" || section === "pull") && fourth && /^[1-9]\d{0,8}$/.test(fourth)) {
    const kind = section === "issues" ? "issue" : "pr";
    return { kind, repo: fullName, number: Number(fourth), title: String(tab.title ?? "").trim(), active: Boolean(tab.active), url: `${baseUrl}/${section}/${fourth}` };
  }
  if (section === "blob" && fourth && rest.length >= 1) {
    return { kind: "file", repo: fullName, ref: decodeURIComponent(fourth), path: rest.map(decodeURIComponent).join("/"), title: String(tab.title ?? "").trim(), active: Boolean(tab.active), url: `${baseUrl}/blob/${fourth}/${rest.join("/")}` };
  }
  return { kind: "repo", repo: fullName, title: String(tab.title ?? "").trim(), active: Boolean(tab.active), url: baseUrl };
}
