# vue-lsp-cli

Headless Vue 3 + TypeScript Hybrid LSP CLI (`typescript-language-server` + `@vue/typescript-plugin` + `@vue/language-server`).
Supports arbitrary project roots (`tsconfig.json` and `tsconfig.ui.json`), 1-based line/column positions, compact relative-path JSON output, result limits, per-request timeouts, single-shot CLI execution, a persistent stdio JSONL `serve` mode, and a local Unix-socket daemon for fast cross-CLI queries.

## Installation

Dependencies are locked in `package-lock.json` inside `tools/vue-lsp-cli/`:

```bash
cd tools/vue-lsp-cli
npm ci
```

## Single-Shot CLI

```bash
node tools/vue-lsp-cli/bin/vue-lsp-cli.js <command> \
  --root <project-dir> \
  [--tsconfig <relative-tsconfig>] \
  --file <relative-file> \
  [--line <1-based> --col <1-based>] \
  [--name <symbol-name>] \
  [--limit <n>] \
  [--max-bytes <n>] \
  [--timeout-ms <ms>] \
  [--startup-timeout-ms <ms>]
```

Commands:
- `definition` — Find definition location(s) at `--line --col`.
- `references` — Find symbol references at `--line --col`, or `.vue` file references when `--line/--col` are omitted (add `--follow-barrel` to also expand barrel re-exports, `--include-declaration` to include the declaration).
- `implementations` — Find implementation location(s) at `--line --col`.
- `symbol` — Return symbol source slice in `--file` matched by `--name` (or `pathName`) or innermost symbol containing `--line --col`, bounded by `--max-bytes`.
- `outline` — Return document symbol outline for `.ts` or `.vue`.
- `diagnostics` — Return merged TS + Vue diagnostics for `--file`.

Defaults:
- `--timeout-ms`: `45000` ms (`--startup-timeout-ms` defaults to `--timeout-ms`, allowing separate cold-start vs query budgets).
- `--limit`: `100` (`outline`: `200`).
- `--max-bytes`: `8192`.
- `--idle-ms`: `300000` ms (5 minutes idle auto-exit for `start` / `daemon`, minimum `100` ms).
- On multi-query workflows or `tsconfig.ui.json` projects, start the local daemon (`start`) + query via `--use-daemon` / `--socket`, or use `serve`.

## Local Persistent Daemon & Cross-CLI Queries

Start a detached background daemon bound to a single fixed `--root` (and optional `--tsconfig`) listening only on a local Unix domain socket inside a private `0700` temporary directory (`$TMPDIR` or `os.tmpdir()`):

```bash
# 1. Start daemon (waits until LSP warmup completes and socket is ready)
node tools/vue-lsp-cli/bin/vue-lsp-cli.js start \
  --root <project-dir> \
  [--tsconfig tsconfig.ui.json] \
  [--socket <tmp-sock-path>] \
  [--idle-ms 300000]

# 2. Check status / readiness / stats
node tools/vue-lsp-cli/bin/vue-lsp-cli.js status \
  --root <project-dir> [--tsconfig tsconfig.ui.json]
# or:
node tools/vue-lsp-cli/bin/vue-lsp-cli.js status --socket <tmp-sock-path>

# 3. Cross-CLI queries against the running daemon (fast warm queries)
node tools/vue-lsp-cli/bin/vue-lsp-cli.js references \
  --use-daemon --root <project-dir> [--tsconfig tsconfig.ui.json] \
  --file src/sdk/ui.ts --line 18 --col 22

node tools/vue-lsp-cli/bin/vue-lsp-cli.js references \
  --socket <tmp-sock-path> \
  --file src/sdk/ui/SegmentedTabs.vue --follow-barrel

# 4. Graceful stop (cleans up socket file and empty 0700 runtime directory)
node tools/vue-lsp-cli/bin/vue-lsp-cli.js stop \
  --root <project-dir> [--tsconfig tsconfig.ui.json]
```

Foreground daemon mode is also available via `vue-lsp-cli daemon --root <dir> [--socket <path>] [--idle-ms <ms>]`, emitting one `{"ok":true,"data":{"ready":true,...}}` JSON line when ready. When no active connections or in-flight requests occur for `--idle-ms`, the daemon shuts down cleanly and removes its socket artifacts.

## Persistent Stdio JSONL Mode (`serve`)

Keeps both `typescript-language-server` and `vue-language-server` warm in memory across multiple queries:

```bash
node tools/vue-lsp-cli/bin/vue-lsp-cli.js serve --root <project-dir> [--tsconfig tsconfig.ui.json]
```

Requests (one JSON object per line on `stdin`):

```json
{"id":1,"cmd":"ping"}
{"id":2,"cmd":"references","file":"src/sdk/ui.ts","line":18,"col":22,"limit":50}
{"id":3,"cmd":"references","file":"src/sdk/ui/SegmentedTabs.vue","followBarrel":true}
{"id":4,"cmd":"symbol","file":"src/core/http-timeout.ts","name":"fetchWithTimeout","maxBytes":2048}
{"id":5,"cmd":"outline","file":"src/sdk/ui/SegmentedTabs.vue"}
{"id":6,"cmd":"diagnostics","file":"src/sdk/ui/SegmentedTabs.vue"}
{"id":7,"cmd":"shutdown"}
```

Responses (one JSON object per line on `stdout`):

```json
{"id":2,"ok":true,"ms":64.2,"data":{"mode":"symbol","query":{"file":"src/sdk/ui.ts","line":18,"col":22},"total":22,"truncated":false,"externalDropped":0,"items":[...]}}
```

## Auto-Refresh, Invalidation & Limitations

1. **自动刷新与失效重建（`daemon` / `serve` 共享逻辑）**：每次查询前自动校验项目状态，不返回过期缓存：
   - **已有源码就地修改**（`.ts`/`.tsx`/`.vue`/`.js`/`.jsx`/`.mts`/`.cts`）：通过 `textDocument/didChange`（或对未打开文件补发 `didOpen`）并同步刷新 `semanticDiagnosticsSync`，无需整库重启即可立即反映到后续 `references`/`definition`/`symbol`/`outline`/`diagnostics` 查询中。
   - **文件新增/删除、或 `tsconfig*.json` / `package.json` 变更**：自动触发安全失效与会话重建（`status.data.rebuilds` 递增），确保文件集合与别名配置不残留旧缓存。
2. **`tsconfig.ui.json` 推断模式限制**：`tsserver` 仅将标准命名的 `tsconfig.json` / `jsconfig.json` 识别为 `ConfiguredProject`；当项目仅有 `tsconfig.ui.json`（或显式指定 `--tsconfig tsconfig.ui.json`）时，本工具通过 `compilerOptionsForInferredProjects` 注入编译选项，并在启动期向 `ts-ls` 预打开配置匹配的 `.ts`/`.vue` 文件（推断项目模式）。这可完整解析 `@/` 别名与跨文件 Vue 引用且不改动目标仓库，但存在两点限制：
   - 冷启动耗时与内存占用随项目文件数增加而上升（数百个文件以上建议优先使用 `start` + `--use-daemon` 常驻守护进程或保留 `45000ms` 以上启动超时）。
   - `@vue/typescript-plugin` 对非 `ConfiguredProject` 使用默认 `vueCompilerOptions`，项目自定义的 `vueCompilerOptions`（如特殊全局宏/插件配置）不会在推断模式下读取。

## Security, Minimal Permissions & Boundaries

- **Local-only Unix socket & private runtime dir**: Daemon accepts only local Unix domain socket paths (never TCP/HTTP/host:port), creates the parent runtime directory as `0700` owned by the current UID, and rejects symlinked or group/world-accessible socket directories (`INSECURE_SOCKET_DIR` / `INVALID_SOCKET_PATH`).
- **Fixed project root & command allowlist**: The daemon binds strictly to its startup `--root` and `--tsconfig`, rejects client requests containing `root`/`tsconfig`/`cwd`/`env` overrides (`FORBIDDEN_OVERRIDE`), rejects non-allowlisted commands (`FORBIDDEN_COMMAND`), verifies `--root` matches when querying or stopping by `--socket` (`ROOT_MISMATCH`), and serializes LSP execution safely across concurrent client connections.
- **Path boundaries**: Input `--file` and `--tsconfig` must be relative to `--root`; absolute paths, `..` traversal, and symlinks escaping `--root` are rejected (`INVALID_PATH` / `OUT_OF_BOUNDS`). Output paths are normalized relative to `--root`; external locations outside `--root` are filtered and counted in `externalDropped`.
- **Minimal process environment allowlist**: Spawns LSP children (`ts-ls`, `vue-ls`) with only `PATH`, `LANG`, `HOME` (scoped to `--root`), and `TMPDIR` (forwarded **only** when `TMPDIR` is a non-empty absolute path; unset/empty/relative values are omitted, and full `process.env` is never forwarded). Reads no global user config or credentials.
- **Read-only root vs. writable temp**: Read-only `--root` (`0555`) is supported for single-shot/`serve` queries with an isolated writable `TMPDIR`; note daemon sockets default under `TMPDIR` (`os.tmpdir()`).

## Tests

```bash
cd tools/vue-lsp-cli
npm test
```
