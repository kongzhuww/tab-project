import "../assets/tokens.css";
import { installPageCopyPolicy } from "../core/page-copy-policy";
installPageCopyPolicy();
import { ensureImeDocumentTracker } from "../core/ime-keyboard";
ensureImeDocumentTracker();
import { initFocusColorRuntime } from "../theme/focus-color";
initFocusColorRuntime();
import "../assets/styles.css";
import { commandRegistry } from "../core/commands";
import { createFeatureRegistry } from "../core/features";
import { installGlobalControllers } from "../core/globals";
import { registerUiCommands } from "../core/ui-commands";
import { registerUiFeatures } from "../core/ui-features";
import { bookmarksService } from "../services/bookmarks.service";
import { introController, prepareStartupIntro } from "./controller";
import { pageLifecycle } from "../core/page-lifecycle";

pageLifecycle.init("newtab");

const featureRegistry = createFeatureRegistry(commandRegistry);

installGlobalControllers(commandRegistry, featureRegistry);
registerUiCommands(commandRegistry);
registerUiFeatures(featureRegistry);

void (async () => {
  // Standalone Bilibili actions must be bound before its Vue controls become interactive.
  if (document.getElementById("vue-bili-favorites-root") && !document.getElementById("vue-spa-root")) {
    await import("../services/bilibili-channel.service");
  }
  await prepareStartupIntro();
  await featureRegistry.startEager();
  introController.notifyBootReady();
  pageLifecycle.markBootReady("bootReady");
  setTimeout(() => {
    void bookmarksService.loadBookmarks().finally(() => {
      pageLifecycle.mark("bookmarksReady");
    });
  }, 60);
})().catch((error) => console.error("[LogicWeaver] 页面启动失败", error));
window.addEventListener("pagehide", () => {
  void featureRegistry.stopAll();
  pageLifecycle.disposeAll();
}, { once: true });
