import type { OffscreenBiliState, OffscreenMusicState } from "../offscreen/audio-protocol";
import type { NewTabVideoSnapshot } from "../bilibili/playback-sync";
import { toHttpsUrl } from "../core/url-utils";

export type SidePanelMediaChannel = "netease" | "siren" | "bili-radio" | "bili-video";
export type SidePanelMediaMode = "list" | "one" | "shuffle";

export interface SidePanelQueueItem {
  key: string;
  index: number;
  title: string;
  artist: string;
  coverUrl: string;
  active: boolean;
}

export interface SidePanelMediaChannelChip {
  id: SidePanelMediaChannel;
  label: string;
  iconAsset: string;
  accent: string;
  available: boolean;
  playing: boolean;
}

export interface SidePanelMediaViewModel {
  channel: SidePanelMediaChannel | "idle";
  sourceLabel: string;
  sourceBadge: string;
  sourceIconAsset: string;
  accent: string;
  accentSoft: string;
  playing: boolean;
  loading: boolean;
  error: string;
  title: string;
  artist: string;
  coverUrl: string;
  lyric: string;
  currentTime: number;
  duration: number;
  formattedCurrent: string;
  formattedDuration: string;
  progressPercent: number;
  mode: SidePanelMediaMode;
  volume: number;
  muted: boolean;
  canSeek: boolean;
  canPrevNext: boolean;
  canCycleMode: boolean;
  canLike: boolean;
  queue: SidePanelQueueItem[];
  activeQueueIndex: number;
}

export interface SidePanelMediaSources {
  music: OffscreenMusicState | null;
  biliRadio: OffscreenBiliState | null;
  biliVideo: NewTabVideoSnapshot | null;
}

export function formatMediaTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function computeProgressPercent(currentTime: number, duration: number): number {
  if (!Number.isFinite(duration) || duration <= 0) return 0;
  const pct = (Math.max(0, Number(currentTime) || 0) / duration) * 100;
  return Math.round(Math.min(100, Math.max(0, pct)) * 10) / 10;
}

export function resolveBiliSubtitleAtTime(
  cues: Array<{ from: number; to: number; content: string }> | undefined,
  currentTime: number
): string {
  if (!Array.isArray(cues) || !cues.length) return "";
  const exact = cues.find((c, idx) =>
    currentTime >= c.from && (currentTime < c.to || (!c.to && (!cues[idx + 1] || currentTime < cues[idx + 1].from)))
  );
  if (exact?.content) return exact.content;
  if (currentTime < cues[0].from) return "";
  for (let i = cues.length - 1; i >= 0; i--) {
    if (currentTime >= cues[i].from) return cues[i].content || "";
  }
  return "";
}

export function hasMusicSource(music: OffscreenMusicState | null): boolean {
  return Boolean(music && (music.currentSong || (Array.isArray(music.queue) && music.queue.length > 0)));
}

export function hasBiliRadioSource(bili: OffscreenBiliState | null): boolean {
  return Boolean(bili && (bili.active || bili.track || (Array.isArray(bili.items) && bili.items.length > 0)));
}

export function hasBiliVideoSource(video: NewTabVideoSnapshot | null): boolean {
  return Boolean(video && video.active && (video.bvid || video.title));
}

export function getMusicSubChannel(music: OffscreenMusicState | null): "netease" | "siren" | null {
  if (!hasMusicSource(music)) return null;
  const current = music?.currentSong || music?.queue?.[Math.max(0, music.queueIndex || 0)] || null;
  return current?.isNetease ? "netease" : "siren";
}

export function resolveAvailableChannels(sources: SidePanelMediaSources): SidePanelMediaChannelChip[] {
  const musicKind = getMusicSubChannel(sources.music);
  const musicPlaying = Boolean(sources.music?.playing);
  const biliRadioAvail = hasBiliRadioSource(sources.biliRadio);
  const biliRadioPlaying = Boolean(sources.biliRadio?.playing);
  const biliVideoAvail = hasBiliVideoSource(sources.biliVideo);
  const biliVideoPlaying = Boolean(sources.biliVideo?.playing);

  const chips: SidePanelMediaChannelChip[] = [
    {
      id: "netease",
      label: "网易云",
      iconAsset: "assets/netease.svg",
      accent: "#e11d48",
      available: musicKind === "netease",
      playing: musicKind === "netease" && musicPlaying,
    },
    {
      id: "siren",
      label: "莱茵唱片",
      iconAsset: "assets/siren.svg",
      accent: "#ed821b",
      available: musicKind === "siren",
      playing: musicKind === "siren" && musicPlaying,
    },
    {
      id: "bili-radio",
      label: "B站电台",
      iconAsset: "assets/bilibili.svg",
      accent: "#fb7299",
      available: biliRadioAvail,
      playing: biliRadioPlaying,
    },
    {
      id: "bili-video",
      label: "B站视频",
      iconAsset: "assets/bilibili.svg",
      accent: "#00aeec",
      available: biliVideoAvail,
      playing: biliVideoPlaying,
    },
  ];

  return chips;
}

export function pickActiveMediaChannel(
  sources: SidePanelMediaSources,
  preferred: SidePanelMediaChannel | null
): SidePanelMediaChannel | "idle" {
  const chips = resolveAvailableChannels(sources);
  const availableMap = new Map(chips.map((c) => [c.id, c]));

  // 1. If user explicitly selected a channel and it is available (and either it's playing or nothing else started playing)
  if (preferred) {
    const prefChip = availableMap.get(preferred);
    if (prefChip?.available) {
      if (prefChip.playing) return preferred;
      const otherPlaying = chips.find((c) => c.available && c.playing);
      if (!otherPlaying) return preferred;
    }
  }

  // 2. Otherwise prefer whichever channel is actively playing
  const playingChip = chips.find((c) => c.available && c.playing);
  if (playingChip) return playingChip.id;

  // 3. Otherwise pick the first available loaded channel
  const firstAvailable = chips.find((c) => c.available);
  return firstAvailable ? firstAvailable.id : "idle";
}

export function buildMediaViewModel(
  sources: SidePanelMediaSources,
  preferred: SidePanelMediaChannel | null
): SidePanelMediaViewModel {
  const channel = pickActiveMediaChannel(sources, preferred);

  if (channel === "netease" || channel === "siren") {
    const music = sources.music!;
    const song = music.currentSong || music.queue?.[Math.max(0, music.queueIndex || 0)] || null;
    const isNetease = channel === "netease";
    const queue = Array.isArray(music.queue)
      ? music.queue.map((item, idx) => ({
          key: `${item.cid}-${idx}`,
          index: idx,
          title: item.name || (isNetease ? "网易云曲目" : "莱茵唱片"),
          artist: (item.artists || []).join(" / ") || (isNetease ? "网易云音乐" : "塞壬唱片 MSR"),
          coverUrl: toHttpsUrl(item.coverUrl),
          active: song ? String(item.cid) === String(song.cid) && (music.queueIndex < 0 || idx === music.queueIndex) : idx === music.queueIndex,
        }))
      : [];
    const currentTime = Number(music.currentTime) || 0;
    const duration = Number(music.duration) || 0;
    const mode: SidePanelMediaMode = music.mode === "one" || music.mode === "shuffle" ? music.mode : "list";
    return {
      channel,
      sourceLabel: isNetease ? "网易云音乐" : "莱茵唱片",
      sourceBadge: isNetease ? "网易云" : "莱茵唱片",
      sourceIconAsset: isNetease ? "assets/netease.svg" : "assets/siren.svg",
      accent: isNetease ? "#e11d48" : "#ed821b",
      accentSoft: isNetease ? "rgba(225, 29, 72, 0.14)" : "rgba(237, 130, 27, 0.15)",
      playing: Boolean(music.playing),
      loading: false,
      error: "",
      title: song?.name || (isNetease ? "网易云音乐" : "塞壬唱片 MSR"),
      artist: (song?.artists || []).join(" / ") || (isNetease ? "网易云音乐" : "塞壬唱片 MSR"),
      coverUrl: toHttpsUrl(song?.coverUrl),
      lyric: music.currentLyric || "",
      currentTime,
      duration,
      formattedCurrent: formatMediaTime(currentTime),
      formattedDuration: formatMediaTime(duration),
      progressPercent: computeProgressPercent(currentTime, duration),
      mode,
      volume: typeof music.volume === "number" ? Math.min(1, Math.max(0, music.volume)) : 1,
      muted: Boolean(music.muted),
      canSeek: duration > 0,
      canPrevNext: queue.length > 0,
      canCycleMode: true,
      canLike: Boolean(song),
      queue,
      activeQueueIndex: music.queueIndex,
    };
  }

  if (channel === "bili-radio") {
    const bili = sources.biliRadio!;
    const track = bili.track || bili.items?.[Math.max(0, bili.index || 0)] || null;
    const currentTime = Number(bili.currentTime) || 0;
    const duration = Number(bili.duration || track?.duration) || 0;
    const subtitle = resolveBiliSubtitleAtTime(track?.cues, currentTime);
    const mode: SidePanelMediaMode = bili.mode === "one" ? "one" : bili.mode === "shuffle" ? "shuffle" : "list";
    const queue = Array.isArray(bili.items)
      ? bili.items.map((item, idx) => ({
          key: `${item.bvid || "bili"}-${idx}`,
          index: idx,
          title: item.title || "B站电台曲目",
          artist: item.upper || item.author || bili.name || "哔哩哔哩",
          coverUrl: toHttpsUrl(item.cover),
          active: idx === bili.index,
        }))
      : [];
    return {
      channel,
      sourceLabel: bili.name ? `B站电台 · ${bili.name}` : "B站电台",
      sourceBadge: "B站电台",
      sourceIconAsset: "assets/bilibili.svg",
      accent: "#fb7299",
      accentSoft: "rgba(251, 114, 153, 0.16)",
      playing: Boolean(bili.playing),
      loading: Boolean(bili.loading),
      error: bili.error || "",
      title: track?.title || bili.name || "B站电台",
      artist: track?.upper || track?.author || bili.name || "哔哩哔哩",
      coverUrl: toHttpsUrl(track?.cover),
      lyric: subtitle,
      currentTime,
      duration,
      formattedCurrent: formatMediaTime(currentTime),
      formattedDuration: formatMediaTime(duration),
      progressPercent: computeProgressPercent(currentTime, duration),
      mode,
      volume: typeof bili.volume === "number" ? Math.min(1, Math.max(0, bili.volume)) : 1,
      muted: Boolean(bili.muted),
      canSeek: duration > 0,
      canPrevNext: queue.length > 0,
      canCycleMode: true,
      canLike: false,
      queue,
      activeQueueIndex: bili.index,
    };
  }

  if (channel === "bili-video") {
    const video = sources.biliVideo!;
    const currentTime = Number(video.currentTime) || 0;
    const duration = Number(video.duration) || 0;
    return {
      channel,
      sourceLabel: "新标签页 · B站视频",
      sourceBadge: "B站视频",
      sourceIconAsset: "assets/bilibili.svg",
      accent: "#00aeec",
      accentSoft: "rgba(0, 174, 236, 0.15)",
      playing: Boolean(video.playing),
      loading: false,
      error: "",
      title: video.title || "B站视频",
      artist: video.bvid ? `BV · ${video.bvid}` : "新标签页小窗 / 剧场",
      coverUrl: toHttpsUrl(video.coverUrl),
      lyric: video.subtitle || "",
      currentTime,
      duration,
      formattedCurrent: formatMediaTime(currentTime),
      formattedDuration: formatMediaTime(duration),
      progressPercent: computeProgressPercent(currentTime, duration),
      mode: "list",
      volume: typeof video.volume === "number" ? Math.min(1, Math.max(0, video.volume)) : 1,
      muted: Boolean(video.muted),
      canSeek: duration > 0,
      canPrevNext: false,
      canCycleMode: false,
      canLike: false,
      queue: [],
      activeQueueIndex: -1,
    };
  }

  return {
    channel: "idle",
    sourceLabel: "新标签页影音控制",
    sourceBadge: "待机中",
    sourceIconAsset: "assets/siren.svg",
    accent: "#0284c7",
    accentSoft: "rgba(2, 132, 199, 0.14)",
    playing: false,
    loading: false,
    error: "",
    title: "暂无正在播放的影音",
    artist: "支持网易云、莱茵唱片、B站电台与新标签页视频",
    coverUrl: "",
    lyric: "",
    currentTime: 0,
    duration: 0,
    formattedCurrent: "0:00",
    formattedDuration: "0:00",
    progressPercent: 0,
    mode: "list",
    volume: 1,
    muted: false,
    canSeek: false,
    canPrevNext: false,
    canCycleMode: false,
    canLike: false,
    queue: [],
    activeQueueIndex: -1,
  };
}
