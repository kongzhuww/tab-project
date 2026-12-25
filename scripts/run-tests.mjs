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

export function resolveTestArgs(args) {
  const verbose = args.includes("--verbose");
  const forwarded = args.filter(arg => arg !== "--verbose");
  const explicitReporter = forwarded.some(arg => arg === "--test-reporter" || arg.startsWith("--test-reporter="));
  return explicitReporter ? forwarded : ["--test-reporter=" + (verbose ? "spec" : "./scripts/test-reporter.mjs"), ...forwarded];
}

function main() {
  const testFiles = collectTestFiles(testsRoot).sort();
  if (!testFiles.length) {
    console.error("No *.test.mjs files found under tests/");
    return 1;
  }
  const res = spawnSync(process.execPath, ["--test", ...resolveTestArgs(process.argv.slice(2)), ...testFiles], {
    cwd: root,
    stdio: "inherit",
  });
  if (res.error) console.error(res.error.message);
  return res.status ?? 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main());
