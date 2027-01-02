const RESERVED_GITHUB_OWNERS = new Set([
  "about", "codespaces", "discussions", "enterprise", "explore", "features", "issues",
  "login", "marketplace", "notifications", "orgs", "pricing", "pulls", "search",
  "settings", "signup", "sponsors", "topics", "trending", "users",
]);

export function parseGitHubTab(tab: { url?: string; title?: string; active?: boolean }) {
  if (typeof tab?.url !== "string") return null;
  let parsed: URL;
  try { parsed = new URL(tab.url); } catch { return null; }
  if (!["https:", "http:"].includes(parsed.protocol) || parsed.hostname !== "github.com" ||
      parsed.username || parsed.password || parsed.port) return null;
  const parts = parsed.pathname.split("/").filter(Boolean);
  if (parts.length < 2) return null;
  const [owner, rawRepo, section, fourth, ...rest] = parts;
  const repo = rawRepo.replace(/\.git$/i, "");
  if (RESERVED_GITHUB_OWNERS.has(owner.toLowerCase()) || !/^[a-z0-9][a-z0-9-]{0,38}$/i.test(owner) ||
      !/^[a-z0-9_.-]{1,100}$/i.test(repo) || repo === "." || repo === "..") return null;
  const fullName = `${owner}/${repo}`;
  const baseUrl = `https://github.com/${fullName}`;
  const common = { repo: fullName, title: String(tab.title ?? "").trim(), active: Boolean(tab.active) };
  if ((section === "issues" || section === "pull") && fourth && /^[1-9]\d{0,8}$/.test(fourth)) {
    const kind = section === "issues" ? "issue" : "pr";
    return { ...common, kind, number: Number(fourth), url: `${baseUrl}/${section}/${fourth}` } as const;
  }
  if (section === "blob" && fourth && rest.length >= 1) {
    try {
      const ref = decodeURIComponent(fourth);
      const path = rest.map(decodeURIComponent).join("/");
      return { ...common, kind: "file", ref, path, url: `${baseUrl}/blob/${fourth}/${rest.join("/")}` } as const;
    } catch {
      // 一个标签页的非法转义不能中断其他候选页的识别。
      return null;
    }
  }
  return { ...common, kind: "repo", url: baseUrl } as const;
}
