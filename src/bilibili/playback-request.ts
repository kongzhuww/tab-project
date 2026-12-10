import { deadlineSignal } from "../core/http-timeout";

// Playback-only deadlines: do not change unrelated Bilibili reads or writes.
export function playbackDeadline(parent: AbortSignal | undefined, ms: number) {
  const handle = deadlineSignal(ms, {
    parent,
    timeoutMessage: "视频加载超时，请手动重试",
    abortOnDispose: true
  });
  return { signal: handle.signal, dispose: handle.dispose };
}

export class PlaybackSession {
  private controller: AbortController | undefined;
  start(): AbortSignal { this.cancel(); this.controller = new AbortController(); return this.controller.signal; }
  cancel() { this.controller?.abort(); }
}
