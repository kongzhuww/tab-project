export function clampUnitRatio(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function formatVideoTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = s < 10 ? `0${s}` : String(s);
  if (h > 0) {
    const mm = m < 10 ? `0${m}` : String(m);
    return `${h}:${mm}:${ss}`;
  }
  return `${m}:${ss}`;
}

export function resolveBufferedRatio(buffered: TimeRanges | null | undefined, duration: number): number {
  if (!buffered || !Number.isFinite(duration) || duration <= 0 || buffered.length === 0) return 0;
  let maxEnd = 0;
  for (let i = 0; i < buffered.length; i++) {
    const end = buffered.end(i);
    if (Number.isFinite(end) && end > maxEnd) {
      maxEnd = end;
    }
  }
  return clampUnitRatio(maxEnd / duration);
}
