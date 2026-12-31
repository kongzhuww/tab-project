// 由 vite.ui.config.ts 在 renderChunk 阶段替换。同版本号的本地重建也可能更换切片。
const pageBuild = "__TAB_UI_BUILD_ID__";
export type RecoveryReason = "updated" | "disconnected" | "load-failed";

export function watchModuleRecovery(notify: (reason: RecoveryReason) => void): () => void {
  let disposed = false;
  let mismatch: RecoveryReason | undefined;
  let pending: Promise<void> | undefined;
  let failed = false;
  let announced = false;

  async function inspectBuild() {
    if (location.protocol !== "chrome-extension:") return;
    try {
      if (!chrome.runtime?.id) {
        mismatch = "disconnected";
        return;
      }
      const response = await fetch("/generated/build-info.json", { cache: "no-store", signal: AbortSignal.timeout(3000) });
      if (!response.ok) return;
      const { id } = await response.json();
      if (typeof id === "string" && id && id !== pageBuild) mismatch = "updated";
    } catch (error) {
      // 构建期间元数据可能短暂不可读，不能凭一次读取失败认定版本已变。
      if (/extension context invalidated/i.test(String(error))) mismatch = "disconnected";
    }
  }

  function check() {
    if (disposed || document.hidden || pending) return;
    if (mismatch && announced && !failed) return;
    pending = (mismatch ? Promise.resolve() : inspectBuild()).then(() => {
      pending = undefined;
      if (disposed || document.hidden) return;
      if (mismatch || failed) {
        announced = true;
        failed = false;
        notify(mismatch ?? "load-failed");
      }
    });
  }

  function onLoadFailure(event: Event) {
    const error = (event as Event & { payload?: unknown }).payload;
    if (!/failed to fetch dynamically imported module|importing a module script failed|unable to preload css|loading chunk .+ failed|extension context invalidated/i.test(String(error))) return;
    // 不 preventDefault：保留原模块的错误边界和重试处理。
    failed = true;
    check();
  }
  function onPageShow(event: PageTransitionEvent) {
    if (event.persisted) check();
  }
  document.addEventListener("visibilitychange", check);
  window.addEventListener("pageshow", onPageShow);
  window.addEventListener("vite:preloadError", onLoadFailure);
  return () => {
    disposed = true;
    document.removeEventListener("visibilitychange", check);
    window.removeEventListener("pageshow", onPageShow);
    window.removeEventListener("vite:preloadError", onLoadFailure);
  };
}
