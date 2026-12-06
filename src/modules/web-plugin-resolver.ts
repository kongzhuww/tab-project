import { parseWebPluginManifest, type WebPluginManifest } from "./web-plugin-bridge";

function sanitizeSlug(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  if (/^[a-z][a-z0-9-]{1,47}$/.test(cleaned)) return cleaned;
  return `web-${cleaned.replace(/^[^a-z]+/, "") || "app"}`.slice(0, 48);
}

export function extractGitHubRepoSlug(input: string): string | null {
  const trimmed = input.trim();
  const shortMatch = trimmed.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)(?:\.git)?\/?$/);
  if (shortMatch) {
    return `${shortMatch[1]}/${shortMatch[2].replace(/\.git$/, "")}`;
  }
  try {
    const u = new URL(trimmed);
    if (u.hostname !== "github.com" && u.hostname !== "www.github.com") return null;
    const parts = u.pathname.split("/").filter(Boolean);
    if (parts.length === 2) {
      return `${parts[0]}/${parts[1].replace(/\.git$/, "")}`;
    }
  } catch {
    return null;
  }
  return null;
}

function normalizeManifestFetchUrl(rawUrl: string): string {
  const u = new URL(rawUrl);
  if (u.hostname === "github.com" || u.hostname === "www.github.com") {
    const parts = u.pathname.split("/").filter(Boolean);
    if (parts.length >= 4 && parts[2] === "blob") {
      return `https://raw.githubusercontent.com/${parts[0]}/${parts[1]}/${parts.slice(3).join("/")}`;
    }
  }
  return u.href;
}

async function fetchJsonSafely(url: string, fetcher: typeof fetch): Promise<unknown> {
  const res = await fetcher(url, { headers: { Accept: "application/json" } });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return res.json();
}

export async function resolveWebPluginFromInput(
  rawInput: string,
  options: { customName?: string; fetcher?: typeof fetch } = {}
): Promise<{ manifest: WebPluginManifest; repoSlug?: string; sourceInput: string }> {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new TypeError("请输入 GitHub 仓库（如 owner/repo）、清单 URL 或 HTTPS 网址");
  }
  const fetcher = options.fetcher || fetch;
  const customName = options.customName?.trim();

  // 1. 直接粘贴的 tab-project-plugin.json 内容
  if (trimmed.startsWith("{")) {
    const parsedJson = JSON.parse(trimmed) as Record<string, unknown>;
    if (customName) parsedJson.name = customName;
    return {
      manifest: parseWebPluginManifest(parsedJson, { allowLocalhost: true }),
      sourceInput: trimmed,
    };
  }

  // 2. GitHub 仓库：owner/repo 或 https://github.com/owner/repo
  const repoSlug = extractGitHubRepoSlug(trimmed);
  if (repoSlug) {
    for (const branch of ["HEAD", "main", "master"]) {
      const rawManifestUrl = `https://raw.githubusercontent.com/${repoSlug}/${branch}/tab-project-plugin.json`;
      try {
        const json = (await fetchJsonSafely(rawManifestUrl, fetcher)) as Record<string, unknown>;
        if (customName && json && typeof json === "object") json.name = customName;
        return {
          manifest: parseWebPluginManifest(json),
          repoSlug,
          sourceInput: repoSlug,
        };
      } catch {
        // Continue trying fallback branch or repo metadata
      }
    }

    try {
      const meta = (await fetchJsonSafely(
        `https://api.github.com/repos/${repoSlug}`,
        fetcher
      )) as Record<string, unknown>;
      const homepage = typeof meta.homepage === "string" ? meta.homepage.trim() : "";
      if (homepage) {
        const [, repoName] = repoSlug.split("/");
        const manifest = parseWebPluginManifest({
          schemaVersion: 1,
          id: sanitizeSlug(repoName || repoSlug),
          name: customName || String(meta.name || repoName),
          version: "web",
          entry: homepage,
          description: typeof meta.description === "string" ? meta.description : undefined,
        });
        return { manifest, repoSlug, sourceInput: repoSlug };
      }
    } catch {
      // Surface guidance below
    }
    throw new Error(
      `仓库 ${repoSlug} 未包含 tab-project-plugin.json 且未设置 HTTPS 主页，请直接输入网页 URL 或粘贴清单 JSON`
    );
  }

  // 3. 完整 URL：若以 .json 结尾或 GitHub blob 清单则拉取清单，否则作为独立网页窗口挂载
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(trimmed);
  } catch {
    throw new TypeError("无法识别的地址格式：请填写 owner/repo、https:// 网址或清单 JSON");
  }

  const normalizedUrl = normalizeManifestFetchUrl(parsedUrl.href);
  if (/\.json(?:$|\?)/i.test(normalizedUrl)) {
    const json = (await fetchJsonSafely(normalizedUrl, fetcher)) as Record<string, unknown>;
    if (customName && json && typeof json === "object") json.name = customName;
    return {
      manifest: parseWebPluginManifest(json, { allowLocalhost: true }),
      sourceInput: parsedUrl.href,
    };
  }

  const derivedId = sanitizeSlug(
    `${parsedUrl.hostname}-${parsedUrl.pathname.split("/").filter(Boolean)[0] || "web"}`
  );
  const manifest = parseWebPluginManifest(
    {
      schemaVersion: 1,
      id: derivedId,
      name: customName || parsedUrl.hostname.replace(/^www\./, ""),
      version: "web",
      entry: parsedUrl.href,
      description: `外部托管网页应用 (${parsedUrl.origin})`,
    },
    { allowLocalhost: true }
  );
  return { manifest, sourceInput: parsedUrl.href };
}
