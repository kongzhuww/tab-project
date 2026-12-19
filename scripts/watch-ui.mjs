import { build } from "vite";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { cleanGenerated } from "./clean-generated.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const configs = ["vite.ui.config.ts", "vite.sandbox.config.ts"];
const [uiWatcher, sandboxWatcher] = await Promise.all(configs.map((name) => build({
  configFile: resolve(root, name),
  build: { watch: {} }
})));

let cleaning = false;
let pendingClean = false;
function scheduleClean() {
  if (cleaning) {
    pendingClean = true;
    return;
  }
  cleaning = true;
  void cleanGenerated({ root })
    .catch((error) => console.error("[clean-generated]", error))
    .finally(() => {
      cleaning = false;
      if (pendingClean) {
        pendingClean = false;
        scheduleClean();
      }
    });
}

if (uiWatcher && typeof uiWatcher.on === "function") {
  uiWatcher.on("event", (event) => {
    if (event?.code === "END") scheduleClean();
  });
}

async function close() {
  await Promise.all([uiWatcher, sandboxWatcher].map((watcher) => watcher?.close?.()));
}
process.once("SIGINT", () => { void close().finally(() => process.exit(0)); });
process.once("SIGTERM", () => { void close().finally(() => process.exit(0)); });
