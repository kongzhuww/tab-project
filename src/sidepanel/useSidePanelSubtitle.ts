import { onUnmounted, ref } from "vue";
import type { SubtitleCueItem } from "../bilibili/BiliSubtitleCuesView.vue";
import { bilibiliService } from "../services/bilibili.service";

interface SidePanelSubtitleCacheEntry {
  loading: boolean;
  error: string;
  cues: SubtitleCueItem[];
}

interface ExpandedBiliSubtitleState {
  tabId: number;
  bvid: string;
  title: string;
  loading: boolean;
  error: string;
  cues: SubtitleCueItem[];
  currentTime: number;
}

interface ScriptingExecutionResult<T> {
  result?: T;
}

interface ScriptingApi {
  executeScript<TArgs extends unknown[], TResult>(injection: {
    target: { tabId: number };
    args?: TArgs;
    func: (...args: TArgs) => TResult;
  }): Promise<ScriptingExecutionResult<TResult>[]>;
}

function getChromeScripting(): ScriptingApi | null {
  const host = (globalThis as { chrome?: { scripting?: ScriptingApi } }).chrome;
  return host?.scripting ?? null;
}

const DEFAULT_POLL_INTERVAL_MS = 450;

/**
 * 管理侧边栏 B 站标签页内联字幕的加载、缓存、进度轮询与跳转。
 * 使用 sessionGen 隔离每一次打开/关闭/卸载生命周期，避免异步返回或轮询写回已关闭或已重新打开的同名标签页会话。
 */
export function useSidePanelSubtitle(pollIntervalMs = DEFAULT_POLL_INTERVAL_MS) {
  const subtitleCache = new Map<string, SidePanelSubtitleCacheEntry>();
  const expandedBiliSub = ref<ExpandedBiliSubtitleState | null>(null);

  let pollTimer: ReturnType<typeof setInterval> | null = null;
  let sessionGen = 0;
  // 记录当前正在执行中的轮询所属代次：同一会话内避免重叠 executeScript，
  // 切换或重开会话后新代次可立即启动轮询而不被上一会话的挂起调用阻塞。
  let activePollGen = -1;

  function isSessionCurrent(gen: number, tabId: number): boolean {
    return gen === sessionGen && expandedBiliSub.value?.tabId === tabId;
  }

  function stopPoll(): void {
    if (pollTimer !== null) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  async function pollTime(tabId: number, gen: number): Promise<void> {
    if (activePollGen === gen || !isSessionCurrent(gen, tabId)) return;
    const scripting = getChromeScripting();
    if (!scripting) return;

    activePollGen = gen;
    try {
      const results = await scripting.executeScript({
        target: { tabId },
        func: () => {
          const video = document.querySelector("video") as HTMLVideoElement | null;
          return video && Number.isFinite(video.currentTime) ? video.currentTime : null;
        },
      });
      const currentTime = results?.[0]?.result;
      if (typeof currentTime === "number" && isSessionCurrent(gen, tabId) && expandedBiliSub.value) {
        expandedBiliSub.value.currentTime = currentTime;
      }
    } catch {
      // 目标标签页不可访问或已关闭时静默忽略
    } finally {
      if (activePollGen === gen) activePollGen = -1;
    }
  }

  function startPoll(tabId: number, gen: number): void {
    stopPoll();
    void pollTime(tabId, gen);
    pollTimer = setInterval(() => {
      if (!isSessionCurrent(gen, tabId)) {
        stopPoll();
        return;
      }
      void pollTime(tabId, gen);
    }, pollIntervalMs);
  }

  function closeSubtitle(): void {
    sessionGen++;
    activePollGen = -1;
    stopPoll();
    expandedBiliSub.value = null;
  }

  async function openSubtitle(tabId: number, bvid: string, title: string): Promise<void> {
    if (expandedBiliSub.value?.tabId === tabId) {
      closeSubtitle();
      return;
    }

    const gen = ++sessionGen;
    activePollGen = -1;
    const cached = subtitleCache.get(bvid);
    expandedBiliSub.value = {
      tabId,
      bvid,
      title: title || bvid,
      loading: !cached,
      error: cached?.error || "",
      cues: cached?.cues || [],
      currentTime: 0,
    };
    startPoll(tabId, gen);
    if (cached) return;

    try {
      const res = await bilibiliService.fetchVideoSubtitleDetails(bvid);
      if (!isSessionCurrent(gen, tabId) || !expandedBiliSub.value) return;
      const next: SidePanelSubtitleCacheEntry = res.ok && res.cues.length
        ? { loading: false, error: "", cues: res.cues }
        : { loading: false, error: res.reason || "该视频暂无可用字幕轨道", cues: [] };
      subtitleCache.set(bvid, next);
      expandedBiliSub.value = {
        ...expandedBiliSub.value,
        loading: false,
        error: next.error,
        cues: next.cues,
      };
    } catch (err) {
      if (isSessionCurrent(gen, tabId) && expandedBiliSub.value) {
        expandedBiliSub.value = {
          ...expandedBiliSub.value,
          loading: false,
          error: err instanceof Error ? err.message : "字幕加载失败",
        };
      }
    }
  }

  async function seekSubtitle(seconds: number): Promise<void> {
    const cur = expandedBiliSub.value;
    const scripting = getChromeScripting();
    if (!cur || !scripting) return;
    cur.currentTime = seconds;
    try {
      await scripting.executeScript({
        target: { tabId: cur.tabId },
        args: [Math.max(0, seconds - 0.1)],
        func: (targetTime: number) => {
          const video = document.querySelector("video") as HTMLVideoElement | null;
          if (video) {
            video.currentTime = targetTime;
            void video.play().catch(() => {});
          }
        },
      });
    } catch {
      // 忽略无权或已关闭的页面
    }
  }

  onUnmounted(closeSubtitle);

  return {
    expandedBiliSub,
    openSubtitle,
    closeSubtitle,
    seekSubtitle,
  };
}
