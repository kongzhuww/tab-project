/**
 * 统一音频可视化核心流水线 (Pure TypeScript, 无框架依赖)
 *
 * 管线三段式统一抽象：
 * 1. 拿音频源：<audio> / <video> (MediaElement)、getDisplayMedia (标签页/系统音频)、getUserMedia (麦克风)
 * 2. 算频谱/波形：AudioContext -> AnalyserNode (可调 fftSize 与 smoothingTimeConstant)
 * 3. 输出标准化帧：对数频段映射 (bins)、时域波形 (waveform)、低/中/高频能量 (bass/mid/high/rms) 与峰值保持平滑器
 */

export type VisualizerMode = "spectrum" | "waveform" | "reactive";
export type VisualizerSourceKind = "auto" | "display" | "mic";
export type VisualizerFftSize = 512 | 1024 | 2048;

export const DEFAULT_VISUALIZER_BAR_COUNT = 36;
export const DEFAULT_WAVEFORM_POINT_COUNT = 64;
export const DEFAULT_VISUALIZER_FFT_SIZE: VisualizerFftSize = 1024;
export const DEFAULT_VISUALIZER_SMOOTHING = 0.8;

export interface VisualizerFrame {
  bins: number[];
  waveform: number[];
  bass: number;
  mid: number;
  high: number;
  rms: number;
  hasSignal: boolean;
}

export interface SmoothedVisualizerState {
  bins: number[];
  peakCaps: number[];
  waveform: number[];
  bass: number;
  mid: number;
  high: number;
  rms: number;
  hasSignal: boolean;
  settled: boolean;
}

export function createEmptyVisualizerFrame(
  barCount = DEFAULT_VISUALIZER_BAR_COUNT,
  waveformCount = DEFAULT_WAVEFORM_POINT_COUNT
): VisualizerFrame {
  return {
    bins: new Array<number>(barCount).fill(0),
    waveform: new Array<number>(waveformCount).fill(0),
    bass: 0,
    mid: 0,
    high: 0,
    rms: 0,
    hasSignal: false,
  };
}

/**
 * 构建对数频率区间表，避免低频挤压、高频过宽。
 */
export function createLogBinBoundaries(
  frequencyBinCount: number,
  barCount = DEFAULT_VISUALIZER_BAR_COUNT
): Array<[number, number]> {
  const safeBins = Math.max(1, Math.floor(frequencyBinCount));
  const safeBars = Math.max(1, Math.floor(barCount));
  // 剔除极高频人耳不敏感尾部（约保留前 72% Nyquist 频段，音乐能量更集中）
  const usableBins = Math.max(safeBars, Math.floor(safeBins * 0.72));
  const clampedUsable = Math.min(safeBins, usableBins);
  const boundaries: Array<[number, number]> = [];

  for (let i = 0; i < safeBars; i++) {
    const startRatio = i / safeBars;
    const endRatio = (i + 1) / safeBars;
    const startIdx = Math.min(
      clampedUsable - 1,
      Math.floor(i + Math.pow(startRatio, 2.35) * (clampedUsable - safeBars))
    );
    const rawEnd = Math.floor(
      (i + 1) + Math.pow(endRatio, 2.35) * (clampedUsable - safeBars) - 1
    );
    const endIdx = Math.min(clampedUsable - 1, Math.max(startIdx, rawEnd));
    boundaries.push([startIdx, endIdx]);
  }
  return boundaries;
}

/**
 * 从 AnalyserNode 的频域 + 时域字节数组提取归一化可视化帧。
 * 支持传入复用缓冲区以降低 GC 压力。
 */
export function extractVisualizerFrame(
  freqData: Uint8Array,
  timeData: Uint8Array,
  boundaries: ReadonlyArray<readonly [number, number]>,
  waveformCount = DEFAULT_WAVEFORM_POINT_COUNT,
  reuseTarget?: VisualizerFrame
): VisualizerFrame {
  const barCount = boundaries.length;
  const out =
    reuseTarget &&
    reuseTarget.bins.length === barCount &&
    reuseTarget.waveform.length === waveformCount
      ? reuseTarget
      : createEmptyVisualizerFrame(barCount, waveformCount);

  let maxNorm = 0;
  let bassSum = 0;
  let midSum = 0;
  let highSum = 0;
  const bassEnd = Math.max(1, Math.floor(barCount * 0.22));
  const midEnd = Math.max(bassEnd + 1, Math.floor(barCount * 0.62));

  for (let i = 0; i < barCount; i++) {
    const [start, end] = boundaries[i];
    let peak = 0;
    let sum = 0;
    let count = 0;
    for (let k = start; k <= end && k < freqData.length; k++) {
      const val = freqData[k];
      if (val > peak) peak = val;
      sum += val;
      count++;
    }
    const avg = count > 0 ? sum / count : 0;
    // 兼顾瞬态峰值与平均能量，使频谱既饱满又不迟钝
    const blended = (peak * 0.68 + avg * 0.32) / 255;
    const normalized = Math.min(1, Math.max(0, blended));
    out.bins[i] = normalized;
    if (normalized > maxNorm) maxNorm = normalized;

    if (i < bassEnd) bassSum += normalized;
    else if (i < midEnd) midSum += normalized;
    else highSum += normalized;
  }

  let rmsSqSum = 0;
  const timeLen = timeData.length;
  if (timeLen > 0) {
    const step = timeLen / waveformCount;
    for (let i = 0; i < waveformCount; i++) {
      const idx = Math.min(timeLen - 1, Math.floor(i * step));
      const signed = (timeData[idx] - 128) / 128;
      out.waveform[i] = signed;
      rmsSqSum += signed * signed;
    }
  } else {
    out.waveform.fill(0);
  }

  const rms = waveformCount > 0 ? Math.min(1, Math.sqrt(rmsSqSum / waveformCount) * 1.8) : 0;
  out.bass = bassEnd > 0 ? bassSum / bassEnd : 0;
  out.mid = midEnd > bassEnd ? midSum / (midEnd - bassEnd) : 0;
  out.high = barCount > midEnd ? highSum / (barCount - midEnd) : 0;
  out.rms = rms;
  out.hasSignal = maxNorm > 0.012 || rms > 0.012;
  return out;
}

/**
 * 判断对 HTMLMediaElement 调用 createMediaElementSource 是否安全。
 * 重要：在 Chromium 中对未开启 CORS 的跨域 <audio>/<video> 调用 createMediaElementSource
 * 会导致输出静音！因此仅当元素声明 crossOrigin="anonymous"/"use-credentials"
 * 或属于同源 / blob / data URL 时才允许直连 AnalyserNode。
 */
export function isMediaElementAnalyserSafe(
  el: HTMLMediaElement | null | undefined,
  pageOrigin?: string
): boolean {
  if (!el) return false;
  const cors = String(el.crossOrigin || "").trim().toLowerCase();
  if (cors === "anonymous" || cors === "use-credentials") {
    return true;
  }
  const src = String(el.currentSrc || el.src || "").trim();
  if (!src) return false;
  if (src.startsWith("blob:") || src.startsWith("data:")) return true;
  if (!pageOrigin && typeof location !== "undefined") {
    pageOrigin = location.origin;
  }
  if (!pageOrigin) return false;
  try {
    const parsed = new URL(src, pageOrigin);
    const resolvedOrigin =
      parsed.origin && parsed.origin !== "null"
        ? parsed.origin
        : `${parsed.protocol}//${parsed.host}`;
    const base = new URL(pageOrigin);
    const baseOrigin =
      base.origin && base.origin !== "null"
        ? base.origin
        : `${base.protocol}//${base.host}`;
    return resolvedOrigin === baseOrigin;
  } catch {
    return false;
  }
}

/**
 * 帧间插值与峰值帽重力物理平滑器：
 * 将 30fps Offscreen 推流或 60fps 本地采样统一平滑至屏幕刷新率。
 */
export class VisualizerFrameSmoother {
  private readonly bins: number[];
  private readonly peakCaps: number[];
  private readonly peakHoldFrames: number[];
  private readonly waveform: number[];
  private bass = 0;
  private mid = 0;
  private high = 0;
  private rms = 0;

  constructor(
    private readonly barCount = DEFAULT_VISUALIZER_BAR_COUNT,
    private readonly waveformCount = DEFAULT_WAVEFORM_POINT_COUNT
  ) {
    this.bins = new Array<number>(barCount).fill(0);
    this.peakCaps = new Array<number>(barCount).fill(0);
    this.peakHoldFrames = new Array<number>(barCount).fill(0);
    this.waveform = new Array<number>(waveformCount).fill(0);
  }

  step(target: VisualizerFrame, dtSeconds: number): SmoothedVisualizerState {
    const dt = Math.min(0.05, Math.max(0.004, dtSeconds));
    const attack = 1 - Math.exp(-dt * 28);
    const decay = 1 - Math.exp(-dt * 11);
    const waveAlpha = 1 - Math.exp(-dt * 26);

    let maxEnergy = 0;
    for (let i = 0; i < this.barCount; i++) {
      const nextVal = i < target.bins.length ? target.bins[i] : 0;
      const curVal = this.bins[i];
      const alpha = nextVal >= curVal ? attack : decay;
      const smoothed = curVal + (nextVal - curVal) * alpha;
      this.bins[i] = smoothed < 0.002 ? 0 : smoothed;

      if (this.bins[i] >= this.peakCaps[i]) {
        this.peakCaps[i] = this.bins[i];
        this.peakHoldFrames[i] = 10;
      } else if (this.peakHoldFrames[i] > 0) {
        this.peakHoldFrames[i]--;
      } else {
        this.peakCaps[i] = Math.max(0, this.peakCaps[i] - dt * 0.65);
      }

      if (this.bins[i] > maxEnergy) maxEnergy = this.bins[i];
      if (this.peakCaps[i] > maxEnergy) maxEnergy = this.peakCaps[i];
    }

    for (let i = 0; i < this.waveformCount; i++) {
      const nextWave = i < target.waveform.length ? target.waveform[i] : 0;
      const curWave = this.waveform[i];
      const next = curWave + (nextWave - curWave) * waveAlpha;
      this.waveform[i] = Math.abs(next) < 0.002 ? 0 : next;
      if (Math.abs(this.waveform[i]) > maxEnergy) maxEnergy = Math.abs(this.waveform[i]);
    }

    const energyAlpha = target.bass >= this.bass ? attack : decay;
    this.bass += (target.bass - this.bass) * energyAlpha;
    this.mid += (target.mid - this.mid) * energyAlpha;
    this.high += (target.high - this.high) * energyAlpha;
    this.rms += (target.rms - this.rms) * energyAlpha;

    const settled = !target.hasSignal && maxEnergy < 0.004 && this.rms < 0.004;
    return {
      bins: this.bins,
      peakCaps: this.peakCaps,
      waveform: this.waveform,
      bass: this.bass,
      mid: this.mid,
      high: this.high,
      rms: this.rms,
      hasSignal: target.hasSignal || !settled,
      settled,
    };
  }

  reset(): void {
    this.bins.fill(0);
    this.peakCaps.fill(0);
    this.peakHoldFrames.fill(0);
    this.waveform.fill(0);
    this.bass = 0;
    this.mid = 0;
    this.high = 0;
    this.rms = 0;
  }
}

export interface AnalyserConfig {
  fftSize?: VisualizerFftSize;
  smoothingTimeConstant?: number;
}

/**
 * 本地浏览器 AudioContext -> AnalyserNode 采集器。
 * 统一接管：
 * - HTMLAudioElement / HTMLVideoElement (WeakMap 防重复绑定)
 * - navigator.mediaDevices.getDisplayMedia (标签页/系统音频)
 * - navigator.mediaDevices.getUserMedia (麦克风输入)
 */
export class LocalAudioAnalyserPipeline {
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private readonly elementSourceCache = new WeakMap<HTMLMediaElement, MediaElementAudioSourceNode>();
  private currentElement: HTMLMediaElement | null = null;
  private currentStream: MediaStream | null = null;
  private currentStreamSource: MediaStreamAudioSourceNode | null = null;
  private fftSize: VisualizerFftSize = DEFAULT_VISUALIZER_FFT_SIZE;
  private smoothingTimeConstant = DEFAULT_VISUALIZER_SMOOTHING;
  private freqBuffer = new Uint8Array(DEFAULT_VISUALIZER_FFT_SIZE / 2);
  private timeBuffer = new Uint8Array(DEFAULT_VISUALIZER_FFT_SIZE);
  private boundaries = createLogBinBoundaries(DEFAULT_VISUALIZER_FFT_SIZE / 2, DEFAULT_VISUALIZER_BAR_COUNT);
  private frameScratch = createEmptyVisualizerFrame(DEFAULT_VISUALIZER_BAR_COUNT, DEFAULT_WAVEFORM_POINT_COUNT);

  constructor(
    private readonly barCount = DEFAULT_VISUALIZER_BAR_COUNT,
    private readonly waveformCount = DEFAULT_WAVEFORM_POINT_COUNT
  ) {
    this.boundaries = createLogBinBoundaries(this.fftSize / 2, this.barCount);
    this.frameScratch = createEmptyVisualizerFrame(this.barCount, this.waveformCount);
  }

  private ensureContext(): boolean {
    if (this.audioCtx && this.analyser) return true;
    try {
      const AudioContextCtor =
        window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextCtor) return false;
      this.audioCtx = new AudioContextCtor();
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = this.fftSize;
      this.analyser.smoothingTimeConstant = this.smoothingTimeConstant;
      this.rebuildBuffers();
      return true;
    } catch {
      return false;
    }
  }

  private rebuildBuffers(): void {
    const binCount = this.analyser ? this.analyser.frequencyBinCount : this.fftSize / 2;
    this.freqBuffer = new Uint8Array(binCount);
    this.timeBuffer = new Uint8Array(this.fftSize);
    this.boundaries = createLogBinBoundaries(binCount, this.barCount);
  }

  setConfig(config: AnalyserConfig): void {
    if (config.fftSize && (config.fftSize === 512 || config.fftSize === 1024 || config.fftSize === 2048)) {
      this.fftSize = config.fftSize;
      if (this.analyser && this.analyser.fftSize !== this.fftSize) {
        this.analyser.fftSize = this.fftSize;
        this.rebuildBuffers();
      }
    }
    if (typeof config.smoothingTimeConstant === "number" && Number.isFinite(config.smoothingTimeConstant)) {
      this.smoothingTimeConstant = Math.min(0.95, Math.max(0.2, config.smoothingTimeConstant));
      if (this.analyser) {
        this.analyser.smoothingTimeConstant = this.smoothingTimeConstant;
      }
    }
  }

  releaseStream(): void {
    if (this.currentStreamSource) {
      try { this.currentStreamSource.disconnect(); } catch {}
      this.currentStreamSource = null;
    }
    if (this.currentStream) {
      for (const track of this.currentStream.getTracks()) {
        try { track.stop(); } catch {}
      }
      this.currentStream = null;
    }
  }

  detachElement(): void {
    if (this.currentElement) {
      const cached = this.elementSourceCache.get(this.currentElement);
      if (cached && this.audioCtx) {
        try {
          cached.disconnect();
          cached.connect(this.audioCtx.destination);
        } catch {}
      }
      this.currentElement = null;
    }
  }

  attachMediaElement(el: HTMLMediaElement): { ok: boolean; reason?: "cors-restricted" | "failed" } {
    if (!isMediaElementAnalyserSafe(el)) {
      return { ok: false, reason: "cors-restricted" };
    }
    if (!this.ensureContext() || !this.audioCtx || !this.analyser) {
      return { ok: false, reason: "failed" };
    }
    this.releaseStream();
    try {
      let sourceNode = this.elementSourceCache.get(el);
      if (!sourceNode) {
        sourceNode = this.audioCtx.createMediaElementSource(el);
        this.elementSourceCache.set(el, sourceNode);
      }
      if (this.currentElement !== el) {
        try { sourceNode.disconnect(); } catch {}
        sourceNode.connect(this.analyser);
        sourceNode.connect(this.audioCtx.destination);
        this.currentElement = el;
      }
      if (this.audioCtx.state === "suspended") {
        void this.audioCtx.resume().catch(() => {});
      }
      return { ok: true };
    } catch {
      return { ok: false, reason: "failed" };
    }
  }

  async attachDisplayMedia(onEnded?: () => void): Promise<{ ok: boolean; error?: string }> {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getDisplayMedia) {
      return { ok: false, error: "当前环境不支持标签页/系统音频捕获" };
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        } as MediaTrackConstraints,
      });
    } catch (err: any) {
      const name = String(err?.name || "");
      if (name === "NotAllowedError" || name === "AbortError") {
        return { ok: false, error: "已取消音频共享" };
      }
      return { ok: false, error: "未能获取标签页/系统音频" };
    }

    const audioTracks = stream.getAudioTracks();
    if (!audioTracks.length) {
      for (const track of stream.getTracks()) {
        try { track.stop(); } catch {}
      }
      return { ok: false, error: "未检测到音频轨，请在共享弹窗勾选「分享音频」" };
    }

    // 关闭视频轨帧推送以节省资源，仅保留音频轨
    for (const vTrack of stream.getVideoTracks()) {
      vTrack.enabled = false;
    }

    if (!this.ensureContext() || !this.audioCtx || !this.analyser) {
      for (const track of stream.getTracks()) {
        try { track.stop(); } catch {}
      }
      return { ok: false, error: "音频分析器初始化失败" };
    }

    this.detachElement();
    this.releaseStream();
    this.currentStream = stream;
    this.currentStreamSource = this.audioCtx.createMediaStreamSource(stream);
    // 注意：MediaStream 不连接 destination，避免重复外放回声
    this.currentStreamSource.connect(this.analyser);
    if (this.audioCtx.state === "suspended") {
      void this.audioCtx.resume().catch(() => {});
    }

    audioTracks[0].addEventListener("ended", () => {
      this.releaseStream();
      onEnded?.();
    }, { once: true });

    return { ok: true };
  }

  async attachUserMedia(onEnded?: () => void): Promise<{ ok: boolean; error?: string }> {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      return { ok: false, error: "当前环境不支持麦克风捕获" };
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
    } catch {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (err: any) {
        const name = String(err?.name || "");
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
          return { ok: false, error: "麦克风权限被拒绝" };
        }
        return { ok: false, error: "未检测到可用麦克风输入" };
      }
    }

    if (!this.ensureContext() || !this.audioCtx || !this.analyser) {
      for (const track of stream.getTracks()) {
        try { track.stop(); } catch {}
      }
      return { ok: false, error: "音频分析器初始化失败" };
    }

    this.detachElement();
    this.releaseStream();
    this.currentStream = stream;
    this.currentStreamSource = this.audioCtx.createMediaStreamSource(stream);
    // 严禁把麦克风直连到 destination，防止啸叫
    this.currentStreamSource.connect(this.analyser);
    if (this.audioCtx.state === "suspended") {
      void this.audioCtx.resume().catch(() => {});
    }

    const audioTrack = stream.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.addEventListener("ended", () => {
        this.releaseStream();
        onEnded?.();
      }, { once: true });
    }

    return { ok: true };
  }

  hasActiveStream(): boolean {
    return Boolean(this.currentStream?.getAudioTracks().some((t) => t.readyState === "live"));
  }

  sampleFrame(): VisualizerFrame | null {
    if (!this.analyser) return null;
    if (this.audioCtx?.state === "suspended") {
      void this.audioCtx.resume().catch(() => {});
    }
    this.analyser.getByteFrequencyData(this.freqBuffer);
    this.analyser.getByteTimeDomainData(this.timeBuffer);
    return extractVisualizerFrame(
      this.freqBuffer,
      this.timeBuffer,
      this.boundaries,
      this.waveformCount,
      this.frameScratch
    );
  }

  suspend(): void {
    if (this.audioCtx && this.audioCtx.state === "running") {
      void this.audioCtx.suspend().catch(() => {});
    }
  }

  resume(): void {
    if (this.audioCtx && this.audioCtx.state === "suspended") {
      void this.audioCtx.resume().catch(() => {});
    }
  }

  dispose(): void {
    this.releaseStream();
    this.detachElement();
    if (this.audioCtx) {
      void this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.analyser = null;
  }
}
