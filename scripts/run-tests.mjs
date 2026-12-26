import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { discoverTestFiles } from "./test-discovery.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function resolveTestArgs(args) {
  const verbose = args.includes("--verbose");
  const forwarded = args.filter(arg => arg !== "--verbose");
  const explicitReporter = forwarded.some(arg => arg === "--test-reporter" || arg.startsWith("--test-reporter="));
  return explicitReporter ? forwarded : ["--test-reporter=" + (verbose ? "spec" : "./scripts/test-reporter.mjs"), ...forwarded];
}

function main() {
  const testFiles = discoverTestFiles(root);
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
