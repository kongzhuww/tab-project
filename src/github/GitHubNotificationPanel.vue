<template>
  <Teleport to="body">
    <AppWindowFrame
      id="gh-notification-center"
      window-id="github-messages"
      storage-key="lw_gh_messages_pos_v1"
      title="消息中心"
      icon="github"
      :visible="state.isOpen"
      :default-width="820"
      :default-height="580"
      :min-width="600"
      :min-height="420"
      :show-minimize="false"
      :show-maximize="true"
      :show-close="true"
      custom-class="gh-msg-center-window lw-window-allow-select"
      @close="close"
    >
      <template #header-left>
        <div class="gh-mc-status-pill">
          <span class="gh-mc-account-name">GitHub 通知</span>
          <span v-if="state.unreadCount > 0" class="gh-mc-header-unread">
            未读 {{ state.unreadCount }}
          </span>
          <span class="gh-mc-header-note">完整保留不标记</span>
        </div>
      </template>

      <div class="gh-mc-layout">
        <!-- 左侧导航栏（对齐 B 站消息中心结构） -->
        <aside class="gh-mc-sidebar" aria-label="GitHub 消息中心导航">
          <div class="gh-mc-sidebar-head">
            <AppIcon name="bell" :size="15" class="gh-mc-sidebar-icon" />
            <span>消息中心</span>
          </div>

          <nav class="gh-mc-nav" role="tablist" aria-orientation="vertical">
            <button
              v-for="tab in tabs"
              :key="tab.kind"
              type="button"
              role="tab"
              class="gh-mc-nav-item"
              :class="{ 'is-active': state.activeKind === tab.kind }"
              :aria-selected="state.activeKind === tab.kind"
              @click="state.activeKind = tab.kind"
            >
              <span class="gh-mc-nav-dot" aria-hidden="true"></span>
              <span class="gh-mc-nav-label">{{ tab.label }}</span>
              <span
                v-if="tab.count > 0"
                class="gh-mc-count-badge"
                :class="{ 'is-unread': tab.kind === 'unread' }"
                :title="`${tab.label}：${tab.count} 条`"
              >
                {{ tab.count > 99 ? "99+" : tab.count }}
              </span>
            </button>
          </nav>

          <div class="gh-mc-sidebar-foot">
            <span class="gh-mc-foot-note">点击条目打开详情预览，支持直接跳转网页</span>
          </div>
        </aside>

        <!-- 右侧内容区 -->
        <main class="gh-mc-main">
          <div class="gh-mc-topbar-card">
            <strong class="gh-mc-section-title">{{ currentTabLabel }}</strong>
            <span class="gh-mc-section-meta">
              {{ state.loading ? "正在同步 GitHub 通知…" : `共 ${filteredItems.length} 条通知 · ${state.unreadCount} 条未读` }}
            </span>
          </div>

          <div v-if="state.loading && !state.items.length" class="gh-mc-content-card">
            <div class="gh-mc-state">
              <div class="gh-msg-spinner"></div>
              <span>正在拉取 GitHub 全量消息通知…</span>
            </div>
          </div>

          <div v-else-if="state.error" class="gh-mc-content-card">
            <div class="gh-mc-state is-error">
              <span class="state-emoji">⚠️</span>
              <p>{{ state.error }}</p>
              <button type="button" class="gh-retry-btn" @click="refresh">重试</button>
            </div>
          </div>

          <div v-else-if="filteredItems.length === 0" class="gh-mc-content-card">
            <div class="gh-mc-state">
              <span class="state-emoji">☕</span>
              <strong>当前分类下暂无相关通知</strong>
              <small>你参与或关注的项目在 GitHub 上产生动态时会汇聚在此</small>
            </div>
          </div>

          <div v-else class="gh-mc-card-list">
            <article
              v-for="item in filteredItems"
              :key="item.id"
              class="gh-mc-card"
              :class="{ 'is-unread': item.unread }"
              title="点击打开通知详情预览抽屉"
              @click="openItem(item)"
            >
              <div class="gh-mc-card-head">
                <img
                  v-if="item.repository.owner.avatarUrl"
                  class="gh-mc-repo-avatar"
                  :src="item.repository.owner.avatarUrl"
                  alt=""
                  loading="lazy"
                  referrerpolicy="no-referrer"
                />
                <span class="gh-mc-type-badge" :title="item.subject.type">
                  {{ getTypeIcon(item.subject.type, item.reason) }}
                </span>
                <span class="gh-mc-repo-name" :title="item.repository.fullName">
                  {{ item.repository.fullName }}
                </span>
                <span class="gh-mc-reason-tag">{{ getReasonLabel(item.reason) }}</span>
                <time class="gh-mc-card-time">{{ item.formattedTime }}</time>
                <span v-if="item.unread" class="gh-mc-unread-dot" title="未读通知"></span>
              </div>

              <h3 class="gh-mc-card-title" :title="item.subject.title">
                {{ item.subject.title }}
              </h3>

              <div class="gh-mc-card-foot">
                <span class="gh-mc-type-label">{{ item.subject.type }}</span>
              </div>
            </article>
          </div>
        </main>
      </div>
    </AppWindowFrame>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted } from "vue";
import AppIcon from "../components/AppIcon.vue";
import { AppWindowFrame } from "../sdk/ui";
import {
  gitHubNotificationsState as state,
  gitHubNotificationsController as controller,
  type GitHubNotificationItem,
  type GitHubNotificationTabKind,
} from "./github-notifications-store";
import {
  gitHubNotificationDetailController,
  gitHubNotificationDetailState,
} from "./github-notification-detail-store";

const tabs = computed(() => [
  { kind: "all" as GitHubNotificationTabKind, label: "所有通知", count: state.items.length },
  { kind: "unread" as GitHubNotificationTabKind, label: "未读消息", count: state.items.filter((i) => i.unread).length },
  { kind: "mention" as GitHubNotificationTabKind, label: "@ 提及我的", count: state.items.filter((i) => i.reason === "mention").length },
  { kind: "author" as GitHubNotificationTabKind, label: "我参与的", count: state.items.filter((i) => i.reason === "author").length },
  { kind: "ci" as GitHubNotificationTabKind, label: "CI 活动", count: state.items.filter((i) => i.reason === "ci_activity" || i.subject.type === "CheckSuite").length },
]);

const currentTabLabel = computed(
  () => tabs.value.find((tab) => tab.kind === state.activeKind)?.label || "所有通知"
);

const filteredItems = computed(() => {
  const list = state.items;
  switch (state.activeKind) {
    case "unread":
      return list.filter((i) => i.unread);
    case "mention":
      return list.filter((i) => i.reason === "mention");
    case "author":
      return list.filter((i) => i.reason === "author");
    case "ci":
      return list.filter((i) => i.reason === "ci_activity" || i.subject.type === "CheckSuite");
    default:
      return list;
  }
});

function getTypeIcon(type: string, reason?: string): string {
  if (reason === "ci_activity" || type === "CheckSuite") {
    return "⚡";
  }
  switch (type) {
    case "Issue":
      return "🟢";
    case "PullRequest":
      return "🔀";
    case "Release":
      return "🏷️";
    case "Discussion":
      return "💡";
    default:
      return "📦";
  }
}

function getReasonLabel(reason: string): string {
  switch (reason) {
    case "mention":
      return "提及";
    case "author":
      return "作者";
    case "ci_activity":
      return "CI 活动";
    case "review_requested":
      return "待我审查";
    case "comment":
      return "新评论";
    case "subscribed":
      return "关注动态";
    case "assign":
      return "指派给我";
    default:
      return reason || "通知";
  }
}

function refresh() {
  void controller.refresh();
}

function close() {
  controller.close();
}

function openItem(item: GitHubNotificationItem) {
  void gitHubNotificationDetailController.open(item);
}

function onGlobalKeyDown(e: KeyboardEvent) {
  if (e.key === "Escape" && state.isOpen && !gitHubNotificationDetailState.isOpen) {
    controller.close();
  }
}

onMounted(() => {
  if (typeof window !== "undefined") {
    window.addEventListener("keydown", onGlobalKeyDown);
  }
});

onUnmounted(() => {
  if (typeof window !== "undefined") {
    window.removeEventListener("keydown", onGlobalKeyDown);
  }
});
</script>

<style scoped>
.gh-mc-status-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  margin-left: 8px;
  padding: 2px 9px;
  border-radius: 999px;
  background: var(--surface);
  border: 1px solid var(--border);
}

.gh-mc-account-name {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--heading);
  white-space: nowrap;
}

.gh-mc-header-unread {
  font-size: 10px;
  font-weight: 700;
  color: #ffffff;
  background: var(--window-focus-color, #0ea5e9);
  padding: 1px 6px;
  border-radius: 999px;
  white-space: nowrap;
}

.gh-mc-header-note {
  font-size: 10.5px;
  color: var(--dim);
  white-space: nowrap;
}

.gh-mc-layout {
  flex: 1 1 0;
  min-height: 0;
  display: flex;
  overflow: hidden;
  background: var(--panel);
}

/* 左侧导航栏（对齐 B 站消息中心） */
.gh-mc-sidebar {
  width: 176px;
  flex: none;
  display: flex;
  flex-direction: column;
  background: color-mix(in srgb, var(--surface) 70%, var(--panel));
  border-right: 1px solid var(--border);
  user-select: none;
}

.gh-mc-sidebar-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px 18px 12px;
  font-size: 14px;
  font-weight: 700;
  color: var(--heading);
}

.gh-mc-sidebar-icon {
  color: var(--heading);
  flex: none;
}

.gh-mc-nav {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 4px 10px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.gh-mc-nav-item {
  width: 100%;
  height: 38px;
  padding: 0 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--text);
  font-size: 13px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  text-align: left;
  transition: background 0.14s ease, color 0.14s ease;
}

.gh-mc-nav-item:hover {
  background: var(--surface-hover);
  color: var(--window-focus-color, #0ea5e9);
}

.gh-mc-nav-item.is-active {
  background: color-mix(in srgb, var(--window-focus-color, #0ea5e9) 12%, transparent);
  color: var(--window-focus-color, #0ea5e9);
  font-weight: 600;
}

.gh-mc-nav-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--dim);
  flex: none;
  transition: background 0.14s ease, transform 0.14s ease;
}

.gh-mc-nav-item.is-active .gh-mc-nav-dot {
  background: var(--window-focus-color, #0ea5e9);
  transform: scale(1.2);
}

.gh-mc-nav-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.gh-mc-count-badge {
  min-width: 18px;
  height: 16px;
  padding: 0 5px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--text) 10%, transparent);
  color: var(--muted);
  font-size: 10px;
  font-weight: 700;
  line-height: 16px;
  text-align: center;
  flex: none;
}

.gh-mc-count-badge.is-unread {
  background: var(--window-focus-color, #0ea5e9);
  color: #ffffff;
}

.gh-mc-sidebar-foot {
  padding: 12px 14px;
  border-top: 1px solid var(--border);
  display: flex;
  align-items: center;
}

.gh-mc-foot-note {
  font-size: 11px;
  line-height: 1.45;
  color: var(--muted);
}

/* 右侧内容主区域 */
.gh-mc-main {
  flex: 1 1 0;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px 14px;
  background: color-mix(in srgb, var(--surface) 55%, var(--panel));
}

.gh-mc-topbar-card {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 16px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--panel);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
}

.gh-mc-section-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--heading);
}

.gh-mc-section-meta {
  font-size: 11.5px;
  color: var(--dim);
}

.gh-mc-content-card {
  flex: 1 1 0;
  min-height: 0;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--panel);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.gh-mc-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 8px;
  padding: 28px;
  color: var(--muted);
  font-size: 13px;
}

.gh-mc-state strong {
  font-size: 13.5px;
  color: var(--heading);
}

.gh-mc-state small {
  font-size: 11px;
  color: var(--dim);
}

.gh-mc-state.is-error p {
  margin: 0;
  color: var(--danger, #ef4444);
  font-size: 12.5px;
}

.state-emoji {
  font-size: 26px;
}

.gh-msg-spinner {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 2.5px solid color-mix(in srgb, var(--window-focus-color, #0ea5e9) 20%, transparent);
  border-top-color: var(--window-focus-color, #0ea5e9);
  animation: ghSpin 0.8s linear infinite;
}

@keyframes ghSpin {
  to {
    transform: rotate(360deg);
  }
}

.gh-retry-btn {
  margin-top: 4px;
  padding: 5px 14px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font-size: 12px;
  cursor: pointer;
}

.gh-retry-btn:hover {
  border-color: var(--window-focus-color, #0ea5e9);
  color: var(--window-focus-color, #0ea5e9);
}

/* 独立分离卡片流（对齐 B 站系统通知） */
.gh-mc-card-list {
  flex: 1 1 0;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-right: 2px;
}

.gh-mc-card {
  padding: 14px 18px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--panel);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
  display: flex;
  flex-direction: column;
  gap: 7px;
  cursor: pointer;
  transition: border-color 0.14s ease, background 0.14s ease, box-shadow 0.14s ease;
}

.gh-mc-card:hover {
  border-color: color-mix(in srgb, var(--window-focus-color, #0ea5e9) 45%, var(--border));
  background: color-mix(in srgb, var(--panel) 96%, var(--window-focus-color, #0ea5e9) 4%);
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.06);
}

.gh-mc-card.is-unread {
  border-left: 3px solid var(--window-focus-color, #0ea5e9);
}

.gh-mc-card-head {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.gh-mc-repo-avatar {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  object-fit: cover;
  flex: none;
  border: 1px solid var(--border);
}

.gh-mc-type-badge {
  font-size: 13px;
  line-height: 1;
  flex: none;
}

.gh-mc-repo-name {
  font-size: 12px;
  font-weight: 600;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.gh-mc-reason-tag {
  font-size: 10.5px;
  font-weight: 600;
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--surface);
  border: 1px solid var(--border);
  color: var(--text);
  flex: none;
}

.gh-mc-card-time {
  margin-left: auto;
  font-size: 11px;
  color: var(--dim);
  white-space: nowrap;
  flex: none;
}

.gh-mc-unread-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--window-focus-color, #0ea5e9);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--window-focus-color, #0ea5e9) 22%, transparent);
  flex: none;
}

.gh-mc-card-title {
  margin: 0;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--heading);
  line-height: 1.45;
  word-break: break-word;
}

.gh-mc-card-foot {
  display: flex;
  align-items: center;
  gap: 8px;
}

.gh-mc-type-label {
  font-size: 11px;
  color: var(--dim);
}

@media (max-width: 660px) {
  .gh-mc-sidebar {
    width: 138px;
  }
  .gh-mc-header-note {
    display: none;
  }
}
</style>
