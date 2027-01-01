<template>
  <section v-if="hasAnyLinks || error" class="task-associations" aria-label="关联资源">
    <header class="associations-head">
      <span class="associations-title">关联 <small>仅本插件</small></span>
    </header>
    <p v-if="error" class="association-error" role="alert">{{ error }}</p>

    <!-- 2. B站 视频卡片展示与即时播放 -->
    <div v-if="biliVideos.length" class="bili-cards-grid">
      <article
        v-for="video in biliVideos"
        :key="video.bvid"
        class="bili-assoc-card"
        :title="'点击播放视频: ' + video.title"
        @click="playBiliVideo(video)"
      >
        <div class="bili-assoc-thumb-wrap">
          <img
            v-if="video.cover"
            :src="toHttpsUrl(video.cover)"
            alt=""
            class="bili-assoc-thumb"
            referrerpolicy="no-referrer"
          />
          <span v-else class="bili-assoc-no-thumb"><AppIcon name="play" :size="20" /></span>
          <span class="bili-assoc-play-btn"><AppIcon name="play" :size="14" /></span>
        </div>
        <div class="bili-assoc-meta">
          <header class="bili-assoc-header">
            <span class="bili-assoc-title" :title="video.title">{{ video.title }}</span>
            <button
              type="button"
              class="bili-assoc-unlink-btn"
              title="移除该视频关联"
              @click.stop="handleUnlinkBili(video.bvid)"
            >
              <AppIcon name="close" :size="11" />
            </button>
          </header>
          <div class="bili-assoc-sub">
            <span v-if="video.author" class="bili-assoc-author"><AppIcon name="user" :size="14" /> {{ video.author }}</span>
            <span class="bili-assoc-bvid">{{ video.bvid }}</span>
          </div>
        </div>
      </article>
    </div>

    <!-- 3. GitHub 仓库卡片展示 -->
    <div v-if="links.length" class="repo-cards">
      <article v-for="repo in links" :key="repo.fullName" class="repo-card">
        <header>
          <a
            :href="'https://github.com/' + repo.fullName"
            target="_blank"
            rel="noreferrer"
            @click.stop="openGitHubDetail(repo.fullName, $event)"
          >
            <span class="repo-mark"><AppIcon name="github" :size="14" /></span> {{ repo.fullName }}
          </a>
          <button
            type="button"
            :aria-label="'移除关联 ' + repo.fullName"
            @click="unlink(repo.fullName)"
          >
            <AppIcon name="close" :size="11" />
          </button>
        </header>
        <p>{{ repo.description || 'GitHub 仓库' }}</p>
        <footer>
          <span v-if="repo.stars !== undefined"><AppIcon name="star" :size="14" /> {{ repo.stars.toLocaleString() }}</span>
          <span v-if="repo.language">{{ repo.language }}</span>
          <span v-if="repo.updated">{{ repo.updated.slice(0, 10) }}</span>
        </footer>
      </article>
    </div>

    <!-- 4. 🌐 常用网站与书签卡片展示 (类似桌面的微型小卡片，点击直接跳转打开) -->
    <div v-if="webSites.length" class="web-cards-grid">
      <article
        v-for="site in webSites"
        :key="site.url"
        class="web-assoc-card"
        :title="'在新标签页打开: ' + (site.title || site.url)"
        @click="openWebSite(site.url)"
      >
        <div class="web-assoc-tile">
          <img
            v-if="getSiteFavicon(site)"
            :src="getSiteFavicon(site)"
            alt=""
            class="web-assoc-icon"
            @error="handleWebIconError($event)"
          />
          <span v-else class="web-assoc-fallback"><AppIcon name="link" :size="14" /></span>
        </div>
        <span class="web-assoc-label" :title="site.title || site.url">
          {{ site.title || getHost(site.url) }}
        </span>
        <button
          type="button"
          class="web-assoc-unlink-btn"
          title="移除关联"
          @click.stop="handleUnlinkWeb(site.url)"
        >
          <AppIcon name="close" :size="11" />
        </button>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { AppIcon } from '../sdk/ui';
import { toHttpsUrl } from '../core/url-utils';
import { writeRepositoryLinks, getTaskRepositoryLinks, type RepositoryLink as RepoLink } from './repository-links';
import { unlinkBiliVideo, getTaskBiliVideoLinks, type BiliVideoLink } from './bili-video-links';
import { biliMiniPlayerController } from '../bilibili/mini-player-store';
import { githubRepoDetailController } from '../github/repo-detail-store';
import { getTaskWebSiteLinks, unlinkWebSite, type WebSiteLink } from './web-site-links';

const props = defineProps<{ taskId: string; description?: string; title?: string }>();
const links = ref<RepoLink[]>([]);
const biliVideos = ref<BiliVideoLink[]>([]);
const webSites = ref<WebSiteLink[]>([]);
const error = ref('');
const readable = ref(false);

const hasAnyLinks = computed(() => links.value.length > 0 || biliVideos.value.length > 0 || webSites.value.length > 0);

function reloadLinks() {
  try {
    links.value = getTaskRepositoryLinks(props.taskId, props.description);
    biliVideos.value = getTaskBiliVideoLinks(props.taskId, props.description, props.title);
    webSites.value = getTaskWebSiteLinks(props.taskId, props.description, props.title);
    readable.value = true;
  } catch {
    error.value = '关联记录读取失败，未覆盖已有数据。';
    readable.value = false;
  }
}

function openWebSite(url: string) {
  if (!url) return;
  window.open(url, '_blank', 'noopener,noreferrer');
}

function handleUnlinkWeb(url: string) {
  unlinkWebSite(props.taskId, url);
  reloadLinks();
}

function getSiteFavicon(site: WebSiteLink): string {
  if (site.icon) return site.icon;
  const chromeApi = (globalThis as any).chrome;
  if (chromeApi?.runtime?.id && site.url) {
    return `chrome-extension://${chromeApi.runtime.id}/_favicon/?pageUrl=${encodeURIComponent(site.url)}&size=32`;
  }
  return '';
}

function handleWebIconError(event: Event) {
  const target = event.target as HTMLElement;
  if (target) target.style.display = 'none';
}

function getHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function onLinkChange(event: Event) {
  if (
    event instanceof StorageEvent ||
    (event as CustomEvent).detail === props.taskId
  ) {
    reloadLinks();
  }
}

onMounted(() => {
  window.addEventListener('storage', onLinkChange);
  window.addEventListener('todoist-repository-links-changed', onLinkChange);
  window.addEventListener('todoist-bili-links-changed', onLinkChange);
  window.addEventListener('todoist-web-links-changed', onLinkChange);
});

onUnmounted(() => {
  window.removeEventListener('storage', onLinkChange);
  window.removeEventListener('todoist-repository-links-changed', onLinkChange);
  window.removeEventListener('todoist-bili-links-changed', onLinkChange);
  window.removeEventListener('todoist-web-links-changed', onLinkChange);
});

watch(
  () => [props.taskId, props.description, props.title],
  () => {
    links.value = [];
    biliVideos.value = [];
    webSites.value = [];
    error.value = '';
    readable.value = false;
    reloadLinks();
  },
  { immediate: true }
);

function persist(next: RepoLink[]) {
  if (!props.taskId || !readable.value) return;
  try {
    writeRepositoryLinks(props.taskId, next);
    links.value = next;
    error.value = '';
  } catch {
    error.value = '本地保存失败，请检查浏览器存储。';
  }
}

function unlink(name: string) {
  persist(links.value.filter(r => r.fullName !== name));
}

function handleUnlinkBili(bvid: string) {
  unlinkBiliVideo(props.taskId, bvid);
  biliVideos.value = biliVideos.value.filter(v => v.bvid !== bvid);
}

function playBiliVideo(v: BiliVideoLink) {
  biliMiniPlayerController.openVideo({
    bvid: v.bvid,
    aid: v.aid ? String(v.aid) : undefined,
    title: v.title,
    author: v.author,
    cover: v.cover,
    url: v.url
  });
}

function openGitHubDetail(fullName: string, e: MouseEvent) {
  e.preventDefault();
  githubRepoDetailController.open(fullName);
}
</script>

<style scoped>
.task-associations {
  padding: 10px 0;
  border-top: 1px solid var(--border);
}

.associations-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.associations-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--muted);
}

.associations-title small {
  font-size: 10px;
  font-weight: normal;
  margin-left: 4px;
}

.association-error {
  color: var(--tp-control-danger);
  font-size: 11px;
  margin: 6px 0 0;
}

/* 📺 B站 视频卡片样式 */
.bili-cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr));
  gap: 8px;
  margin-top: 8px;
}

.bili-assoc-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.bili-assoc-card:hover {
  border-color: var(--brand-accent);
  background: var(--surface-hover);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.bili-assoc-thumb-wrap {
  position: relative;
  width: 68px;
  height: 42px;
  flex-shrink: 0;
  border-radius: 5px;
  overflow: hidden;
  background: #000000;
  display: flex;
  align-items: center;
  justify-content: center;
}

.bili-assoc-thumb {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.bili-assoc-no-thumb {
  font-size: 18px;
}

.bili-assoc-play-btn {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.4);
  color: #ffffff;
  font-size: 14px;
  opacity: 0.8;
  transition: opacity 0.15s;
}

.bili-assoc-card:hover .bili-assoc-play-btn {
  opacity: 1;
  background: rgba(2, 132, 199, 0.65);
}

.bili-assoc-meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.bili-assoc-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 6px;
}

.bili-assoc-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--heading);
  line-height: 1.35;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bili-assoc-unlink-btn {
  border: none;
  background: transparent;
  color: var(--muted);
  font-size: 14px;
  padding: 0 4px;
  cursor: pointer;
  line-height: 1;
  border-radius: 4px;
}

.bili-assoc-unlink-btn:hover {
  background: rgba(239, 68, 68, 0.1);
  color: var(--tp-control-danger);
}

.bili-assoc-sub {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 11px;
  color: var(--muted);
}

.bili-assoc-author {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bili-assoc-bvid {
  font-family: monospace;
  font-size: 10px;
  opacity: 0.8;
}

/* 🐙 GitHub 仓库卡片样式 */
.repo-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr));
  gap: 8px;
  margin-top: 8px;
}

.repo-card {
  padding: 8px 10px;
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.repo-card header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.repo-card header a {
  font-size: 12px;
  font-weight: 600;
  color: var(--heading);
  text-decoration: none;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.repo-card header a:hover {
  color: var(--brand-accent);
  text-decoration: underline;
}

.repo-card header button {
  border: none;
  background: transparent;
  color: var(--muted);
  font-size: 14px;
  padding: 0 4px;
  cursor: pointer;
  line-height: 1;
}

.repo-card header button:hover {
  color: var(--tp-control-danger);
}

.repo-card p {
  margin: 0;
  font-size: 11px;
  color: var(--muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.repo-card footer {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 10.5px;
  color: var(--muted);
  margin-top: 2px;
}

/* 🌐 常用网站与书签微型桌面卡片样式 (图片同款白底圆角图标 + 截断文字) */
.web-cards-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 8px;
}

.web-assoc-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 68px;
  cursor: pointer;
  user-select: none;
  transition: transform 0.15s ease;
}

.web-assoc-card:hover {
  transform: translateY(-2px);
}

.web-assoc-tile {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: var(--panel);
  border: 1px solid var(--border);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  transition: border-color 0.15s, box-shadow 0.15s;
}

.web-assoc-card:hover .web-assoc-tile {
  border-color: var(--brand-accent);
  box-shadow: 0 4px 12px rgba(2, 132, 199, 0.18);
}

.web-assoc-icon {
  width: 26px;
  height: 26px;
  object-fit: contain;
}

.web-assoc-fallback {
  font-size: 20px;
}

.web-assoc-label {
  margin-top: 5px;
  font-size: 11px;
  font-weight: 500;
  color: var(--text);
  text-align: center;
  width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: 1.3;
}

.web-assoc-unlink-btn {
  position: absolute;
  top: -5px;
  right: 5px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: rgba(100, 116, 139, 0.85);
  color: #ffffff;
  border: none;
  font-size: 11px;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.15s, background-color 0.15s;
}

.web-assoc-card:hover .web-assoc-unlink-btn {
  opacity: 1;
}

.web-assoc-unlink-btn:hover {
  background: var(--tp-control-danger);
}
</style>
