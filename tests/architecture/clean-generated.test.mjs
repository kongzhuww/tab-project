import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readFile, access, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";

const script = path.resolve("scripts/clean-generated.mjs");

async function exists(file) {
  try { await access(file); return true; } catch { return false; }
}

test("clean-generated follows dynamic chunks and CSS assets, removes stale files, and retains the previous generation", async (t) => {
  const root = await mkdtemp(path.join(tmpdir(), "tab-clean-generated-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const gen = path.join(root, "generated");
  await mkdir(path.join(gen, "chunks"), { recursive: true });
  await mkdir(path.join(gen, "assets"), { recursive: true });

  await writeFile(path.join(gen, "entry-a.js"), 'import "./chunks/main-a.js";const x=["/generated/assets/current-abc12345.css"];');
  await writeFile(path.join(gen, "background.js"), 'const bg="/generated/chunks/bg-worker-11112222.js";');
  await writeFile(path.join(gen, "chunks/main-a.js"), 'import "./child-b.js";const y=["/generated/assets/nested-aaa11111.css"];');
  await writeFile(path.join(gen, "chunks/child-b.js"), "export const b=1;");
  await writeFile(path.join(gen, "chunks/bg-worker-11112222.js"), "export const bg=1;");
  await writeFile(path.join(gen, "assets/current-abc12345.css"), 'body{background:url("/generated/assets/font-def67890.woff2")}');
  await writeFile(path.join(gen, "assets/nested-aaa11111.css"), ".nested{}");
  await writeFile(path.join(gen, "assets/font-def67890.woff2"), "font");
  await writeFile(path.join(gen, "chunks/prev-22222222.js"), "export const prev=1;");
  await writeFile(path.join(gen, "assets/prev-11111111.css"), ".prev{}");
  await writeFile(path.join(gen, "chunks/stale-44444444.js"), "export const stale=1;");
  await writeFile(path.join(gen, "assets/stale-33333333.css"), ".stale{}");
  await writeFile(
    path.join(gen, "build-info.json"),
    JSON.stringify({ previousReachable: ["chunks/prev-22222222.js", "assets/prev-11111111.css"] }) + "\n",
  );

  execFileSync(process.execPath, [script, "--root", gen], { stdio: "pipe" });

  assert.equal(await exists(path.join(gen, "chunks/stale-44444444.js")), false);
  assert.equal(await exists(path.join(gen, "assets/stale-33333333.css")), false);
  assert.equal(await exists(path.join(gen, "chunks/main-a.js")), true);
  assert.equal(await exists(path.join(gen, "chunks/child-b.js")), true);
  assert.equal(await exists(path.join(gen, "chunks/bg-worker-11112222.js")), true);
  assert.equal(await exists(path.join(gen, "assets/current-abc12345.css")), true);
  assert.equal(await exists(path.join(gen, "assets/nested-aaa11111.css")), true);
  assert.equal(await exists(path.join(gen, "assets/font-def67890.woff2")), true);
  assert.equal(await exists(path.join(gen, "chunks/prev-22222222.js")), true);
  assert.equal(await exists(path.join(gen, "assets/prev-11111111.css")), true);
  assert.equal(await exists(path.join(gen, "entry-a.js")), true);
  assert.equal(await exists(path.join(gen, "background.js")), true);

  let info = JSON.parse(await readFile(path.join(gen, "build-info.json"), "utf8"));
  assert.ok(info.reachableFiles.includes("chunks/main-a.js"));
  assert.ok(info.reachableFiles.includes("assets/nested-aaa11111.css"));
  assert.ok(info.reachableFiles.includes("assets/font-def67890.woff2"));
  assert.equal(info.previousReachable.length, 0);

  // Simulate the next build: the Vite plugin copies reachableFiles into previousReachable.
  await writeFile(
    path.join(gen, "build-info.json"),
    JSON.stringify({ previousReachable: info.reachableFiles }) + "\n",
  );
  await writeFile(path.join(gen, "assets/stale-55555555.css"), ".stale2{}");
  execFileSync(process.execPath, [script, "--root", gen], { stdio: "pipe" });

  assert.equal(await exists(path.join(gen, "assets/stale-55555555.css")), false);
  assert.equal(await exists(path.join(gen, "chunks/prev-22222222.js")), false);
  assert.equal(await exists(path.join(gen, "assets/prev-11111111.css")), false);
  assert.equal(await exists(path.join(gen, "assets/current-abc12345.css")), true);
  info = JSON.parse(await readFile(path.join(gen, "build-info.json"), "utf8"));
  assert.ok(info.reachableFiles.includes("assets/current-abc12345.css"));
});

test("clean-generated resolves relative chunk asset URLs with query/hash and keeps boundary/external paths untouched", async (t) => {
  const root = await mkdtemp(path.join(tmpdir(), "tab-clean-relative-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const gen = path.join(root, "generated");
  await mkdir(path.join(gen, "chunks"), { recursive: true });
  await mkdir(path.join(gen, "assets"), { recursive: true });
  await writeFile(path.join(root, "outside.svg"), "outside");
  await writeFile(path.join(gen, "entry.js"), 'import("./chunks/lazy.js");');
  await writeFile(
    path.join(gen, "chunks/lazy.js"),
    [
      'export const a = new URL("../assets/live-12345678.svg?v=1#icon", import.meta.url);',
      'export const b = new URL("/generated/assets/absolute-87654321.svg?cache=1#mark", import.meta.url);',
      'export const c = new URL("../../outside.svg", import.meta.url);',
      'export const d = new URL("https://example.com/assets/ext.svg", import.meta.url);',
      'export const e = "data:image/svg+xml,%3Csvg/%3E";',
      'export const f = "blob:https://example.com/1234";',
    ].join("\n"),
  );
  await writeFile(path.join(gen, "assets/live-12345678.svg"), "<svg/>");
  await writeFile(path.join(gen, "assets/absolute-87654321.svg"), "<svg/>");
  await writeFile(path.join(gen, "assets/stale-abcdef12.svg"), "<svg/>");
  await writeFile(path.join(gen, "build-info.json"), JSON.stringify({}) + "\n");

  execFileSync(process.execPath, [script, "--root", gen], { stdio: "pipe" });

  assert.equal(await exists(path.join(gen, "chunks/lazy.js")), true);
  assert.equal(await exists(path.join(gen, "assets/live-12345678.svg")), true);
  assert.equal(await exists(path.join(gen, "assets/absolute-87654321.svg")), true);
  assert.equal(await exists(path.join(gen, "assets/stale-abcdef12.svg")), false);
  assert.equal(await exists(path.join(root, "outside.svg")), true);
  const info = JSON.parse(await readFile(path.join(gen, "build-info.json"), "utf8"));
  assert.ok(info.reachableFiles.includes("assets/live-12345678.svg"));
  assert.ok(info.reachableFiles.includes("assets/absolute-87654321.svg"));
});

test("clean-generated aborts on missing CSS url() resources without deleting files or changing build-info", async (t) => {
  const root = await mkdtemp(path.join(tmpdir(), "tab-clean-css-missing-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const gen = path.join(root, "generated");
  await mkdir(path.join(gen, "chunks"), { recursive: true });
  await mkdir(path.join(gen, "assets"), { recursive: true });
  await writeFile(path.join(gen, "entry.js"), 'const css="/generated/assets/live-abc12345.css";');
  await writeFile(
    path.join(gen, "assets/live-abc12345.css"),
    '.a{background:url("../assets/missing-deadbeef.svg?v=1#frag")}.b{background:url("/generated/assets/missing-cafebabe.png")}',
  );
  await writeFile(path.join(gen, "assets/stale-33333333.css"), ".stale{}");
  await writeFile(path.join(gen, "chunks/stale-55555555.js"), "export const stale=1;");
  const originalInfo = JSON.stringify({ id: "keep-me", previousReachable: ["assets/older-11111111.css"] }) + "\n";
  await writeFile(path.join(gen, "build-info.json"), originalInfo);

  const result = spawnSync(process.execPath, [script, "--root", gen], { encoding: "utf8" });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Missing references/);
  assert.match(result.stderr, /assets\/missing-deadbeef\.svg/);
  assert.match(result.stderr, /assets\/missing-cafebabe\.png/);
  assert.equal(await exists(path.join(gen, "assets/live-abc12345.css")), true);
  assert.equal(await exists(path.join(gen, "assets/stale-33333333.css")), true);
  assert.equal(await exists(path.join(gen, "chunks/stale-55555555.js")), true);
  assert.equal(await readFile(path.join(gen, "build-info.json"), "utf8"), originalInfo);
});

test("clean-generated aborts without deleting when any generated reference is missing", async (t) => {
  const root = await mkdtemp(path.join(tmpdir(), "tab-clean-missing-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const gen = path.join(root, "generated");
  await mkdir(path.join(gen, "chunks"), { recursive: true });
  await mkdir(path.join(gen, "assets"), { recursive: true });
  await writeFile(path.join(gen, "entry.js"), 'const css="/generated/assets/missing-abc12345.css";');
  await writeFile(path.join(gen, "assets/stale-33333333.css"), ".stale{}");

  const result = spawnSync(process.execPath, [script, "--root", gen], { encoding: "utf8" });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Missing references/);
  assert.equal(await exists(path.join(gen, "assets/stale-33333333.css")), true);
});
