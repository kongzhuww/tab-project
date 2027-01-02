<script setup lang="ts">
import { ref, shallowRef, watch } from "vue";
import { images } from "../sdk/images";
import { todoistService } from "../services/todoist.service";
import { commentImage, FILE_ORIGIN, IMAGE_ORIGINS, matchingImage, todoistFileUrl } from "./task-images";

const props = defineProps<{ taskId: string; url: string; name: string }>();
const src = ref("");
const blob = shallowRef<Blob>();
const status = ref<"image" | "loading" | "permission" | "failed">("image");
const attempt = ref(0);
const origins = IMAGE_ORIGINS.map(origin => origin + "/*");
let controller: AbortController;
let refreshed = false;

watch([() => props.taskId, () => props.url, attempt], (_, __, cleanup) => {
  controller = new AbortController();
  refreshed = false;
  status.value = "image";
  src.value = props.url;
  blob.value = undefined;
  cleanup(() => {
    controller.abort();
    if (blob.value) URL.revokeObjectURL(src.value);
  });
}, { immediate: true, flush: "sync" });

async function recover(event?: Event) {
  const signal = controller.signal;
  if (signal.aborted || status.value === "loading") return;
  if (event && (event.target as HTMLImageElement).getAttribute("src") !== src.value) return;
  const url = todoistFileUrl(src.value);
  if (!url) { status.value = "failed"; return; }
  status.value = "loading";
  try {
    if (url.origin === FILE_ORIGIN) {
      const allowed = await chrome.permissions.contains({ origins });
      if (signal.aborted) return;
      if (!allowed) { status.value = "permission"; return; }
      const image = await todoistService.readTaskImage(url.href, signal);
      if (signal.aborted) return;
      blob.value = image;
      src.value = URL.createObjectURL(image);
      status.value = "image";
      return;
    }
    if (!refreshed && props.taskId && !props.taskId.startsWith("optimistic-")) {
      refreshed = true;
      const comments = await todoistService.getComments(props.taskId, signal);
      if (signal.aborted) return;
      const candidates = comments.map(commentImage).filter(image => image !== undefined);
      const fresh = matchingImage(src.value, candidates);
      if (fresh) {
        src.value = fresh.url;
        status.value = "image";
        return;
      }
    }
  } catch {
    // 不把私有文件链接、签名或请求错误写入日志。
  }
  if (!signal.aborted) status.value = "failed";
}

async function activate() {
  if (status.value === "image") {
    images.open({ source: blob.value ?? src.value, title: props.name });
    return;
  }
  if (status.value === "permission") {
    const signal = controller.signal;
    try {
      if (!await chrome.permissions.request({ origins }) || signal.aborted) return;
      return recover();
    } catch { return; }
  }
  if (status.value !== "loading") attempt.value++;
}
</script>

<template>
  <button type="button" class="task-image" :disabled="status === 'loading'" @click.stop="activate">
    <template v-if="status === 'image'">
      <img :key="taskId + ':' + attempt + ':' + src" :src="src" :alt="name" loading="lazy" referrerpolicy="no-referrer" @error="recover" />
      <slot />
    </template>
    <span v-else-if="status === 'permission'" title="仅允许访问 Todoist 文件站和图片分发站">授权加载图片</span>
    <span v-else-if="status === 'loading'">图片加载中…</span>
    <span v-else>图片加载失败 · 点击重试</span>
  </button>
</template>

<style scoped>
.task-image { display: grid; place-items: center; width: 100%; min-height: 32px; padding: 0; background: transparent; color: var(--muted); font-size: 12px; cursor: pointer; }
.task-image img { display: block; width: 100%; height: 100%; min-height: 0; object-fit: var(--task-image-fit, contain); }
</style>
