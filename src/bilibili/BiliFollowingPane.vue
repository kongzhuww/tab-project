<template>
  <section id="fo-vue-following-main" :ref="(el) => setOrganizerMain(el as HTMLElement | null)" class="fo-bili-main">
    <header class="fo-bili-hero fo-following-hero">
      <div class="fo-bili-cover fo-vue-following-cover"><span>📺</span></div>
      <div class="fo-bili-heading"><div class="fo-feed-hero-title"><h3>{{ organizer.specialTitle }}</h3><span v-if="organizer.specialBadge !== `第 ${organizer.specialPage} 页`" class="fo-feed-badge">{{ organizer.specialBadge }}</span></div><p>{{ organizer.specialSubtitle }}</p></div>
      <div class="fo-up-groups-bar">
        <div class="fo-up-groups-list" @wheel="onFollowingGroupsWheel"><button v-for="group in organizer.followingGroups" :key="group.id" type="button" class="fo-up-group-chip" :class="{ active: group.active }" @click="dispatch('following-group', group.id)">{{ group.child ? '↳ ' : '' }}{{ group.name }} <small class="count">{{ group.count }}</small></button></div>
        <div class="fo-up-groups-actions"><button id="bili-following-up-group-manager" type="button" :title="t('bili.workspace.upGroupManagerTip')" @click="dispatch('manage-up-groups')">{{ t('bili.workspace.upGroupManager') }}</button></div>
      </div>
      <div class="fo-bili-actions"><button type="button" @click="dispatch('organizer-open')">返回收藏夹</button></div>
    </header>
    <div v-if="organizer.followingMembers.length" class="fo-up-members-strip">
      <div class="fo-up-members-label"><b>{{ organizer.specialBadge }}</b><small>共 {{ organizer.followingMembers.length }} 位 UP 主</small></div>
      <div class="fo-up-members-list"><button type="button" class="fo-up-member-chip" :class="{ active: !organizer.followingMembers.some(item => item.active) }" @click="dispatch('following-member', '')">全部UP</button><button v-for="member in organizer.followingMembers" :key="member.id" type="button" class="fo-up-member-chip" :class="{ active: member.active }" :title="`左键筛选「${member.name}」，右键预览近期投稿`" @click="dispatch('following-member', member.id)" @contextmenu.prevent="dispatch('following-preview-member', { id: member.id, clientX: $event.clientX, clientY: $event.clientY })"><img v-if="member.face" loading="lazy" referrerpolicy="no-referrer" :src="member.face" alt="" /><span>{{ member.name }}</span></button></div>
      <button type="button" class="fo-btn-manage-members" @click="dispatch('following-manage-groups', 'members')">＋ 管理成员</button>
    </div>
    <div class="fo-bili-toolbar"><div class="fo-bili-sort"><span class="fo-vue-feed-label">⚡ UP 主最新投稿动态</span></div><div class="fo-feed-count-tag">本页共 {{ organizer.specialVideos.length }} 个视频</div></div>
    <div v-if="organizer.specialLoading" class="fo-bili-loading"><i></i><span>正在读取关注 UP 主更新…</span></div>
    <EmptyState
      v-else-if="organizer.specialError"
      class="fo-bili-empty"
      variant="error"
      compact
      :description="organizer.specialError"
    />
    <div v-else class="fo-bili-grid fo-favorites-grid" :style="{ '--favorite-columns': gridColumns }">
      <EmptyState
        v-if="!organizer.specialVideos.length"
        class="fo-bili-empty"
        compact
        icon-name="play"
        description="暂无最新关注视频动态。"
      />
      <article v-for="video in organizer.specialVideos" :key="video.id" class="fo-bili-card">
        <div class="fo-bili-thumb"><a class="fo-cover-link" draggable="false" :href="video.url" target="_blank" rel="noreferrer" @click.prevent="dispatch('special-play-video', video)"><img draggable="false" loading="lazy" decoding="async" referrerpolicy="no-referrer" :src="video.cover" alt="" /></a><span class="fo-bili-count">▣ {{ video.playCount }}</span><span class="fo-bili-duration">{{ video.duration }}</span></div>
        <div class="fo-bili-title-row"><a class="fo-title-link fo-bili-title" :href="video.url" target="_blank" rel="noreferrer" @click.prevent="dispatch('special-play-video', video)">{{ video.title }}</a><button class="fo-card-more" type="button" aria-label="更多操作" :aria-expanded="openMenuId === video.id" @click.stop="toggleVideoMenu(video.id)"><AppIcon name="more-vertical" :size="14" /></button><div v-if="openMenuId === video.id" class="fo-card-menu"><button type="button" @click="dispatch('special-video-action', { video, id: video.id, action: 'play' }); openMenuId = ''">本地播放与评论</button><button type="button" @click="dispatch('special-video-action', { video, id: video.id, action: 'subtitle' }); openMenuId = ''">字幕提取</button><button type="button" @click="dispatch('special-video-action', { video, id: video.id, action: 'cache' }); openMenuId = ''">缓存视频</button><button type="button" @click="dispatch('special-video-action', { video, id: video.id, action: 'open' }); openMenuId = ''">打开网页</button></div></div>
        <div class="fo-bili-meta">
          <span
            class="fo-bili-author clickable"
            title="点击查看 UP 主详情与近期投稿"
            @click.stop.prevent="openUpPreview($event, { mid: video.authorMid, name: video.author, face: video.authorFace })"
          >{{ video.author }}</span>
          <span>{{ video.favoriteDate }}</span>
        </div>
      </article>
    </div>
    <PaginationBar
      v-if="followingTotalPages > 1 || organizer.specialPage > 1"
      class="sdk-pagination"
      aria-label="正在关注分页"
      :current-page="organizer.specialPage"
      :total-pages="followingTotalPages"
      :loading="organizer.specialLoading"
      :has-next="organizer.followingHasMore"
      :summary-text="`第 ${organizer.specialPage} 页`"
      @page="scrollOrganizerTop(); dispatch('following-page', $event)"
    />
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { AppIcon, EmptyState, PaginationBar } from "../sdk/ui";
import { t } from "../i18n";
import { onFollowingGroupsWheel } from "./horizontal-wheel";
import { useBiliWorkspaceSession } from "./bili-workspace-session";

const {
  organizer,
  gridColumns,
  openMenuId,
  setOrganizerMain,
  scrollOrganizerTop,
  dispatch,
  toggleVideoMenu,
  openUpPreview,
} = useBiliWorkspaceSession();

const followingMaxPage = ref(1);
watch(
  () => [organizer.value.mode, organizer.value.specialPage, organizer.value.specialBadge] as const,
  ([mode, sp]) => {
    if (mode === "following") {
      if (sp <= 1) followingMaxPage.value = 1;
      else followingMaxPage.value = Math.max(followingMaxPage.value, sp);
    }
  },
  { immediate: true }
);
const followingTotalPages = computed(() => {
  const baseMax = Math.max(followingMaxPage.value, organizer.value.specialPage);
  return organizer.value.followingHasMore ? Math.max(baseMax, organizer.value.specialPage + 1) : baseMax;
});
</script>

<style scoped>
.fo-vue-following-cover {
  background: linear-gradient(145deg, #818cf8, #c084fc);
}
.fo-vue-following-cover span {
  font-size: 24px;
}
.fo-up-groups-bar { display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0 6px;border-bottom:1px solid var(--border);flex-wrap:wrap; }
.fo-following-hero .fo-bili-cover, .fo-following-hero .fo-bili-heading, .fo-following-hero .fo-bili-actions { flex-shrink:0; }
.fo-following-hero .fo-up-groups-bar { flex:1;min-width:0;padding:0;border:0;flex-wrap:nowrap; }
@media (max-width: 900px) { .fo-following-hero { flex-wrap:wrap; } .fo-following-hero .fo-up-groups-bar { order:2;flex-basis:100%; } }
.fo-up-groups-list { display:flex;align-items:center;gap:7px;overflow-x:auto;padding-bottom:4px;flex:1;min-width:0; }
.fo-up-group-chip { display:inline-flex;align-items:center;gap:6px;padding:5px 13px;border-radius:999px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:11.5px;font-weight:500;cursor:pointer;white-space:nowrap;transition:all .15s;flex:none; }
.fo-up-group-chip:hover { border-color:#00aeec;color:#00aeec; }
.fo-up-group-chip.active { background:rgba(0,174,236,.14);border-color:#00aeec;color:#00aeec;font-weight:700;box-shadow:0 2px 8px rgba(0,174,236,.15); }
.fo-up-group-chip small.count { font-size:10px;padding:1px 6px;border-radius:999px;background:rgba(255,255,255,.1);color:inherit;opacity:.85; }
.fo-up-groups-actions { display:flex;align-items:center;gap:6px;flex:none; }
.fo-up-groups-actions button { padding:4px 9px;border:1px solid var(--border);border-radius:6px;background:var(--panel);color:var(--dim);font-size:11px;cursor:pointer;transition:all .15s; }
.fo-up-groups-actions button:hover { border-color:#00aeec;color:#00aeec;background:rgba(0,174,236,.06); }
.fo-up-members-strip { display:flex;align-items:center;gap:10px;padding:10px 12px;background:color-mix(in srgb,var(--surface) 75%,transparent);border-radius:9px;margin-top:10px;border:1px dashed var(--border); }
.fo-up-members-label { display:flex;align-items:baseline;gap:6px;flex:none;font-size:11px;color:var(--heading); }
.fo-up-members-label small { color:var(--dim);font-size:10px; }
.fo-up-members-list { display:flex;align-items:center;gap:6px;overflow-x:auto;flex:1;min-width:0;padding-bottom:2px; }
.fo-up-member-chip { display:inline-flex;align-items:center;gap:6px;padding:3px 9px 3px 4px;border-radius:999px;border:1px solid var(--border);background:var(--panel);color:var(--text);font-size:11px;cursor:pointer;white-space:nowrap;flex:none;transition:all .15s; }
.fo-up-member-chip img { width:20px;height:20px;border-radius:50%;object-fit:cover;flex:none; }
.fo-up-member-chip:hover { border-color:#00aeec;color:#00aeec; }
.fo-up-member-chip.active { background:#00aeec;color:#fff;border-color:#00aeec;font-weight:600; }
.fo-btn-manage-members { flex:none;padding:4px 10px;border-radius:6px;border:1px solid var(--border);background:var(--panel);color:#00aeec;font-size:11px;cursor:pointer; }
.fo-btn-manage-members:hover { background:rgba(0,174,236,.1);border-color:#00aeec; }
.fo-bili-empty-group { grid-column:1/-1;margin:60px auto;text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px;color:var(--dim);font-size:13px; }
.fo-bili-empty-group button { padding:8px 18px;border-radius:8px;border:1px solid #00aeec;background:#00aeec;color:#fff;font-size:12px;font-weight:600;cursor:pointer;box-shadow:0 4px 12px rgba(0,174,236,.25); }
</style>
