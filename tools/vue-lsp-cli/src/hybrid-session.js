import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { LspClient } from "./lsp-client.js";
import {
  CliError,
  getLocalDependencyPaths,
  resolveProjectRoot,
  resolveRepoFile,
  resolveTsconfig,
  toRelativeFromUriOrPath,
} from "./paths.js";

const require = createRequire(import.meta.url);

const IGNORED_SCAN_DIRS = new Set([
  ".git",
  "node_modules",
  "dist",
  "dist-extension",
  "generated",
  "releases",
  "coverage",
  ".nuxt",
  ".output",
  ".serena",
  ".gitnexus",
]);

const TRACKED_SOURCE_EXTS = new Set([
  ".ts",
  ".tsx",
  ".mts",
  ".cts",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".vue",
]);

const BASE_CONFIG_FILES = ["tsconfig.json", "tsconfig.ui.json", "package.json"];

function sha256Text(text) {
  return crypto.createHash("sha256").update(text, "utf8").digest("hex");
}

function toPosix(p) {
  return p.split(path.sep).join("/");
}

const SYMBOL_KIND_NAMES = {
  1: "File",
  2: "Module",
  3: "Namespace",
  4: "Package",
  5: "Class",
  6: "Method",
  7: "Property",
  8: "Field",
  9: "Constructor",
  10: "Enum",
  11: "Interface",
  12: "Function",
  13: "Variable",
  14: "Constant",
  15: "String",
  16: "Number",
  17: "Boolean",
  18: "Array",
  19: "Object",
  20: "Key",
  21: "Null",
  22: "EnumMember",
  23: "Struct",
  24: "Event",
  25: "Operator",
  26: "TypeParameter",
};

const FATAL_LSP_ERROR_CODES = new Set([
  "TIMEOUT",
  "LSP_EXITED",
  "LSP_PIPE_ERROR",
  "LSP_SPAWN_ERROR",
  "LSP_CLOSED",
]);

function isFatalLspError(err) {
  return err instanceof CliError && FATAL_LSP_ERROR_CODES.has(err.code);
}

function languageIdFor(relPath) {
  const ext = path.extname(relPath).toLowerCase();
  if (ext === ".vue") return "vue";
  if (ext === ".tsx") return "typescriptreact";
  if (ext === ".jsx") return "javascriptreact";
  if (ext === ".js" || ext === ".mjs" || ext === ".cjs") return "javascript";
  return "typescript";
}

function normalizePos(line, col) {
  const l = Number(line);
  const c = Number(col);
  if (!Number.isInteger(l) || l < 1 || !Number.isInteger(c) || c < 1) {
    throw new CliError("INVALID_POSITION", "Line and column must be 1-based positive integers.");
  }
  return { line: l - 1, character: c - 1 };
}

function normalizeLimit(limit, fallback = 100) {
  if (limit === undefined || limit === null || limit === "") return fallback;
  const n = Number(limit);
  if (!Number.isInteger(n) || n < 1 || n > 10000) {
    throw new CliError("INVALID_LIMIT", "Limit must be an integer between 1 and 10000.");
  }
  return n;
}

function normalizeMaxBytes(maxBytes, fallback = 8192) {
  if (maxBytes === undefined || maxBytes === null || maxBytes === "") return fallback;
  const n = Number(maxBytes);
  if (!Number.isInteger(n) || n < 64 || n > 1048576) {
    throw new CliError("INVALID_MAX_BYTES", "maxBytes must be an integer between 64 and 1048576.");
  }
  return n;
}

function normalizeTimeout(timeoutMs, fallback = 45000) {
  if (timeoutMs === undefined || timeoutMs === null || timeoutMs === "") return fallback;
  const n = Number(timeoutMs);
  if (!Number.isFinite(n) || n < 50 || n > 300000) {
    throw new CliError("INVALID_TIMEOUT", "timeoutMs must be between 50 and 300000.");
  }
  return Math.round(n);
}

function truncateUtf8(text, maxBytes) {
  const buf = Buffer.from(text, "utf8");
  if (buf.length <= maxBytes) {
    return { text, bytes: buf.length, truncated: false };
  }
  let end = maxBytes;
  while (end > 0 && (buf[end] & 0xc0) === 0x80) {
    end--;
  }
  const sliced = buf.subarray(0, end).toString("utf8");
  return { text: sliced, bytes: end, truncated: true };
}

export function buildChildEnv(realRoot, sourceEnv = process.env) {
  const childEnv = {
    PATH: sourceEnv?.PATH || "",
    LANG: sourceEnv?.LANG || "en_US.UTF-8",
    HOME: realRoot,
  };
  const rawTmp = sourceEnv?.TMPDIR;
  if (typeof rawTmp === "string") {
    const trimmed = rawTmp.trim();
    if (trimmed && path.isAbsolute(trimmed)) {
      childEnv.TMPDIR = trimmed;
    }
  }
  return childEnv;
}

export class HybridLspSession {
  constructor({ root, tsconfig, timeoutMs = 45000, startupTimeoutMs, env = process.env } = {}) {
    this.rootCtx = resolveProjectRoot(root);
    this.tsconfigArg = tsconfig;
    this.tsconfig = resolveTsconfig(this.rootCtx, tsconfig);
    this.defaultTimeoutMs = normalizeTimeout(timeoutMs, 45000);
    this.startupTimeoutMs =
      startupTimeoutMs !== undefined && startupTimeoutMs !== null && startupTimeoutMs !== ""
        ? normalizeTimeout(startupTimeoutMs, this.defaultTimeoutMs)
        : this.defaultTimeoutMs;
    this.sourceEnv = env;
    this.deps = getLocalDependencyPaths();
    this.openedTsUris = new Set();
    this.openedVueUris = new Set();
    this.fileVersions = new Map();
    this.configSnapshot = null;
    this.sourceSnapshot = null;
    this.tsClient = null;
    this.vueClient = null;
    this.initialized = false;
    this.projectWarmed = false;
    this.closing = false;
    this.initPromise = null;
    this.bridgeError = null;
    this.activeRequestTimeoutMs = this.defaultTimeoutMs;
    this.rebuilds = 0;
  }

  async ensureStarted(timeoutMs = this.startupTimeoutMs) {
    if (this.closing) {
      throw new CliError("LSP_CLOSED", "Session is closed.");
    }
    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;
    this.initPromise = this.#startInternal(timeoutMs);
    try {
      await this.initPromise;
    } catch (err) {
      this.initPromise = null;
      throw err;
    }
  }

  #assertHealthy() {
    if (this.closing) {
      throw new CliError("LSP_CLOSED", "Session is closed.");
    }
    if (this.bridgeError) {
      const err = this.bridgeError;
      this.bridgeError = null;
      throw err;
    }
  }

  async #startInternal(timeoutMs) {
    const startMs = performance.now();
    this.activeRequestTimeoutMs = timeoutMs;
    const { realRoot } = this.rootCtx;
    const rootUri = pathToFileURL(realRoot).href;

    const cleanEnv = buildChildEnv(realRoot, this.sourceEnv);

    this.tsClient = new LspClient(
      "ts-ls",
      process.execPath,
      [this.deps.tsLanguageServerBin, "--stdio"],
      { cwd: realRoot, env: cleanEnv }
    );
    this.vueClient = new LspClient(
      "vue-ls",
      process.execPath,
      [this.deps.vueLanguageServerBin, "--stdio", `--tsdk=${this.deps.tsdkDir}`],
      { cwd: realRoot, env: cleanEnv }
    );

    const cfgHandler = (method, params) => {
      if (method === "workspace/configuration") {
        return (params?.items || []).map(() => ({}));
      }
      return null;
    };
    this.tsClient.onServerRequest(cfgHandler);
    this.vueClient.onServerRequest(cfgHandler);

    this.vueClient.onNotification("tsserver/request", async (params) => {
      if (this.closing || !this.tsClient || this.tsClient.closing || this.tsClient.closed) return;
      const payload = Array.isArray(params?.[0]) ? params[0] : params;
      if (!Array.isArray(payload) || payload.length < 2) return;
      const [reqId, command, args] = payload;
      try {
        const res = await this.tsClient.request(
          "workspace/executeCommand",
          {
            command: "typescript.tsserverRequest",
            arguments: [command, args],
          },
          this.activeRequestTimeoutMs || timeoutMs
        );
        if (this.closing || !this.vueClient || this.vueClient.closing || this.vueClient.closed) {
          return;
        }
        this.vueClient.notify("tsserver/response", [[reqId, res?.body ?? res]]);
      } catch (err) {
        if (this.closing || !this.vueClient || this.vueClient.closing || this.vueClient.closed) {
          return;
        }
        if (isFatalLspError(err) || err?.code === "LSP_ERROR") {
          this.bridgeError = err;
        }
        this.vueClient.notify("tsserver/response", [[reqId, undefined]]);
      }
    });

    await this.tsClient.request(
      "initialize",
      {
        processId: process.pid,
        rootUri,
        workspaceFolders: [{ uri: rootUri, name: path.basename(realRoot) }],
        capabilities: {
          workspace: { executeCommand: { dynamicRegistration: true } },
          textDocument: {
            definition: { dynamicRegistration: true, linkSupport: true },
            references: { dynamicRegistration: true },
            implementation: { dynamicRegistration: true, linkSupport: true },
            documentSymbol: { hierarchicalDocumentSymbolSupport: true },
          },
        },
        initializationOptions: {
          plugins: [
            {
              name: "@vue/typescript-plugin",
              location: this.deps.vuePluginDir,
              languages: ["vue"],
            },
          ],
          tsserver: { path: this.deps.tsdkDir },
        },
      },
      timeoutMs
    );
    this.tsClient.notify("initialized", {});

    await this.vueClient.request(
      "initialize",
      {
        processId: process.pid,
        rootUri,
        workspaceFolders: [{ uri: rootUri, name: path.basename(realRoot) }],
        capabilities: {
          workspace: { configuration: true },
          textDocument: {
            definition: { dynamicRegistration: true, linkSupport: true },
            references: { dynamicRegistration: true },
            documentSymbol: { hierarchicalDocumentSymbolSupport: true },
            diagnostic: { dynamicRegistration: true },
          },
        },
      },
      timeoutMs
    );
    this.vueClient.notify("initialized", {});

    // When only a non-standard tsconfig (such as tsconfig.ui.json) exists,
    // configure tsserver inferred project options and open matching project files.
    if (this.tsconfig && !this.tsconfig.isStandardName) {
      await this.#loadCustomTsconfig(this.tsconfig.abs, timeoutMs);
    }

    this.configSnapshot = this.#scanConfigSnapshot();
    this.sourceSnapshot = this.#scanSourceSnapshot();
    this.initialized = true;
    this.startupMs = Number((performance.now() - startMs).toFixed(1));
  }

  #getTrackedConfigRelPaths() {
    const names = new Set(BASE_CONFIG_FILES);
    if (this.tsconfig?.rel) names.add(this.tsconfig.rel);
    return [...names];
  }

  #scanConfigSnapshot() {
    const snap = new Map();
    for (const rel of this.#getTrackedConfigRelPaths()) {
      const abs = path.join(this.rootCtx.realRoot, rel);
      try {
        const st = fs.statSync(abs);
        if (!st.isFile()) {
          snap.set(rel, { exists: false });
          continue;
        }
        const text = fs.readFileSync(abs, "utf8");
        snap.set(rel, {
          exists: true,
          mtimeMs: st.mtimeMs,
          size: st.size,
          hash: sha256Text(text),
        });
      } catch {
        snap.set(rel, { exists: false });
      }
    }
    return snap;
  }

  #scanSourceSnapshot(prev = null, forceHashRel = null) {
    const next = new Map();
    const walk = (dir) => {
      let entries;
      try {
        entries = fs.readdirSync(dir, { withFileTypes: true });
      } catch {
        return;
      }
      for (const entry of entries) {
        if (entry.isSymbolicLink()) continue;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (IGNORED_SCAN_DIRS.has(entry.name) || entry.name.startsWith(".")) continue;
          walk(full);
          continue;
        }
        if (!entry.isFile()) continue;
        const ext = path.extname(entry.name).toLowerCase();
        if (!TRACKED_SOURCE_EXTS.has(ext)) continue;
        const rel = toPosix(path.relative(this.rootCtx.realRoot, full));
        let st;
        try {
          st = fs.statSync(full);
        } catch {
          continue;
        }
        const old = prev?.get(rel);
        if (old && old.mtimeMs === st.mtimeMs && old.size === st.size && rel !== forceHashRel) {
          next.set(rel, old);
        } else {
          let text;
          try {
            text = fs.readFileSync(full, "utf8");
          } catch {
            continue;
          }
          next.set(rel, {
            abs: full,
            mtimeMs: st.mtimeMs,
            size: st.size,
            hash: sha256Text(text),
          });
        }
      }
    };
    walk(this.rootCtx.realRoot);
    return next;
  }

  async #rebuildSession(timeoutMs) {
    await this.close();
    this.closing = false;
    this.initialized = false;
    this.projectWarmed = false;
    this.initPromise = null;
    this.bridgeError = null;
    this.openedTsUris.clear();
    this.openedVueUris.clear();
    this.fileVersions.clear();
    this.tsconfig = resolveTsconfig(this.rootCtx, this.tsconfigArg);
    this.rebuilds++;
    await this.ensureStarted(Math.max(timeoutMs, this.startupTimeoutMs));
  }

  async ensureFresh({ targetRel = null, timeoutMs = this.defaultTimeoutMs } = {}) {
    if (this.closing) {
      throw new CliError("LSP_CLOSED", "Session is closed.");
    }
    if (!this.initialized) {
      await this.ensureStarted(Math.max(timeoutMs, this.startupTimeoutMs));
      return { refreshed: true, rebuilt: true, reason: "initial_start" };
    }

    // 1. Check config changes (tsconfig*.json / package.json) -> full rebuild.
    const nextCfg = this.#scanConfigSnapshot();
    for (const [rel, cur] of nextCfg.entries()) {
      const old = this.configSnapshot?.get(rel);
      if (
        !old ||
        old.exists !== cur.exists ||
        (cur.exists && old.hash !== cur.hash)
      ) {
        await this.#rebuildSession(timeoutMs);
        return { refreshed: true, rebuilt: true, reason: "config_changed" };
      }
    }

    // 2. Check source file additions/deletions -> full rebuild.
    const normalizedTarget = targetRel ? toPosix(String(targetRel).trim()) : null;
    const nextSrc = this.#scanSourceSnapshot(this.sourceSnapshot, normalizedTarget);
    const prevSrc = this.sourceSnapshot || new Map();

    if (nextSrc.size !== prevSrc.size) {
      await this.#rebuildSession(timeoutMs);
      return { refreshed: true, rebuilt: true, reason: "files_added_or_deleted" };
    }
    for (const rel of prevSrc.keys()) {
      if (!nextSrc.has(rel)) {
        await this.#rebuildSession(timeoutMs);
        return { refreshed: true, rebuilt: true, reason: "files_added_or_deleted" };
      }
    }

    // 3. Check in-place modifications -> push didChange / didChangeWatchedFiles + flush.
    const modified = [];
    for (const [rel, cur] of nextSrc.entries()) {
      const old = prevSrc.get(rel);
      if (!old || old.hash !== cur.hash) {
        modified.push({ rel, abs: cur.abs });
      }
    }
    this.sourceSnapshot = nextSrc;

    if (modified.length === 0) {
      return { refreshed: false, rebuilt: false, changedCount: 0 };
    }

    const watchedChanges = [];
    const tsChangedDocs = [];
    for (const mod of modified) {
      const text = fs.readFileSync(mod.abs, "utf8");
      const uri = pathToFileURL(mod.abs).href;
      const nextVer = (this.fileVersions.get(uri) || 1) + 1;
      this.fileVersions.set(uri, nextVer);

      if (this.openedTsUris.has(uri)) {
        this.tsClient.notify("textDocument/didChange", {
          textDocument: { uri, version: nextVer },
          contentChanges: [{ text }],
        });
      } else {
        // Unopened modified file: open it in tsClient with updated text so tsserver
        // immediately sees edits without relying on OS file watchers.
        this.#openInTsClient(mod.abs, mod.rel, text);
        watchedChanges.push({ uri, type: 2 });
      }
      tsChangedDocs.push(mod.abs);

      if (this.openedVueUris.has(uri)) {
        this.vueClient.notify("textDocument/didChange", {
          textDocument: { uri, version: nextVer },
          contentChanges: [{ text }],
        });
      }
    }

    if (watchedChanges.length > 0) {
      this.tsClient.notify("workspace/didChangeWatchedFiles", { changes: watchedChanges });
      this.vueClient.notify("workspace/didChangeWatchedFiles", { changes: watchedChanges });
    }

    // Flush modified buffers so subsequent references/definition/diagnostics see updated graphs.
    for (const absFile of modified.slice(0, 5).map((m) => m.abs)) {
      await this.tsClient.request(
        "workspace/executeCommand",
        {
          command: "typescript.tsserverRequest",
          arguments: ["semanticDiagnosticsSync", { file: absFile }],
        },
        timeoutMs
      );
    }

    return {
      refreshed: true,
      rebuilt: false,
      changedCount: modified.length,
      tsDidChangeCount: tsChangedDocs.length,
      watchedCount: watchedChanges.length,
    };
  }

  async #loadCustomTsconfig(tsconfigAbs, timeoutMs) {
    const ts = require(this.deps.typescriptEntry);
    const configFile = ts.readConfigFile(tsconfigAbs, ts.sys.readFile);
    if (configFile.error) {
      throw new CliError("INVALID_TSCONFIG", `Failed to read tsconfig: ${this.tsconfig.rel}`);
    }
    const baseDir = path.dirname(tsconfigAbs);
    const parsed = ts.parseJsonConfigFileContent(
      configFile.config,
      ts.sys,
      baseDir,
      undefined,
      tsconfigAbs,
      undefined,
      [{ extension: "vue", isMixedContent: true, scriptKind: ts.ScriptKind.Deferred }]
    );

    const opts = { ...parsed.options };
    delete opts.configFilePath;
    delete opts.pathsBasePath;
    if (!opts.baseUrl && opts.paths) {
      opts.baseUrl = baseDir;
    }

    await this.tsClient.request(
      "workspace/executeCommand",
      {
        command: "typescript.tsserverRequest",
        arguments: [
          "configure",
          {
            extraFileExtensions: [
              { extension: "vue", isMixedContent: true, scriptKind: ts.ScriptKind.Deferred },
            ],
          },
        ],
      },
      timeoutMs
    );

    await this.tsClient.request(
      "workspace/executeCommand",
      {
        command: "typescript.tsserverRequest",
        arguments: ["compilerOptionsForInferredProjects", { options: opts }],
      },
      timeoutMs
    );

    // Open project files only in tsClient at startup to avoid flooding vue-ls
    // with hundreds of non-queried documents; vueClient opens files on demand.
    let lastOpenedAbs = null;
    let firstVueAbs = null;
    let lastVueAbs = null;
    for (const absFile of parsed.fileNames) {
      const check = toRelativeFromUriOrPath(this.rootCtx, absFile);
      if (check.external || !check.rel) continue;
      let real;
      try {
        real = fs.realpathSync(absFile);
      } catch {
        continue;
      }
      if (!real.startsWith(this.rootCtx.realRoot + path.sep) && real !== this.rootCtx.realRoot) {
        continue;
      }
      const text = fs.readFileSync(real, "utf8");
      this.#openInTsClient(real, check.rel, text);
      lastOpenedAbs = real;
      if (check.rel.endsWith(".vue")) {
        if (!firstVueAbs) firstVueAbs = real;
        lastVueAbs = real;
      }
    }

    const warmTargets = [...new Set([firstVueAbs, lastVueAbs, lastOpenedAbs].filter(Boolean))];
    if (warmTargets.length > 0) {
      // Flush all queued didOpen notifications and ensure tsserver + @vue/typescript-plugin
      // finish binding the inferred project program before returning from startup.
      await this.tsClient.request(
        "workspace/executeCommand",
        {
          command: "typescript.tsserverRequest",
          arguments: [
            "projectInfo",
            { file: warmTargets[warmTargets.length - 1], needFileNameList: false },
          ],
        },
        timeoutMs
      );
      for (const targetAbs of warmTargets) {
        await this.tsClient.request(
          "workspace/executeCommand",
          {
            command: "typescript.tsserverRequest",
            arguments: ["semanticDiagnosticsSync", { file: targetAbs }],
          },
          timeoutMs
        );
      }
    }
    this.projectWarmed = true;
  }

  #openInTsClient(absPath, relPath, text) {
    const uri = pathToFileURL(absPath).href;
    if (this.openedTsUris.has(uri)) return uri;
    this.openedTsUris.add(uri);
    const version = this.fileVersions.get(uri) || 1;
    this.fileVersions.set(uri, version);
    this.tsClient.notify("textDocument/didOpen", {
      textDocument: {
        uri,
        languageId: languageIdFor(relPath),
        version,
        text,
      },
    });
    return uri;
  }

  #openInVueClient(absPath, relPath, text) {
    const uri = pathToFileURL(absPath).href;
    if (this.openedVueUris.has(uri)) return uri;
    this.openedVueUris.add(uri);
    const version = this.fileVersions.get(uri) || 1;
    this.fileVersions.set(uri, version);
    this.vueClient.notify("textDocument/didOpen", {
      textDocument: {
        uri,
        languageId: languageIdFor(relPath),
        version,
        text,
      },
    });
    return uri;
  }

  async #openAndWarm(relFile, timeoutMs, { openVue = false } = {}) {
    const resolved = resolveRepoFile(this.rootCtx, relFile);
    const text = fs.readFileSync(resolved.abs, "utf8");
    this.#openInTsClient(resolved.abs, resolved.rel, text);
    if (openVue) {
      this.#openInVueClient(resolved.abs, resolved.rel, text);
    }

    if (!this.projectWarmed) {
      await this.tsClient.request(
        "workspace/executeCommand",
        {
          command: "typescript.tsserverRequest",
          arguments: ["projectInfo", { file: resolved.abs, needFileNameList: false }],
        },
        timeoutMs
      );
      await this.tsClient.request(
        "workspace/executeCommand",
        {
          command: "typescript.tsserverRequest",
          arguments: ["fileReferences", { file: resolved.abs }],
        },
        timeoutMs
      );
      this.projectWarmed = true;
    }

    return { ...resolved, text };
  }

  #normalizeLocations(raw, limit) {
    const arr = Array.isArray(raw) ? raw : raw ? [raw] : [];
    const seen = new Set();
    const items = [];
    let externalDropped = 0;

    for (const loc of arr) {
      const uri = loc?.uri || loc?.targetUri;
      const range = loc?.range || loc?.targetSelectionRange || loc?.targetRange;
      if (!uri || !range?.start) continue;
      const mapped = toRelativeFromUriOrPath(this.rootCtx, uri);
      if (mapped.external || !mapped.rel) {
        externalDropped++;
        continue;
      }
      const item = {
        file: mapped.rel,
        line: range.start.line + 1,
        col: range.start.character + 1,
        endLine: (range.end?.line ?? range.start.line) + 1,
        endCol: (range.end?.character ?? range.start.character) + 1,
      };
      const key = `${item.file}:${item.line}:${item.col}:${item.endLine}:${item.endCol}`;
      if (seen.has(key)) continue;
      seen.add(key);
      items.push(item);
    }

    const total = items.length;
    const truncated = total > limit;
    return {
      total,
      truncated,
      externalDropped,
      items: truncated ? items.slice(0, limit) : items,
    };
  }

  async definition({ file, line, col, limit, timeoutMs }) {
    const t = normalizeTimeout(timeoutMs, this.defaultTimeoutMs);
    this.activeRequestTimeoutMs = t;
    const lim = normalizeLimit(limit, 100);
    await this.ensureStarted(this.initialized ? t : Math.max(t, this.startupTimeoutMs));
    this.bridgeError = null;
    const isVue = String(file || "").trim().endsWith(".vue");
    const doc = await this.#openAndWarm(file, t, { openVue: isVue });
    const pos = normalizePos(line, col);

    let res = await this.tsClient.request(
      "textDocument/definition",
      { textDocument: { uri: doc.uri }, position: pos },
      t
    );
    if ((!res || (Array.isArray(res) && res.length === 0)) && doc.rel.endsWith(".vue")) {
      res = await this.vueClient.request(
        "textDocument/definition",
        { textDocument: { uri: doc.uri }, position: pos },
        t
      );
      this.#assertHealthy();
    }
    return {
      query: { file: doc.rel, line: pos.line + 1, col: pos.character + 1 },
      ...this.#normalizeLocations(res, lim),
    };
  }

  async implementations({ file, line, col, limit, timeoutMs }) {
    const t = normalizeTimeout(timeoutMs, this.defaultTimeoutMs);
    this.activeRequestTimeoutMs = t;
    const lim = normalizeLimit(limit, 100);
    await this.ensureStarted(this.initialized ? t : Math.max(t, this.startupTimeoutMs));
    const doc = await this.#openAndWarm(file, t);
    const pos = normalizePos(line, col);

    const res = await this.tsClient.request(
      "textDocument/implementation",
      { textDocument: { uri: doc.uri }, position: pos },
      t
    );
    return {
      query: { file: doc.rel, line: pos.line + 1, col: pos.character + 1 },
      ...this.#normalizeLocations(res, lim),
    };
  }

  async references({
    file,
    line,
    col,
    includeDeclaration = false,
    followBarrel = false,
    limit,
    timeoutMs,
  }) {
    const t = normalizeTimeout(timeoutMs, this.defaultTimeoutMs);
    this.activeRequestTimeoutMs = t;
    const lim = normalizeLimit(limit, 100);
    await this.ensureStarted(this.initialized ? t : Math.max(t, this.startupTimeoutMs));
    const doc = await this.#openAndWarm(file, t);

    if (line !== undefined && line !== null && col !== undefined && col !== null) {
      const pos = normalizePos(line, col);
      const res = await this.tsClient.request(
        "textDocument/references",
        {
          textDocument: { uri: doc.uri },
          position: pos,
          context: { includeDeclaration: Boolean(includeDeclaration) },
        },
        t
      );
      return {
        mode: "symbol",
        query: { file: doc.rel, line: pos.line + 1, col: pos.character + 1 },
        ...this.#normalizeLocations(res, lim),
      };
    }

    if (!doc.rel.endsWith(".vue")) {
      throw new CliError(
        "POSITION_REQUIRED",
        "Non-.vue references require --line and --col (1-based)."
      );
    }

    const fileRefsRes = await this.tsClient.request(
      "workspace/executeCommand",
      {
        command: "typescript.tsserverRequest",
        arguments: ["fileReferences", { file: doc.abs }],
      },
      t
    );

    const rawRefs = fileRefsRes?.body?.refs || [];
    const seen = new Set();
    const items = [];
    let externalDropped = 0;

    const pushItem = (item) => {
      const key = `${item.file}:${item.line}:${item.col}:${item.endLine}:${item.endCol}`;
      if (seen.has(key)) return;
      seen.add(key);
      items.push(item);
    };

    const barrelCandidates = [];
    for (const r of rawRefs) {
      const mapped = toRelativeFromUriOrPath(this.rootCtx, r.file);
      if (mapped.external || !mapped.rel) {
        externalDropped++;
        continue;
      }
      const item = {
        file: mapped.rel,
        line: r.start.line,
        col: r.start.offset,
        endLine: r.end.line,
        endCol: r.end.offset,
      };
      pushItem(item);
      if (followBarrel && /\.(ts|mts|cts|js|mjs|cjs)$/i.test(mapped.rel)) {
        barrelCandidates.push(item);
      }
    }

    if (followBarrel && barrelCandidates.length > 0) {
      for (const b of barrelCandidates) {
        const bDoc = await this.#openAndWarm(b.file, t);
        const lines = bDoc.text.split(/\r?\n/);
        const lineText = lines[b.line - 1] || "";
        const m = /\bexport\s*\{\s*default\s+as\s+([A-Za-z_$][\w$]*)\s*\}/.exec(lineText);
        if (!m) continue;
        const symCol = lineText.indexOf(m[1], m.index);
        if (symCol === -1) continue;
        const downstream = await this.tsClient.request(
          "textDocument/references",
          {
            textDocument: { uri: bDoc.uri },
            position: { line: b.line - 1, character: symCol },
            context: { includeDeclaration: false },
          },
          t
        );
        for (const loc of Array.isArray(downstream) ? downstream : []) {
          const uri = loc?.uri || loc?.targetUri;
          const range = loc?.range || loc?.targetSelectionRange || loc?.targetRange;
          if (!uri || !range?.start) continue;
          const mapped = toRelativeFromUriOrPath(this.rootCtx, uri);
          if (mapped.external || !mapped.rel) {
            externalDropped++;
            continue;
          }
          pushItem({
            file: mapped.rel,
            line: range.start.line + 1,
            col: range.start.character + 1,
            endLine: (range.end?.line ?? range.start.line) + 1,
            endCol: (range.end?.character ?? range.start.character) + 1,
          });
        }
      }
    }

    const total = items.length;
    const truncated = total > lim;
    return {
      mode: followBarrel ? "file+barrel" : "file",
      query: { file: doc.rel },
      total,
      truncated,
      externalDropped,
      items: truncated ? items.slice(0, lim) : items,
    };
  }

  #mapDocumentSymbols(syms) {
    if (!Array.isArray(syms)) return [];
    return syms
      .filter((s) => s && (s.range || s.location?.range))
      .map((s) => {
        const r = s.range || s.location.range;
        const node = {
          name: s.name,
          kind: SYMBOL_KIND_NAMES[s.kind] || String(s.kind),
          line: r.start.line + 1,
          col: r.start.character + 1,
          endLine: r.end.line + 1,
          endCol: r.end.character + 1,
        };
        if (Array.isArray(s.children) && s.children.length > 0) {
          node.children = this.#mapDocumentSymbols(s.children);
        }
        return node;
      });
  }

  #mapNavTree(item) {
    if (!item) return [];
    const spans = Array.isArray(item.spans) ? item.spans : [];
    const first = spans[0];
    const children = Array.isArray(item.childItems)
      ? item.childItems.flatMap((c) => this.#mapNavTree(c))
      : [];
    if (!first || (item.kind === "module" && item.text?.startsWith('"'))) {
      return children;
    }
    const node = {
      name: item.text,
      kind: item.kind || "Unknown",
      line: first.start.line,
      col: first.start.offset,
      endLine: first.end.line,
      endCol: first.end.offset,
    };
    if (children.length > 0) node.children = children;
    return [node];
  }

  async #getRawOutline(doc, t) {
    if (doc.rel.endsWith(".vue")) {
      this.bridgeError = null;
      const vueSyms = await this.vueClient.request(
        "textDocument/documentSymbol",
        { textDocument: { uri: doc.uri } },
        t
      );
      this.#assertHealthy();
      const mappedVue = this.#mapDocumentSymbols(vueSyms);
      const nav = await this.tsClient.request(
        "workspace/executeCommand",
        { command: "typescript.tsserverRequest", arguments: ["navtree", { file: doc.abs }] },
        t
      );
      const tsNodes = this.#mapNavTree(nav?.body);
      if (mappedVue.length === 0) return tsNodes;
      if (tsNodes.length > 0) {
        const scriptNode = mappedVue.find(
          (n) => n.name === "script setup" || n.name === "script"
        );
        if (scriptNode) {
          scriptNode.children = tsNodes;
        } else {
          mappedVue.push(...tsNodes);
        }
      }
      return mappedVue;
    }

    const tsSyms = await this.tsClient.request(
      "textDocument/documentSymbol",
      { textDocument: { uri: doc.uri } },
      t
    );
    return this.#mapDocumentSymbols(tsSyms);
  }

  async outline({ file, limit, timeoutMs }) {
    const t = normalizeTimeout(timeoutMs, this.defaultTimeoutMs);
    this.activeRequestTimeoutMs = t;
    const lim = normalizeLimit(limit, 200);
    await this.ensureStarted(this.initialized ? t : Math.max(t, this.startupTimeoutMs));
    const doc = await this.#openAndWarm(file, t, { openVue: String(file || "").trim().endsWith(".vue") });
    const tree = await this.#getRawOutline(doc, t);
    const total = tree.length;
    const truncated = total > lim;
    return {
      file: doc.rel,
      total,
      truncated,
      items: truncated ? tree.slice(0, lim) : tree,
    };
  }

  #flattenOutline(nodes, prefix = "") {
    const out = [];
    for (const n of nodes) {
      const pathName = prefix ? `${prefix}/${n.name}` : n.name;
      out.push({ ...n, pathName });
      if (Array.isArray(n.children)) {
        out.push(...this.#flattenOutline(n.children, pathName));
      }
    }
    return out;
  }

  async symbol({ file, name, line, col, maxBytes, timeoutMs }) {
    const t = normalizeTimeout(timeoutMs, this.defaultTimeoutMs);
    this.activeRequestTimeoutMs = t;
    const byteCap = normalizeMaxBytes(maxBytes, 8192);
    if (!name && (line === undefined || col === undefined)) {
      throw new CliError("INVALID_ARGS", "symbol requires --name or both --line and --col.");
    }
    await this.ensureStarted(this.initialized ? t : Math.max(t, this.startupTimeoutMs));
    const doc = await this.#openAndWarm(file, t, { openVue: String(file || "").trim().endsWith(".vue") });
    const tree = await this.#getRawOutline(doc, t);
    const flat = this.#flattenOutline(tree);

    let match = null;
    if (name) {
      const target = String(name).trim();
      match =
        flat.find((n) => n.pathName === target) ||
        flat.find((n) => n.name === target) ||
        flat.find((n) => n.name.toLowerCase() === target.toLowerCase());
    } else {
      const l = Number(line);
      const c = Number(col);
      if (!Number.isInteger(l) || l < 1 || !Number.isInteger(c) || c < 1) {
        throw new CliError("INVALID_POSITION", "Line and column must be 1-based positive integers.");
      }
      const candidates = flat.filter((n) => {
        if (l < n.line || l > n.endLine) return false;
        if (l === n.line && c < n.col) return false;
        if (l === n.endLine && c > n.endCol) return false;
        return true;
      });
      candidates.sort(
        (a, b) =>
          (a.endLine - a.line) * 10000 +
          (a.endCol - a.col) -
          ((b.endLine - b.line) * 10000 + (b.endCol - b.col))
      );
      match = candidates[0] || null;
    }

    if (!match) {
      throw new CliError("SYMBOL_NOT_FOUND", `Symbol not found in ${doc.rel}.`);
    }

    const lines = doc.text.split(/\r?\n/);
    const rawBody = lines.slice(match.line - 1, match.endLine).join("\n");
    const clipped = truncateUtf8(rawBody, byteCap);

    return {
      file: doc.rel,
      name: match.name,
      pathName: match.pathName,
      kind: match.kind,
      line: match.line,
      col: match.col,
      endLine: match.endLine,
      endCol: match.endCol,
      bytes: clipped.bytes,
      truncated: clipped.truncated,
      body: clipped.text,
    };
  }

  async diagnostics({ file, limit, timeoutMs }) {
    const t = normalizeTimeout(timeoutMs, this.defaultTimeoutMs);
    this.activeRequestTimeoutMs = t;
    const lim = normalizeLimit(limit, 100);
    await this.ensureStarted(this.initialized ? t : Math.max(t, this.startupTimeoutMs));
    const isVue = String(file || "").trim().endsWith(".vue");
    const doc = await this.#openAndWarm(file, t, { openVue: isVue });

    const [sem, syn] = await Promise.all([
      this.tsClient.request(
        "workspace/executeCommand",
        {
          command: "typescript.tsserverRequest",
          arguments: ["semanticDiagnosticsSync", { file: doc.abs, includeLinePosition: true }],
        },
        t
      ),
      this.tsClient.request(
        "workspace/executeCommand",
        {
          command: "typescript.tsserverRequest",
          arguments: ["syntacticDiagnosticsSync", { file: doc.abs, includeLinePosition: true }],
        },
        t
      ),
    ]);

    const items = [];
    const seen = new Set();
    const pushDiag = (d) => {
      const key = `${d.severity}:${d.code}:${d.line}:${d.col}:${d.message}`;
      if (seen.has(key)) return;
      seen.add(key);
      items.push(d);
    };

    for (const raw of [...(syn?.body || []), ...(sem?.body || [])]) {
      const start = raw.startLocation || raw.start;
      const end = raw.endLocation || raw.end || start;
      if (!start) continue;
      pushDiag({
        severity: raw.category || "error",
        code: raw.code ?? null,
        source: "ts",
        message: raw.message || raw.text || "",
        file: doc.rel,
        line: start.line,
        col: start.offset,
        endLine: end?.line ?? start.line,
        endCol: end?.offset ?? start.offset,
      });
    }

    if (doc.rel.endsWith(".vue")) {
      this.bridgeError = null;
      try {
        const vueDiag = await this.vueClient.request(
          "textDocument/diagnostic",
          { textDocument: { uri: doc.uri } },
          t
        );
        this.#assertHealthy();
        const sevMap = { 1: "error", 2: "warning", 3: "info", 4: "hint" };
        for (const item of vueDiag?.items || []) {
          const r = item.range;
          if (!r?.start) continue;
          pushDiag({
            severity: sevMap[item.severity] || "warning",
            code: item.code ?? null,
            source: item.source || "vue",
            message: item.message || "",
            file: doc.rel,
            line: r.start.line + 1,
            col: r.start.character + 1,
            endLine: (r.end?.line ?? r.start.line) + 1,
            endCol: (r.end?.character ?? r.start.character) + 1,
          });
        }
      } catch (err) {
        if (isFatalLspError(err)) throw err;
        // Surface unexpected LSP errors unless server explicitly lacks pull diagnostics (-32601).
        if (!String(err?.message || "").includes("-32601")) {
          throw err;
        }
      }
    }

    const total = items.length;
    const truncated = total > lim;
    return {
      file: doc.rel,
      total,
      truncated,
      items: truncated ? items.slice(0, lim) : items,
    };
  }

  async close() {
    this.closing = true;
    // Close vue-ls before ts-ls so vue-ls cannot issue fresh tsserver/request forwards during teardown.
    if (this.vueClient) {
      await this.vueClient.close();
    }
    if (this.tsClient) {
      await this.tsClient.close();
    }
  }
}
