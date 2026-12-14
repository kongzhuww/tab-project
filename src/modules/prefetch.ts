import { getDockModule } from './registry';
import { pluginMarketController } from './market-store';
import { pageLifecycle } from '../core/page-lifecycle';

// Importing a module executes its top-level code. Idle time alone is not an
// indication that the user intends to run every installed workspace.
export function createDockPrefetch(delayMs = 150) {
  const warmed = new Set<string>();
  let stopTimer: (() => void) | null = null;
  function cancel() {
    stopTimer?.();
    stopTimer = null;
  }
  function schedule(id: string) {
    cancel();
    if (warmed.has(id)) return;
    stopTimer = pageLifecycle.registerTimeout('dock-hover-prefetch', 'mac-dock', delayMs, () => {
      stopTimer = null;
      const mod = getDockModule(id);
      if (!mod || document.hidden || !pluginMarketController.isInstalled(mod.id) ||
          mod.lifecycle.isVisible() || mod.lifecycle.canOpen?.() === false) return;
      warmed.add(id);
      void Promise.resolve().then(() => mod.loadView()).catch(() => warmed.delete(id));
    });
  }
  return { schedule, cancel };
}
