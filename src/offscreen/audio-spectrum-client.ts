import { canUseOffscreenAudio } from "./audio-client";
import type { VisualizerFftSize, VisualizerFrame } from "../sidepanel/audio-visualizer-engine";

declare const chrome: any;

export type OffscreenSpectrumStatus = "idle" | "active" | "cors-restricted" | "unavailable";

export interface OffscreenSpectrumHandlers {
  onFrame: (frame: VisualizerFrame) => void;
  onStatus?: (status: OffscreenSpectrumStatus, channel?: string) => void;
}

export interface OffscreenSpectrumConnection {
  updateConfig: (config: { fftSize?: VisualizerFftSize; smoothingTimeConstant?: number }) => void;
  reconnect: () => void;
  disconnect: () => void;
}

/**
 * 按需连接 offscreen-audio.html 的 AnalyserNode 频谱端口。
 * 仅在侧边栏音乐频谱可见时连接，关闭/切页即断开。
 */
export function connectOffscreenAudioSpectrum(
  handlers: OffscreenSpectrumHandlers
): OffscreenSpectrumConnection {
  let port: any = null;
  let disposed = false;
  let lastConfig: { fftSize?: VisualizerFftSize; smoothingTimeConstant?: number } = {};

  function open(): void {
    if (disposed || port || !canUseOffscreenAudio() || typeof chrome.runtime?.connect !== "function") return;
    try {
      const nextPort = chrome.runtime.connect({ name: "offscreen-audio-spectrum" });
      port = nextPort;
      nextPort.onMessage?.addListener?.((msg: any) => {
        if (disposed || port !== nextPort) return;
        if (msg?.type === "spectrum-frame" && msg.frame) {
          handlers.onFrame(msg.frame as VisualizerFrame);
        } else if (msg?.type === "spectrum-status") {
          handlers.onStatus?.(msg.status as OffscreenSpectrumStatus, msg.channel);
        }
      });
      nextPort.onDisconnect?.addListener?.(() => {
        if (port === nextPort) port = null;
      });
      if (lastConfig.fftSize || typeof lastConfig.smoothingTimeConstant === "number") {
        nextPort.postMessage({ type: "config", ...lastConfig });
      }
    } catch {
      port = null;
    }
  }

  open();

  return {
    updateConfig(config) {
      lastConfig = { ...lastConfig, ...config };
      try {
        port?.postMessage?.({ type: "config", ...config });
      } catch {}
    },
    reconnect() {
      if (disposed) return;
      if (port) {
        try { port.disconnect(); } catch {}
        port = null;
      }
      open();
    },
    disconnect() {
      disposed = true;
      if (port) {
        try { port.disconnect(); } catch {}
        port = null;
      }
    },
  };
}
