<template>
  <dialog
    id="bili-theater-dialog"
    ref="dialogRef"
    class="bili-theater-dialog"
    :open="state.isOpen || undefined"
  >
    <header class="bili-theater-header">
      <div class="bili-theater-meta">
        <button
          id="bili-theater-srt-toggle"
          class="bili-theater-btn bili-theater-srt-toggle-btn"
          type="button"
          title="展开/收起字幕抽屉面板 (快捷键 S)"
          @click="handleToggleSrt"
        >
          📝 字幕
        </button>
        <span class="bili-theater-badge">本地播放</span>
        <h3 id="bili-theater-title" class="bili-theater-title">{{ state.title }}</h3>
        <span id="bili-theater-author" class="bili-theater-author">{{ state.author }}</span>
      </div>
      <div class="bili-theater-controls">
        <CustomSelect
          v-if="!state.useIframe && state.acceptQualities.length"
          class="bili-theater-quality-select"
          :model-value="state.currentQuality"
          :options="qualityOptions"
          size="sm"
          style="width: 105px;"
          @change="handleQualityChange"
        />
        <button
          v-if="state.canDirectPlay"
          class="bili-theater-btn"
          type="button"
          :title="state.useIframe ? '切换至原生 HTML5 直链播放器' : '切换至官方 iframe 内嵌播放器'"
          @click="handleTogglePlayerMode"
        >
          {{ state.useIframe ? '直链播放' : '官方内嵌' }}
        </button>
        <CollectContextButton v-if="state.bvid && state.canDirectPlay && !state.useIframe"
          class="bili-theater-btn" :item="{kind:'video',bvid:state.bvid,title:state.title,part:state.currentPage}" />
        <a
          id="bili-theater-open-bili"
          class="bili-theater-btn"
          target="_blank"
          rel="noreferrer"
          title="在 B站 网页中打开"
          :href="state.openBiliUrl || undefined"
        >
          B站播放 ↗
        </a>
        <button
          id="bili-theater-close"
          class="bili-theater-btn close"
          type="button"
          title="关闭 (Esc / Q)"
          aria-label="关闭"
          @click="handleClose"
        >
          <AppIcon name="close" :size="14" />
        </button>
      </div>
    </header>
    <div class="bili-theater-content-wrapper">
      <div class="bili-theater-body">
        <div class="bili-theater-player-box">
          <video
            id="bili-theater-video"
            ref="videoRef"
            class="bili-theater-video"
            controls
            autoplay
            playsinline
            preload="auto"
            :src="state.videoSrc || undefined"
            :poster="state.cover || undefined"
            :hidden="state.useIframe"
            @timeupdate="syncTheaterPlayback(false)"
            @play="syncTheaterPlayback(true)"
            @pause="syncTheaterPlayback(true)"
            @seeked="syncTheaterPlayback(true)"
          ></video>
          <BiliVideoBoostHud v-if="state.isOpen && !state.useIframe && state.videoSrc" :hud="holdSpeedHud" />
          <iframe
            id="bili-theater-iframe"
            class="bili-theater-iframe"
            allowfullscreen="true"
            allow="autoplay; fullscreen; encrypted-media"
            :src="state.iframeSrc || undefined"
            :hidden="!state.useIframe"
          ></iframe>
        </div>
        <div class="bili-theater-comments-section">
          <div class="bili-theater-comments-head">
            <div class="bili-theater-comments-title">
              <strong>💬 评论区</strong>
              <span id="bili-theater-comments-count" class="muted small">{{ state.commentsCountText }}</span>
            </div>
            <div class="bili-theater-comments-sort">
              <button
                type="button"
                class="bili-comments-sort-btn"
                :class="{ active: state.commentsSort === 1 }"
                data-sort="1"
                @click="handleSort(1)"
              >
                按热度
              </button>
              <button
                type="button"
                class="bili-comments-sort-btn"
                :class="{ active: state.commentsSort === 0 }"
                data-sort="0"
                @click="handleSort(0)"
              >
                按最新
              </button>
            </div>
          </div>
          <div id="bili-theater-comments-list" class="bili-theater-comments-list allow-copy">
            <p v-if="state.commentsLoading && !state.comments.length" class="muted small" style="padding: 12px 0;">正在加载评论…</p>
            <p v-else-if="state.commentsStatus && !state.comments.length" class="muted small" style="padding: 12px 0;">{{ state.commentsStatus }}</p>
            <div
              v-for="c in state.comments"
              :key="c.id"
              class="bili-comment-item"
            >
              <img
                v-if="c.avatar"
                class="bili-comment-avatar"
                :src="c.avatar"
                alt=""
                loading="lazy"
              />
              <div class="bili-comment-main">
                <div class="bili-comment-user-row">
                  <span class="bili-comment-uname">{{ c.userName }}</span>
                  <small v-if="c.level" class="bili-comment-level">LV{{ c.level }}</small>
                </div>
                <div class="bili-comment-text"><BiliRichText :text="c.message" :emotes="c.emotes" :mentions="c.mentions" /></div>
                <div v-if="c.pictures?.length" class="bili-comment-picture-grid"><a v-for="(picture, pIdx) in c.pictures" :key="`${picture}-${pIdx}`" :href="picture" target="_blank" rel="noreferrer" title="左键查看大图，右键保存到文件夹" @click.prevent.stop="images.open({ source: picture, title: `${c.userName} 的评论图片`, gallery: c.pictures.map((p, i) => ({ source: p, title: `${c.userName} 的评论图片 (${i + 1}/${c.pictures!.length})` })), index: pIdx })" @contextmenu.prevent.stop="openBiliCommentImageMenu($event, { url: picture, name: `${c.userName}_评论图片_${pIdx + 1}` })"><img :src="picture" alt="评论图片" loading="lazy" referrerpolicy="no-referrer" /></a></div>
                <BiliCommentActionsBar
                  :time-str="c.timeStr"
                  :like-count="c.likeCount"
                  :like-action="c.likeAction"
                  :busy="c.actionBusy"
                  @toggle-like="biliTheaterController.reactComment(c.id, 'like')"
                  @toggle-dislike="biliTheaterController.reactComment(c.id, 'hate')"
                  @reply="biliTheaterController.replyToComment(c.id, undefined, $event.currentTarget as HTMLElement)"
                />
                <div v-if="c.replies?.length" class="bili-comment-sub-list">
                  <div v-for="reply in c.replies" :key="reply.id" class="bili-comment-sub-item">
                    <strong class="bili-comment-sub-uname">{{ reply.userName }}:</strong> <BiliRichText :text="reply.message" :emotes="reply.emotes" :mentions="reply.mentions" />
                    <BiliCommentActionsBar
                      compact
                      :time-str="reply.timeStr"
                      :like-count="reply.likeCount"
                      :like-action="reply.likeAction"
                      :busy="reply.actionBusy"
                      @toggle-like="biliTheaterController.reactComment(c.id, 'like', reply.id)"
                      @toggle-dislike="biliTheaterController.reactComment(c.id, 'hate', reply.id)"
                      @reply="biliTheaterController.replyToComment(c.id, reply.id, $event.currentTarget as HTMLElement)"
                    />
                  </div>
                  <!-- 原地展开 / 点击查看楼中楼控制条 -->
                  <div class="bili-comment-sub-more">
                    <template v-if="!c.subRepliesExpanded && (c.replyCount || 0) > c.replies.length">
                      <span>共 {{ c.replyCount }} 条回复，</span>
                      <button
                        type="button"
                        class="bili-comment-sub-expand-btn"
                        :disabled="c.subRepliesLoading"
                        @click.stop="biliTheaterController.expandSubReplies(c.id)"
                      >
                        {{ c.subRepliesLoading ? '正在加载回复…' : '点击查看 ›' }}
                      </button>
                    </template>
                    <template v-else-if="c.subRepliesExpanded">
                      <button
                        v-if="c.subRepliesHasMore"
                        type="button"
                        class="bili-comment-sub-expand-btn"
                        :disabled="c.subRepliesLoading"
                        @click.stop="biliTheaterController.expandSubReplies(c.id)"
                      >
                        {{ c.subRepliesLoading ? '正在加载更多…' : '加载更多回复 ›' }}
                      </button>
                      <button
                        type="button"
                        class="bili-comment-sub-collapse-btn"
                        @click.stop="biliTheaterController.collapseSubReplies(c.id)"
                      >
                        收起 ▴
                      </button>
                    </template>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div class="bili-theater-comments-more">
            <button
              id="bili-theater-comments-more"
              class="bili-theater-load-more"
              type="button"
              :hidden="!state.hasMoreComments"
              @click="handleLoadMore"
            >
              加载更多评论
            </button>
          </div>
        </div>
      </div>
      <aside
        id="bili-theater-srt-drawer"
        class="bili-theater-srt-drawer"
        :hidden="!state.srtDrawerOpen"
      >
        <div class="bili-srt-head">
          <div class="bili-srt-meta">
            <strong class="bili-srt-title">📝 视频字幕 (SRT)</strong>
            <span id="bili-srt-count" class="muted small">{{ state.srtCountText }}</span>
          </div>
          <div class="bili-srt-actions">
            <button
              id="bili-srt-ai"
              class="bili-theater-btn"
              type="button"
              title="把字幕填入 AI 草稿，发送前不会上传"
              @click="handleAiAnalyze"
            >
              ✦ AI 分析
            </button>
            <button
              id="bili-srt-copy"
              class="bili-theater-btn"
              type="button"
              title="复制纯文本字幕"
              @click="handleCopySrt"
            >
              <AppIcon name="copy" :size="12" />
              <span>复制</span>
            </button>
            <button
              id="bili-srt-close"
              class="bili-theater-btn close"
              type="button"
              title="收起字幕面板"
              @click="handleToggleSrt"
            >
              <AppIcon name="close" :size="13" />
            </button>
          </div>
        </div>
        <div id="bili-srt-list" class="bili-srt-list" tabindex="0">
          <p
            v-if="state.srtLoading && !state.srtLines.length"
            class="muted small bili-srt-placeholder"
            style="padding: 12px 6px;"
          >
            正在获取视频字幕…
          </p>
          <p
            v-else-if="!state.srtLines.length"
            class="muted small bili-srt-placeholder"
            style="padding: 12px 6px;"
          >
            点击左上方“📝 字幕”即可获取该视频的字幕稿…
          </p>
          <div
            v-for="line in state.srtLines"
            :key="line.id"
            class="bili-srt-line"
            :data-from="line.from"
            :data-to="line.to"
            @click="handleSeekSrt(line.from)"
          >
            <span class="bili-srt-time muted">{{ Math.floor(line.from) }}s</span>
            <span class="bili-srt-text">{{ line.content }}</span>
          </div>
        </div>
      </aside>
    </div>
  </dialog>
</template>

<script setup lang="ts">
import CollectContextButton from '../ai-workspace/CollectContextButton.vue';
import { ref, computed, onMounted } from "vue";
import AppIcon from "../components/AppIcon.vue";
import { ensureBilibiliTheaterStyles } from "./styles";
import { useVideoFailover } from "./use-video-failover";
import { useVideoHoldSpeed } from "./video-hold-speed";
import BiliVideoBoostHud from "./BiliVideoBoostHud.vue";
import { biliTheaterController } from "./theater-store";
import { openBiliCommentImageMenu } from "./comment-image-menu";
import { images } from "../sdk/images";
import BiliRichText from "./BiliRichText.vue";
import BiliCommentActionsBar from "./BiliCommentActionsBar.vue";
import CustomSelect, { type CustomSelectOption } from "../core/CustomSelect.vue";
import { updateReadOnlyUiBilibiliPlayback } from "../readonly/ui-context";

// B站剧场响应式状态
const state = biliTheaterController.state;
onMounted(() => { void ensureBilibiliTheaterStyles(); });
const dialogRef = ref<HTMLElement | null>(null);
const videoRef = ref<HTMLVideoElement | null>(null);
function syncTheaterPlayback(force: boolean) {
  const el = videoRef.value;
  if (!el || !state.bvid) return;
  updateReadOnlyUiBilibiliPlayback(state.bvid, {
    currentTime: el.currentTime,
    duration: Number.isFinite(el.duration) ? el.duration : null,
    paused: Boolean(el.paused)
  }, force);
}
useVideoFailover(state, videoRef, () => biliTheaterController.playbackFailed());
const { hud: holdSpeedHud } = useVideoHoldSpeed({
  videoRef,
  containerRef: dialogRef,
  isEnabled: () => state.isOpen && !state.useIframe && Boolean(state.videoSrc),
  isFallbackActive: () => true
});

const qualityOptions = computed<CustomSelectOption[]>(() => {
  return state.acceptQualities.map(q => ({
    value: q.qn,
    label: q.label
  }));
});

// 关闭剧场视窗
function handleClose() {
  biliTheaterController.close();
}

// 展开/收起字幕抽屉
function handleToggleSrt() {
  biliTheaterController.toggleSrt();
}

// 切换原生直链与官方内嵌 iframe
function handleTogglePlayerMode() {
  biliTheaterController.togglePlayerMode();
}

// 切换画质清晰度
function handleQualityChange(qn: string | number) {
  biliTheaterController.switchQuality(Number(qn));
}

// 切换评论排序
function handleSort(sort: number) {
  biliTheaterController.setSort(sort);
}

// 加载更多评论
function handleLoadMore() {
  biliTheaterController.loadMoreComments();
}

// AI 分析字幕
function handleAiAnalyze() {
  biliTheaterController.analyzeSrtWithAi();
}

// 复制纯文本字幕
function handleCopySrt() {
  biliTheaterController.copySrt();
}

function handleSeekSrt(from: number) {
  biliTheaterController.seekSrt(from);
}
</script>

<style scoped>
/* 评论图片网格：严格限制图片尺寸，彻底消除撑爆屏幕的 Bug */
.bili-comment-picture-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 8px 0;
}
.bili-comment-picture-grid a {
  display: inline-block;
  max-width: 130px;
  max-height: 130px;
  border-radius: 6px;
  overflow: hidden;
  border: 1px solid var(--border);
  background: var(--surface);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}
.bili-comment-picture-grid img {
  display: block;
  width: 100%;
  height: 100%;
  max-width: 130px;
  max-height: 130px;
  object-fit: cover;
  border-radius: 5px;
  transition: transform 0.18s ease;
}
.bili-comment-picture-grid a:hover img {
  transform: scale(1.05);
}
</style>
