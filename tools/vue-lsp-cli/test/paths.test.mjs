import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  CliError,
  resolveProjectRoot,
  resolveRepoFile,
  resolveTsconfig,
  toRelativeFromUriOrPath,
} from "../src/paths.js";

test("resolveRepoFile enforces root boundary and blocks traversal and escaping symlinks", () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "vue-lsp-cli-paths-"));
  const rootDir = path.join(base, "repo");
  const outsideDir = path.join(base, "outside");
  fs.mkdirSync(path.join(rootDir, "src"), { recursive: true });
  fs.mkdirSync(outsideDir, { recursive: true });

  const insideFile = path.join(rootDir, "src", "a.ts");
  const outsideFile = path.join(outsideDir, "secret.ts");
  fs.writeFileSync(insideFile, "export const a = 1;\n");
  fs.writeFileSync(outsideFile, "export const secret = 42;\n");
  fs.symlinkSync(outsideFile, path.join(rootDir, "src", "escape.ts"));

  try {
    const rootCtx = resolveProjectRoot(rootDir);
    const ok = resolveRepoFile(rootCtx, "src/a.ts");
    assert.equal(ok.rel, "src/a.ts");

    assert.throws(
      () => resolveRepoFile(rootCtx, "/etc/passwd"),
      (e) => e instanceof CliError && e.code === "INVALID_PATH"
    );
    assert.throws(
      () => resolveRepoFile(rootCtx, "../outside/secret.ts"),
      (e) => e instanceof CliError && e.code === "OUT_OF_BOUNDS"
    );
    assert.throws(
      () => resolveRepoFile(rootCtx, "src/escape.ts"),
      (e) => e instanceof CliError && e.code === "OUT_OF_BOUNDS"
    );
    assert.throws(
      () => resolveRepoFile(rootCtx, "src/missing.ts"),
      (e) => e instanceof CliError && e.code === "FILE_NOT_FOUND"
    );

    const insideRes = toRelativeFromUriOrPath(rootCtx, pathToFileURL(ok.abs).href);
    assert.deepEqual(insideRes, { external: false, rel: "src/a.ts" });

    const outsideRes = toRelativeFromUriOrPath(rootCtx, pathToFileURL(outsideFile).href);
    assert.deepEqual(outsideRes, { external: true, rel: null });
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("resolveTsconfig auto-detects tsconfig.json then tsconfig.ui.json", () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "vue-lsp-cli-tsconfig-"));
  try {
    const uiOnly = path.join(base, "ui-only");
    fs.mkdirSync(uiOnly, { recursive: true });
    fs.writeFileSync(path.join(uiOnly, "tsconfig.ui.json"), "{}");
    const uiCtx = resolveProjectRoot(uiOnly);
    const detectedUi = resolveTsconfig(uiCtx);
    assert.equal(detectedUi.rel, "tsconfig.ui.json");
    assert.equal(detectedUi.isStandardName, false);

    const std = path.join(base, "std");
    fs.mkdirSync(std, { recursive: true });
    fs.writeFileSync(path.join(std, "tsconfig.json"), "{}");
    fs.writeFileSync(path.join(std, "tsconfig.ui.json"), "{}");
    const stdCtx = resolveProjectRoot(std);
    const detectedStd = resolveTsconfig(stdCtx);
    assert.equal(detectedStd.rel, "tsconfig.json");
    assert.equal(detectedStd.isStandardName, true);

    const explicitUi = resolveTsconfig(stdCtx, "tsconfig.ui.json");
    assert.equal(explicitUi.rel, "tsconfig.ui.json");
    assert.equal(explicitUi.isStandardName, false);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});
