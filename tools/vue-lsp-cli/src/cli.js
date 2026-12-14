import readline from "node:readline";
import { HybridLspSession } from "./hybrid-session.js";
import { CliError, resolveProjectRoot, resolveTsconfig } from "./paths.js";
import { resolveSocketPath } from "./socket-paths.js";
import {
  dispatchSessionCommand,
  getDaemonStatus,
  queryDaemonSocket,
  runDaemonServer,
  startDaemonDetached,
  stopDaemon,
} from "./daemon.js";

const HELP_TEXT = `vue-lsp-cli - Headless Vue + TypeScript Hybrid LSP CLI

Usage:
  vue-lsp-cli <command> --root <dir> [--tsconfig <rel>] --file <rel> [options]
  vue-lsp-cli <command> (--socket <path> | --use-daemon --root <dir>) --file <rel> [options]
  vue-lsp-cli start   --root <dir> [--tsconfig <rel>] [--socket <path>] [--idle-ms <ms>]
  vue-lsp-cli status  [--socket <path> | --root <dir>] [--tsconfig <rel>]
  vue-lsp-cli stop    [--socket <path> | --root <dir>] [--tsconfig <rel>]
  vue-lsp-cli daemon  --root <dir> [--tsconfig <rel>] [--socket <path>] [--idle-ms <ms>]
  vue-lsp-cli serve   --root <dir> [--tsconfig <rel>] [--timeout-ms <ms>] [--startup-timeout-ms <ms>]

Commands:
  definition       Find definition(s) at 1-based --line --col
  references       Find references at --line --col, or .vue fileReferences when omitted
  implementations  Find implementation(s) at 1-based --line --col
  symbol           Extract symbol body in --file by --name or 1-based --line --col
  outline          List document symbol outline for --file
  diagnostics      List TS + Vue diagnostics for --file
  start            Start detached local Unix-socket daemon and wait until ready
  status           Query running daemon status, readiness, and stats
  stop             Gracefully shut down running daemon and clean socket files
  daemon           Run local Unix-socket daemon in foreground (supports auto-refresh + idle exit)
  serve            Persistent stdio JSONL server (warmed on startup, auto-refreshes files)

Options:
  --root <dir>             Project root directory (default: cwd)
  --tsconfig <rel>         Relative tsconfig path (auto-detects tsconfig.json / tsconfig.ui.json)
  --file <rel>             Relative path inside --root
  --line <n>               1-based line number
  --col <n>                1-based column number
  --name <symbol>          Symbol name or pathName for 'symbol'
  --include-declaration    Include declaration in 'references'
  --follow-barrel          Follow barrel re-exports in .vue file 'references'
  --limit <n>              Max result items (default: 100, outline: 200)
  --max-bytes <n>          Max UTF-8 bytes for 'symbol' body (default: 8192)
  --timeout-ms <n>         Per-request timeout in ms (default: 45000)
  --startup-timeout-ms <n> Startup / cold-index timeout in ms (defaults to --timeout-ms)
  --socket <path>          Explicit local Unix socket path inside private 0700 runtime dir
  --use-daemon             Resolve deterministic Unix socket for --root/--tsconfig and query daemon
  --idle-ms <n>            Daemon idle auto-exit timeout in ms (default: 300000, min: 100)
  --pretty                 Pretty-print JSON output (single-shot / lifecycle CLI)
  -h, --help               Show help
`;

export function parseArgs(argv) {
  const args = [...argv];
  if (args.length === 0 || args.includes("-h") || args.includes("--help")) {
    return { help: true };
  }
  const cmd = args.shift();
  const opts = {};
  const boolFlags = new Set(["include-declaration", "follow-barrel", "pretty", "use-daemon"]);

  while (args.length > 0) {
    const token = args.shift();
    if (!token.startsWith("--")) {
      throw new CliError("INVALID_ARGS", `Unexpected positional argument: ${token}`);
    }
    const eqIdx = token.indexOf("=");
    let key;
    let val;
    if (eqIdx !== -1) {
      key = token.slice(2, eqIdx);
      val = token.slice(eqIdx + 1);
    } else {
      key = token.slice(2);
      if (boolFlags.has(key)) {
        val = true;
      } else {
        if (args.length === 0) {
          throw new CliError("INVALID_ARGS", `Missing value for --${key}`);
        }
        val = args.shift();
      }
    }
    opts[key] = val;
  }
  return { help: false, cmd, opts };
}

export async function dispatchCommand(session, cmd, params) {
  return dispatchSessionCommand(session, cmd, params);
}

function toCamelParams(opts) {
  return {
    file: opts.file,
    line: opts.line,
    col: opts.col,
    name: opts.name,
    includeDeclaration: Boolean(opts["include-declaration"]),
    followBarrel: Boolean(opts["follow-barrel"]),
    limit: opts.limit,
    maxBytes: opts["max-bytes"],
    timeoutMs: opts["timeout-ms"],
  };
}

function formatError(err) {
  return {
    code: err instanceof CliError ? err.code : "INTERNAL_ERROR",
    message: err?.message || String(err),
  };
}

async function runServe(session, defaultLimit, defaultMaxBytes, defaultTimeoutMs, startupTimeoutMs) {
  await session.ensureStarted(startupTimeoutMs);
  const rl = readline.createInterface({
    input: process.stdin,
    crlfDelay: Infinity,
  });

  let queue = Promise.resolve();
  let shuttingDown = false;

  const writeLine = (obj) => {
    process.stdout.write(JSON.stringify(obj) + "\n");
  };

  const handleMessage = async (lineText) => {
    const trimmed = lineText.trim();
    if (!trimmed) return;
    let req;
    try {
      req = JSON.parse(trimmed);
    } catch {
      writeLine({ id: null, ok: false, error: { code: "INVALID_JSON", message: "Invalid JSON line." } });
      return;
    }

    const id = req.id ?? null;
    const cmd = req.cmd;
    const t0 = performance.now();

    if (cmd === "ping") {
      writeLine({
        id,
        ok: true,
        ms: Number((performance.now() - t0).toFixed(1)),
        data: { ready: true, startupMs: session.startupMs ?? 0 },
      });
      return;
    }

    if (cmd === "shutdown") {
      shuttingDown = true;
      await session.close();
      writeLine({
        id,
        ok: true,
        ms: Number((performance.now() - t0).toFixed(1)),
        data: { closed: true },
      });
      rl.close();
      return;
    }

    try {
      const reqTimeout = req.timeoutMs ?? defaultTimeoutMs;
      await session.ensureFresh({
        targetRel: req.file,
        timeoutMs: reqTimeout,
      });
      const params = {
        file: req.file,
        line: req.line,
        col: req.col,
        name: req.name,
        includeDeclaration: Boolean(req.includeDeclaration),
        followBarrel: Boolean(req.followBarrel),
        limit: req.limit ?? defaultLimit,
        maxBytes: req.maxBytes ?? defaultMaxBytes,
        timeoutMs: reqTimeout,
      };
      const data = await dispatchCommand(session, cmd, params);
      writeLine({
        id,
        ok: true,
        ms: Number((performance.now() - t0).toFixed(1)),
        data,
      });
    } catch (err) {
      writeLine({
        id,
        ok: false,
        ms: Number((performance.now() - t0).toFixed(1)),
        error: formatError(err),
      });
    }
  };

  for await (const line of rl) {
    if (shuttingDown) break;
    queue = queue.then(() => handleMessage(line));
    await queue;
    if (shuttingDown) break;
  }

  await session.close();
}

function writeFormatted(payload, pretty) {
  process.stdout.write(
    (pretty ? JSON.stringify(payload, null, 2) : JSON.stringify(payload)) + "\n"
  );
}

export async function main(argv = process.argv.slice(2)) {
  let parsed;
  try {
    parsed = parseArgs(argv);
  } catch (err) {
    process.stdout.write(JSON.stringify({ ok: false, error: formatError(err) }) + "\n");
    process.exitCode = 1;
    return;
  }

  if (parsed.help) {
    process.stdout.write(HELP_TEXT);
    return;
  }

  const { cmd, opts } = parsed;
  let session;
  const t0 = performance.now();

  try {
    if (cmd === "start") {
      const data = await startDaemonDetached({
        root: opts.root,
        tsconfig: opts.tsconfig,
        socketPath: opts.socket,
        idleMs: opts["idle-ms"],
        timeoutMs: opts["timeout-ms"],
        startupTimeoutMs: opts["startup-timeout-ms"],
      });
      writeFormatted({ ok: true, ms: Number((performance.now() - t0).toFixed(1)), data }, opts.pretty);
      return;
    }

    if (cmd === "status") {
      const data = await getDaemonStatus({
        root: opts.root,
        tsconfig: opts.tsconfig,
        socketPath: opts.socket,
        timeoutMs: opts["timeout-ms"] ?? 5000,
      });
      writeFormatted({ ok: true, ms: Number((performance.now() - t0).toFixed(1)), data }, opts.pretty);
      return;
    }

    if (cmd === "stop") {
      const data = await stopDaemon({
        root: opts.root,
        tsconfig: opts.tsconfig,
        socketPath: opts.socket,
        timeoutMs: opts["timeout-ms"] ?? 5000,
      });
      writeFormatted({ ok: true, ms: Number((performance.now() - t0).toFixed(1)), data }, opts.pretty);
      return;
    }

    if (cmd === "daemon") {
      const daemon = await runDaemonServer({
        root: opts.root,
        tsconfig: opts.tsconfig,
        socketPath: opts.socket,
        idleMs: opts["idle-ms"],
        timeoutMs: opts["timeout-ms"],
        startupTimeoutMs: opts["startup-timeout-ms"],
        limit: opts.limit,
        maxBytes: opts["max-bytes"],
      });
      writeFormatted(
        {
          ok: true,
          ms: Number((performance.now() - t0).toFixed(1)),
          data: {
            ready: true,
            pid: process.pid,
            socket: daemon.socket,
            root: daemon.root,
            tsconfig: daemon.tsconfig,
            idleMs: daemon.idleMs,
            startupMs: daemon.startupMs,
          },
        },
        opts.pretty
      );
      await daemon.waitClosed();
      return;
    }

    if (opts.socket || opts["use-daemon"]) {
      if (!opts.file) {
        throw new CliError("INVALID_ARGS", "--file <rel> is required.");
      }
      const rootCtx = opts.root ? resolveProjectRoot(opts.root) : null;
      const resolvedTsconfig = rootCtx ? resolveTsconfig(rootCtx, opts.tsconfig) : null;
      const resolvedSocket = resolveSocketPath({
        rootCtx: rootCtx || { realRoot: process.cwd() },
        tsconfig: resolvedTsconfig,
        socketArg: opts.socket,
      });
      const reqTimeout = opts["timeout-ms"] ?? 45000;
      if (opts.socket && rootCtx) {
        await getDaemonStatus({
          root: rootCtx.realRoot,
          tsconfig: resolvedTsconfig?.rel,
          socketPath: resolvedSocket,
          timeoutMs: Math.min(Number(reqTimeout) || 5000, 5000),
        });
      }
      const res = await queryDaemonSocket(
        resolvedSocket,
        { id: 1, cmd, ...toCamelParams(opts) },
        { timeoutMs: reqTimeout }
      );
      if (!res?.ok) {
        throw new CliError(res?.error?.code || "DAEMON_ERROR", res?.error?.message || "Daemon query failed.");
      }
      writeFormatted({ ok: true, ms: Number((performance.now() - t0).toFixed(1)), data: res.data }, opts.pretty);
      return;
    }

    session = new HybridLspSession({
      root: opts.root,
      tsconfig: opts.tsconfig,
      timeoutMs: opts["timeout-ms"],
      startupTimeoutMs: opts["startup-timeout-ms"],
    });

    if (cmd === "serve") {
      await runServe(
        session,
        opts.limit,
        opts["max-bytes"],
        opts["timeout-ms"],
        session.startupTimeoutMs
      );
      return;
    }

    if (!opts.file) {
      throw new CliError("INVALID_ARGS", "--file <rel> is required.");
    }

    const data = await dispatchCommand(session, cmd, toCamelParams(opts));
    writeFormatted({ ok: true, ms: Number((performance.now() - t0).toFixed(1)), data }, opts.pretty);
  } catch (err) {
    const payload = {
      ok: false,
      ms: Number((performance.now() - t0).toFixed(1)),
      error: formatError(err),
    };
    writeFormatted(payload, opts.pretty);
    process.exitCode = 1;
  } finally {
    if (session) {
      await session.close();
    }
  }
}
