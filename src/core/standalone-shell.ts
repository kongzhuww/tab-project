import { createApp, type App as VueApp, type Component } from "vue";
import { installPageCopyPolicy } from "./page-copy-policy";
import { ensureImeDocumentTracker } from "./ime-keyboard";
import { initFocusColorRuntime } from "../theme/focus-color";
import { pageLifecycle, type PageKind } from "./page-lifecycle";

export interface StandaloneIslandSpec {
  readonly id: string;
  readonly rootId: string;
  readonly component: Component;
  readonly controller?: { setMounted?(mounted: boolean): void };
}

export function bootStandaloneShell(pageKind: PageKind, islands: readonly StandaloneIslandSpec[]): () => void {
  installPageCopyPolicy();
  ensureImeDocumentTracker();
  initFocusColorRuntime();
  pageLifecycle.init(pageKind);

  const mountedApps: Array<{ app: VueApp<Element>; controller?: { setMounted?(mounted: boolean): void } }> = [];

  for (const island of islands) {
    const root = typeof document !== "undefined" ? document.getElementById(island.rootId) : null;
    if (!root) continue;
    const fallback = root.innerHTML;
    const app = createApp(island.component);
    app.config.errorHandler = (error, _instance, info) => {
      console.error(`[StandaloneShell:${pageKind}] Feature ${island.id} failed (${info})`, error);
      root.dataset.vueError = "1";
    };
    try {
      app.mount(root);
      island.controller?.setMounted?.(true);
      mountedApps.push({ app, controller: island.controller });
    } catch (error) {
      island.controller?.setMounted?.(false);
      root.innerHTML = fallback;
      console.error(`[StandaloneShell:${pageKind}] Failed to mount ${island.id}`, error);
    }
  }

  pageLifecycle.markBootReady("bootReady");

  const dispose = () => {
    for (const item of [...mountedApps].reverse()) {
      try {
        item.controller?.setMounted?.(false);
        item.app.unmount();
      } catch {}
    }
    mountedApps.length = 0;
    pageLifecycle.disposeAll();
  };

  if (typeof window !== "undefined") {
    window.addEventListener("pagehide", dispose, { once: true });
  }

  return dispose;
}
