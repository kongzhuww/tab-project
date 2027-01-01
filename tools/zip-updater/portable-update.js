export const REPO = "kongzhuww/tab-project";
export const RELEASES_API_URL = `https://api.github.com/repos/${REPO}/releases?per_page=20`;
export const RELEASES_PAGE_URL = `https://github.com/${REPO}/releases`;
export const HELPER_DOC_URL = `https://github.com/${REPO}/tree/main/tools/zip-updater`;
export const NATIVE_HOST_NAME = "com.tabproject.zip_updater";
export const EXPECTED_EXTENSION_ID = "koeabjdaahcacpidhgpbdhbbkkbhahcl";
export const CHECK_TIMEOUT_MS = 12000;
export const UPDATE_TIMEOUT_MS = 180000;

// GitHub Releases up through v1.0.40-rc.1 shipped -extension.zip without the fixed manifest key.
const LEGACY_UNKEYED_MAX_VERSION = "1.0.40-rc.1";

const VERSION_CORE = "(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:-rc\\.(0|[1-9]\\d*))?";
const TAG_RE = new RegExp(`^v${VERSION_CORE}$`);
const VERSION_NO_V_RE = new RegExp(`^${VERSION_CORE}$`);
const VERSION_OPTIONAL_V_RE = new RegExp(`^v?${VERSION_CORE}$`);
const DOWNLOAD_PREFIX = `https://github.com/${REPO}/releases/download/`;
const RELEASE_PAGE_PREFIX = `https://github.com/${REPO}/releases/`;

export function normalizeTheme(raw) {
  if (raw === "dark" || raw === "endfield" || raw === "astra-starfield") return "dark";
  if (raw === "lonetrail") return "lonetrail";
  return "light";
}

export function parseVersion(raw, { requireV = false, disallowV = false } = {}) {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  const pattern = requireV ? TAG_RE : disallowV ? VERSION_NO_V_RE : VERSION_OPTIONAL_V_RE;
  const match = pattern.exec(trimmed);
  if (!match) return null;
  const major = Number(match[1]);
  const minor = Number(match[2]);
  const patch = Number(match[3]);
  const rc = match[4] === undefined ? null : Number(match[4]);
  if (![major, minor, patch].every(Number.isSafeInteger) || (rc !== null && !Number.isSafeInteger(rc))) {
    return null;
  }
  const version = rc === null ? `${major}.${minor}.${patch}` : `${major}.${minor}.${patch}-rc.${rc}`;
  return { major, minor, patch, rc, version, tag: `v${version}` };
}

export function compareVersions(a, b) {
  const left = typeof a === "object" && a !== null ? a : parseVersion(a);
  const right = typeof b === "object" && b !== null ? b : parseVersion(b);
  if (!left || !right) {
    throw new TypeError("Invalid version for comparison");
  }
  if (left.major !== right.major) return left.major > right.major ? 1 : -1;
  if (left.minor !== right.minor) return left.minor > right.minor ? 1 : -1;
  if (left.patch !== right.patch) return left.patch > right.patch ? 1 : -1;
  // 正式版高于同主次修订号的 rc 预发布版。
  if (left.rc === right.rc) return 0;
  if (left.rc === null) return 1;
  if (right.rc === null) return -1;
  return left.rc > right.rc ? 1 : -1;
}

export function getManifestVersion(manifest) {
  const raw = typeof manifest?.version_name === "string" && manifest.version_name.trim()
    ? manifest.version_name.trim()
    : typeof manifest?.version === "string" && manifest.version.trim()
      ? manifest.version.trim()
      : "";
  return { raw, parsed: parseVersion(raw) };
}

export function expectedAssetName(tag) {
  if (!parseVersion(tag, { requireV: true })) {
    throw new TypeError("Invalid release tag");
  }
  return `tab-project-${tag}-extension.zip`;
}

export function isSafeReleaseUrl(rawUrl, requiredPrefix) {
  if (typeof rawUrl !== "string") return false;
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }
  return parsed.protocol === "https:"
    && parsed.hostname === "github.com"
    && parsed.href.startsWith(requiredPrefix);
}

export function findMatchingAsset(release, tag) {
  if (!release || !Array.isArray(release.assets)) return null;
  let targetName;
  try {
    targetName = expectedAssetName(tag);
  } catch {
    return null;
  }
  const legacyPortableName = `tab-project-${tag}-portable.zip`;
  // A release containing -portable.zip is a legacy dual-package release whose -extension.zip lacks the fixed key.
  if (release.assets.some((item) => item && typeof item === "object" && item.name === legacyPortableName)) {
    return null;
  }
  const asset = release.assets.find((item) => item && typeof item === "object" && item.name === targetName);
  if (!asset || !isSafeReleaseUrl(asset.browser_download_url, DOWNLOAD_PREFIX)) return null;
  if (asset.browser_download_url !== `${DOWNLOAD_PREFIX}${tag}/${targetName}`) return null;
  return {
    name: asset.name,
    url: asset.browser_download_url
  };
}

export function formatPlainChangelog(body, maxChars = 600, maxLines = 12) {
  if (typeof body !== "string" || !body.trim()) return "";
  const cleaned = body
    .replace(/\r\n?/g, "\n")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .split("\n")
    .map((line) => line
      .replace(/^\s{0,3}#{1,6}\s+/, "")
      .replace(/^\s*>\s?/, "")
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/__([^_]+)__/g, "$1")
      .replace(/`([^`]+)`/g, "$1")
      .trimEnd())
    .reduce((acc, line) => {
      if (!line.trim() && (acc.length === 0 || !acc[acc.length - 1].trim())) return acc;
      acc.push(line);
      return acc;
    }, []);
  while (cleaned.length > 0 && !cleaned[cleaned.length - 1].trim()) cleaned.pop();
  if (cleaned.length === 0) return "";

  let truncated = false;
  let lines = cleaned;
  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines);
    truncated = true;
  }
  let text = lines.join("\n").trim();
  if (text.length > maxChars) {
    text = text.slice(0, maxChars).trimEnd();
    truncated = true;
  }
  return truncated ? `${text}…` : text;
}

function formatPublishedDate(raw) {
  if (typeof raw !== "string") return "";
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(raw.trim());
  return match ? match[1] : "";
}

export function selectUpdateCandidate(releases, { channel = "stable", currentVersion } = {}) {
  const current = currentVersion && typeof currentVersion === "object" && "parsed" in currentVersion
    ? currentVersion
    : getManifestVersion(typeof currentVersion === "string" ? { version: currentVersion } : currentVersion);
  if (!current.parsed) {
    return { status: "invalid-current", current, candidate: null };
  }
  if (!Array.isArray(releases)) {
    return { status: "none", current, candidate: null };
  }

  const normalizedChannel = channel === "preview" ? "preview" : "stable";
  let best = null;
  for (const release of releases) {
    if (!release || typeof release !== "object" || release.draft === true) continue;
    const parsed = parseVersion(release.tag_name, { requireV: true });
    if (!parsed) continue;
    if (compareVersions(parsed, LEGACY_UNKEYED_MAX_VERSION) <= 0) continue;
    const isPrerelease = release.prerelease === true || parsed.rc !== null;
    if (normalizedChannel === "stable" && isPrerelease) continue;
    const asset = findMatchingAsset(release, parsed.tag);
    if (!asset) continue;
    if (!best || compareVersions(parsed, best.parsed) > 0) {
      best = {
        tag: parsed.tag,
        version: parsed.version,
        parsed,
        channel: isPrerelease ? "preview" : "stable",
        publishedDate: formatPublishedDate(release.published_at),
        changelog: formatPlainChangelog(release.body),
        assetName: asset.name,
        downloadUrl: asset.url,
        releaseUrl: isSafeReleaseUrl(release.html_url, RELEASE_PAGE_PREFIX)
          ? release.html_url
          : RELEASES_PAGE_URL
      };
    }
  }

  if (!best) return { status: "none", current, candidate: null };
  if (compareVersions(best.parsed, current.parsed) > 0) {
    return { status: "available", current, candidate: best };
  }
  return { status: "up-to-date", current, candidate: best };
}

export function buildUpdateMessage(tag) {
  const parsed = parseVersion(tag, { requireV: true });
  if (!parsed) {
    throw new TypeError("无效的更新标签，仅支持 vX.Y.Z 或 vX.Y.Z-rc.N。");
  }
  return { action: "update", tag: parsed.tag };
}

export function parseNativeUpdateResponse(response) {
  if (!response || typeof response !== "object" || Array.isArray(response)) {
    return { ok: false, error: "更新助手返回格式无效。" };
  }
  if (response.ok === true) {
    const version = typeof response.version === "string" ? response.version.trim() : "";
    if (!parseVersion(version, { disallowV: true })) {
      return { ok: false, error: "更新助手返回的版本号无效。" };
    }
    return { ok: true, version };
  }
  if (response.ok === false) {
    const rawError = typeof response.error === "string" ? response.error.trim() : "";
    return { ok: false, error: rawError ? rawError.slice(0, 240) : "更新助手返回失败。" };
  }
  return { ok: false, error: "更新助手返回格式无效。" };
}

function createAbortError(message) {
  const error = new Error(message);
  error.name = "AbortError";
  return error;
}

export async function fetchReleases({
  fetchImpl = globalThis.fetch,
  timeoutMs = CHECK_TIMEOUT_MS,
  signal
} = {}) {
  if (typeof fetchImpl !== "function") {
    throw new Error("当前环境不支持网络请求。");
  }
  const controller = new AbortController();
  let timedOut = false;
  const onParentAbort = () => controller.abort(signal?.reason ?? createAbortError("aborted"));
  if (signal) {
    if (signal.aborted) {
      throw createAbortError("请求已取消。");
    }
    signal.addEventListener("abort", onParentAbort, { once: true });
  }
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort(createAbortError("timeout"));
  }, timeoutMs);

  try {
    const response = await fetchImpl(RELEASES_API_URL, {
      method: "GET",
      headers: { Accept: "application/vnd.github+json" },
      cache: "no-store",
      signal: controller.signal
    });
    if (!response || !response.ok) {
      const status = response?.status;
      if (status === 403 || status === 429) {
        throw new Error("GitHub API 请求频率受限，请稍后重试或前往发布页手动下载。");
      }
      throw new Error(`检查发布失败（HTTP ${status ?? "未知"}）。`);
    }
    const data = await response.json();
    if (!Array.isArray(data)) {
      throw new Error("GitHub 发布数据格式异常。");
    }
    return data;
  } catch (error) {
    if (timedOut) {
      throw new Error("检查更新超时，请稍后重试或前往发布页手动下载。");
    }
    if (error?.name === "AbortError") {
      throw error;
    }
    if (error instanceof SyntaxError) {
      throw new Error("GitHub 发布响应不是有效 JSON。");
    }
    throw new Error(error?.message ? String(error.message) : "网络请求失败，请检查网络连接。");
  } finally {
    clearTimeout(timer);
    if (signal) signal.removeEventListener("abort", onParentAbort);
  }
}

export async function requestNativeMessagingPermission(permissionsApi) {
  if (!permissionsApi || typeof permissionsApi.request !== "function") {
    return { granted: false, unavailable: true };
  }
  try {
    const granted = await new Promise((resolve) => {
      let settled = false;
      const done = (value) => {
        if (settled) return;
        settled = true;
        resolve(Boolean(value));
      };
      const maybePromise = permissionsApi.request({ permissions: ["nativeMessaging"] }, done);
      if (maybePromise && typeof maybePromise.then === "function") {
        maybePromise.then(done, () => done(false));
      }
    });
    return { granted, unavailable: false };
  } catch {
    return { granted: false, unavailable: false };
  }
}

export function sendNativeUpdate(runtimeApi, tag, { timeoutMs = UPDATE_TIMEOUT_MS } = {}) {
  const message = buildUpdateMessage(tag);
  if (!runtimeApi || typeof runtimeApi.sendNativeMessage !== "function") {
    return Promise.resolve({ ok: false, error: "当前环境不支持本机更新助手通信。" });
  }
  return new Promise((resolve) => {
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(result);
    };
    const timer = setTimeout(() => {
      finish({ ok: false, error: "助手响应超时，操作可能仍在进行，请先核对版本，勿重复安装。" });
    }, timeoutMs);

    try {
      const maybePromise = runtimeApi.sendNativeMessage(NATIVE_HOST_NAME, message, (response) => {
        const lastError = runtimeApi.lastError?.message;
        if (lastError) {
          finish({ ok: false, error: `本机更新助手调用失败：${String(lastError).slice(0, 200)}` });
          return;
        }
        finish(parseNativeUpdateResponse(response));
      });
      if (maybePromise && typeof maybePromise.then === "function") {
        maybePromise.then(
          (response) => finish(parseNativeUpdateResponse(response)),
          (err) => finish({
            ok: false,
            error: `本机更新助手调用失败：${String(err?.message ?? err ?? "未知错误").slice(0, 200)}`
          })
        );
      }
    } catch (err) {
      finish({
        ok: false,
        error: `本机更新助手调用失败：${String(err?.message ?? err ?? "未知错误").slice(0, 200)}`
      });
    }
  });
}

function hasFixedExtensionIdentity(manifest, runtime) {
  return typeof manifest?.key === "string"
    && manifest.key.trim().length > 0
    && runtime?.id === EXPECTED_EXTENSION_ID;
}

export function createUpdaterController({
  chromeApi = globalThis.chrome,
  fetchImpl = globalThis.fetch,
  checkTimeoutMs = CHECK_TIMEOUT_MS,
  updateTimeoutMs = UPDATE_TIMEOUT_MS,
  onStateChange = () => {}
} = {}) {
  const manifest = chromeApi?.runtime?.getManifest?.() ?? null;
  const current = getManifestVersion(manifest);
  const fixedIdentity = hasFixedExtensionIdentity(manifest, chromeApi?.runtime);
  let checkSeq = 0;
  let activeAbort = null;
  let cachedReleases = null;

  const state = {
    currentVersionText: current.raw || "未知",
    currentValid: Boolean(current.parsed),
    fixedIdentity,
    channel: "stable",
    checking: false,
    updating: false,
    tone: fixedIdentity ? "idle" : "warn",
    message: fixedIdentity
      ? "请选择发布渠道后点击“检查更新”。"
      : "当前安装缺少固定 ID，已禁止自动更新。请先备份数据、保留旧目录并停用旧扩展，再手动下载官方 ZIP 解压到新目录加载。",
    candidate: null,
    canUpgrade: false
  };

  function emit() {
    onStateChange({ ...state });
  }

  function applySelection(releases) {
    const result = selectUpdateCandidate(releases, {
      channel: state.channel,
      currentVersion: current
    });
    if (result.status === "invalid-current") {
      state.candidate = null;
      state.canUpgrade = false;
      state.tone = "warn";
      state.message = "无法识别当前扩展版本号，已禁用一键升级，请使用手动下载或查看发布页。";
      return;
    }
    if (result.status === "available") {
      state.candidate = result.candidate;
      if (!fixedIdentity) {
        state.canUpgrade = false;
        state.tone = "warn";
        state.message = `发现新版本 ${result.candidate.tag}，但当前安装缺少固定 ID，已禁止自动更新。请先备份数据、保留旧目录并停用旧扩展，再手动下载官方 ZIP 解压到新目录加载。`;
        return;
      }
      state.canUpgrade = true;
      state.tone = "ok";
      state.message = `发现新版本 ${result.candidate.tag}，可一键升级或手动下载官方 ZIP。`;
      return;
    }
    if (result.status === "up-to-date") {
      state.candidate = null;
      state.canUpgrade = false;
      state.tone = fixedIdentity ? "ok" : "warn";
      state.message = fixedIdentity
        ? `当前已是最新${state.channel === "preview" ? "预览" : "稳定"}版本（匹配发布：${result.candidate.tag}）。`
        : `当前安装缺少固定 ID，已禁止自动更新（匹配发布：${result.candidate.tag}）。请先备份数据、保留旧目录并停用旧扩展，再手动下载官方 ZIP 解压到新目录加载。`;
      return;
    }
    state.candidate = null;
    state.canUpgrade = false;
    state.tone = "warn";
    state.message = `未找到包含官方 ZIP（tab-project-<tag>-extension.zip）且支持自动更新的${state.channel === "preview" ? "预览" : "稳定"}版发布。`;
  }

  function setChannel(nextChannel) {
    if (state.updating) return;
    const normalized = nextChannel === "preview" ? "preview" : "stable";
    if (normalized === state.channel) return;
    state.channel = normalized;
    if (activeAbort) {
      activeAbort.abort();
      activeAbort = null;
    }
    checkSeq += 1;
    state.checking = false;
    if (cachedReleases) {
      applySelection(cachedReleases);
    } else {
      state.candidate = null;
      state.canUpgrade = false;
      state.tone = "idle";
      state.message = "已切换渠道，请点击“检查更新”。";
    }
    emit();
  }

  async function checkForUpdates() {
    if (state.updating || state.checking) return null;
    const seq = ++checkSeq;
    const controller = new AbortController();
    activeAbort = controller;
    state.checking = true;
    state.candidate = null;
    state.canUpgrade = false;
    state.tone = "idle";
    state.message = "正在检查 GitHub 发布…";
    emit();

    try {
      const releases = await fetchReleases({
        fetchImpl,
        timeoutMs: checkTimeoutMs,
        signal: controller.signal
      });
      if (seq !== checkSeq || state.updating) return null;
      cachedReleases = releases;
      applySelection(releases);
      return state.candidate;
    } catch (error) {
      if (seq !== checkSeq || error?.name === "AbortError") return null;
      state.candidate = null;
      state.canUpgrade = false;
      state.tone = "error";
      state.message = error?.message || "检查更新失败，请稍后重试。";
      return null;
    } finally {
      if (seq === checkSeq) {
        activeAbort = null;
        state.checking = false;
        emit();
      }
    }
  }

  async function startUpgrade() {
    if (!fixedIdentity) {
      return { ok: false, skipped: true, error: state.message };
    }
    if (state.updating || state.checking || !state.canUpgrade || !state.candidate) {
      return { ok: false, skipped: true };
    }
    const targetTag = state.candidate.tag;
    state.updating = true;
    state.tone = "idle";
    state.message = "正在申请本机消息权限（nativeMessaging）…";
    emit();

    // 在点击调用栈内直接申请可选权限，避免丢失用户手势。
    const permission = await requestNativeMessagingPermission(chromeApi?.permissions);
    if (!permission.granted) {
      state.updating = false;
      state.tone = "warn";
      state.message = permission.unavailable
        ? "当前环境不支持可选权限申请，请改用手动下载与终端回退更新。"
        : "未授予 nativeMessaging 权限，已取消一键升级。你仍可手动下载官方 ZIP 并按终端说明更新。";
      emit();
      return { ok: false, error: state.message };
    }

    state.message = `正在通过本机更新助手升级到 ${targetTag}…`;
    emit();

    let result;
    try {
      result = await sendNativeUpdate(chromeApi?.runtime, targetTag, { timeoutMs: updateTimeoutMs });
    } catch (error) {
      result = { ok: false, error: error?.message || "升级失败。" };
    }

    if (result.ok && result.version !== targetTag.slice(1)) {
      result = { ok: false, error: "助手返回的版本与所选版本不一致，请先核对安装目录。" };
    }
    if (result.ok) {
      state.tone = "ok";
      state.message = `已更新至 ${result.version}，正在重载扩展…`;
      state.canUpgrade = false;
      emit();
      if (typeof chromeApi?.runtime?.reload === "function") {
        chromeApi.runtime.reload();
      }
      return result;
    }

    state.updating = false;
    state.tone = "error";
    state.message = result.error;
    emit();
    return result;
  }

  function dispose() {
    checkSeq += 1;
    if (activeAbort) {
      activeAbort.abort();
      activeAbort = null;
    }
  }

  emit();
  return {
    getState: () => ({ ...state }),
    setChannel,
    checkForUpdates,
    startUpgrade,
    dispose
  };
}

function applyDocumentTheme(doc, raw) {
  doc.documentElement.dataset.theme = normalizeTheme(raw);
}

function bindThemeSync(doc, win, chromeApi) {
  try {
    applyDocumentTheme(doc, win.localStorage?.getItem("theme"));
  } catch {
    applyDocumentTheme(doc, "light");
  }
  win.addEventListener?.("storage", (event) => {
    if (!event.key || event.key === "theme") {
      try {
        applyDocumentTheme(doc, win.localStorage?.getItem("theme"));
      } catch {}
    }
  });
  const storage = chromeApi?.storage?.local;
  if (storage && typeof storage.get === "function") {
    try {
      const maybePromise = storage.get(["theme"], (items) => {
        if (!chromeApi?.runtime?.lastError && items && "theme" in items) {
          applyDocumentTheme(doc, items.theme);
        }
      });
      if (maybePromise && typeof maybePromise.then === "function") {
        maybePromise.then((items) => {
          if (items && "theme" in items) applyDocumentTheme(doc, items.theme);
        }).catch(() => {});
      }
    } catch {}
  }
  const onChanged = chromeApi?.storage?.onChanged;
  if (onChanged && typeof onChanged.addListener === "function") {
    onChanged.addListener((changes, areaName) => {
      if (areaName === "local" && changes?.theme) {
        applyDocumentTheme(doc, changes.theme.newValue);
      }
    });
  }
}

export function initPortableUpdatePage(doc = document, win = window, chromeApi = globalThis.chrome) {
  const root = doc.getElementById("portable-update-app");
  if (!root) return null;

  bindThemeSync(doc, win, chromeApi);

  const currentVersionEl = doc.getElementById("current-version");
  const checkBtn = doc.getElementById("check-btn");
  const upgradeBtn = doc.getElementById("upgrade-btn");
  const statusBox = doc.getElementById("status-box");
  const releaseCard = doc.getElementById("release-card");
  const availableVersionEl = doc.getElementById("available-version");
  const availableChannelEl = doc.getElementById("available-channel");
  const availableDateEl = doc.getElementById("available-date");
  const changelogEl = doc.getElementById("changelog");
  const downloadLink = doc.getElementById("download-link");
  const releasePageLink = doc.getElementById("release-page-link");
  const helperDocLink = doc.getElementById("helper-doc-link");
  const channelInputs = Array.from(doc.querySelectorAll('input[name="channel"]'));

  helperDocLink.href = HELPER_DOC_URL;

  const controller = createUpdaterController({
    chromeApi,
    fetchImpl: win.fetch?.bind(win),
    onStateChange(next) {
      currentVersionEl.textContent = next.currentVersionText;
      statusBox.dataset.tone = next.tone;
      statusBox.textContent = next.message;
      checkBtn.disabled = next.checking || next.updating;
      checkBtn.textContent = next.checking ? "检查中…" : "检查更新";
      for (const input of channelInputs) {
        input.disabled = next.updating;
        input.checked = input.value === next.channel;
      }

      if (next.candidate) {
        releaseCard.hidden = false;
        availableVersionEl.textContent = next.candidate.tag;
        availableChannelEl.textContent = next.candidate.channel === "preview" ? "预览版" : "稳定版";
        availableDateEl.textContent = next.candidate.publishedDate || "";
        changelogEl.textContent = next.candidate.changelog || "暂无更新说明。";
        downloadLink.href = next.candidate.downloadUrl;
        downloadLink.hidden = false;
        releasePageLink.href = next.candidate.releaseUrl;
        upgradeBtn.disabled = !next.canUpgrade || next.checking || next.updating;
        upgradeBtn.textContent = next.updating ? "升级中…" : "一键升级";
      } else {
        releaseCard.hidden = true;
        downloadLink.hidden = true;
        downloadLink.removeAttribute("href");
        upgradeBtn.disabled = true;
        upgradeBtn.textContent = "一键升级";
      }
    }
  });

  for (const input of channelInputs) {
    input.addEventListener("change", () => {
      if (input.checked) controller.setChannel(input.value);
    });
  }
  checkBtn.addEventListener("click", () => {
    void controller.checkForUpdates();
  });
  upgradeBtn.addEventListener("click", () => {
    void controller.startUpgrade();
  });
  win.addEventListener?.("beforeunload", () => controller.dispose(), { once: true });

  return controller;
}

if (typeof document !== "undefined" && typeof window !== "undefined") {
  initPortableUpdatePage(document, window, globalThis.chrome);
}
