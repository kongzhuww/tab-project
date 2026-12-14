import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  assertPrivateSocketForClient,
  cleanupSocketArtifacts,
  ensurePrivateSocketDir,
  resolveSocketPath,
} from "../src/socket-paths.js";
import { queryDaemonSocket } from "../src/daemon.js";

const CLI_BIN = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../bin/vue-lsp-cli.js"
);
const VUE_NM = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../node_modules"
);

function createDaemonFixture({ useUiConfigOnly = false } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "vls-dmn-"));
  fs.mkdirSync(path.join(root, "src/composables"), { recursive: true });
  fs.mkdirSync(path.join(root, "src/components"), { recursive: true });
  fs.mkdirSync(path.join(root, "src/sdk"), { recursive: true });
  fs.mkdirSync(path.join(root, "src/views"), { recursive: true });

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

  fs.symlinkSync(VUE_NM, path.join(root, "node_modules"));

  fs.writeFileSync(
    path.join(root, "src/composables/useGreeter.ts"),
    [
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
      "  <span>{{ text }}</span>",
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
      '  <div>{{ top }}<ItemPill :count="3" /></div>',
      "</template>",
    ].join("\n")
  );

  return root;
}

function runCli(args, extraEnv = {}) {
  return new Promise((resolve) => {
    const proc = spawn(process.execPath, [CLI_BIN, ...args], {
      stdio: ["ignore", "pipe", "pipe"],
      env: {
        PATH: process.env.PATH || "",
        LANG: "en_US.UTF-8",
        ...extraEnv,
      },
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

test("socket-paths enforces private 0700 dirs, rejects non-Unix schemes, symlinks, and bad permissions", () => {
  const baseTmp = fs.mkdtempSync(path.join(os.tmpdir(), "vls-sock-sec-"));
  try {
    // Reject TCP/URL/host:port endpoints and oversized paths
    for (const bad of [
      "tcp://127.0.0.1:9000",
      "http://localhost:8080",
      "127.0.0.1:7777",
      path.join(baseTmp, "a".repeat(110), "d.sock"),
    ]) {
      assert.throws(
        () => resolveSocketPath({ rootCtx: { realRoot: baseTmp }, socketArg: bad }),
        (err) => err?.code === "INVALID_SOCKET_PATH"
      );
    }

    // Deterministic socket path stays inside runtime dir under TMPDIR and <= 100 bytes
    const resolved = resolveSocketPath({
      rootCtx: { realRoot: "/tmp/example-project" },
      tsconfig: { rel: "tsconfig.ui.json" },
      sourceEnv: { TMPDIR: baseTmp },
    });
    assert.ok(resolved.startsWith(fs.realpathSync(baseTmp)) || resolved.startsWith(baseTmp));
    assert.ok(Buffer.byteLength(resolved, "utf8") <= 100);

    // 0700 creation & cleanup
    const privDir = path.join(baseTmp, "priv");
    ensurePrivateSocketDir(privDir);
    assert.equal(fs.statSync(privDir).mode & 0o777, 0o700);
    cleanupSocketArtifacts(path.join(privDir, "s.sock"), { removeDir: true });
    assert.equal(fs.existsSync(privDir), false);

    // Client rejects permissive directory (0755); server rejects symlinked directory
    const wideDir = path.join(baseTmp, "wide");
    fs.mkdirSync(wideDir, { mode: 0o755 });
    fs.chmodSync(wideDir, 0o755);
    assert.throws(
      () => assertPrivateSocketForClient(path.join(wideDir, "s.sock")),
      (err) => err?.code === "INSECURE_SOCKET_DIR"
    );

    const linkDir = path.join(baseTmp, "link-dir");
    fs.symlinkSync(baseTmp, linkDir);
    assert.throws(
      () => ensurePrivateSocketDir(linkDir),
      (err) => err?.code === "INSECURE_SOCKET_DIR"
    );
  } finally {
    fs.rmSync(baseTmp, { recursive: true, force: true });
  }
});

test("daemon cross-process lifecycle, concurrent CLI queries, security guards, and clean stop", async () => {
  const root = createDaemonFixture({ useUiConfigOnly: false });
  const otherRoot = fs.mkdtempSync(path.join(os.tmpdir(), "vls-other-"));
  const sockTmp = fs.mkdtempSync(path.join("/tmp", "vls-run-"));
  const sockDir = path.join(sockTmp, "r");
  const sockPath = path.join(sockDir, "d.sock");

  try {
    // Query before start returns DAEMON_NOT_RUNNING
    const coldStatus = await runCli(["status", "--socket", sockPath], { TMPDIR: sockTmp });
    assert.equal(coldStatus.code, 1);
    assert.equal(JSON.parse(coldStatus.stdout).error.code, "DAEMON_NOT_RUNNING");

    // Explicit start (detached)
    const started = await runCli(
      ["start", "--root", root, "--socket", sockPath, "--idle-ms", "120000"],
      { TMPDIR: sockTmp }
    );
    assert.equal(started.code, 0, started.stdout);
    const startJson = JSON.parse(started.stdout);
    assert.equal(startJson.ok, true);
    assert.equal(startJson.data.ready, true);
    assert.equal(startJson.data.started, true);
    assert.equal(startJson.data.socket, sockPath);
    assert.equal(fs.statSync(sockDir).mode & 0o777, 0o700);

    // Status matches running daemon
    const st = await runCli(["status", "--socket", sockPath], { TMPDIR: sockTmp });
    assert.equal(st.code, 0);
    const stJson = JSON.parse(st.stdout);
    assert.equal(stJson.data.running, true);
    assert.equal(stJson.data.ready, true);
    assert.equal(stJson.data.root, fs.realpathSync(root));

    // Security rejections on raw socket
    const overrideRootRes = await queryDaemonSocket(sockPath, {
      id: 1,
      cmd: "outline",
      file: "src/composables/useGreeter.ts",
      root: otherRoot,
    });
    assert.equal(overrideRootRes.ok, false);
    assert.equal(overrideRootRes.error.code, "FORBIDDEN_OVERRIDE");

    const overrideCfgRes = await queryDaemonSocket(sockPath, {
      id: 2,
      cmd: "outline",
      file: "src/composables/useGreeter.ts",
      tsconfig: "tsconfig.other.json",
    });
    assert.equal(overrideCfgRes.ok, false);
    assert.equal(overrideCfgRes.error.code, "FORBIDDEN_OVERRIDE");

    const badCmdRes = await queryDaemonSocket(sockPath, {
      id: 3,
      cmd: "exec",
    });
    assert.equal(badCmdRes.ok, false);
    assert.equal(badCmdRes.error.code, "FORBIDDEN_COMMAND");

    // Security rejections via CLI client
    const mismatchCli = await runCli([
      "status",
      "--socket",
      sockPath,
      "--root",
      otherRoot,
    ]);
    assert.equal(mismatchCli.code, 1);
    assert.equal(JSON.parse(mismatchCli.stdout).error.code, "ROOT_MISMATCH");

    const escapeCli = await runCli([
      "outline",
      "--socket",
      sockPath,
      "--file",
      "../outside.ts",
    ]);
    assert.equal(escapeCli.code, 1);
    assert.equal(JSON.parse(escapeCli.stdout).error.code, "OUT_OF_BOUNDS");

    // Real cross-process concurrency: 6 parallel CLI subprocesses hitting the same daemon
    const concurrentCalls = [
      runCli(["references", "--socket", sockPath, "--file", "src/composables/useGreeter.ts", "--line", "1", "--col", "17"]),
      runCli(["references", "--socket", sockPath, "--file", "src/components/ItemPill.vue", "--follow-barrel"]),
      runCli(["definition", "--socket", sockPath, "--file", "src/components/ItemPill.vue", "--line", "4", "--col", "14"]),
      runCli(["symbol", "--socket", sockPath, "--file", "src/composables/useGreeter.ts", "--name", "formatLabel"]),
      runCli(["outline", "--socket", sockPath, "--file", "src/views/MainView.vue"]),
      runCli(["diagnostics", "--socket", sockPath, "--file", "src/views/MainView.vue"]),
    ];
    const results = await Promise.all(concurrentCalls);
    for (const r of results) {
      assert.equal(r.code, 0, `concurrent query failed: ${r.stdout} ${r.stderr}`);
      assert.equal(JSON.parse(r.stdout).ok, true);
    }
    const refData = JSON.parse(results[0].stdout).data;
    assert.ok(refData.total >= 3, `expected >= 3 references, got ${refData.total}`);
    assert.ok(refData.items.some((i) => i.file === "src/components/ItemPill.vue"));
    assert.ok(refData.items.some((i) => i.file === "src/views/MainView.vue"));
    const vueRefData = JSON.parse(results[1].stdout).data;
    assert.ok(vueRefData.items.some((i) => i.file === "src/views/MainView.vue"));
    const symData = JSON.parse(results[3].stdout).data;
    assert.match(symData.body, /export function formatLabel/);

    // Stop daemon and verify cleanup
    const stopped = await runCli(["stop", "--socket", sockPath], { TMPDIR: sockTmp });
    assert.equal(stopped.code, 0);
    assert.equal(JSON.parse(stopped.stdout).data.stopped, true);
    assert.equal(fs.existsSync(sockPath), false);
    assert.equal(fs.existsSync(sockDir), false);
  } finally {
    await runCli(["stop", "--socket", sockPath]).catch(() => {});
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(otherRoot, { recursive: true, force: true });
    fs.rmSync(sockTmp, { recursive: true, force: true });
  }
});

test("daemon auto-refreshes edits, invalidates/rebuilds on file add/delete/tsconfig changes across --use-daemon", async () => {
  const root = createDaemonFixture({ useUiConfigOnly: true });
  const sockTmp = fs.mkdtempSync(path.join("/tmp", "vls-ud-"));

  try {
    // Use deterministic --use-daemon socket path isolated under TMPDIR
    const started = await runCli(
      ["start", "--root", root, "--tsconfig", "tsconfig.ui.json", "--idle-ms", "120000"],
      { TMPDIR: sockTmp }
    );
    assert.equal(started.code, 0, started.stdout);

    const ref0 = JSON.parse(
      (await runCli(
        [
          "references",
          "--use-daemon",
          "--root",
          root,
          "--tsconfig",
          "tsconfig.ui.json",
          "--file",
          "src/composables/useGreeter.ts",
          "--line",
          "1",
          "--col",
          "17",
        ],
        { TMPDIR: sockTmp }
      )).stdout
    );
    assert.equal(ref0.ok, true);
    const baseTotal = ref0.data.total;
    assert.ok(baseTotal >= 3, `expected >= 3 initial references, got ${baseTotal}`);

    // 1. In-place edit on existing consumer .vue file (must refresh without full rebuild)
    const itemPillPath = path.join(root, "src/components/ItemPill.vue");
    fs.writeFileSync(
      itemPillPath,
      fs.readFileSync(itemPillPath, "utf8").replace(
        "const text = formatLabel(props.count);",
        "const text = formatLabel(props.count);\nconst text2 = formatLabel(props.count + 1);"
      )
    );
    const refAfterEdit = JSON.parse(
      (await runCli(
        [
          "references",
          "--use-daemon",
          "--root",
          root,
          "--tsconfig",
          "tsconfig.ui.json",
          "--file",
          "src/composables/useGreeter.ts",
          "--line",
          "1",
          "--col",
          "17",
        ],
        { TMPDIR: sockTmp }
      )).stdout
    );
    assert.equal(refAfterEdit.ok, true);
    assert.equal(refAfterEdit.data.total, baseTotal + 1);

    const stAfterEdit = JSON.parse(
      (await runCli(["status", "--root", root, "--tsconfig", "tsconfig.ui.json"], { TMPDIR: sockTmp })).stdout
    );
    assert.equal(stAfterEdit.data.rebuilds, 0);

    // Also verify symbol & diagnostics reflect in-place edits immediately
    const greeterPath = path.join(root, "src/composables/useGreeter.ts");
    fs.writeFileSync(
      greeterPath,
      [
        "export function formatLabel(v: number): string {",
        "  return `updated-${v}`;",
        "}",
        "export const typeErr: number = 'oops';",
      ].join("\n")
    );
    const symUpdated = JSON.parse(
      (await runCli(
        [
          "symbol",
          "--use-daemon",
          "--root",
          root,
          "--tsconfig",
          "tsconfig.ui.json",
          "--file",
          "src/composables/useGreeter.ts",
          "--name",
          "formatLabel",
        ],
        { TMPDIR: sockTmp }
      )).stdout
    );
    assert.equal(symUpdated.ok, true);
    assert.match(symUpdated.data.body, /updated-/);

    const diagUpdated = JSON.parse(
      (await runCli(
        [
          "diagnostics",
          "--use-daemon",
          "--root",
          root,
          "--tsconfig",
          "tsconfig.ui.json",
          "--file",
          "src/composables/useGreeter.ts",
        ],
        { TMPDIR: sockTmp }
      )).stdout
    );
    assert.equal(diagUpdated.ok, true);
    assert.ok(diagUpdated.data.items.some((d) => d.severity === "error"));

    // Clean up intentional error before add/delete checks
    fs.writeFileSync(
      greeterPath,
      [
        "export function formatLabel(v: number): string {",
        "  return `updated-${v}`;",
        "}",
      ].join("\n")
    );

    // 2. Add new consumer file -> must trigger safe invalidation/rebuild and include new ref
    const extraPath = path.join(root, "src/views/AddedConsumer.ts");
    fs.writeFileSync(
      extraPath,
      "import { formatLabel } from '@/composables/useGreeter';\nexport const added = formatLabel(77);\n"
    );
    const refAfterAdd = JSON.parse(
      (await runCli(
        [
          "references",
          "--use-daemon",
          "--root",
          root,
          "--tsconfig",
          "tsconfig.ui.json",
          "--file",
          "src/composables/useGreeter.ts",
          "--line",
          "1",
          "--col",
          "17",
        ],
        { TMPDIR: sockTmp }
      )).stdout
    );
    assert.equal(refAfterAdd.ok, true);
    assert.equal(refAfterAdd.data.total, baseTotal + 3);
    assert.ok(refAfterAdd.data.items.some((i) => i.file === "src/views/AddedConsumer.ts"));

    // 3. Delete file -> must invalidate/rebuild and drop deleted ref
    fs.unlinkSync(extraPath);
    const refAfterDel = JSON.parse(
      (await runCli(
        [
          "references",
          "--use-daemon",
          "--root",
          root,
          "--tsconfig",
          "tsconfig.ui.json",
          "--file",
          "src/composables/useGreeter.ts",
          "--line",
          "1",
          "--col",
          "17",
        ],
        { TMPDIR: sockTmp }
      )).stdout
    );
    assert.equal(refAfterDel.ok, true);
    assert.equal(refAfterDel.data.total, baseTotal + 1);
    assert.equal(
      refAfterDel.data.items.some((i) => i.file === "src/views/AddedConsumer.ts"),
      false
    );

    // 4. Modify tsconfig.ui.json -> must invalidate/rebuild and respect updated include/exclude
    fs.writeFileSync(
      path.join(root, "tsconfig.ui.json"),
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
        exclude: ["src/views/**"],
      })
    );
    const outlinePing = await runCli(
      [
        "outline",
        "--use-daemon",
        "--root",
        root,
        "--tsconfig",
        "tsconfig.ui.json",
        "--file",
        "src/composables/useGreeter.ts",
      ],
      { TMPDIR: sockTmp }
    );
    assert.equal(outlinePing.code, 0);

    const stAfterCfg = JSON.parse(
      (await runCli(["status", "--root", root, "--tsconfig", "tsconfig.ui.json"], { TMPDIR: sockTmp })).stdout
    );
    assert.ok(stAfterCfg.data.rebuilds >= 3, `expected >= 3 rebuilds, got ${stAfterCfg.data.rebuilds}`);
  } finally {
    await runCli(["stop", "--root", root, "--tsconfig", "tsconfig.ui.json"], { TMPDIR: sockTmp }).catch(() => {});
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(sockTmp, { recursive: true, force: true });
  }
});

test("daemon exits cleanly after idle timeout and cleans up socket directory", async () => {
  const root = createDaemonFixture({ useUiConfigOnly: false });
  const sockTmp = fs.mkdtempSync(path.join("/tmp", "vls-idle-"));
  const sockDir = path.join(sockTmp, "d");
  const sockPath = path.join(sockDir, "idle.sock");
  let proc = null;

  try {
    proc = spawn(
      process.execPath,
      [CLI_BIN, "daemon", "--root", root, "--socket", sockPath, "--idle-ms", "450"],
      {
        stdio: ["ignore", "pipe", "pipe"],
        env: { PATH: process.env.PATH || "", LANG: "en_US.UTF-8", TMPDIR: sockTmp },
      }
    );

    const readyLine = await new Promise((resolve, reject) => {
      let buf = "";
      const timer = setTimeout(() => reject(new Error("Daemon did not become ready in time")), 20000);
      proc.stdout.on("data", (chunk) => {
        buf += chunk.toString("utf8");
        const nl = buf.indexOf("\n");
        if (nl !== -1) {
          clearTimeout(timer);
          resolve(JSON.parse(buf.slice(0, nl)));
        }
      });
      proc.once("exit", (code) => {
        clearTimeout(timer);
        reject(new Error(`Daemon exited early with code ${code}`));
      });
    });
    assert.equal(readyLine.ok, true);
    assert.equal(readyLine.data.ready, true);

    // One query works while alive
    const q = await runCli(["outline", "--socket", sockPath, "--file", "src/composables/useGreeter.ts"]);
    assert.equal(q.code, 0);

    // Wait for idle timeout exit
    const exitInfo = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Daemon did not exit on idle timeout")), 10000);
      proc.once("close", (code, signal) => {
        clearTimeout(timer);
        resolve({ code, signal });
      });
    });
    assert.equal(exitInfo.code, 0);
    assert.equal(fs.existsSync(sockPath), false);
    assert.equal(fs.existsSync(sockDir), false);
  } finally {
    if (proc && !proc.killed) proc.kill("SIGKILL");
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(sockTmp, { recursive: true, force: true });
  }
});
