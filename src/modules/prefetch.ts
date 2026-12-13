import { listDockModules } from "./registry";
import { pluginMarketController } from "./market-store";

let prefetched = false;

/**
 * 空闲时按需预加载「已启用」Dock 模块的视图组件代码 (Idle Prefetching)
 * 跳过未安装/停用模块，避免把未使用的重型工作区代码提前拉入内存。
 */
export function scheduleDockModulesPrefetch(delayMs: number = 1800) {
  if (prefetched || typeof window === "undefined") return;

  const doPrefetch = () => {
    if (prefetched) return;
    prefetched = true;

    const modules = listDockModules();
    for (const mod of modules) {
      if (!pluginMarketController.isInstalled(mod.id)) continue;
      if (typeof mod.loadView === "function") {
        try {
          // 仅触发动态 import 并缓存 promise，不挂载 DOM，零额外 UI 开销
          void mod.loadView().catch(() => {});
        } catch {}
      }
    }
  };

  if ("requestIdleCallback" in window) {
    setTimeout(() => {
      window.requestIdleCallback(doPrefetch, { timeout: 4000 });
    }, delayMs);
  } else {
    setTimeout(doPrefetch, delayMs);
  }
}
