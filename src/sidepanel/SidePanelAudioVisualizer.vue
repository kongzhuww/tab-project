<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import AppIcon from "../components/AppIcon.vue";
import { AppSwitch } from "../sdk/ui";
import { canUseOffscreenAudio } from "../offscreen/audio-client";
import {
  connectOffscreenAudioSpectrum,
  type OffscreenSpectrumConnection,
  type OffscreenSpectrumStatus,
} from "../offscreen/audio-spectrum-client";
import type { SidePanelMediaChannel } from "./media-control";
import {
  createEmptyVisualizerFrame,
  DEFAULT_VISUALIZER_BAR_COUNT,
  DEFAULT_VISUALIZER_FFT_SIZE,
  DEFAULT_VISUALIZER_SMOOTHING,
  DEFAULT_WAVEFORM_POINT_COUNT,
  LocalAudioAnalyserPipeline,
  VisualizerFrameSmoother,
  type SmoothedVisualizerState,
  type VisualizerFftSize,
  type VisualizerFrame,
  type VisualizerMode,
  type VisualizerSourceKind,
} from "./audio-visualizer-engine";

const PREFS_KEY = "sp_audio_vis_prefs_v1";

const props = withDefaults(
  defineProps<{
    active: boolean;
    channel: SidePanelMediaChannel | "idle";
    playing: boolean;
    accent: string;
    sourceLabel: string;
    getLocalMediaElement?: () => HTMLMediaElement | null;
  }>(),
  {
    active: false,
    channel: "idle",
    playing: false,
    accent: "#0284c7",
    sourceLabel: "",
  }
);

const emit = defineEmits<{ (e: "notify", message: string, isError?: boolean): void }>();

interface SavedPrefs {
  enabled: boolean;
  mode: VisualizerMode;
  fftSize: VisualizerFftSize;
  smoothing: number;
}

function loadPrefs(): SavedPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const enabled = parsed.enabled !== false;
      const mode: VisualizerMode =
        parsed.mode === "waveform" || parsed.mode === "reactive" ? parsed.mode : "spectrum";
      const fftSize: VisualizerFftSize =
        parsed.fftSize === 512 || parsed.fftSize === 1024 || parsed.fftSize === 2048
          ? parsed.fftSize
          : DEFAULT_VISUALIZER_FFT_SIZE;
      const smoothing =
        typeof parsed.smoothing === "number" && parsed.smoothing >= 0.2 && parsed.smoothing <= 0.95
          ? parsed.smoothing
          : DEFAULT_VISUALIZER_SMOOTHING;
      return { enabled, mode, fftSize, smoothing };
    }
  } catch {}
  return {
    enabled: true,
    mode: "spectrum",
    fftSize: DEFAULT_VISUALIZER_FFT_SIZE,
    smoothing: DEFAULT_VISUALIZER_SMOOTHING,
  };
}

function savePrefs(prefs: SavedPrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {}
}

const initialPrefs = loadPrefs();
const enabled = ref<boolean>(initialPrefs.enabled);
const mode = ref<VisualizerMode>(initialPrefs.mode);
const fftSize = ref<VisualizerFftSize>(initialPrefs.fftSize);
const smoothing = ref<number>(initialPrefs.smoothing);
const sourceKind = ref<VisualizerSourceKind>("auto");
const tunerOpen = ref(false);
const capturingBusy = ref(false);
const corsRestricted = ref(false);
const offscreenStatus = ref<OffscreenSpectrumStatus>("idle");
const statusHint = ref("");
const bandLevels = ref({ bass: 0, mid: 0, high: 0 });
const hasLiveSignal = ref(false);

const stageRef = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);

const localPipeline = new LocalAudioAnalyserPipeline(
  DEFAULT_VISUALIZER_BAR_COUNT,
  DEFAULT_WAVEFORM_POINT_COUNT
);
const smoother = new VisualizerFrameSmoother(
  DEFAULT_VISUALIZER_BAR_COUNT,
  DEFAULT_WAVEFORM_POINT_COUNT
);

let latestOffscreenFrame: VisualizerFrame = createEmptyVisualizerFrame();
let offscreenConn: OffscreenSpectrumConnection | null = null;
let rafId: number | null = null;
let lastFrameTs = 0;
let lastTelemetryTs = 0;
let resizeObserver: ResizeObserver | null = null;
let canvasWidth = 320;
let canvasHeight = 112;
let canvasDpr = 1;
let reducedMotion = false;
let motionQuery: MediaQueryList | null = null;
let themeObserver: MutationObserver | null = null;
let cachedColors: { accent: string; heading: string; muted: string; border: string } | null = null;
let cachedSpectrumGrad: { grad: CanvasGradient; height: number; accent: string } | null = null;
let cachedWaveGrad: { grad: CanvasGradient; height: number; accent: string } | null = null;

interface ReactiveParticle {
  angle: number;
  radius: number;
  speed: number;
  size: number;
  alpha: number;
}
const PARTICLE_COUNT = 24;
const particles: ReactiveParticle[] = Array.from({ length: PARTICLE_COUNT }, (_, idx) => ({
  angle: (idx / PARTICLE_COUNT) * Math.PI * 2,
  radius: 12 + (idx % 5) * 7,
  speed: 0.35 + (idx % 4) * 0.16,
  size: 1.4 + (idx % 3) * 0.7,
  alpha: 0.35 + (idx % 4) * 0.14,
}));

const MODE_OPTIONS: Array<{ id: VisualizerMode; label: string }> = [
  { id: "spectrum", label: "频谱" },
  { id: "waveform", label: "波形" },
  { id: "reactive", label: "律动" },
];

const FFT_OPTIONS: VisualizerFftSize[] = [512, 1024, 2048];
const SMOOTHING_OPTIONS: Array<{ value: number; label: string }> = [
  { value: 0.6, label: "灵敏" },
  { value: 0.8, label: "均衡" },
  { value: 0.9, label: "丝滑" },
];

const activeSourceBadge = computed(() => {
  if (sourceKind.value === "display") return "标签页/系统音频";
  if (sourceKind.value === "mic") return "麦克风输入";
  if (props.channel === "idle") return "自动待机";
  return `自动 · ${props.sourceLabel || "内置音源"}`;
});

const showCorsCapturePrompt = computed(() => {
  if (sourceKind.value !== "auto") return false;
  if (!props.playing) return false;
  if (corsRestricted.value) return true;
  return props.channel === "bili-radio" || props.channel === "bili-video";
});

function isAudioStreamLive(): boolean {
  if (sourceKind.value === "display" || sourceKind.value === "mic") {
    return localPipeline.hasActiveStream();
  }
  if (props.playing && (props.channel === "netease" || props.channel === "siren")) {
    return !corsRestricted.value;
  }
  if (props.playing && props.getLocalMediaElement) {
    const el = props.getLocalMediaElement();
    return Boolean(el && !el.paused && !el.ended && !corsRestricted.value);
  }
  return false;
}

function invalidateCanvasVisualCache(): void {
  cachedColors = null;
  cachedSpectrumGrad = null;
  cachedWaveGrad = null;
}

function resolveCanvasColors(): {
  accent: string;
  heading: string;
  muted: string;
  border: string;
} {
  if (cachedColors) return cachedColors;
  const host = stageRef.value;
  if (!host || typeof getComputedStyle !== "function") {
    return {
      accent: props.accent || "#0284c7",
      heading: "#1e293b",
      muted: "#64748b",
      border: "#cbd5e1",
    };
  }
  const style = getComputedStyle(host);
  cachedColors = {
    accent: props.accent || style.getPropertyValue("--sp-media-accent").trim() || "#0284c7",
    heading: style.getPropertyValue("--heading").trim() || "#1e293b",
    muted: style.getPropertyValue("--muted").trim() || "#64748b",
    border: style.getPropertyValue("--border").trim() || "#cbd5e1",
  };
  return cachedColors;
}

function colorWithAlpha(cssColor: string, alpha: number): string {
  const a = Math.min(1, Math.max(0, alpha));
  const hex = cssColor.trim();
  if (hex.startsWith("#")) {
    let raw = hex.slice(1);
    if (raw.length === 3) {
      raw = raw
        .split("")
        .map((c) => c + c)
        .join("");
    }
    if (raw.length === 6) {
      const r = parseInt(raw.slice(0, 2), 16);
      const g = parseInt(raw.slice(2, 4), 16);
      const b = parseInt(raw.slice(4, 6), 16);
      if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
        return `rgba(${r}, ${g}, ${b}, ${a})`;
      }
    }
  }
  if (cssColor.startsWith("rgb(")) {
    return cssColor.replace(/^rgb\(/, "rgba(").replace(/\)$/, `, ${a})`);
  }
  if (cssColor.startsWith("rgba(")) {
    return cssColor.replace(/,\s*[\d.]+\)$/, `, ${a})`);
  }
  return `color-mix(in srgb, ${cssColor} ${Math.round(a * 100)}%, transparent)`;
}

function resizeCanvas(): void {
  const canvas = canvasRef.value;
  const stage = stageRef.value;
  if (!canvas || !stage) return;
  const rect = stage.getBoundingClientRect();
  const w = Math.max(180, Math.round(rect.width));
  const h = Math.max(88, Math.round(rect.height));
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (w === canvasWidth && h === canvasHeight && dpr === canvasDpr && canvas.width === w * dpr) {
    return;
  }
  canvasWidth = w;
  canvasHeight = h;
  canvasDpr = dpr;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  cachedSpectrumGrad = null;
  cachedWaveGrad = null;
  drawStandbyOrCurrent();
}

function drawSpectrumMode(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: SmoothedVisualizerState,
  colors: ReturnType<typeof resolveCanvasColors>
): void {
  const bins = state.bins;
  const peaks = state.peakCaps;
  const count = bins.length;
  const padX = 10;
  const baseLineY = h - 18;
  const maxBarH = Math.max(24, baseLineY - 12);
  const availW = Math.max(40, w - padX * 2);
  const slotW = availW / count;
  const barW = Math.max(2.2, slotW * 0.62);
  const radius = Math.min(3, barW / 2);

  // 微弱参考底线
  ctx.strokeStyle = colorWithAlpha(colors.border, 0.55);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padX, baseLineY + 0.5);
  ctx.lineTo(w - padX, baseLineY + 0.5);
  ctx.stroke();

  if (!cachedSpectrumGrad || cachedSpectrumGrad.height !== h || cachedSpectrumGrad.accent !== colors.accent) {
    const grad = ctx.createLinearGradient(0, baseLineY - maxBarH, 0, baseLineY);
    grad.addColorStop(0, colorWithAlpha(colors.accent, 0.96));
    grad.addColorStop(0.55, colorWithAlpha(colors.accent, 0.72));
    grad.addColorStop(1, colorWithAlpha(colors.accent, 0.34));
    cachedSpectrumGrad = { grad, height: h, accent: colors.accent };
  }
  const barGrad = cachedSpectrumGrad.grad;

  for (let i = 0; i < count; i++) {
    const val = bins[i];
    const barH = Math.max(2, val * maxBarH);
    const x = padX + i * slotW + (slotW - barW) / 2;
    const y = baseLineY - barH;

    // 柱体
    ctx.fillStyle = val > 0.015 ? barGrad : colorWithAlpha(colors.muted, 0.24);
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(x, y, barW, barH, [radius, radius, 1, 1]);
    } else {
      ctx.rect(x, y, barW, barH);
    }
    ctx.fill();

    // 倒影微光
    if (val > 0.03) {
      const refH = Math.min(11, barH * 0.22);
      ctx.fillStyle = colorWithAlpha(colors.accent, 0.16);
      ctx.fillRect(x, baseLineY + 2, barW, refH);
    }

    // 峰值保持帽
    const peak = peaks[i];
    if (peak > 0.03) {
      const peakY = Math.max(6, baseLineY - peak * maxBarH - 3);
      ctx.fillStyle = colorWithAlpha(colors.accent, 0.92);
      ctx.fillRect(x, peakY, barW, 2);
    }
  }
}

function drawWaveformMode(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: SmoothedVisualizerState,
  colors: ReturnType<typeof resolveCanvasColors>
): void {
  const wave = state.waveform;
  const count = wave.length;
  const padX = 8;
  const midY = h * 0.52;
  const amp = Math.max(16, h * 0.36);

  // 中轴基准线
  ctx.strokeStyle = colorWithAlpha(colors.border, 0.45);
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 4]);
  ctx.beginPath();
  ctx.moveTo(padX, midY);
  ctx.lineTo(w - padX, midY);
  ctx.stroke();
  ctx.setLineDash([]);

  if (count < 2) return;
  const spanW = w - padX * 2;
  const gain = state.hasSignal ? 1.35 : 1;

  const tracePath = (scale: number, phaseOffset: number) => {
    ctx.beginPath();
    let prevX = padX;
    let prevY = midY + Math.max(-1, Math.min(1, wave[0] * gain)) * amp * scale;
    ctx.moveTo(prevX, prevY);
    for (let i = 1; i < count; i++) {
      const x = padX + (i / (count - 1)) * spanW;
      const sample = wave[(i + phaseOffset) % count];
      const y = midY + Math.max(-1, Math.min(1, sample * gain)) * amp * scale;
      const cx = (prevX + x) * 0.5;
      const cy = (prevY + y) * 0.5;
      ctx.quadraticCurveTo(prevX, prevY, cx, cy);
      prevX = x;
      prevY = y;
    }
    ctx.lineTo(prevX, prevY);
  };

  // 次级回声波形
  if (state.hasSignal) {
    tracePath(0.68, 3);
    ctx.strokeStyle = colorWithAlpha(colors.accent, 0.24);
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // 主波形渐变填充
  tracePath(1, 0);
  ctx.lineTo(w - padX, midY);
  ctx.lineTo(padX, midY);
  ctx.closePath();
  if (!cachedWaveGrad || cachedWaveGrad.height !== h || cachedWaveGrad.accent !== colors.accent) {
    const grad = ctx.createLinearGradient(0, midY - amp, 0, midY + amp);
    grad.addColorStop(0, colorWithAlpha(colors.accent, 0.26));
    grad.addColorStop(0.5, colorWithAlpha(colors.accent, 0.06));
    grad.addColorStop(1, colorWithAlpha(colors.accent, 0.22));
    cachedWaveGrad = { grad, height: h, accent: colors.accent };
  }
  ctx.fillStyle = cachedWaveGrad.grad;
  ctx.fill();

  // 主波形高光描边
  tracePath(1, 0);
  ctx.strokeStyle = colorWithAlpha(colors.accent, state.hasSignal ? 0.95 : 0.42);
  ctx.lineWidth = 2;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke();
}

function drawReactiveMode(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: SmoothedVisualizerState,
  dt: number,
  colors: ReturnType<typeof resolveCanvasColors>
): void {
  const cx = w * 0.5;
  const cy = h * 0.52;
  const maxR = Math.min(w * 0.36, h * 0.42);
  const bassPulse = state.bass;
  const midEnergy = state.mid;
  const highEnergy = state.high;

  // 背景能量光晕
  const glowR = maxR * (0.85 + bassPulse * 0.65);
  const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, glowR);
  glow.addColorStop(0, colorWithAlpha(colors.accent, 0.22 + bassPulse * 0.28));
  glow.addColorStop(1, colorWithAlpha(colors.accent, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
  ctx.fill();

  // 三层频率同心声控圆环
  const rings = [
    { r: maxR * (0.42 + bassPulse * 0.28), a: 0.72, lw: 2.2 },
    { r: maxR * (0.64 + midEnergy * 0.24), a: 0.45, lw: 1.5 },
    { r: maxR * (0.86 + highEnergy * 0.2), a: 0.26, lw: 1.1 },
  ];
  for (const ring of rings) {
    ctx.strokeStyle = colorWithAlpha(colors.accent, state.hasSignal ? ring.a : 0.22);
    ctx.lineWidth = ring.lw;
    ctx.beginPath();
    ctx.arc(cx, cy, ring.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 环形放射频谱射线
  const bins = state.bins;
  const rayCount = bins.length;
  const innerBase = maxR * (0.44 + bassPulse * 0.14);
  ctx.strokeStyle = colorWithAlpha(colors.accent, state.hasSignal ? 0.86 : 0.28);
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  for (let i = 0; i < rayCount; i++) {
    const theta = (i / rayCount) * Math.PI * 2 - Math.PI / 2;
    const len = 3 + bins[i] * maxR * 0.56;
    const x1 = cx + Math.cos(theta) * innerBase;
    const y1 = cy + Math.sin(theta) * innerBase;
    const x2 = cx + Math.cos(theta) * (innerBase + len);
    const y2 = cy + Math.sin(theta) * (innerBase + len);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // 粒子扩散光场（复用固定数组，无 GC）
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const p = particles[i];
    if (state.hasSignal && !reducedMotion) {
      p.angle += p.speed * dt * (0.6 + midEnergy * 1.8);
      p.radius += dt * (10 + bassPulse * 48);
      if (p.radius > maxR * 1.35) {
        p.radius = maxR * 0.38;
      }
    }
    const px = cx + Math.cos(p.angle) * p.radius;
    const py = cy + Math.sin(p.angle) * p.radius;
    const fade = Math.max(0.08, 1 - p.radius / (maxR * 1.35));
    ctx.fillStyle = colorWithAlpha(colors.accent, p.alpha * fade * (0.35 + highEnergy * 0.9));
    ctx.beginPath();
    ctx.arc(px, py, p.size * (0.85 + bassPulse * 0.55), 0, Math.PI * 2);
    ctx.fill();
  }
}

function renderFrame(state: SmoothedVisualizerState, dt: number): void {
  const canvas = canvasRef.value;
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.save();
  ctx.scale(canvasDpr, canvasDpr);
  ctx.clearRect(0, 0, canvasWidth, canvasHeight);
  const colors = resolveCanvasColors();

  if (mode.value === "waveform") {
    drawWaveformMode(ctx, canvasWidth, canvasHeight, state, colors);
  } else if (mode.value === "reactive") {
    drawReactiveMode(ctx, canvasWidth, canvasHeight, state, dt, colors);
  } else {
    drawSpectrumMode(ctx, canvasWidth, canvasHeight, state, colors);
  }
  ctx.restore();
}

function drawStandbyOrCurrent(): void {
  const empty = smoother.step(createEmptyVisualizerFrame(), 0.016);
  renderFrame(empty, 0.016);
}

function stopRaf(): void {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

function startRafIfNeeded(): void {
  if (rafId !== null) return;
  if (!enabled.value || !props.active || (typeof document !== "undefined" && document.hidden)) return;
  lastFrameTs = performance.now();
  rafId = requestAnimationFrame(tick);
}

function readTargetFrame(): VisualizerFrame {
  if (sourceKind.value === "display" || sourceKind.value === "mic") {
    return localPipeline.sampleFrame() || createEmptyVisualizerFrame();
  }
  if (canUseOffscreenAudio() && (props.channel === "netease" || props.channel === "siren")) {
    return props.playing ? latestOffscreenFrame : createEmptyVisualizerFrame();
  }
  if (props.getLocalMediaElement) {
    const el = props.getLocalMediaElement();
    if (el && !el.paused && !el.ended) {
      const res = localPipeline.attachMediaElement(el);
      if (res.ok) {
        corsRestricted.value = false;
        return localPipeline.sampleFrame() || createEmptyVisualizerFrame();
      }
      if (res.reason === "cors-restricted") {
        corsRestricted.value = true;
      }
    }
  }
  return createEmptyVisualizerFrame();
}

function tick(now: number): void {
  rafId = null;
  if (!enabled.value || !props.active || (typeof document !== "undefined" && document.hidden)) {
    return;
  }

  const dt = Math.min(0.05, Math.max(0.004, (now - lastFrameTs) / 1000 || 0.016));
  lastFrameTs = now;

  // 若系统开启减少动画，节流到约 10fps
  if (reducedMotion && now - lastTelemetryTs < 100) {
    if (isAudioStreamLive()) {
      rafId = requestAnimationFrame(tick);
    }
    return;
  }

  const target = readTargetFrame();
  const smoothed = smoother.step(target, dt);
  renderFrame(smoothed, dt);

  if (now - lastTelemetryTs >= 85) {
    lastTelemetryTs = now;
    bandLevels.value = {
      bass: Math.round(smoothed.bass * 100),
      mid: Math.round(smoothed.mid * 100),
      high: Math.round(smoothed.high * 100),
    };
    hasLiveSignal.value = smoothed.hasSignal;
  }

  if (isAudioStreamLive() || !smoothed.settled) {
    rafId = requestAnimationFrame(tick);
  } else {
    hasLiveSignal.value = false;
    bandLevels.value = { bass: 0, mid: 0, high: 0 };
    if (sourceKind.value === "auto") {
      localPipeline.suspend();
    }
  }
}

function ensureOffscreenConnection(): void {
  if (!canUseOffscreenAudio()) return;
  if (!offscreenConn) {
    offscreenConn = connectOffscreenAudioSpectrum({
      onFrame(frame) {
        latestOffscreenFrame = frame;
        if (sourceKind.value === "auto" && props.active) {
          startRafIfNeeded();
        }
      },
      onStatus(status) {
        offscreenStatus.value = status;
        corsRestricted.value = status === "cors-restricted";
        if (status === "active" && props.active) {
          startRafIfNeeded();
        }
      },
    });
    offscreenConn.updateConfig({
      fftSize: fftSize.value,
      smoothingTimeConstant: smoothing.value,
    });
  }
}

function teardownOffscreenConnection(): void {
  if (offscreenConn) {
    offscreenConn.disconnect();
    offscreenConn = null;
  }
  latestOffscreenFrame = createEmptyVisualizerFrame();
}

function selectMode(next: VisualizerMode): void {
  mode.value = next;
  savePrefs({ enabled: enabled.value, mode: next, fftSize: fftSize.value, smoothing: smoothing.value });
  startRafIfNeeded();
  if (rafId === null && enabled.value) {
    drawStandbyOrCurrent();
  }
}

function updateFftSize(next: VisualizerFftSize): void {
  fftSize.value = next;
  savePrefs({ enabled: enabled.value, mode: mode.value, fftSize: next, smoothing: smoothing.value });
  localPipeline.setConfig({ fftSize: next });
  offscreenConn?.updateConfig({ fftSize: next });
}

function updateSmoothing(next: number): void {
  smoothing.value = next;
  savePrefs({ enabled: enabled.value, mode: mode.value, fftSize: fftSize.value, smoothing: next });
  localPipeline.setConfig({ smoothingTimeConstant: next });
  offscreenConn?.updateConfig({ smoothingTimeConstant: next });
}

function setVisualizerEnabled(next: boolean): void {
  enabled.value = next;
  savePrefs({ enabled: next, mode: mode.value, fftSize: fftSize.value, smoothing: smoothing.value });
  if (!next) {
    tunerOpen.value = false;
    stopRaf();
    teardownOffscreenConnection();
    localPipeline.releaseStream();
    localPipeline.suspend();
    sourceKind.value = "auto";
    corsRestricted.value = false;
    hasLiveSignal.value = false;
    bandLevels.value = { bass: 0, mid: 0, high: 0 };
    smoother.reset();
    return;
  }
  if (props.active) {
    if (sourceKind.value === "auto" && canUseOffscreenAudio()) {
      ensureOffscreenConnection();
    }
    requestAnimationFrame(() => resizeCanvas());
    startRafIfNeeded();
  }
}

async function switchSource(next: VisualizerSourceKind): Promise<void> {
  if (capturingBusy.value) return;
  statusHint.value = "";

  if (next === "auto") {
    localPipeline.releaseStream();
    sourceKind.value = "auto";
    corsRestricted.value = false;
    if (props.active && canUseOffscreenAudio()) {
      ensureOffscreenConnection();
      offscreenConn?.reconnect();
    }
    startRafIfNeeded();
    return;
  }

  capturingBusy.value = true;
  try {
    const onStreamEnded = () => {
      if (sourceKind.value === next) {
        sourceKind.value = "auto";
        statusHint.value = "外部音频捕获已结束";
        if (props.active && canUseOffscreenAudio()) {
          ensureOffscreenConnection();
        }
        startRafIfNeeded();
      }
    };

    const res =
      next === "display"
        ? await localPipeline.attachDisplayMedia(onStreamEnded)
        : await localPipeline.attachUserMedia(onStreamEnded);

    if (!res.ok) {
      statusHint.value = res.error || "音频源启动失败";
      emit("notify", statusHint.value, true);
      return;
    }

    sourceKind.value = next;
    corsRestricted.value = false;
    teardownOffscreenConnection();
    localPipeline.setConfig({
      fftSize: fftSize.value,
      smoothingTimeConstant: smoothing.value,
    });
    startRafIfNeeded();
    emit(
      "notify",
      next === "display" ? "已接入标签页/系统音频频谱" : "已接入麦克风实时频谱"
    );
  } finally {
    capturingBusy.value = false;
  }
}

function onVisibilityChange(): void {
  if (typeof document === "undefined") return;
  if (document.hidden || !props.active) {
    stopRaf();
    if (sourceKind.value === "auto") localPipeline.suspend();
  } else {
    if (sourceKind.value !== "auto") localPipeline.resume();
    startRafIfNeeded();
  }
}

let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

watch(
  () => [enabled.value, props.active, props.playing, props.channel] as const,
  ([isEnabled, isActive, isPlaying, ch], prev) => {
    const wasPlaying = prev?.[2];
    if (!isEnabled || !isActive) {
      stopRaf();
      teardownOffscreenConnection();
      if (sourceKind.value === "auto") {
        localPipeline.suspend();
      }
      return;
    }

    corsRestricted.value = false;
    if (sourceKind.value === "auto") {
      if (canUseOffscreenAudio()) {
        ensureOffscreenConnection();
        if (isPlaying && !wasPlaying && (ch === "netease" || ch === "siren")) {
          if (reconnectTimer) clearTimeout(reconnectTimer);
          reconnectTimer = setTimeout(() => {
            reconnectTimer = null;
            if (props.active && sourceKind.value === "auto") {
              offscreenConn?.reconnect();
            }
          }, 180);
        }
      }
    }
    startRafIfNeeded();
  },
  { immediate: true }
);

watch(
  () => props.accent,
  () => {
    invalidateCanvasVisualCache();
    if (rafId === null && enabled.value) drawStandbyOrCurrent();
  }
);

onMounted(() => {
  localPipeline.setConfig({
    fftSize: fftSize.value,
    smoothingTimeConstant: smoothing.value,
  });

  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotion = motionQuery.matches;
    motionQuery.addEventListener?.("change", (e) => {
      reducedMotion = e.matches;
    });
  }

  if (typeof MutationObserver !== "undefined" && typeof document !== "undefined") {
    themeObserver = new MutationObserver(() => {
      invalidateCanvasVisualCache();
      if (rafId === null && enabled.value) drawStandbyOrCurrent();
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  }

  if (typeof ResizeObserver !== "undefined" && stageRef.value) {
    resizeObserver = new ResizeObserver(() => resizeCanvas());
    resizeObserver.observe(stageRef.value);
  }

  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", onVisibilityChange);
  }

  if (enabled.value) {
    resizeCanvas();
    if (props.active) {
      if (sourceKind.value === "auto" && canUseOffscreenAudio()) {
        ensureOffscreenConnection();
      }
      startRafIfNeeded();
    }
  }
});

onUnmounted(() => {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  stopRaf();
  teardownOffscreenConnection();
  localPipeline.dispose();
  themeObserver?.disconnect();
  themeObserver = null;
  resizeObserver?.disconnect();
  resizeObserver = null;
  if (typeof document !== "undefined") {
    document.removeEventListener("visibilitychange", onVisibilityChange);
  }
});
</script>

<template>
  <section class="sp-vis-card" :class="{ 'is-collapsed': !enabled }" aria-label="音频可视化频谱">
    <div class="sp-vis-header">
      <div class="sp-vis-title-group">
        <span class="sp-vis-dot" :class="{ live: enabled && hasLiveSignal }" aria-hidden="true" />
        <span class="sp-vis-title">音浪频谱</span>
        <span class="sp-vis-source-tag" :title="enabled ? activeSourceBadge : '已关闭（省电模式）'">
          {{ enabled ? activeSourceBadge : "已关闭" }}
        </span>
      </div>

      <div class="sp-vis-controls">
        <template v-if="enabled">
          <div class="sp-vis-mode-pills" role="tablist" aria-label="可视化模式">
            <button
              v-for="opt in MODE_OPTIONS"
              :key="opt.id"
              type="button"
              role="tab"
              class="sp-vis-pill"
              :class="{ active: mode === opt.id }"
              :aria-selected="mode === opt.id"
              @click="selectMode(opt.id)"
            >
              {{ opt.label }}
            </button>
          </div>
          <button
            type="button"
            class="sp-vis-tuner-btn"
            :class="{ active: tunerOpen }"
            title="调整 FFT 细腻度与平滑度"
            aria-label="调整 FFT 细腻度与平滑度"
            @click="tunerOpen = !tunerOpen"
          >
            <AppIcon name="sliders" :size="12" />
          </button>
        </template>
        <AppSwitch
          :model-value="enabled"
          size="sm"
          aria-label="开关音浪频谱可视化"
          :title="enabled ? '关闭音浪频谱（节省 CPU/GPU）' : '开启音浪频谱'"
          @update:model-value="setVisualizerEnabled"
        />
      </div>
    </div>

    <template v-if="enabled">
      <!-- Canvas 2D 实时频谱 / 波形 / 声控画布 -->
    <div ref="stageRef" class="sp-vis-stage" :class="{ 'is-live': hasLiveSignal }">
      <canvas ref="canvasRef" class="sp-vis-canvas" />

      <!-- L/M/H 三段能量指示角标 -->
      <div class="sp-vis-bands" aria-hidden="true">
        <span class="sp-vis-band"><i>L</i><em :style="{ width: `${bandLevels.bass}%` }" /></span>
        <span class="sp-vis-band"><i>M</i><em :style="{ width: `${bandLevels.mid}%` }" /></span>
        <span class="sp-vis-band"><i>H</i><em :style="{ width: `${bandLevels.high}%` }" /></span>
      </div>

      <!-- 跨域音源（B站电台/视频）提示一键切到标签页捕获 -->
      <div v-if="showCorsCapturePrompt" class="sp-vis-overlay-prompt">
        <span>当前音源受跨域保护</span>
        <button
          type="button"
          class="sp-vis-capture-cta"
          :disabled="capturingBusy"
          @click="switchSource('display')"
        >
          捕获标签页音频
        </button>
      </div>
      <div v-else-if="statusHint" class="sp-vis-overlay-hint">
        <span>{{ statusHint }}</span>
      </div>
    </div>

    <!-- 音频输入源切换条（内置自动 / 标签页与系统音频 / 麦克风） -->
    <div class="sp-vis-footer">
      <div class="sp-vis-source-strip">
        <button
          type="button"
          class="sp-vis-src-btn"
          :class="{ active: sourceKind === 'auto' }"
          title="自动跟随侧栏内置音乐频谱"
          @click="switchSource('auto')"
        >
          <AppIcon name="music" :size="11" />
          <span>自动跟随</span>
        </button>
        <button
          type="button"
          class="sp-vis-src-btn"
          :class="{ active: sourceKind === 'display' }"
          :disabled="capturingBusy"
          title="通过 getDisplayMedia 捕获网页标签页或系统音频"
          @click="switchSource('display')"
        >
          <AppIcon name="headphones" :size="11" />
          <span>标签页/系统</span>
        </button>
        <button
          type="button"
          class="sp-vis-src-btn"
          :class="{ active: sourceKind === 'mic' }"
          :disabled="capturingBusy"
          title="通过 getUserMedia 接入麦克风或外接声卡"
          @click="switchSource('mic')"
        >
          <AppIcon name="bar-chart" :size="11" />
          <span>麦克风</span>
        </button>
      </div>

      <button
        v-if="sourceKind !== 'auto'"
        type="button"
        class="sp-vis-stop-btn"
        title="停止外部音频捕获并切回自动模式"
        @click="switchSource('auto')"
      >
        <AppIcon name="close" :size="11" />
        <span>停止</span>
      </button>
    </div>

    <!-- 可展开的参数调校条：fftSize 与 smoothingTimeConstant -->
    <div v-if="tunerOpen" class="sp-vis-tuner">
      <div class="sp-vis-tuner-row">
        <span class="sp-vis-tuner-label">FFT 精度</span>
        <div class="sp-vis-tuner-group">
          <button
            v-for="size in FFT_OPTIONS"
            :key="size"
            type="button"
            class="sp-vis-tuner-chip"
            :class="{ active: fftSize === size }"
            @click="updateFftSize(size)"
          >
            {{ size }}
          </button>
        </div>
      </div>
      <div class="sp-vis-tuner-row">
        <span class="sp-vis-tuner-label">跳动平滑</span>
        <div class="sp-vis-tuner-group">
          <button
            v-for="opt in SMOOTHING_OPTIONS"
            :key="opt.value"
            type="button"
            class="sp-vis-tuner-chip"
            :class="{ active: Math.abs(smoothing - opt.value) < 0.05 }"
            @click="updateSmoothing(opt.value)"
          >
            {{ opt.label }}
          </button>
        </div>
      </div>
    </div>
    </template>
  </section>
</template>

<style scoped>
.sp-vis-card {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 9px 10px;
  border-radius: 12px;
  border: 1px solid color-mix(in srgb, var(--sp-media-accent, #0284c7) 20%, var(--border));
  background: var(--panel);
  flex-shrink: 0;
}
.sp-vis-card.is-collapsed {
  padding: 7px 10px;
}

.sp-vis-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
}

.sp-vis-title-group {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  flex: 1;
}

.sp-vis-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--muted);
  opacity: 0.55;
  flex-shrink: 0;
  transition: background-color 0.18s ease, box-shadow 0.18s ease, opacity 0.18s ease;
}
.sp-vis-dot.live {
  opacity: 1;
  background: var(--sp-media-accent, #0284c7);
  box-shadow: 0 0 0 3px var(--sp-media-accent-soft, rgba(2, 132, 199, 0.16));
}

.sp-vis-title {
  font-size: 11px;
  font-weight: 700;
  color: var(--heading);
  flex-shrink: 0;
}

.sp-vis-source-tag {
  font-size: 9.5px;
  font-weight: 600;
  color: var(--muted);
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--surface);
  border: 1px solid var(--border);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}

.sp-vis-controls {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.sp-vis-mode-pills {
  display: inline-flex;
  align-items: center;
  padding: 2px;
  border-radius: 8px;
  background: var(--surface);
  border: 1px solid var(--border);
  gap: 2px;
}

.sp-vis-pill {
  height: 20px;
  padding: 0 7px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--muted);
  font-size: 10px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.14s ease, color 0.14s ease;
}
.sp-vis-pill:hover {
  color: var(--heading);
}
.sp-vis-pill.active {
  background: var(--sp-media-accent, #0284c7);
  color: #ffffff;
}

.sp-vis-tuner-btn {
  width: 24px;
  height: 24px;
  padding: 0;
  border-radius: 7px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: color 0.14s ease, border-color 0.14s ease, background-color 0.14s ease;
}
.sp-vis-tuner-btn:hover,
.sp-vis-tuner-btn.active {
  color: var(--sp-media-accent, #0284c7);
  border-color: color-mix(in srgb, var(--sp-media-accent, #0284c7) 48%, var(--border));
  background: var(--sp-media-accent-soft, rgba(2, 132, 199, 0.12));
}

.sp-vis-stage {
  position: relative;
  width: 100%;
  height: 112px;
  border-radius: 10px;
  border: 1px solid color-mix(in srgb, var(--border) 90%, transparent);
  background:
    radial-gradient(circle at 50% 85%, var(--sp-media-accent-soft, rgba(2, 132, 199, 0.1)), transparent 72%),
    var(--surface);
  overflow: hidden;
}

.sp-vis-canvas {
  display: block;
  width: 100%;
  height: 100%;
}

.sp-vis-bands {
  position: absolute;
  top: 6px;
  right: 7px;
  display: flex;
  align-items: center;
  gap: 5px;
  pointer-events: none;
  opacity: 0.78;
}
.sp-vis-band {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 8.5px;
  font-weight: 700;
  color: var(--muted);
}
.sp-vis-band i {
  font-style: normal;
}
.sp-vis-band em {
  display: block;
  height: 3px;
  min-width: 2px;
  max-width: 16px;
  border-radius: 999px;
  background: var(--sp-media-accent, #0284c7);
  transition: width 0.08s linear;
}

.sp-vis-overlay-prompt,
.sp-vis-overlay-hint {
  position: absolute;
  left: 8px;
  right: 8px;
  bottom: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 5px 8px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--panel) 90%, transparent);
  border: 1px solid var(--border);
  font-size: 10px;
  color: var(--muted);
}

.sp-vis-capture-cta {
  padding: 2px 8px;
  border-radius: 6px;
  border: none;
  background: var(--sp-media-accent, #0284c7);
  color: #ffffff;
  font-size: 10px;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
}
.sp-vis-capture-cta:disabled {
  opacity: 0.55;
  cursor: wait;
}

.sp-vis-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.sp-vis-source-strip {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: 1;
  min-width: 0;
}

.sp-vis-src-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  flex: 1;
  min-width: 0;
  height: 24px;
  padding: 0 6px;
  border-radius: 7px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--muted);
  font-size: 10px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease;
}
.sp-vis-src-btn:hover:not(:disabled) {
  background: var(--surface-hover);
  color: var(--heading);
}
.sp-vis-src-btn.active {
  background: var(--sp-media-accent-soft, rgba(2, 132, 199, 0.14));
  border-color: color-mix(in srgb, var(--sp-media-accent, #0284c7) 52%, var(--border));
  color: var(--sp-media-accent, #0284c7);
}
.sp-vis-src-btn:disabled {
  opacity: 0.5;
  cursor: wait;
}

.sp-vis-stop-btn {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 24px;
  padding: 0 7px;
  border-radius: 7px;
  border: 1px solid rgba(225, 29, 72, 0.35);
  background: rgba(225, 29, 72, 0.08);
  color: #e11d48;
  font-size: 10px;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
}
.sp-vis-stop-btn:hover {
  background: rgba(225, 29, 72, 0.15);
}

.sp-vis-tuner {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 7px 8px;
  border-radius: 8px;
  background: var(--surface);
  border: 1px solid var(--border);
}

.sp-vis-tuner-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.sp-vis-tuner-label {
  font-size: 10px;
  font-weight: 600;
  color: var(--muted);
}

.sp-vis-tuner-group {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.sp-vis-tuner-chip {
  height: 20px;
  padding: 0 7px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--muted);
  font-size: 10px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease;
}
.sp-vis-tuner-chip:hover {
  color: var(--heading);
}
.sp-vis-tuner-chip.active {
  background: var(--sp-media-accent, #0284c7);
  border-color: var(--sp-media-accent, #0284c7);
  color: #ffffff;
}
</style>
