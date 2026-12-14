import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildChildEnv } from "../src/hybrid-session.js";

const CLI_BIN = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../bin/vue-lsp-cli.js"
);
const VUE_NM = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../node_modules"
);

function createFixture({ useUiConfigOnly = false } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "vue-lsp-cli-e2e-"));
  fs.mkdirSync(path.join(root, "src/composables"), { recursive: true });
  fs.mkdirSync(path.join(root, "src/components"), { recursive: true });
  fs.mkdirSync(path.join(root, "src/sdk"), { recursive: true });
  fs.mkdirSync(path.join(root, "src/views"), { recursive: true });
  fs.mkdirSync(path.join(root, "src/legacy"), { recursive: true });

  const cfgName = useUiConfigOnly ? "tsconfig.ui.json" : "tsconfig.json";
  fs.writeFileSync(
    path.join(root, cfgName),
    JSON.stringify({
      compilerOptions: {
        target: "ES2022",
        module: "ESNext",
        moduleResolution: "Bundler",
        strict: true,
        baseUrl: ".",
        paths: { "@/*": ["src/*"] },
      },
      include: ["src/**/*.ts", "src/**/*.vue"],
    })
  );

  // Symlink tools/vue-lsp-cli/node_modules (containing real vue@3.5.47) so tests are self-contained.
  fs.symlinkSync(VUE_NM, path.join(root, "node_modules"));

  fs.writeFileSync(
    path.join(root, "src/composables/useGreeter.ts"),
    [
      "export interface Greeter {",
      "  greet(name: string): string;",
      "}",
      "export class SimpleGreeter implements Greeter {",
      "  greet(name: string): string {",
      "    return `hi ${name}`;",
      "  }",
      "}",
      "export function formatLabel(v: number): string {",
      "  return `#${v}`;",
      "}",
    ].join("\n")
  );

  fs.writeFileSync(
    path.join(root, "src/components/ItemPill.vue"),
    [
      '<script setup lang="ts">',
      "import { formatLabel } from '@/composables/useGreeter';",
      "const props = defineProps<{ count: number }>();",
      "const text = formatLabel(props.count);",
      "</script>",
      "<template>",
      "  <span>{{ text }} / {{ formatLabel(count) }}</span>",
      "</template>",
    ].join("\n")
  );

  fs.writeFileSync(
    path.join(root, "src/sdk/index.ts"),
    "export { default as ItemPill } from '../components/ItemPill.vue';\n"
  );

  fs.writeFileSync(
    path.join(root, "src/views/MainView.vue"),
    [
      '<script setup lang="ts">',
      "import { ItemPill } from '@/sdk';",
      "import { formatLabel as fmt } from '../composables/useGreeter';",
      "const top = fmt(5);",
      "</script>",
      "<template>",
      "  <div>{{ top }} {{ fmt(9) }}<ItemPill :count=\"3\" /></div>",
      "</template>",
    ].join("\n")
  );

  // Same-name shadow symbol that must not pollute references
  fs.writeFileSync(
    path.join(root, "src/legacy/shadow.ts"),
    [
      "export function formatLabel(s: string): string { return s; }",
      "export const shadowed = formatLabel('nope');",
      "export const broken: number = 'type-mismatch';",
    ].join("\n")
  );

  return root;
}

function runCli(args) {
  return new Promise((resolve) => {
    const proc = spawn(process.execPath, [CLI_BIN, ...args], {
      stdio: ["ignore", "pipe", "pipe"],
      env: { PATH: process.env.PATH || "", LANG: "en_US.UTF-8" },
    });
    let stdout = "";
    let stderr = "";
    proc.stdout.on("data", (d) => (stdout += d.toString("utf8")));
    proc.stderr.on("data", (d) => (stderr += d.toString("utf8")));
    proc.on("close", (code) => {
      resolve({ code, stdout: stdout.trim(), stderr: stderr.trim() });
    });
  });
}

test("single-shot CLI handles all 6 commands, limits, and boundary rejection on tsconfig.json fixture", async () => {
  const root = createFixture({ useUiConfigOnly: false });
  try {
    // 1. references with alias + template + shadow exclusion
    const refsRes = await runCli([
      "references",
      "--root",
      root,
      "--file",
      "src/composables/useGreeter.ts",
      "--line",
      "9",
      "--col",
      "17",
    ]);
    assert.equal(refsRes.code, 0, refsRes.stdout);
    const refsJson = JSON.parse(refsRes.stdout);
    assert.equal(refsJson.ok, true);
    const refFiles = new Set(refsJson.data.items.map((i) => i.file));
    assert.ok(refFiles.has("src/components/ItemPill.vue"));
    assert.ok(refFiles.has("src/views/MainView.vue"));
    assert.equal(refFiles.has("src/legacy/shadow.ts"), false);

    // 2. limit truncation
    const limRes = await runCli([
      "references",
      "--root",
      root,
      "--file",
      "src/composables/useGreeter.ts",
      "--line",
      "9",
      "--col",
      "17",
      "--limit",
      "2",
    ]);
    const limJson = JSON.parse(limRes.stdout);
    assert.equal(limJson.ok, true);
    assert.equal(limJson.data.truncated, true);
    assert.equal(limJson.data.items.length, 2);

    // 3. out-of-bounds rejection
    const oobRes = await runCli([
      "outline",
      "--root",
      root,
      "--file",
      "../outside.ts",
    ]);
    assert.equal(oobRes.code, 1);
    const oobJson = JSON.parse(oobRes.stdout);
    assert.equal(oobJson.ok, false);
    assert.equal(oobJson.error.code, "OUT_OF_BOUNDS");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("persistent serve JSONL mode supports tsconfig.ui.json-only projects and all 6 commands", async () => {
  const root = createFixture({ useUiConfigOnly: true });
  let proc = null;
  try {
    proc = spawn(
      process.execPath,
      [CLI_BIN, "serve", "--root", root, "--tsconfig", "tsconfig.ui.json"],
      {
        stdio: ["pipe", "pipe", "pipe"],
        env: { PATH: process.env.PATH || "", LANG: "en_US.UTF-8" },
      }
    );

    const lines = [];
    let buf = "";
    const waiters = [];
    proc.stdout.on("data", (chunk) => {
      buf += chunk.toString("utf8");
      while (buf.includes("\n")) {
        const idx = buf.indexOf("\n");
        const line = buf.slice(0, idx).trim();
        buf = buf.slice(idx + 1);
        if (!line) continue;
        const parsed = JSON.parse(line);
        lines.push(parsed);
        if (waiters.length > 0) waiters.shift()(parsed);
      }
    });

    const rpc = (obj) =>
      new Promise((resolve) => {
        waiters.push(resolve);
        proc.stdin.write(JSON.stringify(obj) + "\n");
      });

    const ping = await rpc({ id: 1, cmd: "ping" });
    assert.equal(ping.ok, true);
    assert.equal(ping.data.ready, true);

    // definition from aliased call fmt(5) -> useGreeter.ts:9
    const def = await rpc({
      id: 2,
      cmd: "definition",
      file: "src/views/MainView.vue",
      line: 4,
      col: 13,
    });
    assert.equal(def.ok, true);
    assert.equal(def.data.items[0].file, "src/composables/useGreeter.ts");
    assert.equal(def.data.items[0].line, 9);

    // references on .vue with followBarrel
    const vueRefs = await rpc({
      id: 3,
      cmd: "references",
      file: "src/components/ItemPill.vue",
      followBarrel: true,
    });
    assert.equal(vueRefs.ok, true);
    const vueFiles = new Set(vueRefs.data.items.map((x) => x.file));
    assert.ok(vueFiles.has("src/sdk/index.ts"), JSON.stringify(vueRefs));
    assert.ok(vueFiles.has("src/views/MainView.vue"), JSON.stringify(vueRefs));

    // implementations on Greeter interface -> SimpleGreeter
    const impl = await rpc({
      id: 4,
      cmd: "implementations",
      file: "src/composables/useGreeter.ts",
      line: 1,
      col: 18,
    });
    assert.equal(impl.ok, true);
    assert.ok(impl.data.items.some((x) => x.file === "src/composables/useGreeter.ts" && x.line === 4));

    // outline on .vue
    const outline = await rpc({
      id: 5,
      cmd: "outline",
      file: "src/components/ItemPill.vue",
    });
    assert.equal(outline.ok, true);
    assert.ok(outline.data.total >= 1);

    // symbol extraction with maxBytes
    const sym = await rpc({
      id: 6,
      cmd: "symbol",
      file: "src/composables/useGreeter.ts",
      name: "formatLabel",
      maxBytes: 2048,
    });
    assert.equal(sym.ok, true);
    assert.equal(sym.data.name, "formatLabel");
    assert.match(sym.data.body, /export function formatLabel/);
    assert.equal(sym.data.truncated, false);

    // diagnostics on file with type error
    const diag = await rpc({
      id: 7,
      cmd: "diagnostics",
      file: "src/legacy/shadow.ts",
    });
    assert.equal(diag.ok, true);
    assert.ok(diag.data.total >= 1);
    assert.equal(diag.data.items[0].file, "src/legacy/shadow.ts");

    const shut = await rpc({ id: 8, cmd: "shutdown" });
    assert.equal(shut.ok, true);
    assert.equal(shut.data.closed, true);
    await new Promise((r) => proc.on("close", r));
  } finally {
    if (proc && !proc.killed) proc.kill("SIGKILL");
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("single-shot CLI returns TIMEOUT cleanly with exit code 1 and no EPIPE stderr", async () => {
  const root = createFixture({ useUiConfigOnly: true });
  try {
    const res = await runCli([
      "references",
      "--root",
      root,
      "--tsconfig",
      "tsconfig.ui.json",
      "--file",
      "src/composables/useGreeter.ts",
      "--line",
      "9",
      "--col",
      "17",
      "--timeout-ms",
      "60",
    ]);
    assert.equal(res.code, 1);
    assert.equal(res.stderr, "");
    const parsed = JSON.parse(res.stdout);
    assert.equal(parsed.ok, false);
    assert.equal(parsed.error.code, "TIMEOUT");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("serve mode auto-refreshes index across disk edits and new files", async () => {
  const root = createFixture({ useUiConfigOnly: true });
  let proc = null;
  try {
    proc = spawn(
      process.execPath,
      [CLI_BIN, "serve", "--root", root, "--tsconfig", "tsconfig.ui.json"],
      {
        stdio: ["pipe", "pipe", "pipe"],
        env: { PATH: process.env.PATH || "", LANG: "en_US.UTF-8" },
      }
    );
    let buf = "";
    const waiters = [];
    proc.stdout.on("data", (chunk) => {
      buf += chunk.toString("utf8");
      while (buf.includes("\n")) {
        const idx = buf.indexOf("\n");
        const line = buf.slice(0, idx).trim();
        buf = buf.slice(idx + 1);
        if (!line) continue;
        const parsed = JSON.parse(line);
        if (waiters.length > 0) waiters.shift()(parsed);
      }
    });
    const rpc = (obj) =>
      new Promise((resolve) => {
        waiters.push(resolve);
        proc.stdin.write(JSON.stringify(obj) + "\n");
      });

    await rpc({ id: 1, cmd: "ping" });
    const before = await rpc({
      id: 2,
      cmd: "references",
      file: "src/composables/useGreeter.ts",
      line: 9,
      col: 17,
    });
    assert.equal(before.ok, true);
    const beforeCount = before.data.total;

    // Add a new file and edit MainView.vue; serve mode must refresh and not return stale results.
    fs.writeFileSync(
      path.join(root, "src/views/ExtraView.ts"),
      "import { formatLabel } from '@/composables/useGreeter';\nexport const extra = formatLabel(42);\n"
    );
    const existingTarget = path.join(root, "src/views/MainView.vue");
    fs.writeFileSync(
      existingTarget,
      fs.readFileSync(existingTarget, "utf8").replace("const top = fmt(5);", "const top = fmt(5);\nconst top2 = fmt(6);")
    );

    const after = await rpc({
      id: 3,
      cmd: "references",
      file: "src/composables/useGreeter.ts",
      line: 9,
      col: 17,
    });
    assert.equal(after.ok, true);
    assert.ok(after.data.total > beforeCount, `expected refreshed total > ${beforeCount}, got ${after.data.total}`);
    assert.ok(after.data.items.some((i) => i.file === "src/views/ExtraView.ts"));

    await rpc({ id: 4, cmd: "shutdown" });
    await new Promise((r) => proc.on("close", r));
  } finally {
    if (proc && !proc.killed) proc.kill("SIGKILL");
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("buildChildEnv strictly allowlists env and forwards only non-empty absolute TMPDIR", () => {
  const realRoot = "/tmp/example-root";
  const withAbsTmp = buildChildEnv(realRoot, {
    PATH: "/usr/bin",
    LANG: "C.UTF-8",
    TMPDIR: " /var/tmp/sandbox-tmp ",
    SECRET_TOKEN: "should-not-leak",
    HOME: "/home/personal",
  });
  assert.deepEqual(withAbsTmp, {
    PATH: "/usr/bin",
    LANG: "C.UTF-8",
    HOME: realRoot,
    TMPDIR: "/var/tmp/sandbox-tmp",
  });
  assert.equal(Object.hasOwn(withAbsTmp, "SECRET_TOKEN"), false);

  for (const badTmp of [undefined, "", "   ", "relative/tmp", "./tmp"]) {
    const env = buildChildEnv(realRoot, {
      PATH: "/usr/bin",
      LANG: "en_US.UTF-8",
      TMPDIR: badTmp,
      SECRET_TOKEN: "should-not-leak",
    });
    assert.equal(Object.hasOwn(env, "TMPDIR"), false);
    assert.equal(Object.hasOwn(env, "SECRET_TOKEN"), false);
    assert.deepEqual(env, { PATH: "/usr/bin", LANG: "en_US.UTF-8", HOME: realRoot });
  }
});

test("cli works on read-only root when isolated writable TMPDIR is provided", async () => {
  const root = createFixture({ useUiConfigOnly: false });
  const customTmp = fs.mkdtempSync(path.join(os.tmpdir(), "vue-lsp-cli-ro-tmp-"));
  const changedModes = [];
  const chmodTreeReadOnly = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isSymbolicLink() || entry.name === "node_modules") continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        chmodTreeReadOnly(full);
        fs.chmodSync(full, 0o555);
        changedModes.push([full, 0o755]);
      } else {
        fs.chmodSync(full, 0o444);
        changedModes.push([full, 0o644]);
      }
    }
  };

  try {
    chmodTreeReadOnly(root);
    fs.chmodSync(root, 0o555);
    changedModes.push([root, 0o755]);

    const res = await new Promise((resolve) => {
      const proc = spawn(
        process.execPath,
        [
          CLI_BIN,
          "references",
          "--root",
          root,
          "--file",
          "src/composables/useGreeter.ts",
          "--line",
          "9",
          "--col",
          "17",
        ],
        {
          stdio: ["ignore", "pipe", "pipe"],
          env: {
            PATH: process.env.PATH || "",
            LANG: "en_US.UTF-8",
            TMPDIR: customTmp,
            SECRET_TOKEN: "must-not-leak",
          },
        }
      );
      let stdout = "";
      let stderr = "";
      proc.stdout.on("data", (d) => (stdout += d.toString("utf8")));
      proc.stderr.on("data", (d) => (stderr += d.toString("utf8")));
      proc.on("close", (code) => resolve({ code, stdout: stdout.trim(), stderr: stderr.trim() }));
    });

    assert.equal(res.code, 0, res.stderr || res.stdout);
    const parsed = JSON.parse(res.stdout);
    assert.equal(parsed.ok, true);
    assert.ok(parsed.data.total >= 6);

    const tmpEntries = fs.readdirSync(customTmp);
    assert.ok(
      tmpEntries.some((name) => name.startsWith("typescript-language-server")),
      `Expected ts-ls temp dir inside custom TMPDIR, got: ${JSON.stringify(tmpEntries)}`
    );
  } finally {
    for (let i = changedModes.length - 1; i >= 0; i--) {
      const [p, mode] = changedModes[i];
      try {
        fs.chmodSync(p, mode);
      } catch {
        // Ignore cleanup errors.
      }
    }
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(customTmp, { recursive: true, force: true });
  }
});
