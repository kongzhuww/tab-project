import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import esbuild from "esbuild";

const root = path.resolve(import.meta.dirname, "../..");

async function loadHttpTimeoutModule() {
  const result = await esbuild.build({
    entryPoints: [path.join(root, "src/core/http-timeout.ts")],
    bundle: true,
    format: "esm",
    platform: "neutral",
    write: false
  });
  const code = result.outputFiles[0].text;
  return import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
}

async function loadViewportGridModule() {
  const result = await esbuild.build({
    entryPoints: [path.join(root, "src/sdk/ui/useViewportGridPageSize.ts")],
    bundle: true,
    format: "esm",
    platform: "neutral",
    write: false,
    external: ["vue"]
  });
  const stubVue = "export function ref(v){ return { value: v }; } export function onMounted(){} export function onBeforeUnmount(){}";
  const code = result.outputFiles[0].text.replace(
    /import\s*\{[^}]*\}\s*from\s*["']vue["'];?/,
    stubVue
  );
  return import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
}

test("deadlineSignal triggers timeout and marks timedOut()", async () => {
  const { deadlineSignal } = await loadHttpTimeoutModule();
  const handle = deadlineSignal(15, { timeoutMessage: "too slow" });
  assert.equal(handle.signal.aborted, false);
  assert.equal(handle.timedOut(), false);
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(handle.signal.aborted, true);
  assert.equal(handle.timedOut(), true);
  assert.equal(handle.wasExternallyAborted(), false);
  handle.dispose();
});

test("deadlineSignal propagates parent abort without marking timedOut()", async () => {
  const { deadlineSignal } = await loadHttpTimeoutModule();
  const parent = new AbortController();
  const handle = deadlineSignal(5000, { parent: parent.signal });
  parent.abort("user-stop");
  assert.equal(handle.signal.aborted, true);
  assert.equal(handle.signal.reason, "user-stop");
  assert.equal(handle.timedOut(), false);
  assert.equal(handle.wasExternallyAborted(), true);
  handle.dispose();
});

test("deadlineSignal clearTimer prevents timeout abort", async () => {
  const { deadlineSignal } = await loadHttpTimeoutModule();
  const handle = deadlineSignal(15);
  handle.clearTimer();
  await new Promise((r) => setTimeout(r, 35));
  assert.equal(handle.signal.aborted, false);
  assert.equal(handle.timedOut(), false);
  handle.dispose();
});

test("fetchWithTimeout forwards signal and disposes timer on settle", async () => {
  const { fetchWithTimeout, withDeadlineSignal } = await loadHttpTimeoutModule();
  const prevFetch = globalThis.fetch;
  let receivedSignal = null;
  globalThis.fetch = async (_input, init) => {
    receivedSignal = init?.signal ?? null;
    return { ok: true, status: 200 };
  };
  try {
    const res = await fetchWithTimeout("https://example.test/ping", { timeoutMs: 200 });
    assert.equal(res.status, 200);
    assert.ok(receivedSignal);
    assert.equal(receivedSignal.aborted, false);
  } finally {
    globalThis.fetch = prevFetch;
  }

  let capturedSignal = null;
  const val = await withDeadlineSignal(100, async (signal) => {
    capturedSignal = signal;
    return "done";
  });
  assert.equal(val, "done");
  assert.ok(capturedSignal);
  assert.equal(capturedSignal.aborted, false);
});

test("computeViewportGridLayout computes shared column and pageSize defaults cleanly", async () => {
  const { computeViewportGridLayout } = await loadViewportGridModule();
  const githubLayout = computeViewportGridLayout(1280, 560, {
    minCardWidth: 268,
    cardHeight: 138,
    gapX: 12,
    gapY: 12,
    minCols: 1,
    maxCols: 6,
    minRows: 2,
    maxRows: 6,
    defaultCols: 4,
    defaultRows: 3
  });
  assert.equal(githubLayout.columns, 4);
  assert.equal(githubLayout.rows, 3);
  assert.equal(githubLayout.pageSize, 12);

  const zeroHeightFallback = computeViewportGridLayout(1280, 0, {
    minCardWidth: 168,
    gapX: 14,
    minCols: 4,
    maxCols: 7,
    defaultRows: 3,
    minRows: 3,
    maxRows: 3
  });
  assert.equal(zeroHeightFallback.columns, 7);
  assert.equal(zeroHeightFallback.rows, 3);
  assert.equal(zeroHeightFallback.pageSize, 21);
});
