import { readonly, reactive, createApp } from "vue";

type StartupStyle = "endfield" | "rhinelab" | "astra";

function isStartupStyle(value: unknown): value is StartupStyle {
  return value === "endfield" || value === "rhinelab" || value === "astra";
}

export interface IntroController {
  update(percent: number, status?: string): void;
  finish(status?: string, forced?: boolean): void;
  skip(status?: string): void;
  notifyBootReady(): void;
  playIntro(options?: { style?: StartupStyle; force?: boolean }): Promise<void>;
  readonly enabled: boolean;
  readonly finished: boolean;
}

// 启动与设置预览使用同一组阶段，但预览给文字和完成画面留出更长时间。
const timings = {
  startup: { enter: 250, initialize: 350, load: 400, hold: 250, exit: 250 },
  preview: { enter: 500, initialize: 700, load: 800, hold: 600, exit: 400 },
};

interface IntroState {
  timing: typeof timings.startup;
  confirmed: boolean;
  enabled: boolean;
  style: StartupStyle;
  renderedProgress: number;
  targetProgress: number;
  status: string;
  finished: boolean;
  exiting: boolean;
  forced: boolean;
}

const startupStyle = localStorage.getItem("startupAnimationStyle") || localStorage.getItem("logicweaverStartupStyle") || "endfield";
// 默认不启用：只有显式为 "1" 或 "true" 才启用开屏动画
const isAnimEnabled = (() => {
  try {
    const s = localStorage.getItem("showStartupAnimation");
    const l = localStorage.getItem("logicweaverEndfieldLoader");
    const saved = s ?? l;
    return saved === "1" || saved === "true";
  } catch {
    return false;
  }
})();

const state = reactive<IntroState>({
  timing: timings.startup,
  confirmed: false,
  enabled: isAnimEnabled,
  style: isStartupStyle(startupStyle) ? startupStyle : "endfield",
  renderedProgress: 4,
  targetProgress: 4,
  status: "CORE SHELL...",
  finished: !isAnimEnabled,
  exiting: false,
  forced: false
});

let frame = 0;
let from = 4;
let animationStartedAt = performance.now();
let animationDuration = 0;
let finishHandler: ((forced: boolean) => void) | null = null;
let sequenceStarted = false;
let sequenceTimers: ReturnType<typeof setTimeout>[] = [];
let playGeneration = 0;

function clearSequenceTimers(): void {
  for (const timer of sequenceTimers) clearTimeout(timer);
  sequenceTimers = [];
}

function paint(now: number): void {
  const elapsed = now - animationStartedAt;
  const ratio = animationDuration ? Math.min(1, elapsed / animationDuration) : 1;
  const eased = ratio * ratio * (3 - 2 * ratio);
  state.renderedProgress = from + (state.targetProgress - from) * eased;
  if (ratio < 1 && !state.finished) frame = requestAnimationFrame(paint);
  else frame = 0;
}

function update(percent: number, status?: string, duration = 100): void {
  if (!state.enabled || state.finished) return;
  const value = Math.max(state.targetProgress, Math.max(4, Math.min(100, Number(percent) || 4)));
  if (status) state.status = status;
  from = state.renderedProgress;
  state.targetProgress = value;
  animationStartedAt = performance.now();
  animationDuration = duration;
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(paint);
}

function finish(status = "Ready", forced = false): void {
  if (state.finished) return;
  clearSequenceTimers();
  state.finished = true;
  state.forced = forced;
  state.status = status;
  state.targetProgress = 100;
  cancelAnimationFrame(frame);
  frame = 0;
  state.renderedProgress = 100;
  finishHandler?.(forced);
}

function skip(status = "KEYBOARD SKIP"): void {
  finish(status, true);
}

function notifyBootReady(): void {
  if (!state.enabled) {
    finish("BOOT COMPLETE", true);
  }
}

export function startIntroSequence(): void {
  if (!state.enabled || state.finished || sequenceStarted) return;
  sequenceStarted = true;
  clearSequenceTimers();

  const { enter, initialize, load, hold } = state.timing;
  const readyAt = enter + initialize + load;
  update(38, "INITIALIZING CORE SHELL...", enter);
  sequenceTimers.push(
    setTimeout(() => update(76, "SYNTHESIZING RUNTIME...", initialize), enter),
    setTimeout(() => update(100, state.style === "rhinelab" ? "VERIFYING ACCESS..." : "CONNECTING TERRA LINK...", load), enter + initialize),
    setTimeout(() => {
      cancelAnimationFrame(frame);
      frame = 0;
      state.renderedProgress = 100;
      state.confirmed = true;
      state.status = state.style === "rhinelab" ? "PERMISSION AUTHORIZED" : "TERRA LINK READY / 终端就绪";
    }, readyAt),
    setTimeout(() => finish(state.status), readyAt + hold)
  );
}

// Read the canonical preference before mounting either the intro or the SPA.
// Do not replay asynchronously after the SPA has already removed the loader.
export async function prepareStartupIntro(): Promise<void> {
  if (!document.getElementById("vue-spa-root")) return;
  try {
    const saved = await chrome.storage.local.get(["showStartupAnimation", "startupAnimationStyle"]);
    if (typeof saved.showStartupAnimation === "boolean") {
      state.enabled = saved.showStartupAnimation;
      localStorage.setItem("showStartupAnimation", state.enabled ? "1" : "0");
      localStorage.setItem("logicweaverEndfieldLoader", state.enabled ? "1" : "0");
    }
    if (isStartupStyle(saved.startupAnimationStyle)) {
      state.style = saved.startupAnimationStyle;
      localStorage.setItem("startupAnimationStyle", state.style);
    }
  } catch (error) {
    console.warn("[Intro] Startup preferences unavailable; using first-paint preference.");
  }
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.dataset.introDismissed) state.enabled = false;
  state.finished = !state.enabled;
  document.documentElement.dataset.startupStyle = state.style;
  document.documentElement.classList.toggle("skip-endfield-loader", !state.enabled);
  document.body.classList.toggle("is-starting", state.enabled);
}

export const introState = readonly(state);
export const introController: IntroController = Object.freeze({
  update,
  finish,
  skip,
  notifyBootReady,
  async playIntro(options?: { style?: StartupStyle; force?: boolean }) {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const gen = ++playGeneration;
    clearSequenceTimers();
    state.timing = timings.preview;
    state.confirmed = false;
    if (isStartupStyle(options?.style)) state.style = options.style;
    if (typeof document !== "undefined") {
      document.documentElement.dataset.startupStyle = state.style;
      document.documentElement.classList.remove("skip-endfield-loader");
      document.body.classList.add("is-starting");
    }
    state.enabled = true;
    state.finished = false;
    state.forced = Boolean(options?.force);
    state.renderedProgress = 4;
    state.targetProgress = 4;
    sequenceStarted = false;

    // 检查是否有现有 DOM 节点；若已进入新标签页，动态创建全屏容器以供预览
    if (typeof document !== "undefined") {
      let mountEl = document.getElementById("endfield-loader");
      if (!mountEl) {
        mountEl = document.createElement("div");
        mountEl.id = "endfield-loader";
        mountEl.className = "endfield-loader notranslate";
        document.body.appendChild(mountEl);

        const { default: IntroComp } = await import("./IntroAnimation.vue");
        if (gen !== playGeneration) {
          mountEl.remove();
          return;
        }
        const app = createApp(IntroComp);
        const onComplete = () => {
          window.removeEventListener("logicweaver:intro-complete", onComplete);
          app.unmount();
          mountEl?.remove();
          document.body.classList.remove("is-starting");
        };
        window.addEventListener("logicweaver:intro-complete", onComplete, { once: true });
        app.mount(mountEl);
      }
    }

    if (gen !== playGeneration) return;
    startIntroSequence();
  },
  get enabled() { return state.enabled; },
  get finished() { return state.finished; }
});

export function registerFinishHandler(handler: (forced: boolean) => void): () => void {
  finishHandler = handler;
  if (state.finished) {
    handler(state.forced);
  }
  return () => {
    if (finishHandler === handler) finishHandler = null;
  };
}
