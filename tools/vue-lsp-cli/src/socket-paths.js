import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { CliError } from "./paths.js";

const MAX_UNIX_SOCKET_BYTES = 100;

export function getTempBase(sourceEnv = process.env) {
  const rawTmp = sourceEnv?.TMPDIR;
  if (typeof rawTmp === "string") {
    const trimmed = rawTmp.trim();
    if (trimmed && path.isAbsolute(trimmed)) {
      return path.resolve(trimmed);
    }
  }
  return path.resolve(os.tmpdir());
}

export function getDefaultRuntimeDir(rootCtx, tsconfig, sourceEnv = process.env) {
  const tmpBase = getTempBase(sourceEnv);
  const uid = typeof process.getuid === "function" ? process.getuid() : "u";
  const key = `${rootCtx.realRoot}\0${tsconfig?.rel || ""}`;
  const hash = crypto.createHash("sha256").update(key).digest("hex").slice(0, 12);
  return path.join(tmpBase, `vlc-${uid}-${hash}`);
}

export function resolveSocketPath({
  rootCtx,
  tsconfig,
  socketArg,
  runtimeDirArg,
  sourceEnv = process.env,
}) {
  let socketPath;
  if (socketArg !== undefined && socketArg !== null && socketArg !== "") {
    const raw = String(socketArg).trim();
    if (!raw || raw.includes("\0")) {
      throw new CliError("INVALID_SOCKET_PATH", "Socket path is invalid.");
    }
    if (/^[a-z]+:\/\//i.test(raw) || /^\d+\.\d+\.\d+\.\d+:\d+$/.test(raw) || /^[^/\\]+:\d+$/.test(raw)) {
      throw new CliError("INVALID_SOCKET_PATH", "Only local Unix socket paths are allowed.");
    }
    socketPath = path.resolve(raw);
  } else if (runtimeDirArg !== undefined && runtimeDirArg !== null && runtimeDirArg !== "") {
    const rawDir = String(runtimeDirArg).trim();
    if (!rawDir || rawDir.includes("\0")) {
      throw new CliError("INVALID_SOCKET_PATH", "Runtime directory path is invalid.");
    }
    socketPath = path.join(path.resolve(rawDir), "lsp.sock");
  } else {
    socketPath = path.join(getDefaultRuntimeDir(rootCtx, tsconfig, sourceEnv), "lsp.sock");
  }

  if (Buffer.byteLength(socketPath, "utf8") > MAX_UNIX_SOCKET_BYTES) {
    throw new CliError(
      "INVALID_SOCKET_PATH",
      `Unix socket path exceeds ${MAX_UNIX_SOCKET_BYTES} bytes (${Buffer.byteLength(socketPath, "utf8")} bytes).`
    );
  }
  return socketPath;
}

export function ensurePrivateSocketDir(dirPath) {
  if (fs.existsSync(dirPath)) {
    const st = fs.lstatSync(dirPath);
    if (st.isSymbolicLink() || !st.isDirectory()) {
      throw new CliError("INSECURE_SOCKET_DIR", "Socket directory must be a real directory, not a symlink.");
    }
    if (typeof process.getuid === "function" && st.uid !== process.getuid()) {
      throw new CliError("INSECURE_SOCKET_DIR", "Socket directory must be owned by the current user.");
    }
    fs.chmodSync(dirPath, 0o700);
  } else {
    fs.mkdirSync(dirPath, { recursive: true, mode: 0o700 });
    fs.chmodSync(dirPath, 0o700);
  }

  const verified = fs.lstatSync(dirPath);
  if ((verified.mode & 0o077) !== 0) {
    throw new CliError("INSECURE_SOCKET_DIR", "Socket directory permissions must be 0700.");
  }
}

export function assertPrivateSocketForClient(socketPath) {
  const dirPath = path.dirname(socketPath);
  let dirStat;
  try {
    dirStat = fs.lstatSync(dirPath);
  } catch {
    throw new CliError("DAEMON_NOT_RUNNING", "Daemon socket directory does not exist.");
  }
  if (dirStat.isSymbolicLink() || !dirStat.isDirectory()) {
    throw new CliError("INSECURE_SOCKET_DIR", "Socket directory is not a real directory.");
  }
  if (typeof process.getuid === "function" && dirStat.uid !== process.getuid()) {
    throw new CliError("INSECURE_SOCKET_DIR", "Socket directory is not owned by the current user.");
  }
  if ((dirStat.mode & 0o077) !== 0) {
    throw new CliError("INSECURE_SOCKET_DIR", "Socket directory must not be group/world accessible (require 0700).");
  }

  let sockStat;
  try {
    sockStat = fs.lstatSync(socketPath);
  } catch {
    throw new CliError("DAEMON_NOT_RUNNING", "Daemon socket does not exist.");
  }
  if (sockStat.isSymbolicLink() || !sockStat.isSocket()) {
    throw new CliError("INVALID_SOCKET_PATH", "Target path is not a Unix domain socket.");
  }
  if (typeof process.getuid === "function" && sockStat.uid !== process.getuid()) {
    throw new CliError("INSECURE_SOCKET_DIR", "Daemon socket is not owned by the current user.");
  }
}

export function cleanupSocketArtifacts(socketPath, { removeDir = false } = {}) {
  const dirPath = path.dirname(socketPath);
  for (const target of [socketPath, `${socketPath}.meta.json`]) {
    try {
      fs.rmSync(target, { force: true });
    } catch {
      // Ignore cleanup errors.
    }
  }
  if (removeDir) {
    try {
      const entries = fs.readdirSync(dirPath);
      if (entries.length === 0) {
        fs.rmdirSync(dirPath);
      }
    } catch {
      // Ignore non-empty or already removed directory.
    }
  }
}
