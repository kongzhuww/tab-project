export function defaultOnceValue(now = Date.now()): string {
  const d = new Date(now + 3600_000);
  d.setSeconds(0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function nextDailyTimestamp(hhmm: string, now = Date.now()): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  const hh = match ? Math.min(23, Math.max(0, Number(match[1]))) : 9;
  const mm = match ? Math.min(59, Math.max(0, Number(match[2]))) : 0;
  const target = new Date(now);
  target.setHours(hh, mm, 0, 0);
  if (target.getTime() <= now + 15_000) {
    target.setDate(target.getDate() + 1);
  }
  return target.getTime();
}

export function formatDatetimeLocal(ts: number): string {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return defaultOnceValue();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function dateText(timestamp: number): string {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime())
    ? '时间不可用'
    : date.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function splitJobHeadline(raw: string): { head: string; body: string } {
  const parts = raw.trim().split(/\n{2,}/);
  if (parts.length > 1 && parts[0].length <= 80) {
    return { head: parts[0], body: parts.slice(1).join('\n\n') };
  }
  const firstLine = raw.trim().split('\n')[0];
  return { head: firstLine.slice(0, 72) || '未命名任务', body: raw.trim() };
}

export function githubPeriodLabel(since?: string): string {
  if (since === 'rising') return '新星榜';
  if (since === 'weekly') return '本周榜';
  if (since === 'monthly') return '本月榜';
  return '增量去重榜';
}
