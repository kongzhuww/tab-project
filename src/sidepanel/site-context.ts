import { parseBiliVideoTarget } from "../bilibili/video-target";
import { parseGitHubTab } from "../github/page-target";

interface Playback {
  currentTime: number;
  duration: number;
  paused: boolean;
}

function clock(seconds: number) {
  const whole = Math.floor(seconds);
  return [Math.floor(whole / 60), whole % 60].map(n => String(n).padStart(2, "0")).join(":");
}

// 标签页必须是完整视频地址，不能把裸 BV 号或其他页面参数当成当前视频。
export function biliVideoPage(url?: string) {
  if (!url?.includes("/video/")) return null;
  try { return parseBiliVideoTarget(url); } catch { return null; }
}

// Resolve only the captured document. Never query other tabs, account APIs or player history.
export function describeSite(url: string, playback?: Playback | null): string {
  const target = parseGitHubTab({ url });
  if (target) {
    const repo = `GitHub · ${target.repo}`;
    if (target.kind === "issue") return `${repo} · Issue #${target.number}`;
    if (target.kind === "pr") return `${repo} · PR #${target.number}`;
    return target.kind === "file" ? `${repo} · 文件` : repo;
  }
  const page = biliVideoPage(url);
  if (!page) return "";
  const video = `B站 · ${page.bvid}${page.part ? " · P" + page.part : ""}`;
  if (!playback || !Number.isFinite(playback.currentTime) || !Number.isFinite(playback.duration) ||
      playback.duration <= 0 || playback.currentTime < 0 || playback.currentTime > playback.duration) {
    return video + " · 进度未知";
  }
  return `${video} · ${playback.paused ? "暂停" : "播放"} ${clock(playback.currentTime)} / ${clock(playback.duration)}`;
}
