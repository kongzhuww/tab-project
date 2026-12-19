import { readdirSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const testsRoot = path.join(root, "tests");
const skipDirs = new Set(["generated", "helpers", "fixtures"]);

function collectTestFiles(dir) {
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (skipDirs.has(entry.name)) continue;
      results.push(...collectTestFiles(path.join(dir, entry.name)));
    } else if (entry.isFile() && entry.name.endsWith(".test.mjs")) {
      results.push(path.relative(root, path.join(dir, entry.name)));
    }
  }
  return results;
}

const extraArgs = process.argv.slice(2);
const testFiles = collectTestFiles(testsRoot).sort();
if (!testFiles.length) {
  console.error("No *.test.mjs files found under tests/");
  process.exit(1);
}

const res = spawnSync(process.execPath, ["--test", ...extraArgs, ...testFiles], {
  cwd: root,
  stdio: "inherit",
});

process.exit(res.status ?? 1);
