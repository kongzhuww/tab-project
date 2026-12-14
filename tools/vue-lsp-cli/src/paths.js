import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const PKG_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export class CliError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

function toPosix(p) {
  return p.split(path.sep).join("/");
}

function isWithin(baseDir, candidate) {
  return candidate === baseDir || candidate.startsWith(baseDir + path.sep);
}

export function resolveProjectRoot(rootArg) {
  const raw = rootArg ? String(rootArg) : process.cwd();
  if (!raw || raw.includes("\0")) {
    throw new CliError("INVALID_ROOT", "Project root path is invalid.");
  }
  const logicalRoot = path.resolve(raw);
  let st;
  try {
    st = fs.statSync(logicalRoot);
  } catch {
    throw new CliError("ROOT_NOT_FOUND", "Project root directory does not exist.");
  }
  if (!st.isDirectory()) {
    throw new CliError("INVALID_ROOT", "Project root path is not a directory.");
  }
  const realRoot = fs.realpathSync(logicalRoot);
  return { logicalRoot, realRoot };
}

export function resolveRepoFile(rootCtx, relPath, { requireFile = true } = {}) {
  if (typeof relPath !== "string" || !relPath.trim() || relPath.includes("\0")) {
    throw new CliError("INVALID_PATH", "File path must be a non-empty relative string.");
  }
  const trimmed = relPath.trim();
  if (path.isAbsolute(trimmed)) {
    throw new CliError("INVALID_PATH", "File path must be relative to project root.");
  }
  const absLogical = path.resolve(rootCtx.realRoot, trimmed);
  if (!isWithin(rootCtx.realRoot, absLogical)) {
    throw new CliError("OUT_OF_BOUNDS", "File path escapes project root.");
  }
  if (!fs.existsSync(absLogical)) {
    throw new CliError("FILE_NOT_FOUND", `File not found inside root: ${trimmed}`);
  }
  const realTarget = fs.realpathSync(absLogical);
  if (!isWithin(rootCtx.realRoot, realTarget)) {
    throw new CliError("OUT_OF_BOUNDS", "Symlink target escapes project root.");
  }
  if (requireFile && !fs.statSync(realTarget).isFile()) {
    throw new CliError("INVALID_PATH", `Path is not a file: ${trimmed}`);
  }
  return {
    rel: toPosix(path.relative(rootCtx.realRoot, realTarget)),
    abs: realTarget,
    uri: pathToFileURL(realTarget).href,
  };
}

export function resolveTsconfig(rootCtx, tsconfigArg) {
  if (tsconfigArg) {
    const resolved = resolveRepoFile(rootCtx, tsconfigArg);
    const base = path.basename(resolved.abs);
    return {
      ...resolved,
      isStandardName: base === "tsconfig.json" || base === "jsconfig.json",
    };
  }
  for (const candidate of ["tsconfig.json", "tsconfig.ui.json"]) {
    const abs = path.join(rootCtx.realRoot, candidate);
    if (fs.existsSync(abs)) {
      const resolved = resolveRepoFile(rootCtx, candidate);
      return {
        ...resolved,
        isStandardName: candidate === "tsconfig.json",
      };
    }
  }
  return null;
}

export function toRelativeFromUriOrPath(rootCtx, uriOrPath) {
  if (!uriOrPath || typeof uriOrPath !== "string") {
    return { external: true, rel: null };
  }
  let fsPath = uriOrPath;
  if (uriOrPath.startsWith("file://")) {
    try {
      fsPath = fileURLToPath(uriOrPath);
    } catch {
      return { external: true, rel: null };
    }
  }
  const normalized = path.resolve(fsPath);
  if (isWithin(rootCtx.realRoot, normalized)) {
    return { external: false, rel: toPosix(path.relative(rootCtx.realRoot, normalized)) };
  }
  if (isWithin(rootCtx.logicalRoot, normalized)) {
    return { external: false, rel: toPosix(path.relative(rootCtx.logicalRoot, normalized)) };
  }
  return { external: true, rel: null };
}

export function getLocalDependencyPaths() {
  const nm = path.join(PKG_ROOT, "node_modules");
  return {
    packageRoot: PKG_ROOT,
    tsLanguageServerBin: path.join(nm, "typescript-language-server", "lib", "cli.mjs"),
    vueLanguageServerBin: path.join(nm, "@vue", "language-server", "bin", "vue-language-server.js"),
    vuePluginDir: path.join(nm, "@vue", "typescript-plugin"),
    tsdkDir: path.join(nm, "typescript", "lib"),
    typescriptEntry: path.join(nm, "typescript", "lib", "typescript.js"),
  };
}
