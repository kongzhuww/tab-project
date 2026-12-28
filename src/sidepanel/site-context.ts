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

// Resolve only the captured document. Never query other tabs, account APIs or player history.
export function describeSite(url: string, playback?: Playback | null): string {
  try {
    const page = new URL(url);
    if (page.username || page.password || page.port) return "";
    if (page.hostname === "github.com") {
      const target = parseGitHubTab({ url });
      if (!target) return "";
      const label = target.kind === "issue" ? "Issue" : target.kind === "pr" ? "PR" : "";
      const suffix = label ? ` · ${label} #${target.number}` : target.kind === "file" ? " · 文件" : "";
      return `GitHub · ${target.repo}${suffix}`;
    }
    if (!/(^|\.)bilibili\.com$/.test(page.hostname)) return "";
    const { bvid, part } = parseBiliVideoTarget(url);
    const video = `B站 · ${bvid}${part ? " · P" + part : ""}`;
    if (!playback || !Number.isFinite(playback.currentTime) || !Number.isFinite(playback.duration) ||
        playback.duration <= 0 || playback.currentTime < 0 || playback.currentTime > playback.duration) {
      return video + " · 进度未知";
    }
    return `${video} · ${playback.paused ? "暂停" : "播放"} ${clock(playback.currentTime)} / ${clock(playback.duration)}`;
  } catch {
    return "";
  }
}
