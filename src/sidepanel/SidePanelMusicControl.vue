<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import AppIcon from "../components/AppIcon.vue";
import type { IconName } from "../icons";
import { attachNestedWheelScroll } from "../toolkit";
import {
  canUseOffscreenAudio,
  fetchOffscreenAudioState,
  sendAudioCommand,
  subscribeOffscreenAudioState,
} from "../offscreen/audio-client";
import type { OffscreenBiliState, OffscreenMusicState } from "../offscreen/audio-protocol";
import {
  getLocalNewTabVideoSnapshot,
  sendLocalNewTabVideoCommand,
  subscribeLocalNewTabVideoState,
  type NewTabVideoSnapshot,
} from "../bilibili/playback-sync";
import { radioTapeController, radioTapeState } from "../bilibili/radio-tape-store";
import { musicService, toNeteaseMusicSong } from "../services/music.service";
import { neteaseService, type NeteaseSong } from "../services/netease.service";
import { CACHED_FAVORITES_KEY, readPlaylistCache } from "../music/playlist-cache";
import { DEFAULT_COVER, DEFAULT_SIREN_COVER, type PlayMode } from "../music/store";
import { sendRuntimeMessage } from "../core/runtime-protocol";
import { musicModuleState } from "../music/module-state";
import { sirenModuleState } from "../music/siren-module-state";
import { t } from "../i18n";
import { pluginMarketController } from '../modules/market-store';
import { enabledSidePanelMediaSources, isSidePanelChannelEnabled } from './module-availability';
import {
  buildMediaViewModel,
  resolveAvailableChannels,
  type SidePanelMediaChannel,
} from "./media-control";
import SidePanelAudioVisualizer from "./SidePanelAudioVisualizer.vue";

declare const chrome: any;

const props = withDefaults(defineProps<{ active: boolean; inDrawer?: boolean }>(), {
  active: false,
  inDrawer: false,
});

const emit = defineEmits<{ (e: "notify", message: string, isError?: boolean): void }>();

const musicState = ref<OffscreenMusicState | null>(null);
const biliRadioState = ref<OffscreenBiliState | null>(null);
const biliVideoState = ref<NewTabVideoSnapshot | null>(null);
const preferredChannel = ref<SidePanelMediaChannel | null>(null);
const likedVersion = ref(0);
const coverFailed = ref(false);
const launchingSource = ref<"" | "netease" | "siren" | "bili-radio">("");
const QUEUE_WINDOW_SIZE = 60;
const showFullQueue = ref(false);

const visibleQueue = computed(() => {
  const all = vm.value.queue;
  if (showFullQueue.value || all.length <= QUEUE_WINDOW_SIZE) return all;
  const activeIdx = all.findIndex((item) => item.active);
  const center = activeIdx >= 0 ? activeIdx : 0;
  const half = Math.floor(QUEUE_WINDOW_SIZE / 2);
  let start = Math.max(0, center - half);
  let end = start + QUEUE_WINDOW_SIZE;
  if (end > all.length) {
    end = all.length;
    start = Math.max(0, end - QUEUE_WINDOW_SIZE);
  }
  return all.slice(start, end);
});

const isQueueWindowed = computed(() => !showFullQueue.value && vm.value.queue.length > QUEUE_WINDOW_SIZE);

const queueListRef = ref<HTMLElement | null>(null);

const draggingPercent = ref<number | null>(null);
let seekReleaseTimer: ReturnType<typeof setTimeout> | null = null;
const lastNonZeroVolume = ref(0.8);

const channelEnabled = (channel: SidePanelMediaChannel) => isSidePanelChannelEnabled(channel, id => pluginMarketController.isInstalled(id));
const quickNeteaseEnabled = computed(() => channelEnabled('netease'));
const quickSirenEnabled = computed(() => channelEnabled('siren'));
const quickBiliEnabled = computed(() => channelEnabled('bili-radio'));
const quickSourceCount = computed(() => Number(quickNeteaseEnabled.value) + Number(quickSirenEnabled.value) + Number(quickBiliEnabled.value));
const sources = computed(() => enabledSidePanelMediaSources({
  music: musicState.value,
  biliRadio: biliRadioState.value,
  biliVideo: biliVideoState.value,
}, id => pluginMarketController.isInstalled(id)));

const channelChips = computed(() => resolveAvailableChannels(sources.value));
const activeChannelChips = computed(() => channelChips.value.filter((c) => c.available));
const vm = computed(() => buildMediaViewModel(sources.value, preferredChannel.value));

watch(
  () => vm.value.coverUrl,
  () => {
    coverFailed.value = false;
  }
);

const isCurrentLiked = computed(() => {
  void likedVersion.value;
  if (vm.value.channel !== "netease" && vm.value.channel !== "siren") return false;
  const song = musicState.value?.currentSong;
  return song ? musicService.isLiked(song.cid) : false;
});

const displayProgress = computed(() => {
  const val = draggingPercent.value ?? vm.value.progressPercent;
  return Math.max(0, Math.min(100, Number(val) || 0));
});

const displayVolumePercent = computed(() => {
  if (vm.value.muted) return 0;
  return Math.round(Math.max(0, Math.min(1, vm.value.volume)) * 100);
});

const modeIcon = computed<IconName>(() => {
  if (vm.value.mode === "shuffle") return "shuffle";
  if (vm.value.mode === "one") return "repeat-one";
  return "repeat";
});

const modeLabel = computed(() => {
  if (vm.value.mode === "shuffle") return t("sidepanel.mediaModeShuffle");
  if (vm.value.mode === "one") return t("sidepanel.mediaModeOne");
  return t("sidepanel.mediaModeOrder");
});

const fallbackCover = computed(() => {
  if (vm.value.channel === "netease") return DEFAULT_COVER;
  if (vm.value.channel === "siren") return DEFAULT_SIREN_COVER;
  return "";
});

const heroStyle = computed(() => ({
  "--sp-media-accent": vm.value.accent,
  "--sp-media-accent-soft": vm.value.accentSoft,
}));

const isSamePageNewTab = computed(() => {
  try {
    return typeof location !== "undefined" && /\/newtab(?:-[^/]+)?\.html$/i.test(location.pathname);
  } catch {
    return false;
  }
});

function selectChannel(id: SidePanelMediaChannel): void {
  preferredChannel.value = id;
}

function resolveLocalAnalyserTarget(): HTMLMediaElement | null {
  const ch = vm.value.channel;
  if (ch === "netease" || ch === "siren") {
    return musicService.getAudioElement();
  }
  if (ch === "bili-radio") {
    return document.getElementById("bili-radio-audio") as HTMLAudioElement | null;
  }
  return null;
}

function resolveLocalMusicFallback(): OffscreenMusicState | null {
  const local = musicService.getState();
  if (!local.currentSong && !local.queue.length) return null;
  const el = musicService.getAudioElement();
  return {
    playing: local.playing,
    currentSong: local.currentSong,
    currentTime: local.currentTime,
    duration: local.duration,
    mode: local.mode,
    queue: local.queue,
    queueIndex: local.queueIndex,
    currentLyric: local.currentLyric || "",
    volume: el ? el.volume : 1,
    muted: el ? el.muted : false,
  };
}

function resolveLocalBiliRadioFallback(): OffscreenBiliState | null {
  const player = (window as any).LogicWeaverBiliRadioPlayer;
  if (typeof player?.getState === "function") {
    const s = player.getState();
    if (s && (s.active || s.track || s.items?.length)) {
      const audioEl = document.getElementById("bili-radio-audio") as HTMLAudioElement | null;
      return {
        active: Boolean(s.active),
        loading: Boolean(s.loading),
        name: s.name || radioTapeState.seriesName || "B站电台",
        items: Array.isArray(s.items) ? s.items : [],
        index: typeof s.index === "number" ? s.index : 0,
        track: s.track || null,
        currentTime: Number(s.currentTime) || radioTapeState.currentTime || 0,
        duration: Number(s.duration) || radioTapeState.duration || 0,
        playing: Boolean(s.playing),
        error: s.error || "",
        mode: radioTapeState.mode || "order",
        volume: audioEl ? audioEl.volume : 1,
        muted: audioEl ? audioEl.muted : false,
      };
    }
  }
  if (!radioTapeState.active && !radioTapeState.bvid) return null;
  return {
    active: radioTapeState.active,
    loading: radioTapeState.loading,
    name: radioTapeState.seriesName || "B站电台",
    items: radioTapeState.bvid
      ? [{ bvid: radioTapeState.bvid, title: radioTapeState.title, cover: radioTapeState.coverUrl, author: radioTapeState.author, duration: radioTapeState.duration, cues: radioTapeState.cues }]
      : [],
    index: 0,
    track: radioTapeState.bvid
      ? { bvid: radioTapeState.bvid, title: radioTapeState.title, cover: radioTapeState.coverUrl, author: radioTapeState.author, duration: radioTapeState.duration, cues: radioTapeState.cues }
      : null,
    currentTime: radioTapeState.currentTime,
    duration: radioTapeState.duration,
    playing: radioTapeState.playing,
    error: "",
    mode: radioTapeState.mode || "order",
    volume: 1,
    muted: false,
  };
}

async function fetchRemoteNewTabVideo(): Promise<void> {
  const localVideo = getLocalNewTabVideoSnapshot();
  if (localVideo) {
    biliVideoState.value = localVideo;
    return;
  }
  const reply = await sendRuntimeMessage({ type: "newtab-video:get-state" });
  if (reply?.ok && reply.video) {
    biliVideoState.value = reply.video;
  }
}

async function refreshAllMediaStates(): Promise<void> {
  if (canUseOffscreenAudio()) {
    const snap = await fetchOffscreenAudioState();
    if (snap) {
      musicState.value = snap.music;
      biliRadioState.value = snap.bili;
    }
  } else {
    musicState.value = resolveLocalMusicFallback();
    biliRadioState.value = resolveLocalBiliRadioFallback();
  }
  await fetchRemoteNewTabVideo();
}

async function dispatchVideoCommand(action: string, payload?: Record<string, unknown>): Promise<void> {
  if (sendLocalNewTabVideoCommand(action, payload)) {
    biliVideoState.value = getLocalNewTabVideoSnapshot();
    return;
  }
  const reply = await sendRuntimeMessage({ type: "newtab-video:command", action, payload });
  if (reply?.ok) {
    biliVideoState.value = reply.video ?? biliVideoState.value;
  }
}

function handleTogglePlay(): void {
  const ch = vm.value.channel;
  if (ch === "netease" || ch === "siren") {
    if (canUseOffscreenAudio()) void sendAudioCommand("music", "toggle");
    else musicService.togglePlay();
    return;
  }
  if (ch === "bili-radio") {
    if (canUseOffscreenAudio()) void sendAudioCommand("bili", "toggle");
    else radioTapeController.togglePlay();
    return;
  }
  if (ch === "bili-video") {
    void dispatchVideoCommand("toggle");
  }
}

function handlePrev(): void {
  const ch = vm.value.channel;
  if (ch === "netease" || ch === "siren") {
    if (canUseOffscreenAudio()) void sendAudioCommand("music", "prev");
    else musicService.prev();
    return;
  }
  if (ch === "bili-radio") {
    if (canUseOffscreenAudio()) void sendAudioCommand("bili", "prev");
    else radioTapeController.prev();
  }
}

function handleNext(): void {
  const ch = vm.value.channel;
  if (ch === "netease" || ch === "siren") {
    if (canUseOffscreenAudio()) void sendAudioCommand("music", "next");
    else musicService.next();
    return;
  }
  if (ch === "bili-radio") {
    if (canUseOffscreenAudio()) void sendAudioCommand("bili", "next");
    else radioTapeController.next();
  }
}

function handleCycleMode(): void {
  const ch = vm.value.channel;
  if (ch === "netease" || ch === "siren") {
    const order: PlayMode[] = ["list", "one", "shuffle"];
    const next = order[(order.indexOf(vm.value.mode) + 1) % order.length];
    musicService.setPlayMode(next);
    if (musicState.value) musicState.value = { ...musicState.value, mode: next };
    return;
  }
  if (ch === "bili-radio") {
    const current = biliRadioState.value?.mode || "order";
    const next: "order" | "one" | "shuffle" =
      current === "order" ? "one" : current === "one" ? "shuffle" : "order";
    try { localStorage.setItem("bili_radio_mode", next); } catch {}
    if (canUseOffscreenAudio()) {
      void sendAudioCommand("bili", "set-mode", { mode: next });
    } else {
      radioTapeController.toggleMode();
    }
    if (biliRadioState.value) biliRadioState.value = { ...biliRadioState.value, mode: next };
  }
}

function handleToggleLike(): void {
  if (vm.value.channel !== "netease" && vm.value.channel !== "siren") return;
  const song = musicState.value?.currentSong;
  if (!song) return;
  const nowLiked = musicService.toggleLike(song);
  likedVersion.value++;
  emit("notify", nowLiked ? `已收藏「${song.name}」` : `已取消收藏「${song.name}」`);
}

function onSeekInput(event: Event): void {
  if (!vm.value.canSeek) return;
  const val = Number((event.target as HTMLInputElement).value);
  if (seekReleaseTimer) {
    clearTimeout(seekReleaseTimer);
    seekReleaseTimer = null;
  }
  draggingPercent.value = val;
  const ch = vm.value.channel;
  if (ch === "netease" || ch === "siren") {
    if (canUseOffscreenAudio()) void sendAudioCommand("music", "seek", { percent: val });
    else musicService.seek(val);
  } else if (ch === "bili-radio") {
    if (canUseOffscreenAudio()) void sendAudioCommand("bili", "seek", { percent: val });
    else radioTapeController.seek(val);
  } else if (ch === "bili-video") {
    void dispatchVideoCommand("seek", { percent: val });
  }
}

function onSeekEnd(): void {
  if (seekReleaseTimer) clearTimeout(seekReleaseTimer);
  seekReleaseTimer = setTimeout(() => {
    seekReleaseTimer = null;
    draggingPercent.value = null;
  }, 220);
}

function applyVolume(volume: number, muted?: boolean): void {
  const clamped = Math.min(1, Math.max(0, volume));
  if (clamped > 0.01) lastNonZeroVolume.value = clamped;
  const ch = vm.value.channel;
  if (ch === "netease" || ch === "siren") {
    if (canUseOffscreenAudio()) {
      void sendAudioCommand("music", "set-volume", { volume: clamped, ...(muted !== undefined ? { muted } : {}) });
    } else {
      const el = musicService.getAudioElement();
      if (el) {
        el.volume = clamped;
        if (muted !== undefined) el.muted = muted;
      }
    }
    if (musicState.value) {
      musicState.value = { ...musicState.value, volume: clamped, muted: muted ?? clamped === 0 };
    }
    return;
  }
  if (ch === "bili-radio") {
    if (canUseOffscreenAudio()) {
      void sendAudioCommand("bili", "set-volume", { volume: clamped, ...(muted !== undefined ? { muted } : {}) });
    } else {
      const el = document.getElementById("bili-radio-audio") as HTMLAudioElement | null;
      if (el) {
        el.volume = clamped;
        if (muted !== undefined) el.muted = muted;
      }
    }
    if (biliRadioState.value) {
      biliRadioState.value = { ...biliRadioState.value, volume: clamped, muted: muted ?? clamped === 0 };
    }
    return;
  }
  if (ch === "bili-video") {
    void dispatchVideoCommand("set-volume", { volume: clamped, ...(muted !== undefined ? { muted } : {}) });
    if (biliVideoState.value) {
      biliVideoState.value = { ...biliVideoState.value, volume: clamped, muted: muted ?? clamped === 0 };
    }
  }
}

function onVolumeInput(event: Event): void {
  const pct = Number((event.target as HTMLInputElement).value);
  const vol = Math.min(1, Math.max(0, pct / 100));
  applyVolume(vol, vol <= 0);
}

function handleToggleMute(): void {
  const currentlyMuted = vm.value.muted || vm.value.volume <= 0.001;
  if (currentlyMuted) {
    applyVolume(lastNonZeroVolume.value > 0.05 ? lastNonZeroVolume.value : 0.8, false);
  } else {
    lastNonZeroVolume.value = vm.value.volume > 0.05 ? vm.value.volume : 0.8;
    applyVolume(vm.value.volume, true);
  }
}

function handlePlayQueueIndex(index: number): void {
  const ch = vm.value.channel;
  if (ch === "netease" || ch === "siren") {
    if (canUseOffscreenAudio()) {
      void sendAudioCommand("music", "play-at", { index });
    } else {
      const target = musicState.value?.queue?.[index];
      if (target) void musicService.playSong(target);
    }
    return;
  }
  if (ch === "bili-radio") {
    if (canUseOffscreenAudio()) {
      void sendAudioCommand("bili", "play-at", { index });
    } else {
      const player = (window as any).LogicWeaverBiliRadioPlayer;
      if (typeof player?.playAt === "function") player.playAt(index);
    }
  }
}

async function quickStartSiren(): Promise<void> {
  if (!quickSirenEnabled.value || launchingSource.value) return;
  launchingSource.value = "siren";
  try {
    const songs = await musicService.getSirenSongs();
    if (!quickSirenEnabled.value) return;
    if (!songs.length) {
      emit("notify", "未能读取莱茵唱片曲库，请稍后重试", true);
      return;
    }
    const startIdx = Math.floor(Math.random() * songs.length);
    musicService.setQueue(songs, startIdx, false);
    const ok = await musicService.playSong(songs[startIdx]);
    preferredChannel.value = "siren";
    if (ok) emit("notify", `正在播放莱茵唱片 · ${songs[startIdx].name}`);
    else emit("notify", "莱茵唱片启动失败，请重试", true);
  } catch {
    emit("notify", "读取莱茵唱片曲库失败", true);
  } finally {
    launchingSource.value = "";
  }
}

async function quickStartNetease(): Promise<void> {
  if (!quickNeteaseEnabled.value || launchingSource.value) return;
  launchingSource.value = "netease";
  try {
    const cachedFavs = readPlaylistCache<NeteaseSong>(CACHED_FAVORITES_KEY);
    const recent = neteaseService.getRecentSongs();
    const list = cachedFavs.length ? cachedFavs : recent;
    if (list.length) {
      const queue = list.map(toNeteaseMusicSong);
      musicService.setQueue(queue, 0, false);
      const ok = await musicService.playNeteaseSong(list[0]);
      preferredChannel.value = "netease";
      if (ok) {
        emit("notify", `正在播放网易云 · ${list[0].name}`);
        return;
      }
    }
    if (!quickNeteaseEnabled.value) return;
    if (isSamePageNewTab.value) {
      musicModuleState.visible = true;
      emit("notify", "已打开网易云工作区，请挑选想听的歌曲");
    } else {
      emit("notify", "暂无缓存歌单，正在打开新标签页网易云…");
      openNewTabDashboard();
    }
  } catch {
    emit("notify", "启动网易云播放失败", true);
  } finally {
    launchingSource.value = "";
  }
}

function quickStartBiliRadio(): void {
  if (!quickBiliEnabled.value) return;
  if (biliRadioState.value && biliRadioState.value.items?.length > 0) {
    preferredChannel.value = "bili-radio";
    if (canUseOffscreenAudio()) void sendAudioCommand("bili", "toggle");
    else radioTapeController.togglePlay();
    return;
  }
  if (isSamePageNewTab.value && typeof (window as any).LogicWeaverMacDock?.triggerItem === "function") {
    (window as any).LogicWeaverMacDock.triggerItem("target", "daily-bilibili");
    emit("notify", "已打开 B站工作区，请选择电台或收藏夹开始播放");
    return;
  }
  emit("notify", "当前暂无电台队列，正在前往 B站工作区…");
  void focusOrOpenExtensionPage("bilibili.html");
}

async function focusOrOpenExtensionPage(pageFile: "newtab.html" | "bilibili.html"): Promise<void> {
  if (typeof chrome === "undefined" || !chrome.runtime?.getURL) return;
  const targetUrl = chrome.runtime.getURL(pageFile);
  try {
    if (chrome.tabs?.query && chrome.tabs?.update) {
      const tabs = await chrome.tabs.query({ currentWindow: true });
      const match = (tabs || []).find((tab: any) => typeof tab?.url === "string" && tab.url.startsWith(targetUrl));
      if (match?.id) {
        await chrome.tabs.update(match.id, { active: true });
        return;
      }
    }
  } catch {}
  if (chrome.tabs?.create) {
    void chrome.tabs.create({ url: targetUrl, active: true });
  }
}

function openNewTabDashboard(): void {
  void focusOrOpenExtensionPage("newtab.html");
}

function openCurrentSourceWorkspace(): void {
  const ch = vm.value.channel;
  if (isSamePageNewTab.value) {
    if (ch === "netease") {
      musicModuleState.visible = true;
      return;
    }
    if (ch === "siren") {
      sirenModuleState.visible = true;
      return;
    }
    if ((ch === "bili-radio" || ch === "bili-video") && typeof (window as any).LogicWeaverMacDock?.triggerItem === "function") {
      (window as any).LogicWeaverMacDock.triggerItem("target", "daily-bilibili");
      return;
    }
  }
  if (ch === "bili-radio" || ch === "bili-video") {
    void focusOrOpenExtensionPage("bilibili.html");
    return;
  }
  openNewTabDashboard();
}

let unsubOffscreen: (() => void) | null = null;
let unsubLocalVideo: (() => void) | null = null;
let unsubMusicService: (() => void) | null = null;
let unbindQueueWheel: (() => void) | null = null;

function onRuntimeMessage(message: any): void {
  if (message?.type === "newtab-video:state") {
    biliVideoState.value = message.state || null;
  }
}

function bindQueueWheel(): void {
  unbindQueueWheel?.();
  unbindQueueWheel = null;
  if (queueListRef.value) {
    unbindQueueWheel = attachNestedWheelScroll(queueListRef.value);
  }
}

watch(
  () => [props.active, vm.value.queue.length],
  () => {
    if (props.active) {
      void refreshAllMediaStates();
      void nextTick(bindQueueWheel);
    }
  }
);

onMounted(() => {
  if (canUseOffscreenAudio()) {
    unsubOffscreen = subscribeOffscreenAudioState((source, remote) => {
      if (source === "music") {
        musicState.value = remote as OffscreenMusicState;
      } else if (source === "bili") {
        biliRadioState.value = remote as OffscreenBiliState;
      }
    });
  }
  unsubMusicService = musicService.subscribe(() => {
    likedVersion.value++;
    if (!canUseOffscreenAudio()) {
      musicState.value = resolveLocalMusicFallback();
    }
  });
  unsubLocalVideo = subscribeLocalNewTabVideoState((snap) => {
    if (snap) biliVideoState.value = snap;
    else if (isSamePageNewTab.value) biliVideoState.value = null;
  });
  if (typeof chrome !== "undefined" && chrome.runtime?.onMessage?.addListener) {
    chrome.runtime.onMessage.addListener(onRuntimeMessage);
  }
  void refreshAllMediaStates();
  void nextTick(bindQueueWheel);
});

onUnmounted(() => {
  if (seekReleaseTimer) {
    clearTimeout(seekReleaseTimer);
    seekReleaseTimer = null;
  }
  unsubOffscreen?.();
  unsubLocalVideo?.();
  unsubMusicService?.();
  unbindQueueWheel?.();
  if (typeof chrome !== "undefined" && chrome.runtime?.onMessage?.removeListener) {
    chrome.runtime.onMessage.removeListener(onRuntimeMessage);
  }
});
</script>

<template>
  <div class="sp-media-root" :style="heroStyle">
    <!-- 顶部状态与多源切换栏 -->
    <div class="sp-media-topbar">
      <div class="sp-media-channel-strip">
        <template v-if="activeChannelChips.length">
          <button
            v-for="chip in activeChannelChips"
            :key="chip.id"
            type="button"
            class="sp-media-chip"
            :class="{ active: vm.channel === chip.id, playing: chip.playing }"
            :style="{ '--chip-accent': chip.accent }"
            @click="selectChannel(chip.id)"
          >
            <img :src="chip.iconAsset" alt="" class="sp-media-chip-icon" />
            <span>{{ chip.label }}</span>
            <span v-if="chip.playing" class="sp-media-eq is-tiny" aria-hidden="true">
              <i /><i /><i />
            </span>
          </button>
        </template>
        <div v-else class="sp-media-idle-heading">
          <AppIcon name="headphones" :size="13" />
          <span>{{ t('sidepanel.mediaCenterTitle') }}</span>
        </div>
      </div>

      <div class="sp-media-top-tools">
        <button
          type="button"
          class="sp-media-mini-btn"
          :title="t('sidepanel.mediaRefreshTip')"
          :aria-label="t('sidepanel.mediaRefreshTip')"
          @click="refreshAllMediaStates"
        >
          <AppIcon name="refresh" :size="12" />
        </button>
        <button
          type="button"
          class="sp-media-mini-btn"
          :title="t('sidepanel.mediaOpenWorkspaceTip')"
          :aria-label="t('sidepanel.mediaOpenWorkspaceTip')"
          @click="openCurrentSourceWorkspace"
        >
          <AppIcon name="external-link" :size="12" />
        </button>
      </div>
    </div>

    <!-- 主舞台：黑胶唱片氛围卡片 -->
    <section class="sp-media-stage" :class="{ 'is-playing': vm.playing, 'is-idle': vm.channel === 'idle' }">
      <div
        v-if="vm.coverUrl && !coverFailed"
        class="sp-media-stage-glow"
        :style="{ backgroundImage: `url(${vm.coverUrl})` }"
        aria-hidden="true"
      />
      <div class="sp-media-stage-scrim" aria-hidden="true" />

      <div class="sp-media-stage-inner">
        <!-- 封面 + 旋转唱片边缘 + 信息 -->
        <div class="sp-media-hero-row">
          <div class="sp-media-artwork-wrap" :class="{ spinning: vm.playing }">
            <div class="sp-media-vinyl" aria-hidden="true">
              <span class="sp-media-vinyl-core" />
            </div>
            <div class="sp-media-cover-frame">
              <img
                v-if="vm.coverUrl && !coverFailed"
                :src="vm.coverUrl"
                alt=""
                class="sp-media-cover-img"
                referrerpolicy="no-referrer"
                @error="coverFailed = true"
              />
              <img
                v-else-if="fallbackCover"
                :src="fallbackCover"
                alt=""
                class="sp-media-cover-img"
              />
              <div v-else class="sp-media-cover-placeholder">
                <AppIcon name="music" :size="26" />
              </div>
              <span v-if="vm.playing" class="sp-media-live-badge" aria-hidden="true">
                <span class="sp-media-eq">
                  <i /><i /><i />
                </span>
              </span>
            </div>
          </div>

          <div class="sp-media-meta">
            <div class="sp-media-badge-row">
              <span class="sp-media-source-pill">
                <img :src="vm.sourceIconAsset" alt="" class="sp-media-source-icon" />
                <span>{{ vm.sourceBadge }}</span>
              </span>
              <span v-if="vm.loading" class="sp-media-status-tag">加载中…</span>
              <span v-else-if="vm.playing" class="sp-media-status-tag is-live">播放中</span>
            </div>
            <h3 class="sp-media-title" :title="vm.title">{{ vm.title }}</h3>
            <p class="sp-media-artist" :title="vm.artist">{{ vm.artist }}</p>
          </div>
        </div>

        <!-- 实时歌词 / AI 字幕栏 -->
        <div v-if="vm.error" class="sp-media-lyric-strip is-error" :title="vm.error">
          <AppIcon name="alert-triangle" :size="12" />
          <span>{{ vm.error }}</span>
        </div>
        <div v-else-if="vm.lyric" class="sp-media-lyric-strip" :title="vm.lyric">
          <span class="sp-media-lyric-dot" :class="{ active: vm.playing }" aria-hidden="true" />
          <span class="sp-media-lyric-text">{{ vm.lyric }}</span>
        </div>

        <!-- 进度条 -->
        <div class="sp-media-progress-block">
          <input
            type="range"
            class="sp-media-seek"
            min="0"
            max="100"
            step="0.1"
            :disabled="!vm.canSeek"
            :value="displayProgress"
            :style="{ '--seek-progress': `${displayProgress}%` }"
            :aria-label="t('sidepanel.mediaSeekLabel')"
            @input="onSeekInput"
            @change="onSeekEnd"
          />
          <div class="sp-media-time-row">
            <span>{{ vm.formattedCurrent }}</span>
            <span>{{ vm.formattedDuration }}</span>
          </div>
        </div>

        <!-- 主控按键栏 -->
        <div class="sp-media-transport">
          <button
            type="button"
            class="sp-media-ctrl-btn"
            :disabled="!vm.canCycleMode"
            :title="modeLabel"
            :aria-label="modeLabel"
            @click="handleCycleMode"
          >
            <AppIcon :name="modeIcon" :size="15" />
          </button>

          <button
            type="button"
            class="sp-media-ctrl-btn is-step"
            :disabled="!vm.canPrevNext"
            :title="t('sidepanel.mediaPrevTip')"
            :aria-label="t('sidepanel.mediaPrevTip')"
            @click="handlePrev"
          >
            <AppIcon name="skip-back" :size="17" />
          </button>

          <button
            type="button"
            class="sp-media-play-btn"
            :class="{ playing: vm.playing }"
            :disabled="vm.channel === 'idle'"
            :title="vm.playing ? t('sidepanel.mediaPauseTip') : t('sidepanel.mediaPlayTip')"
            :aria-label="vm.playing ? t('sidepanel.mediaPauseTip') : t('sidepanel.mediaPlayTip')"
            @click="handleTogglePlay"
          >
            <AppIcon :name="vm.playing ? 'pause' : 'play'" :size="19" />
          </button>

          <button
            type="button"
            class="sp-media-ctrl-btn is-step"
            :disabled="!vm.canPrevNext"
            :title="t('sidepanel.mediaNextTip')"
            :aria-label="t('sidepanel.mediaNextTip')"
            @click="handleNext"
          >
            <AppIcon name="skip-forward" :size="17" />
          </button>

          <button
            type="button"
            class="sp-media-ctrl-btn"
            :class="{ 'is-liked': isCurrentLiked }"
            :disabled="!vm.canLike"
            :title="t('sidepanel.mediaLikeTip')"
            :aria-label="t('sidepanel.mediaLikeTip')"
            @click="handleToggleLike"
          >
            <AppIcon name="heart" :size="15" />
          </button>
        </div>

        <!-- 音量控制条 -->
        <div v-if="vm.channel !== 'idle'" class="sp-media-volume-row">
          <button
            type="button"
            class="sp-media-mute-btn"
            :class="{ muted: vm.muted || displayVolumePercent === 0 }"
            :title="vm.muted || displayVolumePercent === 0 ? '取消静音' : '静音'"
            :aria-label="vm.muted || displayVolumePercent === 0 ? '取消静音' : '静音'"
            @click="handleToggleMute"
          >
            <AppIcon name="sliders" :size="12" />
            <span>{{ vm.muted || displayVolumePercent === 0 ? '静音' : '音量' }}</span>
          </button>
          <input
            type="range"
            class="sp-media-volume-slider"
            min="0"
            max="100"
            step="1"
            :value="displayVolumePercent"
            :style="{ '--vol-progress': `${displayVolumePercent}%` }"
            aria-label="音量调节"
            @input="onVolumeInput"
          />
          <span class="sp-media-volume-val">{{ displayVolumePercent }}%</span>
        </div>
      </div>
    </section>

    <!-- 快捷音源切换 / 快速开听面板 -->
    <section v-if="quickNeteaseEnabled || quickSirenEnabled || quickBiliEnabled" class="sp-media-quick-deck">
      <div class="sp-media-section-head">
        <span>{{ vm.channel === 'idle' ? '快速开听' : '快捷切换音源' }}</span>
        <span class="sp-media-section-sub">{{ [quickNeteaseEnabled ? '网易云' : '', quickSirenEnabled ? '莱茵' : '', quickBiliEnabled ? 'B站' : ''].filter(Boolean).join(' · ') }}</span>
      </div>
      <div class="sp-media-quick-grid" :style="{ '--quick-source-count': quickSourceCount }">
        <button
          type="button"
          v-if="quickNeteaseEnabled"
          class="sp-media-quick-card is-netease"
          :class="{ active: vm.channel === 'netease' }"
          :disabled="launchingSource === 'netease'"
          @click="quickStartNetease"
        >
          <img :src="'assets/netease.svg'" alt="" class="sp-media-quick-icon" />
          <div class="sp-media-quick-copy">
            <strong>网易云</strong>
            <small>{{ launchingSource === 'netease' ? '正在启动…' : '歌单 / 最近' }}</small>
          </div>
        </button>

        <button
          type="button"
          v-if="quickSirenEnabled"
          class="sp-media-quick-card is-siren"
          :class="{ active: vm.channel === 'siren' }"
          :disabled="launchingSource === 'siren'"
          @click="quickStartSiren"
        >
          <img :src="'assets/siren.svg'" alt="" class="sp-media-quick-icon" />
          <div class="sp-media-quick-copy">
            <strong>莱茵唱片</strong>
            <small>{{ launchingSource === 'siren' ? '载入曲库…' : '随机原声' }}</small>
          </div>
        </button>

        <button
          type="button"
          v-if="quickBiliEnabled"
          class="sp-media-quick-card is-bili"
          :class="{ active: vm.channel === 'bili-radio' }"
          @click="quickStartBiliRadio"
        >
          <img :src="'assets/bilibili.svg'" alt="" class="sp-media-quick-icon" />
          <div class="sp-media-quick-copy">
            <strong>B站电台</strong>
            <small>{{ biliRadioState?.items?.length ? `${biliRadioState.items.length} 首待播` : '收藏连播' }}</small>
          </div>
        </button>
      </div>
    </section>

    <!-- 当前播放队列（有曲目时呈现，默认窗口化渲染当前附近曲目避免百首 DOM 卡顿） -->
    <section v-if="vm.queue.length > 0" class="sp-media-queue-panel">
      <div class="sp-media-section-head">
        <span>播放队列</span>
        <span class="sp-media-queue-head-right">
          <span class="sp-media-section-sub">{{ vm.queue.length }} 首 · 点击切歌</span>
          <button
            v-if="vm.queue.length > QUEUE_WINDOW_SIZE"
            type="button"
            class="sp-media-queue-expand-btn"
            @click="showFullQueue = !showFullQueue"
          >
            {{ isQueueWindowed ? `仅显示附近 ${QUEUE_WINDOW_SIZE} 首 · 展开全部` : '收起为附近曲目' }}
          </button>
        </span>
      </div>
      <div ref="queueListRef" class="sp-media-queue-list">
        <button
          v-for="item in visibleQueue"
          :key="item.key"
          type="button"
          class="sp-media-queue-row"
          :class="{ active: item.active }"
          :title="`${item.title} — ${item.artist}`"
          @click="handlePlayQueueIndex(item.index)"
        >
          <span class="sp-media-queue-idx">
            <span v-if="item.active && vm.playing" class="sp-media-eq is-tiny" aria-hidden="true">
              <i /><i /><i />
            </span>
            <template v-else>{{ item.index + 1 }}</template>
          </span>
          <img
            v-if="item.coverUrl"
            :src="item.coverUrl"
            alt=""
            class="sp-media-queue-thumb"
            loading="lazy"
            referrerpolicy="no-referrer"
          />
          <span v-else class="sp-media-queue-thumb is-fallback">
            <AppIcon name="music" :size="11" />
          </span>
          <span class="sp-media-queue-meta">
            <strong class="sp-media-queue-title">{{ item.title }}</strong>
            <small class="sp-media-queue-artist">{{ item.artist }}</small>
          </span>
        </button>
      </div>
    </section>

    <!-- 音频可视化（音浪 / 频谱 / 波形 / 声控动效） -->
    <SidePanelAudioVisualizer
      :active="props.active"
      :channel="vm.channel"
      :playing="vm.playing"
      :accent="vm.accent"
      :source-label="vm.sourceBadge"
      :get-local-media-element="resolveLocalAnalyserTarget"
      @notify="(msg, bad) => emit('notify', msg, bad)"
    />
  </div>
</template>

<style scoped>
.sp-media-root {
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex: 1 1 auto;
  min-height: 0;
  color: var(--text);
}

/* 顶部多源切换与工具条 */
.sp-media-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.sp-media-channel-strip {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
  min-width: 0;
  flex: 1;
}
.sp-media-idle-heading {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  font-weight: 700;
  color: var(--muted);
}
.sp-media-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding: 0 8px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--muted);
  font-size: 10.5px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}
.sp-media-chip:hover {
  background: var(--surface-hover);
  color: var(--heading);
}
.sp-media-chip.active {
  background: color-mix(in srgb, var(--chip-accent, #0284c7) 14%, var(--panel));
  border-color: color-mix(in srgb, var(--chip-accent, #0284c7) 55%, var(--border));
  color: var(--chip-accent, #0284c7);
}
.sp-media-chip-icon {
  width: 12px;
  height: 12px;
  object-fit: contain;
  flex-shrink: 0;
}
.sp-media-top-tools {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}
.sp-media-mini-btn {
  width: 24px;
  height: 24px;
  padding: 0;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}
.sp-media-mini-btn:hover {
  background: var(--surface-hover);
  color: var(--heading);
  border-color: color-mix(in srgb, var(--sp-media-accent, #0284c7) 45%, var(--border));
}

/* 主舞台：专辑氛围卡 */
.sp-media-stage {
  position: relative;
  border-radius: 14px;
  border: 1px solid color-mix(in srgb, var(--sp-media-accent, #0284c7) 24%, var(--border));
  background: var(--panel);
  overflow: hidden;
  box-shadow: 0 6px 20px color-mix(in srgb, var(--heading) 6%, transparent);
}
.sp-media-stage-glow {
  position: absolute;
  inset: -24px;
  background-size: cover;
  background-position: center;
  filter: blur(26px) saturate(1.45);
  opacity: 0.24;
  transform: scale(1.1);
  pointer-events: none;
}
.sp-media-stage-scrim {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at 18% 15%, var(--sp-media-accent-soft, rgba(2, 132, 199, 0.14)), transparent 58%),
    linear-gradient(180deg, color-mix(in srgb, var(--panel) 52%, transparent), color-mix(in srgb, var(--panel) 92%, transparent));
  pointer-events: none;
}
.sp-media-stage-inner {
  position: relative;
  z-index: 1;
  padding: 13px 13px 12px;
  display: flex;
  flex-direction: column;
  gap: 11px;
}

/* 唱片与封面组合 */
.sp-media-hero-row {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}
.sp-media-artwork-wrap {
  position: relative;
  width: 92px;
  height: 78px;
  flex-shrink: 0;
}
.sp-media-vinyl {
  position: absolute;
  top: 4px;
  right: 0;
  width: 70px;
  height: 70px;
  border-radius: 50%;
  background:
    repeating-radial-gradient(
      circle at center,
      rgba(255, 255, 255, 0.08) 0 1px,
      transparent 1px 4px
    ),
    radial-gradient(circle at center, #334155 0%, #1e293b 52%, #020617 100%);
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.22);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.35s ease;
}
.sp-media-artwork-wrap.spinning .sp-media-vinyl {
  animation: spVinylSpin 10s linear infinite;
}
.sp-media-vinyl-core {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--sp-media-accent, #0284c7);
  border: 5px solid #1e293b;
  box-sizing: border-box;
}
.sp-media-cover-frame {
  position: relative;
  z-index: 2;
  width: 78px;
  height: 78px;
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--border) 90%, transparent);
  background: var(--surface);
  box-shadow: 0 8px 18px color-mix(in srgb, var(--heading) 16%, transparent);
  display: flex;
  align-items: center;
  justify-content: center;
}
.sp-media-cover-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.sp-media-cover-placeholder {
  color: var(--sp-media-accent, #0284c7);
  opacity: 0.78;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.sp-media-live-badge {
  position: absolute;
  right: 5px;
  bottom: 5px;
  padding: 3px 5px;
  border-radius: 6px;
  background: color-mix(in srgb, var(--sp-media-accent, #0284c7) 88%, #000);
  color: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.28);
}

/* 曲目信息 */
.sp-media-meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.sp-media-badge-row {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}
.sp-media-source-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--sp-media-accent-soft, rgba(2, 132, 199, 0.14));
  color: var(--sp-media-accent, #0284c7);
  font-size: 10px;
  font-weight: 700;
  line-height: 1.25;
}
.sp-media-source-icon {
  width: 11px;
  height: 11px;
  object-fit: contain;
}
.sp-media-status-tag {
  font-size: 9.5px;
  font-weight: 600;
  color: var(--muted);
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--surface);
  border: 1px solid var(--border);
}
.sp-media-status-tag.is-live {
  color: #10b981;
  border-color: rgba(16, 185, 129, 0.35);
  background: rgba(16, 185, 129, 0.1);
}
.sp-media-title {
  margin: 0;
  font-size: 13.5px;
  font-weight: 700;
  line-height: 1.3;
  color: var(--heading);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
}
.sp-media-artist {
  margin: 0;
  font-size: 11px;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 歌词 / AI 字幕栏 */
.sp-media-lyric-strip {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 9px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--surface) 82%, transparent);
  border: 1px solid color-mix(in srgb, var(--border) 85%, transparent);
  font-size: 11px;
  color: var(--heading);
  min-width: 0;
}
.sp-media-lyric-strip.is-error {
  color: #e11d48;
  border-color: rgba(225, 29, 72, 0.3);
  background: rgba(225, 29, 72, 0.08);
}
.sp-media-lyric-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--muted);
  flex-shrink: 0;
}
.sp-media-lyric-dot.active {
  background: var(--sp-media-accent, #0284c7);
  box-shadow: 0 0 0 3px var(--sp-media-accent-soft, rgba(2, 132, 199, 0.2));
}
.sp-media-lyric-text {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 进度条 */
.sp-media-progress-block {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.sp-media-seek {
  width: 100%;
  height: 5px;
  margin: 0;
  -webkit-appearance: none;
  appearance: none;
  border-radius: 999px;
  background: linear-gradient(
    to right,
    var(--sp-media-accent, #0284c7) var(--seek-progress, 0%),
    color-mix(in srgb, var(--muted) 22%, transparent) var(--seek-progress, 0%)
  );
  cursor: pointer;
  outline: none;
}
.sp-media-seek:disabled {
  cursor: default;
  opacity: 0.55;
}
.sp-media-seek::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: var(--sp-media-accent, #0284c7);
  border: 2px solid var(--panel);
  box-shadow: 0 1px 5px rgba(0, 0, 0, 0.28);
  cursor: pointer;
  transition: transform 0.14s ease;
}
.sp-media-seek:not(:disabled):hover::-webkit-slider-thumb {
  transform: scale(1.18);
}
.sp-media-time-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 10px;
  font-weight: 600;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

/* 主控按键栏 */
.sp-media-transport {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 2px 6px;
}
.sp-media-ctrl-btn {
  width: 32px;
  height: 32px;
  padding: 0;
  border-radius: 50%;
  border: none;
  background: transparent;
  color: var(--text);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease, transform 0.15s ease;
}
.sp-media-ctrl-btn.is-step {
  width: 36px;
  height: 36px;
  color: var(--heading);
}
.sp-media-ctrl-btn:hover:not(:disabled) {
  background: var(--surface-hover);
  color: var(--sp-media-accent, #0284c7);
}
.sp-media-ctrl-btn:disabled {
  opacity: 0.32;
  cursor: not-allowed;
}
.sp-media-ctrl-btn.is-liked {
  color: #f43f5e;
  --lw-heart-fill: currentColor;
}
.sp-media-play-btn {
  width: 44px;
  height: 44px;
  padding: 0;
  border-radius: 50%;
  border: none;
  background: var(--sp-media-accent, #0284c7);
  color: #ffffff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: 0 6px 16px color-mix(in srgb, var(--sp-media-accent, #0284c7) 42%, transparent);
  transition: transform 0.15s ease, box-shadow 0.15s ease, opacity 0.15s ease;
}
.sp-media-play-btn:hover:not(:disabled) {
  transform: scale(1.06);
  box-shadow: 0 8px 20px color-mix(in srgb, var(--sp-media-accent, #0284c7) 52%, transparent);
}
.sp-media-play-btn:active:not(:disabled) {
  transform: scale(0.95);
}
.sp-media-play-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
  box-shadow: none;
}

/* 音量条 */
.sp-media-volume-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-top: 2px;
}
.sp-media-mute-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 6px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--muted);
  font-size: 10px;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
  transition: color 0.14s ease, border-color 0.14s ease;
}
.sp-media-mute-btn:hover {
  color: var(--heading);
  border-color: color-mix(in srgb, var(--sp-media-accent, #0284c7) 45%, var(--border));
}
.sp-media-mute-btn.muted {
  color: #e11d48;
  border-color: rgba(225, 29, 72, 0.35);
}
.sp-media-volume-slider {
  flex: 1;
  min-width: 0;
  height: 4px;
  margin: 0;
  -webkit-appearance: none;
  appearance: none;
  border-radius: 999px;
  background: linear-gradient(
    to right,
    var(--sp-media-accent, #0284c7) var(--vol-progress, 80%),
    color-mix(in srgb, var(--muted) 22%, transparent) var(--vol-progress, 80%)
  );
  cursor: pointer;
  outline: none;
}
.sp-media-volume-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--heading);
  cursor: pointer;
}
.sp-media-volume-val {
  font-size: 10px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
  width: 28px;
  text-align: right;
  flex-shrink: 0;
}

/* 快捷切换音源卡组 */
.sp-media-quick-deck,
.sp-media-queue-panel {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.sp-media-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 2px;
  font-size: 11px;
  font-weight: 700;
  color: var(--heading);
}
.sp-media-section-sub {
  font-size: 10px;
  font-weight: 500;
  color: var(--muted);
}
.sp-media-quick-grid {
  display: grid;
  grid-template-columns: repeat(var(--quick-source-count, 3), minmax(0, 1fr));
  gap: 6px;
}
.sp-media-quick-card {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 7px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--text);
  cursor: pointer;
  text-align: left;
  min-width: 0;
  transition: background-color 0.15s ease, border-color 0.15s ease, transform 0.15s ease;
}
.sp-media-quick-card:hover:not(:disabled) {
  background: var(--surface-hover);
  transform: translateY(-1px);
}
.sp-media-quick-card.is-netease.active,
.sp-media-quick-card.is-netease:hover:not(:disabled) {
  border-color: rgba(225, 29, 72, 0.45);
}
.sp-media-quick-card.is-siren.active,
.sp-media-quick-card.is-siren:hover:not(:disabled) {
  border-color: rgba(237, 130, 27, 0.5);
}
.sp-media-quick-card.is-bili.active,
.sp-media-quick-card.is-bili:hover:not(:disabled) {
  border-color: rgba(251, 114, 153, 0.5);
}
.sp-media-quick-icon {
  width: 20px;
  height: 20px;
  object-fit: contain;
  flex-shrink: 0;
}
.sp-media-quick-copy {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.sp-media-quick-copy strong {
  font-size: 11px;
  font-weight: 700;
  color: var(--heading);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sp-media-quick-copy small {
  font-size: 9.5px;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 播放队列 */
.sp-media-queue-panel {
  flex: 0 1 auto;
  min-height: 0;
}
.sp-media-queue-head-right {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.sp-media-queue-expand-btn {
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--muted);
  border-radius: 6px;
  padding: 1px 6px;
  font-size: 9.5px;
  font-weight: 600;
  cursor: pointer;
}
.sp-media-queue-expand-btn:hover {
  color: var(--heading);
  border-color: color-mix(in srgb, var(--sp-media-accent, #0284c7) 45%, var(--border));
}
.sp-media-queue-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 220px;
  overflow-y: auto;
  padding-right: 2px;
}
.sp-media-queue-list::-webkit-scrollbar {
  width: 4px;
}
.sp-media-queue-list::-webkit-scrollbar-thumb {
  background: var(--border);
  border-radius: 4px;
}
.sp-media-queue-row {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 5px 7px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: var(--panel);
  color: var(--text);
  cursor: pointer;
  text-align: left;
  min-width: 0;
  transition: background-color 0.14s ease, border-color 0.14s ease;
}
.sp-media-queue-row:hover {
  background: var(--surface-hover);
}
.sp-media-queue-row.active {
  background: var(--sp-media-accent-soft, rgba(2, 132, 199, 0.14));
  border-color: color-mix(in srgb, var(--sp-media-accent, #0284c7) 40%, var(--border));
}
.sp-media-queue-idx {
  width: 18px;
  font-size: 10px;
  font-weight: 600;
  color: var(--muted);
  text-align: center;
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.sp-media-queue-row.active .sp-media-queue-idx {
  color: var(--sp-media-accent, #0284c7);
}
.sp-media-queue-thumb {
  width: 26px;
  height: 26px;
  border-radius: 6px;
  object-fit: cover;
  flex-shrink: 0;
  background: var(--surface);
}
.sp-media-queue-thumb.is-fallback {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--muted);
  border: 1px solid var(--border);
}
.sp-media-queue-meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.sp-media-queue-title {
  font-size: 11px;
  font-weight: 600;
  color: var(--heading);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sp-media-queue-row.active .sp-media-queue-title {
  color: var(--sp-media-accent, #0284c7);
}
.sp-media-queue-artist {
  font-size: 9.5px;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 迷你均衡器动画 */
.sp-media-eq {
  display: inline-flex;
  align-items: flex-end;
  gap: 2px;
  height: 11px;
}
.sp-media-eq.is-tiny {
  height: 9px;
  gap: 1.5px;
}
.sp-media-eq i {
  display: block;
  width: 2px;
  border-radius: 2px;
  background: currentColor;
  animation: spEqBounce 0.9s ease-in-out infinite alternate;
}
.sp-media-eq i:nth-child(1) { height: 45%; animation-delay: 0s; }
.sp-media-eq i:nth-child(2) { height: 100%; animation-delay: 0.22s; }
.sp-media-eq i:nth-child(3) { height: 65%; animation-delay: 0.44s; }

@keyframes spVinylSpin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
@keyframes spEqBounce {
  0% { transform: scaleY(0.35); }
  100% { transform: scaleY(1); }
}
@media (prefers-reduced-motion: reduce) {
  .sp-media-artwork-wrap.spinning .sp-media-vinyl,
  .sp-media-eq i {
    animation: none;
  }
}
</style>
