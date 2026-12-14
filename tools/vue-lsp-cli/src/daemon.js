import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { HybridLspSession } from "./hybrid-session.js";
import { CliError, resolveProjectRoot, resolveTsconfig } from "./paths.js";
import {
  assertPrivateSocketForClient,
  cleanupSocketArtifacts,
  ensurePrivateSocketDir,
  resolveSocketPath,
} from "./socket-paths.js";

const CLI_BIN_PATH = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../bin/vue-lsp-cli.js");

const ALLOWED_QUERY_CMDS = new Set([
  "definition",
  "references",
  "implementations",
  "symbol",
  "outline",
  "diagnostics",
]);

const FORBIDDEN_CLIENT_KEYS = ["root", "tsconfig", "cwd", "env"];
const MAX_SOCKET_LINE_BYTES = 1048576;

export function normalizeIdleMs(idleMs, fallback = 300000) {
  if (idleMs === undefined || idleMs === null || idleMs === "") return fallback;
  const n = Number(idleMs);
  if (!Number.isFinite(n) || n < 100 || n > 86400000) {
    throw new CliError("INVALID_IDLE_MS", "idleMs must be between 100 and 86400000.");
  }
  return Math.round(n);
}

function formatError(err) {
  return {
    code: err instanceof CliError ? err.code : "INTERNAL_ERROR",
    message: err?.message || String(err),
  };
}

export async function dispatchSessionCommand(session, cmd, params) {
  switch (cmd) {
    case "definition":
      return session.definition(params);
    case "references":
      return session.references(params);
    case "implementations":
      return session.implementations(params);
    case "symbol":
      return session.symbol(params);
    case "outline":
      return session.outline(params);
    case "diagnostics":
      return session.diagnostics(params);
    default:
      throw new CliError("UNKNOWN_COMMAND", `Unknown command: ${cmd}`);
  }
}

export function queryDaemonSocket(socketPath, payload, { timeoutMs = 45000 } = {}) {
  assertPrivateSocketForClient(socketPath);
  return new Promise((resolve, reject) => {
    const reqId = payload.id ?? 1;
    let settled = false;
    let buf = "";

    const sock = net.createConnection(socketPath);
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      sock.destroy();
      reject(new CliError("TIMEOUT", `Daemon request '${payload.cmd}' timed out after ${timeoutMs}ms.`));
    }, timeoutMs);

    const finishErr = (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      sock.destroy();
      reject(err);
    };

    sock.on("error", (err) => {
      if (err?.code === "ECONNREFUSED" || err?.code === "ENOENT") {
        finishErr(new CliError("DAEMON_NOT_RUNNING", "Daemon is not accepting connections."));
      } else {
        finishErr(new CliError("SOCKET_ERROR", `Daemon socket error: ${err.message}`));
      }
    });

    sock.on("connect", () => {
      try {
        sock.write(JSON.stringify({ ...payload, id: reqId }) + "\n");
      } catch (err) {
        finishErr(new CliError("SOCKET_ERROR", `Failed to write daemon request: ${err.message}`));
      }
    });

    sock.on("data", (chunk) => {
      buf += chunk.toString("utf8");
      if (Buffer.byteLength(buf, "utf8") > MAX_SOCKET_LINE_BYTES * 2) {
        finishErr(new CliError("RESPONSE_TOO_LARGE", "Daemon response exceeded limit."));
        return;
      }
      const nl = buf.indexOf("\n");
      if (nl === -1) return;
      const line = buf.slice(0, nl).trim();
      if (!line) return;
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      sock.end();
      try {
        resolve(JSON.parse(line));
      } catch {
        reject(new CliError("INVALID_JSON", "Daemon returned malformed JSON."));
      }
    });

    sock.on("end", () => {
      if (!settled) {
        finishErr(new CliError("SOCKET_CLOSED", "Daemon closed connection before responding."));
      }
    });
  });
}

async function isSocketAlive(socketPath) {
  try {
    assertPrivateSocketForClient(socketPath);
    const res = await queryDaemonSocket(socketPath, { id: 1, cmd: "ping" }, { timeoutMs: 1500 });
    return Boolean(res?.ok && res?.data?.ready);
  } catch {
    return false;
  }
}

export async function runDaemonServer({
  root,
  tsconfig,
  socketPath,
  idleMs = 300000,
  timeoutMs = 45000,
  startupTimeoutMs,
  limit,
  maxBytes,
} = {}) {
  const rootCtx = resolveProjectRoot(root);
  const resolvedTsconfig = resolveTsconfig(rootCtx, tsconfig);
  const resolvedSocket = resolveSocketPath({
    rootCtx,
    tsconfig: resolvedTsconfig,
    socketArg: socketPath,
  });
  const idleBudget = normalizeIdleMs(idleMs, 300000);
  const dirPath = path.dirname(resolvedSocket);

  ensurePrivateSocketDir(dirPath);

  if (fs.existsSync(resolvedSocket)) {
    const alive = await isSocketAlive(resolvedSocket);
    if (alive) {
      throw new CliError("DAEMON_ALREADY_RUNNING", `Daemon already running at ${resolvedSocket}`);
    }
    cleanupSocketArtifacts(resolvedSocket, { removeDir: false });
  }

  const session = new HybridLspSession({
    root: rootCtx.realRoot,
    tsconfig: resolvedTsconfig?.rel,
    timeoutMs,
    startupTimeoutMs,
  });

  await session.ensureStarted(session.startupTimeoutMs);

  const startedAt = Date.now();
  let shuttingDown = false;
  let idleTimer = null;
  let inFlightRequests = 0;
  let totalRequests = 0;
  let activeConnections = new Set();
  let queue = Promise.resolve();
  let server = null;

  const runSerialized = (fn) => {
    const p = queue.then(fn, fn);
    queue = p.then(
      () => undefined,
      () => undefined
    );
    return p;
  };

  const resetIdleTimer = () => {
    if (idleTimer) {
      clearTimeout(idleTimer);
      idleTimer = null;
    }
    if (shuttingDown || inFlightRequests > 0) return;
    idleTimer = setTimeout(() => {
      if (!shuttingDown && inFlightRequests === 0) {
        void shutdownDaemon("idle_timeout");
      }
    }, idleBudget);
  };

  const shutdownDaemon = async (reason = "shutdown") => {
    if (shuttingDown) return;
    shuttingDown = true;
    if (idleTimer) {
      clearTimeout(idleTimer);
      idleTimer = null;
    }
    if (server) {
      await new Promise((resolve) => {
        try {
          server.close(() => resolve());
        } catch {
          resolve();
        }
        setTimeout(resolve, 200).unref();
      });
    }
    for (const sock of activeConnections) {
      try {
        sock.destroy();
      } catch {
        // Ignore socket destroy errors.
      }
    }
    activeConnections.clear();
    await session.close();
    cleanupSocketArtifacts(resolvedSocket, { removeDir: true });
    process.removeListener("SIGINT", onSig);
    process.removeListener("SIGTERM", onSig);
    if (reason === "signal" || reason === "idle_timeout") {
      process.exitCode = 0;
    }
  };

  const onSig = () => {
    void shutdownDaemon("signal");
  };
  process.on("SIGINT", onSig);
  process.on("SIGTERM", onSig);

  const handleRequestObj = async (req) => {
    const id = req?.id ?? null;
    const cmd = req?.cmd;
    const t0 = performance.now();

    if (!req || typeof req !== "object" || Array.isArray(req)) {
      return { id, ok: false, error: { code: "INVALID_REQUEST", message: "Request must be a JSON object." } };
    }

    for (const forbidden of FORBIDDEN_CLIENT_KEYS) {
      if (Object.hasOwn(req, forbidden)) {
        return {
          id,
          ok: false,
          error: {
            code: "FORBIDDEN_OVERRIDE",
            message: `Daemon ${forbidden} is fixed and cannot be overridden by clients.`,
          },
        };
      }
    }

    if (cmd === "ping") {
      return {
        id,
        ok: true,
        ms: Number((performance.now() - t0).toFixed(1)),
        data: {
          ready: true,
          pid: process.pid,
          root: rootCtx.realRoot,
          tsconfig: resolvedTsconfig?.rel || null,
          startupMs: session.startupMs ?? 0,
          rebuilds: session.rebuilds,
          uptimeMs: Date.now() - startedAt,
        },
      };
    }

    if (cmd === "status") {
      return {
        id,
        ok: true,
        ms: Number((performance.now() - t0).toFixed(1)),
        data: {
          running: true,
          ready: true,
          pid: process.pid,
          socket: resolvedSocket,
          root: rootCtx.realRoot,
          tsconfig: resolvedTsconfig?.rel || null,
          uptimeMs: Date.now() - startedAt,
          idleMs: idleBudget,
          activeConnections: activeConnections.size,
          inFlightRequests,
          totalRequests,
          rebuilds: session.rebuilds,
          startupMs: session.startupMs ?? 0,
        },
      };
    }

    if (cmd === "shutdown") {
      setImmediate(() => {
        void shutdownDaemon("rpc_shutdown");
      });
      return {
        id,
        ok: true,
        ms: Number((performance.now() - t0).toFixed(1)),
        data: { closed: true, socket: resolvedSocket },
      };
    }

    if (!ALLOWED_QUERY_CMDS.has(cmd)) {
      return {
        id,
        ok: false,
        ms: Number((performance.now() - t0).toFixed(1)),
        error: { code: "FORBIDDEN_COMMAND", message: `Command '${String(cmd)}' is not allowed on daemon.` },
      };
    }

    if (!req.file) {
      return {
        id,
        ok: false,
        ms: Number((performance.now() - t0).toFixed(1)),
        error: { code: "INVALID_ARGS", message: "file (relative to root) is required." },
      };
    }

    inFlightRequests++;
    if (idleTimer) {
      clearTimeout(idleTimer);
      idleTimer = null;
    }
    try {
      const reqTimeout = req.timeoutMs ?? timeoutMs;
      const data = await runSerialized(async () => {
        await session.ensureFresh({ targetRel: req.file, timeoutMs: reqTimeout });
        return dispatchSessionCommand(session, cmd, {
          file: req.file,
          line: req.line,
          col: req.col,
          name: req.name,
          includeDeclaration: Boolean(req.includeDeclaration),
          followBarrel: Boolean(req.followBarrel),
          limit: req.limit ?? limit,
          maxBytes: req.maxBytes ?? maxBytes,
          timeoutMs: reqTimeout,
        });
      });
      return {
        id,
        ok: true,
        ms: Number((performance.now() - t0).toFixed(1)),
        data,
      };
    } catch (err) {
      return {
        id,
        ok: false,
        ms: Number((performance.now() - t0).toFixed(1)),
        error: formatError(err),
      };
    } finally {
      inFlightRequests = Math.max(0, inFlightRequests - 1);
      resetIdleTimer();
    }
  };

  server = net.createServer((sock) => {
    if (shuttingDown) {
      sock.destroy();
      return;
    }
    activeConnections.add(sock);
    let buf = "";

    const writeResp = (obj) => {
      if (!sock.destroyed && sock.writable) {
        try {
          sock.write(JSON.stringify(obj) + "\n");
        } catch {
          // Ignore client write errors on disconnect.
        }
      }
    };

    sock.on("error", () => {
      activeConnections.delete(sock);
    });

    sock.on("close", () => {
      activeConnections.delete(sock);
    });

    sock.on("data", (chunk) => {
      buf += chunk.toString("utf8");
      if (Buffer.byteLength(buf, "utf8") > MAX_SOCKET_LINE_BYTES) {
        writeResp({
          id: null,
          ok: false,
          error: { code: "REQUEST_TOO_LARGE", message: "Request line exceeded 1 MiB limit." },
        });
        sock.destroy();
        return;
      }

      while (true) {
        const nl = buf.indexOf("\n");
        if (nl === -1) break;
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (!line) continue;

        let req;
        try {
          req = JSON.parse(line);
        } catch {
          writeResp({
            id: null,
            ok: false,
            error: { code: "INVALID_JSON", message: "Invalid JSON request line." },
          });
          continue;
        }

        totalRequests++;
        resetIdleTimer();
        void handleRequestObj(req).then((resp) => writeResp(resp));
      }
    });
  });

  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(resolvedSocket, () => {
      server.removeListener("error", reject);
      resolve();
    });
  });

  try {
    fs.chmodSync(resolvedSocket, 0o600);
  } catch {
    // Ignore chmod errors on platforms where socket permissions are fixed.
  }

  fs.writeFileSync(
    `${resolvedSocket}.meta.json`,
    JSON.stringify({
      pid: process.pid,
      socket: resolvedSocket,
      root: rootCtx.realRoot,
      tsconfig: resolvedTsconfig?.rel || null,
      idleMs: idleBudget,
      startedAt,
    }),
    { mode: 0o600 }
  );

  resetIdleTimer();
  return {
    socket: resolvedSocket,
    root: rootCtx.realRoot,
    tsconfig: resolvedTsconfig?.rel || null,
    idleMs: idleBudget,
    startupMs: session.startupMs ?? 0,
    shutdown: () => shutdownDaemon("manual"),
    waitClosed: () =>
      new Promise((resolve) => {
        server.once("close", resolve);
      }),
  };
}

export async function startDaemonDetached({
  root,
  tsconfig,
  socketPath,
  idleMs = 300000,
  timeoutMs = 45000,
  startupTimeoutMs,
} = {}) {
  const rootCtx = resolveProjectRoot(root);
  const resolvedTsconfig = resolveTsconfig(rootCtx, tsconfig);
  const resolvedSocket = resolveSocketPath({
    rootCtx,
    tsconfig: resolvedTsconfig,
    socketArg: socketPath,
  });
  const idleBudget = normalizeIdleMs(idleMs, 300000);
  const waitBudget = startupTimeoutMs ?? timeoutMs ?? 45000;

  ensurePrivateSocketDir(path.dirname(resolvedSocket));

  if (fs.existsSync(resolvedSocket)) {
    const alive = await isSocketAlive(resolvedSocket);
    if (alive) {
      const statusRes = await queryDaemonSocket(resolvedSocket, { id: 1, cmd: "status" }, { timeoutMs: 2000 });
      if (
        statusRes?.ok &&
        statusRes.data?.root === rootCtx.realRoot &&
        (statusRes.data?.tsconfig || null) === (resolvedTsconfig?.rel || null)
      ) {
        return {
          started: false,
          alreadyRunning: true,
          ready: true,
          ...statusRes.data,
        };
      }
      throw new CliError(
        "SOCKET_IN_USE",
        `Socket ${resolvedSocket} is already running for a different root or configuration.`
      );
    }
    cleanupSocketArtifacts(resolvedSocket, { removeDir: false });
  }

  const args = [
    CLI_BIN_PATH,
    "daemon",
    "--root",
    rootCtx.realRoot,
    "--socket",
    resolvedSocket,
    "--idle-ms",
    String(idleBudget),
    "--timeout-ms",
    String(timeoutMs ?? 45000),
    "--startup-timeout-ms",
    String(waitBudget),
  ];
  if (resolvedTsconfig?.rel) {
    args.push("--tsconfig", resolvedTsconfig.rel);
  }

  const child = spawn(process.execPath, args, {
    cwd: rootCtx.realRoot,
    detached: true,
    stdio: ["ignore", "ignore", "pipe"],
  });

  let stderrBuf = "";
  let childExited = null;
  child.stderr.on("data", (d) => {
    if (stderrBuf.length < 4096) stderrBuf += d.toString("utf8");
  });
  child.once("exit", (code, signal) => {
    childExited = { code, signal };
  });

  const deadline = Date.now() + waitBudget;
  while (Date.now() < deadline) {
    if (childExited) {
      throw new CliError(
        "DAEMON_START_FAILED",
        `Daemon exited during startup (code=${childExited.code}, signal=${childExited.signal}). ${stderrBuf.trim()}`
      );
    }
    if (fs.existsSync(resolvedSocket)) {
      const alive = await isSocketAlive(resolvedSocket);
      if (alive) {
        const statusRes = await queryDaemonSocket(
          resolvedSocket,
          { id: 1, cmd: "status" },
          { timeoutMs: 2000 }
        );
        child.stderr.destroy();
        child.unref();
        return {
          started: true,
          alreadyRunning: false,
          ready: true,
          ...statusRes.data,
        };
      }
    }
    await new Promise((r) => setTimeout(r, 100));
  }

  try {
    child.kill("SIGTERM");
  } catch {
    // Ignore kill error.
  }
  throw new CliError("TIMEOUT", `Daemon failed to become ready within ${waitBudget}ms.`);
}

export async function getDaemonStatus({ root, tsconfig, socketPath, timeoutMs = 5000 } = {}) {
  const rootCtx = root ? resolveProjectRoot(root) : null;
  const resolvedTsconfig = rootCtx ? resolveTsconfig(rootCtx, tsconfig) : null;
  const resolvedSocket = resolveSocketPath({
    rootCtx: rootCtx || { realRoot: process.cwd() },
    tsconfig: resolvedTsconfig,
    socketArg: socketPath,
  });

  const res = await queryDaemonSocket(resolvedSocket, { id: 1, cmd: "status" }, { timeoutMs });
  if (!res?.ok) {
    throw new CliError(res?.error?.code || "DAEMON_ERROR", res?.error?.message || "Status failed.");
  }
  if (rootCtx && res.data?.root !== rootCtx.realRoot) {
    throw new CliError("ROOT_MISMATCH", "Daemon is bound to a different project root.");
  }
  return res.data;
}

export async function stopDaemon({ root, tsconfig, socketPath, timeoutMs = 5000 } = {}) {
  const rootCtx = root ? resolveProjectRoot(root) : null;
  const resolvedTsconfig = rootCtx ? resolveTsconfig(rootCtx, tsconfig) : null;
  const resolvedSocket = resolveSocketPath({
    rootCtx: rootCtx || { realRoot: process.cwd() },
    tsconfig: resolvedTsconfig,
    socketArg: socketPath,
  });

  const statusRes = await queryDaemonSocket(resolvedSocket, { id: 1, cmd: "status" }, { timeoutMs });
  if (rootCtx && statusRes?.data?.root && statusRes.data.root !== rootCtx.realRoot) {
    throw new CliError("ROOT_MISMATCH", "Refusing to stop daemon bound to a different project root.");
  }
  const daemonPid = Number(statusRes?.data?.pid);

  const res = await queryDaemonSocket(resolvedSocket, { id: 2, cmd: "shutdown" }, { timeoutMs });
  if (!res?.ok) {
    throw new CliError(res?.error?.code || "DAEMON_ERROR", res?.error?.message || "Shutdown failed.");
  }

  const dirPath = path.dirname(resolvedSocket);
  const deadline = Date.now() + Math.min(timeoutMs, 3000);
  const isPidAlive = (pid) => {
    if (!Number.isInteger(pid) || pid <= 0) return false;
    try {
      process.kill(pid, 0);
      return true;
    } catch {
      return false;
    }
  };
  while (Date.now() < deadline) {
    const sockExists = fs.existsSync(resolvedSocket);
    const pidAlive = isPidAlive(daemonPid);
    const dirStillExists = fs.existsSync(dirPath);
    if (!sockExists && !pidAlive && !dirStillExists) break;
    // If dir has unrelated files, stop waiting once socket & PID are gone.
    if (!sockExists && !pidAlive && fs.existsSync(dirPath)) {
      try {
        if (fs.readdirSync(dirPath).length > 0) break;
      } catch {
        break;
      }
    }
    await new Promise((r) => setTimeout(r, 40));
  }
  return {
    stopped: true,
    socket: resolvedSocket,
  };
}
