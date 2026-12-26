import { computed, onBeforeUnmount } from "vue";
import { watchLocalStorageKeys } from "../core/storage-repo";
import { createReadResource } from "../sdk/data/read-resource";
import { GitHubReadError } from "./api-client";

// 每个使用者独立持有快照，不把 Token 或仓库数据写进全局缓存。
export function useRepositorySnapshot<T extends { repos: unknown[]; warning: string }>(
  load: (signal: AbortSignal) => Promise<T>,
  onAccountChange: () => void
) {
  let scope = Symbol();
  const resource = createReadResource({
    timeoutMs: 150000,
    load: (_key: string, signal) => load(signal),
    classify: data => data.warning ? "partial" : data.repos.length ? "ready" : "empty",
    failure(error) {
      const known = error instanceof GitHubReadError;
      return {
        message: known ? error.message : "GitHub 仓库读取失败或超时，请重试。",
        unauthorized: known && ["auth", "account", "forbidden", "not-found"].includes(error.kind)
      };
    }
  });
  function reset() {
    scope = Symbol();
    resource.reset();
  }
  const unwatch = watchLocalStorageKeys(["ghUser", "ghToken"], () => {
    reset();
    onAccountChange();
  });
  onBeforeUnmount(() => { unwatch(); reset(); });
  return {
    data: computed(() => resource.state.data),
    loading: computed(() => resource.loading),
    error: computed(() => resource.state.error),
    phase: computed(() => resource.state.phase),
    refresh: () => resource.read(scope, "repos", true),
    reset
  };
}
