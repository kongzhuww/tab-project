<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { t } from "../i18n";
import { WallpaperService } from "../services/wallpaper.service";
import { applyFrame, cachedFrame, normalizeFrame, type Frame } from "../theme/frame";
import { writeExtensionStorage } from "../core/storage-repo";
const props = defineProps<{ value: { type: string; mediaType?: string; name?: string; storageKey?: string; scene?: { source: string } } }>();
const frame = ref(cachedFrame());
const portrait = ref(false);
const url = ref("");
const resolution = ref("");
const modes = ["cover","contain","custom"] as const;
const controls = ["scale","x","y"] as const;
const isVideo = computed(() => props.value.type === "video" ||
  /^video\//i.test(props.value.mediaType || "") || /\.(mp4|webm)$/i.test(props.value.name || ""));
watch(() => props.value, async (value, _, cleanup) => {
  const controller = new AbortController();
  resolution.value = "";
  cleanup(() => {
    controller.abort();
    if (url.value) URL.revokeObjectURL(url.value);
    url.value = "";
  });
  try {
    const next = value.type === "video"
      ? await WallpaperService.createActiveVideoPreviewUrl(controller.signal)
      : await WallpaperService.createLibraryPreviewUrl(value.storageKey, controller.signal);
    if (!controller.signal.aborted) url.value = next || "";
    else if (next) URL.revokeObjectURL(next);
  } catch { /* An unavailable local attachment has no preview. */ }
}, { immediate: true });
function dimensions(event: Event) {
  const media = event.target as HTMLImageElement | HTMLVideoElement;
  if (media.src !== url.value) return;
  resolution.value = media instanceof HTMLVideoElement
    ? media.videoWidth + " × " + media.videoHeight
    : media.naturalWidth + " × " + media.naturalHeight;
}
function update(patch?: Partial<Frame>) {
  const next = normalizeFrame(patch && { ...frame.value, ...patch });
  frame.value = next;
  applyFrame(next, true);
  void writeExtensionStorage({ sceneFrame: next });
}
</script>
<template>
  <section class="field full-width scene-frame">
    <header>
      <strong>{{ t("settings.wallpaper.frame.title") }}</strong>
      <button type="button" @click="portrait = !portrait">{{ t(portrait ? "settings.wallpaper.frame.landscape" : "settings.wallpaper.frame.portrait") }}</button>
      <button type="button" @click="update()">{{ t("settings.wallpaper.frame.reset") }}</button>
    </header>
    <div class="layout">
      <div class="viewport" :class="{ portrait }">
        <video v-if="url && isVideo" :key="url" :src="url" autoplay muted loop playsinline @loadedmetadata="dimensions" />
        <img v-else-if="url" :key="url" :src="url" alt="" @load="dimensions">
        <small v-if="resolution && isVideo">{{ resolution }} · {{ t("settings.wallpaper.frame.video") }}</small>
        <small v-else-if="resolution">{{ resolution }} · {{ value.scene?.source === "scene-pkg" ? "scene.pkg " : "" }}{{ t(value.scene?.source === "preview" ? "settings.wallpaper.frame.preview" : "settings.wallpaper.frame.original") }}</small>
      </div>
      <div class="controls">
        <header>
          <button v-for="fit in modes" :key="fit" type="button" :aria-pressed="frame.fit === fit"
            @click="update({ fit, scale: fit === 'custom' ? frame.scale : 100 })">{{ t(`settings.wallpaper.frame.${fit}` as const) }}</button>
        </header>
        <label v-for="key in controls" :key="key">
          {{ t(`settings.wallpaper.frame.${key}` as const) }}
          <input type="range" :min="key === 'scale' ? 50 : 0" :max="key === 'scale' ? 200 : 100" :value="frame[key]"
            @input="update({ [key]: Number(($event.target as HTMLInputElement).value) })">
          <output>{{ frame[key] }}%</output>
        </label>
      </div>
    </div>
  </section>
</template>
<style scoped>
.scene-frame { display:grid; gap:12px; padding:14px; border:1px solid var(--border); border-radius:14px; background:var(--surface); }
header,.layout,label { display:flex; align-items:center; flex-wrap:wrap; gap:8px; }
strong { margin-right:auto; }
button,small { background:var(--panel); border:1px solid var(--border); color:var(--text); padding:5px 9px; border-radius:9px; font-size:12px; }
button { cursor:pointer; }
button[aria-pressed=true] { border-color:var(--brand-accent); color:var(--brand-accent); }
.viewport { margin:auto; position:relative; width:min(100%,320px); aspect-ratio:16/9; overflow:hidden; border-radius:10px; background:var(--panel); }
.portrait { width:min(100%,158px); aspect-ratio:9/16; }
img,video { display:block; width:100%; height:100%; object-fit:var(--scene-fit,cover); object-position:var(--scene-position,center); transform-origin:var(--scene-position,center); transform:scale(var(--scene-scale,1)); }
small { position:absolute; bottom:6px; left:6px; }
.controls { display:grid; gap:12px; flex:1 1 245px; }
input { flex:1; min-width:55px; accent-color:var(--brand-accent); }
output { min-width:4ch; text-align:right; font-variant-numeric:tabular-nums; }
</style>
