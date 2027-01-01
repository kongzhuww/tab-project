import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import {
  EXPECTED_EXTENSION_ID,
  HELPER_DOC_URL,
  NATIVE_HOST_NAME,
  RELEASES_API_URL,
  buildUpdateMessage,
  compareVersions,
  createUpdaterController,
  expectedAssetName,
  fetchReleases,
  findMatchingAsset,
  formatPlainChangelog,
  getManifestVersion,
  normalizeTheme,
  parseNativeUpdateResponse,
  parseVersion,
  requestNativeMessagingPermission,
  selectUpdateCandidate,
  sendNativeUpdate
} from "../../tools/zip-updater/portable-update.js";

const root = path.resolve(import.meta.dirname, "../..");
const updaterDir = path.join(root, "tools/zip-updater");
const identity = JSON.parse(fs.readFileSync(path.join(updaterDir, "identity.json"), "utf8"));

function makeRelease({
  tag_name,
  prerelease = false,
  draft = false,
  body = "",
  published_at = "2027-01-01T08:00:00Z",
  assets
}) {
  const defaultAssets = assets ?? [{
    name: `tab-project-${tag_name}-extension.zip`,
    browser_download_url: `https://github.com/kongzhuww/tab-project/releases/download/${tag_name}/tab-project-${tag_name}-extension.zip`
  }];
  return {
    tag_name,
    prerelease,
    draft,
    body,
    published_at,
    html_url: `https://github.com/kongzhuww/tab-project/releases/tag/${tag_name}`,
    assets: defaultAssets
  };
}

function makeChromeMock({
  manifest = { version: "1.0.40", version_name: "1.0.40-rc.1", key: identity.key },
  runtimeId = identity.id,
  permissionGranted = true,
  nativeResponse = { ok: true, version: "1.0.41" },
  nativeLastError = null,
  nativeMode = "callback"
} = {}) {
  const calls = {
    permissionRequests: [],
    nativeMessages: [],
    reloads: 0
  };
  const runtime = {
    id: runtimeId,
    lastError: null,
    getManifest: () => manifest,
    reload: () => {
      calls.reloads += 1;
    },
    sendNativeMessage: (host, message, callback) => {
      calls.nativeMessages.push({ host, message });
      if (nativeMode === "promise") {
        if (nativeLastError) return Promise.reject(new Error(nativeLastError));
        return Promise.resolve(nativeResponse);
      }
      queueMicrotask(() => {
        runtime.lastError = nativeLastError ? { message: nativeLastError } : null;
        callback(nativeLastError ? undefined : nativeResponse);
        runtime.lastError = null;
      });
      return undefined;
    }
  };
  const permissions = {
    request: (spec, callback) => {
      calls.permissionRequests.push(spec);
      if (callback) {
        queueMicrotask(() => callback(permissionGranted));
        return undefined;
      }
      return Promise.resolve(permissionGranted);
    }
  };
  return { chromeApi: { runtime, permissions }, calls };
}

test("HTML/CSS/JS follow MV3 standalone constraints and theme tokens", () => {
  const html = fs.readFileSync(path.join(updaterDir, "portable-update.html"), "utf8");
  const css = fs.readFileSync(path.join(updaterDir, "portable-update.css"), "utf8");
  const js = fs.readFileSync(path.join(updaterDir, "portable-update.js"), "utf8");

  assert.match(html, /<script type="module" src="portable-update\.js"><\/script>/);
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/i);
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i);
  assert.doesNotMatch(html, /\sstyle\s*=/i);
  assert.match(html, new RegExp(HELPER_DOC_URL.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.doesNotMatch(html, /<button[^>]*>.*?(终端|复制).*?<\/button>/i);
  assert.doesNotMatch(html, /便携版|portable\.zip|双包/);
  assert.match(html, /ZIP 版|官方 ZIP/);

  assert.match(css, /data-theme="light"/);
  assert.match(css, /data-theme="dark"/);
  assert.match(css, /data-theme="lonetrail"/);

  assert.doesNotMatch(js, /innerHTML|outerHTML|document\.write|eval\(|new Function/);
  assert.doesNotMatch(js, /便携版|双包/);
  assert.equal(EXPECTED_EXTENSION_ID, identity.id);
  assert.equal(NATIVE_HOST_NAME, "com.tabproject.zip_updater");
  assert.equal(HELPER_DOC_URL, "https://github.com/kongzhuww/tab-project/tree/main/tools/zip-updater");
});

test("version parsing, manifest fallback, and comparison handle stable and rc releases", () => {
  assert.deepEqual(parseVersion("v1.0.40", { requireV: true }), {
    major: 1, minor: 0, patch: 40, rc: null, version: "1.0.40", tag: "v1.0.40"
  });
  assert.deepEqual(parseVersion("v1.0.40-rc.10", { requireV: true }), {
    major: 1, minor: 0, patch: 40, rc: 10, version: "1.0.40-rc.10", tag: "v1.0.40-rc.10"
  });
  assert.equal(parseVersion("1.0.40", { requireV: true }), null);
  assert.equal(parseVersion("v1.0.40", { disallowV: true }), null);
  assert.equal(parseVersion("v1.0.40-rc.01", { requireV: true }), null);
  assert.equal(parseVersion("v1.0.40-beta.1", { requireV: true }), null);

  assert.equal(compareVersions("1.0.40-rc.1", "1.0.40-rc.2"), -1);
  assert.equal(compareVersions("1.0.40-rc.2", "1.0.40-rc.10"), -1);
  assert.equal(compareVersions("1.0.40-rc.10", "1.0.40"), -1);
  assert.equal(compareVersions("1.0.40", "1.0.41-rc.1"), -1);
  assert.equal(compareVersions("v1.2.3", "1.2.3"), 0);

  assert.equal(getManifestVersion({ version: "1.0.40", version_name: "1.0.40-rc.1" }).raw, "1.0.40-rc.1");
  assert.equal(getManifestVersion({ version: "1.0.40", version_name: "  " }).raw, "1.0.40");
  assert.equal(getManifestVersion({ version: "1.0.40" }).raw, "1.0.40");
  assert.equal(normalizeTheme("dark"), "dark");
  assert.equal(normalizeTheme("endfield"), "dark");
  assert.equal(normalizeTheme("lonetrail"), "lonetrail");
  assert.equal(normalizeTheme("unknown"), "light");
});

test("asset matching is exact and rejects legacy portable, dual-package, spoofed, or unsafe URLs", () => {
  assert.equal(expectedAssetName("v1.0.41-rc.2"), "tab-project-v1.0.41-rc.2-extension.zip");
  const valid = makeRelease({ tag_name: "v1.0.41" });
  assert.equal(findMatchingAsset(valid, "v1.0.41")?.name, "tab-project-v1.0.41-extension.zip");

  const onlyPortable = makeRelease({
    tag_name: "v1.0.41",
    assets: [{
      name: "tab-project-v1.0.41-portable.zip",
      browser_download_url: "https://github.com/kongzhuww/tab-project/releases/download/v1.0.41/tab-project-v1.0.41-portable.zip"
    }]
  });
  assert.equal(findMatchingAsset(onlyPortable, "v1.0.41"), null);

  const dualPackage = makeRelease({
    tag_name: "v1.0.41",
    assets: [
      {
        name: "tab-project-v1.0.41-extension.zip",
        browser_download_url: "https://github.com/kongzhuww/tab-project/releases/download/v1.0.41/tab-project-v1.0.41-extension.zip"
      },
      {
        name: "tab-project-v1.0.41-portable.zip",
        browser_download_url: "https://github.com/kongzhuww/tab-project/releases/download/v1.0.41/tab-project-v1.0.41-portable.zip"
      }
    ]
  });
  assert.equal(findMatchingAsset(dualPackage, "v1.0.41"), null);

  const fuzzy = makeRelease({
    tag_name: "v1.0.41",
    assets: [{
      name: "tab-project-v1.0.41-extension.zip.bak",
      browser_download_url: "https://github.com/kongzhuww/tab-project/releases/download/v1.0.41/tab-project-v1.0.41-extension.zip.bak"
    }]
  });
  assert.equal(findMatchingAsset(fuzzy, "v1.0.41"), null);

  const wrongHost = makeRelease({
    tag_name: "v1.0.41",
    assets: [{
      name: "tab-project-v1.0.41-extension.zip",
      browser_download_url: "https://evil.example/tab-project-v1.0.41-extension.zip"
    }]
  });
  assert.equal(findMatchingAsset(wrongHost, "v1.0.41"), null);

  const mismatchedAssetPath = makeRelease({
    tag_name: "v1.0.41",
    assets: [{
      name: "tab-project-v1.0.41-extension.zip",
      browser_download_url: "https://github.com/kongzhuww/tab-project/releases/download/v1.0.41/other.zip"
    }]
  });
  assert.equal(findMatchingAsset(mismatchedAssetPath, "v1.0.41"), null);
});

test("selectUpdateCandidate filters draft, legacy unkeyed releases, channel, missing asset, and prevents downgrade", () => {
  const releases = [
    makeRelease({ tag_name: "v2.0.0", draft: true }),
    makeRelease({ tag_name: "v1.0.42", assets: [{ name: "wrong.zip", browser_download_url: "https://github.com/kongzhuww/tab-project/releases/download/v1.0.42/wrong.zip" }] }),
    makeRelease({ tag_name: "v1.0.41-rc.2", prerelease: true, body: "## 预览\n- **修复** 若干问题" }),
    makeRelease({ tag_name: "v1.0.40", prerelease: false, body: "稳定版说明" })
  ];

  // Legacy unkeyed releases (<= v1.0.40-rc.1) must never be selected or treated as up-to-date.
  const legacyOnly = [
    makeRelease({ tag_name: "v1.0.40-rc.1", prerelease: true }),
    makeRelease({ tag_name: "v1.0.39", prerelease: false })
  ];
  assert.equal(
    selectUpdateCandidate(legacyOnly, { channel: "preview", currentVersion: { version: "1.0.39" } }).status,
    "none"
  );
  assert.equal(
    selectUpdateCandidate(legacyOnly, { channel: "stable", currentVersion: { version: "1.0.38" } }).status,
    "none"
  );

  // Legacy dual-package releases must never be selected via their unkeyed -extension.zip.
  const dualOnly = [
    makeRelease({
      tag_name: "v1.0.41",
      assets: [
        {
          name: "tab-project-v1.0.41-extension.zip",
          browser_download_url: "https://github.com/kongzhuww/tab-project/releases/download/v1.0.41/tab-project-v1.0.41-extension.zip"
        },
        {
          name: "tab-project-v1.0.41-portable.zip",
          browser_download_url: "https://github.com/kongzhuww/tab-project/releases/download/v1.0.41/tab-project-v1.0.41-portable.zip"
        }
      ]
    })
  ];
  assert.equal(
    selectUpdateCandidate(dualOnly, { channel: "stable", currentVersion: { version: "1.0.40" } }).status,
    "none"
  );

  const stableFromRc = selectUpdateCandidate(releases, {
    channel: "stable",
    currentVersion: { version: "1.0.40", version_name: "1.0.40-rc.1" }
  });
  assert.equal(stableFromRc.status, "available");
  assert.equal(stableFromRc.candidate.tag, "v1.0.40");

  const previewFromStable = selectUpdateCandidate(releases, {
    channel: "preview",
    currentVersion: { version: "1.0.40" }
  });
  assert.equal(previewFromStable.status, "available");
  assert.equal(previewFromStable.candidate.tag, "v1.0.41-rc.2");
  assert.equal(previewFromStable.candidate.changelog, "预览\n- 修复 若干问题");

  const upToDate = selectUpdateCandidate([makeRelease({ tag_name: "v1.0.40-rc.2", prerelease: true })], {
    channel: "preview",
    currentVersion: { version: "1.0.40" }
  });
  assert.equal(upToDate.status, "up-to-date");
  assert.equal(upToDate.candidate.tag, "v1.0.40-rc.2");

  const invalidCurrent = selectUpdateCandidate(releases, {
    channel: "stable",
    currentVersion: { version: "dev-build" }
  });
  assert.equal(invalidCurrent.status, "invalid-current");
});

test("formatPlainChangelog strips markdown and truncates cleanly", () => {
  const raw = "<!-- hidden -->\n# 标题\n\n- 查看 [文档](https://example.com) 并更新 `foo`\n\n\n" + "a".repeat(80);
  const formatted = formatPlainChangelog(raw, 40, 3);
  assert.equal(formatted.includes("hidden"), false);
  assert.equal(formatted.includes("https://example.com"), false);
  assert.match(formatted, /…$/);
  assert.ok(formatted.length <= 41);
});

test("buildUpdateMessage and parseNativeUpdateResponse enforce strict contract", () => {
  assert.deepEqual(buildUpdateMessage("v1.0.41-rc.1"), { action: "update", tag: "v1.0.41-rc.1" });
  assert.throws(() => buildUpdateMessage("1.0.41"));
  assert.throws(() => buildUpdateMessage("v1.0.41; rm -rf /"));

  assert.deepEqual(parseNativeUpdateResponse({ ok: true, version: "1.0.41" }), { ok: true, version: "1.0.41" });
  assert.deepEqual(parseNativeUpdateResponse({ ok: false, error: "解压失败" }), { ok: false, error: "解压失败" });
  assert.equal(parseNativeUpdateResponse({ ok: true }).ok, false);
  assert.equal(parseNativeUpdateResponse({ ok: true, version: "v1.0.41" }).ok, false);
  assert.equal(parseNativeUpdateResponse(null).ok, false);
});

test("fetchReleases handles timeout, HTTP rate limit, and invalid payload", async () => {
  let calledUrl = "";
  const okFetch = async (url) => {
    calledUrl = url;
    return { ok: true, status: 200, json: async () => [makeRelease({ tag_name: "v1.0.41" })] };
  };
  const data = await fetchReleases({ fetchImpl: okFetch, timeoutMs: 200 });
  assert.equal(calledUrl, RELEASES_API_URL);
  assert.equal(data.length, 1);

  await assert.rejects(
    () => fetchReleases({
      fetchImpl: async () => ({ ok: false, status: 403, json: async () => ({}) }),
      timeoutMs: 200
    }),
    /频率受限/
  );

  await assert.rejects(
    () => fetchReleases({
      fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ not: "array" }) }),
      timeoutMs: 200
    }),
    /格式异常/
  );

  await assert.rejects(
    () => fetchReleases({
      fetchImpl: (_url, init) => new Promise((_resolve, reject) => {
        init.signal.addEventListener("abort", () => reject(Object.assign(new Error("aborted"), { name: "AbortError" })));
      }),
      timeoutMs: 20
    }),
    /超时/
  );
});

test("controller does not fetch before click and handles race/channel switch", async () => {
  let fetchCount = 0;
  let resolveFirst;
  const fetchImpl = () => {
    fetchCount += 1;
    if (fetchCount === 1) {
      return new Promise((resolve) => {
        resolveFirst = resolve;
      });
    }
    return Promise.resolve({
      ok: true,
      status: 200,
      json: async () => [
        makeRelease({ tag_name: "v1.0.41-rc.1", prerelease: true }),
        makeRelease({ tag_name: "v1.0.40" })
      ]
    });
  };
  const { chromeApi } = makeChromeMock({ manifest: { version: "1.0.40", key: identity.key } });
  const controller = createUpdaterController({ chromeApi, fetchImpl, checkTimeoutMs: 500 });
  assert.equal(fetchCount, 0);

  const first = controller.checkForUpdates();
  assert.equal(fetchCount, 1);
  // 竞态：并发重复点击检查会被忽略。
  assert.equal(await controller.checkForUpdates(), null);
  assert.equal(fetchCount, 1);

  // 切换渠道会取消在途请求并丢弃过期响应。
  controller.setChannel("preview");
  resolveFirst({
    ok: true,
    status: 200,
    json: async () => [makeRelease({ tag_name: "v9.9.9" })]
  });
  await first;
  assert.equal(controller.getState().candidate, null);

  await controller.checkForUpdates();
  assert.equal(controller.getState().candidate?.tag, "v1.0.41-rc.1");

  // 使用内存缓存重新筛选，不额外联网。
  const beforeSwitch = fetchCount;
  controller.setChannel("stable");
  assert.equal(fetchCount, beforeSwitch);
  assert.equal(controller.getState().candidate, null);
  assert.match(controller.getState().message, /已是最新稳定版本/);
});

test("upgrade flow requests nativeMessaging on click, sends strict payload, prevents duplicate clicks, and reloads on success", async () => {
  const { chromeApi, calls } = makeChromeMock({
    manifest: { version: "1.0.40", version_name: "1.0.40-rc.1", key: identity.key },
    permissionGranted: true,
    nativeResponse: { ok: true, version: "1.0.40" }
  });
  const fetchImpl = async () => ({
    ok: true,
    status: 200,
    json: async () => [makeRelease({ tag_name: "v1.0.40" })]
  });
  const controller = createUpdaterController({ chromeApi, fetchImpl, updateTimeoutMs: 500 });
  await controller.checkForUpdates();
  assert.equal(calls.permissionRequests.length, 0);

  const p1 = controller.startUpgrade();
  const p2 = controller.startUpgrade();
  const [r1, r2] = await Promise.all([p1, p2]);

  assert.equal(r1.ok, true);
  assert.equal(r2.skipped, true);
  assert.deepEqual(calls.permissionRequests, [{ permissions: ["nativeMessaging"] }]);
  assert.equal(calls.nativeMessages.length, 1);
  assert.equal(calls.nativeMessages[0].host, "com.tabproject.zip_updater");
  assert.deepEqual(calls.nativeMessages[0].message, { action: "update", tag: "v1.0.40" });
  assert.deepEqual(Object.keys(calls.nativeMessages[0].message).sort(), ["action", "tag"]);
  assert.equal(calls.reloads, 1);
});

test("upgrade flow handles permission denial, native error, and timeout without reloading", async () => {
  const denied = makeChromeMock({
    manifest: { version: "1.0.40", key: identity.key },
    permissionGranted: false
  });
  const fetchImpl = async () => ({
    ok: true,
    status: 200,
    json: async () => [makeRelease({ tag_name: "v1.0.41" })]
  });
  const c1 = createUpdaterController({ chromeApi: denied.chromeApi, fetchImpl });
  await c1.checkForUpdates();
  const resDenied = await c1.startUpgrade();
  assert.equal(resDenied.ok, false);
  assert.equal(denied.calls.nativeMessages.length, 0);
  assert.equal(denied.calls.reloads, 0);
  assert.match(c1.getState().message, /nativeMessaging/);

  const hostErr = makeChromeMock({
    manifest: { version: "1.0.40", key: identity.key },
    permissionGranted: true,
    nativeLastError: "Specified native messaging host not found."
  });
  const c2 = createUpdaterController({ chromeApi: hostErr.chromeApi, fetchImpl });
  await c2.checkForUpdates();
  const resErr = await c2.startUpgrade();
  assert.equal(resErr.ok, false);
  assert.equal(hostErr.calls.reloads, 0);
  assert.match(c2.getState().message, /not found/);

  const timedOut = await sendNativeUpdate(
    { sendNativeMessage: () => undefined },
    "v1.0.41",
    { timeoutMs: 20 }
  );
  assert.equal(timedOut.ok, false);
  assert.match(timedOut.error, /超时/);

  const permUnavailable = await requestNativeMessagingPermission(null);
  assert.deepEqual(permUnavailable, { granted: false, unavailable: true });
});

test("sendNativeUpdate supports promise-based MV3 runtime API and ok:false response", async () => {
  const { chromeApi, calls } = makeChromeMock({
    nativeMode: "promise",
    nativeResponse: { ok: false, error: "checksum mismatch" }
  });
  const res = await sendNativeUpdate(chromeApi.runtime, "v1.0.41", { timeoutMs: 200 });
  assert.deepEqual(res, { ok: false, error: "checksum mismatch" });
  assert.equal(calls.reloads, 0);
});

test("legacy unkeyed or wrong-ID installations are blocked from auto-update", async () => {
  const fetchImpl = async () => ({
    ok: true,
    status: 200,
    json: async () => [makeRelease({ tag_name: "v1.0.41" })]
  });
  for (const mock of [
    makeChromeMock({ manifest: { version: "1.0.40" }, runtimeId: identity.id }),
    makeChromeMock({ manifest: { version: "1.0.40", key: identity.key }, runtimeId: "a".repeat(32) })
  ]) {
    const controller = createUpdaterController({ chromeApi: mock.chromeApi, fetchImpl });
    assert.equal(controller.getState().fixedIdentity, false);
    assert.equal(controller.getState().canUpgrade, false);
    assert.match(controller.getState().message, /禁止自动更新/);

    await controller.checkForUpdates();
    assert.equal(controller.getState().candidate?.tag, "v1.0.41");
    assert.equal(controller.getState().canUpgrade, false);
    assert.match(controller.getState().message, /禁止自动更新/);

    const result = await controller.startUpgrade();
    assert.equal(result.ok, false);
    assert.equal(result.skipped, true);
    assert.equal(mock.calls.permissionRequests.length, 0);
    assert.equal(mock.calls.nativeMessages.length, 0);
    assert.equal(mock.calls.reloads, 0);
  }
});
