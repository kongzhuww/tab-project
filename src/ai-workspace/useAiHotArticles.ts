import { computed, onBeforeUnmount } from "vue";
import { aiHotService } from "../services/aihot.service";
import { createReadResource } from "../sdk/data/read-resource";

export function useAiHotArticles() {
  const scope = Symbol("public-aihot");
  const initial = aiHotService.selectedFeedSnapshot();
  const resource = createReadResource({
    initial: initial.length ? { scope, key: "24h", data: initial } : undefined,
    timeoutMs: 15000,
    load: (_key: string, signal) => aiHotService.fetchSelectedArticles(signal),
    classify: items => items.length ? "ready" : "empty",
    failure(error) {
      if (error instanceof DOMException && error.name === "TimeoutError") {
        return { message: "读取超时，请刷新重试。" };
      }
      if (error instanceof Error && "status" in error && (error.status === 401 || error.status === 403)) {
        return { message: "资讯源拒绝访问，请检查授权后重试。", unauthorized: true };
      }
      return { message: "读取失败，请检查网络后重试。" };
    }
  });
  onBeforeUnmount(resource.reset);
  return {
    articles: computed(() => resource.state.data ?? []),
    phase: computed(() => resource.state.phase),
    loading: computed(() => resource.loading),
    error: computed(() => resource.state.error),
    load: () => resource.read(scope, "24h")
  };
}
