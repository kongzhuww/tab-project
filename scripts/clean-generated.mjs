import { existsSync } from "node:fs";
import { readdir, readFile, unlink, writeFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const defaultRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function toPosix(value) {
  return value.split(path.sep).join("/");
}

function isWithin(parent, child) {
  const rel = path.relative(parent, child);
  return rel === "" || (rel !== ".." && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel));
}

async function listFiles(dir) {
  if (!existsSync(dir)) return [];
  const entries = await readdir(dir, { withFileTypes: true });
  return entries.filter((entry) => entry.isFile()).map((entry) => entry.name);
}

function resolveManagedReference(rawValue, fromFile, generatedDir, { relativeBare = false } = {}) {
  let value = rawValue.trim();
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
    value = value.slice(1, -1).trim();
  }
  if (!value) return null;
  // External URLs, data/blob URLs, fragments, and CSS functions are never local generated files.
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(value)) return null;
  if (/^[a-z-]+\(/i.test(value)) return null;
  const pathPart = value.split(/[?#]/, 1)[0];
  if (!pathPart) return null;
  let abs;
  if (pathPart.startsWith("/generated/")) {
    abs = path.resolve(generatedDir, pathPart.slice("/generated/".length));
  } else if (pathPart.startsWith("/")) {
    // Other root-relative URLs (for example extension /assets/...) are outside generated management.
    return null;
  } else if (pathPart.startsWith("./") || pathPart.startsWith("../")) {
    abs = path.resolve(path.dirname(fromFile), pathPart);
  } else if (relativeBare) {
    abs = path.resolve(path.dirname(fromFile), pathPart);
  } else {
    return null;
  }
  if (!isWithin(generatedDir, abs)) return null;
  const rel = toPosix(path.relative(generatedDir, abs));
  return rel && rel !== "." ? rel : null;
}

export async function cleanGenerated(options = {}) {
  const root = options.root || defaultRoot;
  const generatedDir = options.generatedDir ? path.resolve(options.generatedDir) : path.join(root, "generated");
  const purgeAll = Boolean(options.purgeAll);
  const dryRun = Boolean(options.dryRun);
  const force = Boolean(options.force);
  const log = options.log || console.log;
  const warn = options.warn || console.warn;

  if (!existsSync(generatedDir)) {
    log("No generated directory found.");
    return { ok: true, skipped: true };
  }

  const chunksDir = path.join(generatedDir, "chunks");
  const assetsDir = path.join(generatedDir, "assets");
  const chunkFiles = await listFiles(chunksDir);
  const assetFiles = await listFiles(assetsDir);
  const chunkSet = new Set(chunkFiles);
  const assetSet = new Set(assetFiles);

  let buildInfo = {};
  const buildInfoPath = path.join(generatedDir, "build-info.json");
  if (existsSync(buildInfoPath)) {
    try {
      const parsed = JSON.parse(await readFile(buildInfoPath, "utf8"));
      if (parsed && typeof parsed === "object") buildInfo = parsed;
    } catch {
      warn("[clean-generated] Ignoring unreadable build-info.json");
    }
  }
  const previousReachable = new Set(
    (Array.isArray(buildInfo.previousReachable) ? buildInfo.previousReachable : []).filter(
      (entry) => typeof entry === "string" && (entry.startsWith("chunks/") || entry.startsWith("assets/")),
    ),
  );

  const reachable = new Set();
  const missing = new Set();
  const visited = new Set();
  const queue = [];

  const enqueue = (file) => {
    if (visited.has(file)) return;
    queue.push(file);
  };

  for (const name of await listFiles(generatedDir)) {
    if (name.endsWith(".js") || name.endsWith(".css")) enqueue(path.join(generatedDir, name));
  }

  const jsPathPattern = /(["'`])((?:\.{1,2}\/|\/generated\/)[^"'`\r\n]+?)\1/g;
  const cssUrlPattern = /url\(\s*("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^)"'\s]+)\s*\)/g;

  while (queue.length > 0) {
    const file = queue.shift();
    if (visited.has(file)) continue;
    visited.add(file);

    if (file.endsWith(".js")) {
      const content = await readFile(file, "utf8");
      for (const match of content.matchAll(jsPathPattern)) {
        const rawValue = match[2];
        if (!rawValue || rawValue.includes("${")) continue;
        const ref = resolveManagedReference(rawValue, file, generatedDir);
        if (!ref) continue;
        if (ref.startsWith("chunks/")) {
          const name = ref.slice("chunks/".length);
          if (!chunkSet.has(name)) {
            missing.add(ref);
            continue;
          }
          reachable.add(ref);
          enqueue(path.join(chunksDir, name));
        } else if (ref.startsWith("assets/")) {
          const name = ref.slice("assets/".length);
          if (!assetSet.has(name)) {
            missing.add(ref);
            continue;
          }
          reachable.add(ref);
          enqueue(path.join(assetsDir, name));
        }
      }
    } else if (file.endsWith(".css")) {
      const content = await readFile(file, "utf8");
      const seenUrls = new Set();
      for (const match of content.matchAll(cssUrlPattern)) {
        const ref = resolveManagedReference(match[1], file, generatedDir, { relativeBare: true });
        if (!ref || seenUrls.has(ref)) continue;
        seenUrls.add(ref);
        const abs = path.join(generatedDir, ref);
        if (!existsSync(abs)) {
          missing.add(ref);
          continue;
        }
        if (ref.startsWith("assets/")) {
          const name = ref.slice("assets/".length);
          if (assetSet.has(name)) {
            reachable.add(ref);
            enqueue(abs);
          }
        }
      }
    }
  }

  if (missing.size > 0) {
    const list = [...missing].sort();
    console.error(`[clean-generated] Missing references: ${list.slice(0, 20).join(", ")}${list.length > 20 ? ` (+${list.length - 20} more)` : ""}`);
    return { ok: false, missing: list, removed: 0, retainedPrevious: 0 };
  }

  const keep = new Set(reachable);
  if (!purgeAll) {
    for (const entry of previousReachable) {
      if (entry.startsWith("chunks/") && chunkSet.has(entry.slice("chunks/".length))) keep.add(entry);
      if (entry.startsWith("assets/") && assetSet.has(entry.slice("assets/".length))) keep.add(entry);
    }
  }

  let removed = 0;
  let removedBytes = 0;
  let retainedPrevious = 0;
  for (const [dir, files, prefix] of [
    [chunksDir, chunkFiles, "chunks/"],
    [assetsDir, assetFiles, "assets/"],
  ]) {
    if (!existsSync(dir)) continue;
    for (const name of files) {
      if (keep.has(prefix + name)) continue;
      const filePath = path.join(dir, name);
      if (!dryRun) {
        try {
          const info = await stat(filePath);
          removedBytes += info.size;
          await unlink(filePath);
        } catch {
          continue;
        }
      }
      removed++;
    }
  }
  for (const entry of previousReachable) {
    if (keep.has(entry) && !reachable.has(entry)) retainedPrevious++;
  }

  if (!dryRun) {
    const nextInfo = {
      ...buildInfo,
      reachableFiles: [...reachable].sort(),
      previousReachable: [],
    };
    await writeFile(buildInfoPath, JSON.stringify(nextInfo) + "\n", "utf8");
  }

  const activeCount = [...reachable].filter((entry) => entry.startsWith("chunks/")).length;
  const activeAssets = [...reachable].filter((entry) => entry.startsWith("assets/")).length;
  const summary = {
    ok: true,
    verifiedChunks: chunkFiles.length,
    verifiedAssets: assetFiles.length,
    activeChunks: activeCount,
    activeAssets,
    removed,
    removedBytes,
    retainedPrevious,
    dryRun,
  };
  if (!dryRun) {
    log(
      `Verified ${chunkFiles.length} chunks and ${assetFiles.length} assets. Active: ${activeCount} chunks, ${activeAssets} assets. Cleaned: ${removed}${retainedPrevious ? `, Retained previous: ${retainedPrevious}` : ""}.`,
    );
  } else {
    log(JSON.stringify(summary, null, 2));
  }
  return summary;
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const args = process.argv.slice(2);
  const rootArg = args.indexOf("--root");
  const dirArg = args.includes("--generated-dir")
    ? args[args.indexOf("--generated-dir") + 1]
    : rootArg !== -1
      ? args[rootArg + 1]
      : undefined;
  const generatedDir = dirArg && !dirArg.startsWith("--") ? path.resolve(dirArg) : undefined;
  const result = await cleanGenerated({
    generatedDir,
    purgeAll: args.includes("--purge-all"),
    dryRun: args.includes("--dry-run"),
    force: args.includes("--force") || args.includes("--all"),
  });
  if (!result.ok) process.exitCode = 1;
}
