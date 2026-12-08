<template>
  <AppWindowFrame
    id="bili-notification-center"
    window-id="bili-messages"
    storage-key="lw_bili_messages_pos_v2"
    title="消息中心"
    icon="assets/bilibili.svg"
    :visible="state.isOpen"
    :default-width="820"
    :default-height="580"
    :min-width="600"
    :min-height="420"
    :show-minimize="false"
    :show-maximize="true"
    :show-close="true"
    custom-class="bili-msg-center-window lw-window-allow-select"
    @close="onClose"
  >
    <template #header-left>
      <div class="bili-mc-user-pill">
        <img
          id="bili-notification-avatar"
          :src="state.userAvatar || 'assets/bilibili.svg'"
          alt="用户头像"
          loading="lazy"
          referrerpolicy="no-referrer"
        />
        <span id="bili-notification-user" class="bili-mc-user-name">{{ state.userName || "B站用户" }}</span>
        <span v-if="state.userMid" class="bili-mc-user-uid">UID {{ state.userMid }}</span>
      </div>
    </template>

    <div class="bili-mc-layout">
      <!-- 左侧导航栏（模仿 B站消息中心） -->
      <aside class="bili-mc-sidebar" aria-label="消息中心导航">
        <div class="bili-mc-sidebar-head">
          <svg class="bili-mc-plane-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M21.4 3.2 2.9 10.6c-.8.3-.8 1.5.1 1.8l4.7 1.6 1.8 5.5c.3.8 1.3.9 1.8.3l2.7-3.1 4.8 3.5c.7.5 1.7.1 1.9-.7l2.5-15c.2-.9-.7-1.6-1.8-1.3Zm-3.6 3.5-8.4 7.6-.4 3.1-1.3-3.9 10.1-6.8Z" />
          </svg>
          <span>消息中心</span>
        </div>

        <nav class="bili-mc-nav" role="tablist" aria-orientation="vertical">
          <button
            v-for="tab in tabs"
            :key="tab.kind"
            type="button"
            role="tab"
            class="bili-mc-nav-item"
            :class="{ 'is-active': state.activeKind === tab.kind }"
            :aria-selected="state.activeKind === tab.kind"
            @click="onSwitchKind(tab.kind)"
          >
            <span class="bili-mc-nav-dot" aria-hidden="true"></span>
            <span class="bili-mc-nav-label">{{ tab.label }}</span>
            <span
              v-if="unreadCountFor(tab.kind) > 0"
              class="bili-mc-unread-badge"
              :title="`${unreadCountFor(tab.kind)} 条未读`"
            >
              {{ unreadCountFor(tab.kind) > 99 ? "99+" : unreadCountFor(tab.kind) }}
            </span>
          </button>
        </nav>

        <div class="bili-mc-sidebar-foot">
          <span class="bili-mc-foot-note">支持回复评论、点赞与私信</span>
        </div>
      </aside>

      <!-- 右侧内容区 -->
      <main class="bili-mc-main">
        <div class="bili-mc-topbar-card">
          <strong class="bili-mc-section-title">{{ currentTabLabel }}</strong>
          <span class="bili-mc-section-meta">
            {{ state.loading ? "同步中…" : `共 ${state.items.length} 条动态` }}
          </span>
        </div>

        <!-- 系统通知使用独立分离白底卡片流（对应图 5） -->
        <template v-if="state.activeKind === 'system'">
          <div v-if="state.loading" class="bili-mc-content-card">
            <div class="bili-mc-state"><span>正在同步 B站 系统通知…</span></div>
          </div>
          <div v-else-if="state.emptyText" class="bili-mc-content-card">
            <div class="bili-mc-state"><span>{{ state.emptyText }}</span></div>
          </div>
          <div v-else-if="state.items.length === 0" class="bili-mc-content-card">
            <div class="bili-mc-state"><span>暂无系统通知 ☕</span></div>
          </div>
          <div v-else class="bili-mc-sys-list">
            <article v-for="item in state.items" :key="item.id" class="bili-mc-sys-card">
              <header class="bili-mc-sys-head">
                <h3 class="bili-mc-sys-title">{{ item.title }}</h3>
                <time v-if="item.time" class="bili-mc-sys-time">{{ item.time }}</time>
                <span v-if="!item.isKnown" class="bili-mc-pink-dot" title="未读"></span>
              </header>
              <p v-if="item.content" class="bili-mc-sys-body">
                <BiliRichText :text="item.content" />
                <a
                  v-if="item.url && item.url !== 'https://message.bilibili.com/'"
                  class="bili-mc-sys-link"
                  :href="item.url"
                  target="_blank"
                  rel="noreferrer"
                  @click.stop
                >
                  查看详情
                </a>
              </p>
            </article>
          </div>
        </template>

        <div v-else class="bili-mc-content-card">
          <div v-if="state.loading" class="bili-mc-state">
            <span>正在同步 B站 消息…</span>
          </div>
          <div v-else-if="state.emptyText" class="bili-mc-state">
            <span>{{ state.emptyText }}</span>
          </div>
          <div v-else-if="state.items.length === 0" class="bili-mc-state">
            <span>这里暂时没有消息 ☕</span>
          </div>

          <!-- 我的消息（私信）：左列表 + 右聊天记录/大视频分享卡/结构化通知卡与B站风格输入区 -->
          <div v-else-if="state.activeKind === 'private'" class="bili-mc-private-split">
            <div class="bili-mc-recent-col">
              <div class="bili-mc-recent-head">最近消息</div>
              <div class="bili-mc-recent-list">
                <button
                  v-for="item in state.items"
                  :key="item.id"
                  type="button"
                  class="bili-mc-recent-item"
                  :class="{ 'is-selected': selectedPrivateItem?.id === item.id }"
                  @click="selectPrivateItem(item)"
                >
                  <img
                    class="bili-mc-avatar"
                    :class="{ 'is-system-avatar': item.isSystemSession && item.avatar === 'assets/bilibili.svg' }"
                    loading="lazy"
                    referrerpolicy="no-referrer"
                    :src="item.avatar || 'assets/bilibili.svg'"
                    alt=""
                  />
                  <div class="bili-mc-recent-info">
                    <div class="bili-mc-recent-top">
                      <span class="bili-mc-recent-name">{{ item.title }}</span>
                      <span v-if="!item.isKnown" class="bili-mc-pink-dot" title="未读"></span>
                    </div>
                    <p class="bili-mc-recent-preview">{{ item.content || "一条私信消息" }}</p>
                  </div>
                </button>
              </div>
            </div>

            <div class="bili-mc-detail-col">
              <template v-if="selectedPrivateItem">
                <header class="bili-mc-detail-head">
                  <div class="bili-mc-detail-peer">
                    <img
                      class="bili-mc-avatar sm"
                      :class="{ 'is-system-avatar': selectedPrivateItem.isSystemSession && selectedPrivateItem.avatar === 'assets/bilibili.svg' }"
                      loading="lazy"
                      referrerpolicy="no-referrer"
                      :src="selectedPrivateItem.avatar || 'assets/bilibili.svg'"
                      alt=""
                    />
                    <div class="bili-mc-detail-peer-meta">
                      <strong>{{ selectedPrivateItem.title }}</strong>
                      <time v-if="selectedPrivateItem.time">{{ selectedPrivateItem.time }}</time>
                    </div>
                  </div>
                </header>

                <div ref="threadScrollRef" class="bili-mc-detail-body">
                  <div v-if="activeThread?.loading && !activeThreadMessages.length" class="bili-mc-thread-tip">
                    正在加载历史消息…
                  </div>
                  <div v-else-if="activeThread?.error && !activeThreadMessages.length" class="bili-mc-thread-tip is-error">
                    {{ activeThread.error }}
                  </div>
                  <template v-else-if="activeThreadMessages.length">
                    <template v-for="(msg, idx) in activeThreadMessages" :key="msg.id">
                      <div
                        v-if="shouldShowThreadTime(activeThreadMessages, idx)"
                        class="bili-mc-time-divider"
                      >
                        {{ msg.timeText }}
                      </div>

                      <!-- 官方结构化系统通知卡片 -->
                      <div v-if="msg.noticeCard" class="bili-mc-notice-row">
                        <div class="bili-mc-notice-card">
                          <h4 class="bili-mc-notice-title">{{ msg.noticeCard.title }}</h4>
                          <p v-if="msg.noticeCard.text" class="bili-mc-notice-text">{{ msg.noticeCard.text }}</p>
                          <img
                            v-if="msg.noticeCard.cover"
                            class="bili-mc-notice-cover"
                            :src="msg.noticeCard.cover"
                            alt=""
                            loading="lazy"
                            referrerpolicy="no-referrer"
                          />
                          <div v-if="msg.noticeCard.modules.length" class="bili-mc-notice-modules">
                            <div
                              v-for="(mod, mIdx) in msg.noticeCard.modules"
                              :key="mIdx"
                              class="bili-mc-notice-mod-row"
                            >
                              <span class="bili-mc-notice-mod-label">{{ mod.label }}</span>
                              <span class="bili-mc-notice-mod-value">{{ mod.value }}</span>
                            </div>
                          </div>
                          <div v-if="msg.noticeCard.subCards?.length" class="bili-mc-notice-subcards">
                            <a
                              v-for="(sc, sIdx) in msg.noticeCard.subCards"
                              :key="sIdx"
                              class="bili-mc-notice-subcard"
                              :href="sc.url"
                              target="_blank"
                              rel="noreferrer"
                            >
                              <img
                                v-if="sc.cover"
                                :src="sc.cover"
                                alt=""
                                loading="lazy"
                                referrerpolicy="no-referrer"
                              />
                              <span>{{ sc.title }}</span>
                            </a>
                          </div>
                          <div v-if="msg.noticeCard.actions.length" class="bili-mc-notice-actions">
                            <button
                              v-for="(act, aIdx) in msg.noticeCard.actions"
                              :key="aIdx"
                              type="button"
                              class="bili-mc-notice-action-btn"
                              @click="openExternalUrl(act.url)"
                            >
                              <span>{{ act.text }}</span>
                              <AppIcon name="chevron-right" :size="14" />
                            </button>
                          </div>
                        </div>
                      </div>

                      <!-- 视频 / 投稿分享卡片（对应图 1：上方 16:9 大封面+角标，下方标题+[UP]作者+投稿视频） -->
                      <div v-else-if="msg.shareCard" class="bili-mc-msg-row" :class="{ 'is-self': msg.isSelf }">
                        <img
                          class="bili-mc-avatar xs"
                          loading="lazy"
                          referrerpolicy="no-referrer"
                          :src="msg.isSelf ? (state.userAvatar || 'assets/bilibili.svg') : (selectedPrivateItem.avatar || 'assets/bilibili.svg')"
                          alt=""
                        />
                        <div class="bili-mc-video-share-card" @click="openShareCard(msg.shareCard)">
                          <div v-if="msg.shareCard.cover" class="bili-mc-video-cover-wrap">
                            <img
                              class="bili-mc-video-cover"
                              :src="msg.shareCard.cover"
                              alt=""
                              loading="lazy"
                              referrerpolicy="no-referrer"
                            />
                            <div
                              v-if="msg.shareCard.durationText || msg.shareCard.danmaku != null"
                              class="bili-mc-video-overlay-meta"
                            >
                              <span v-if="msg.shareCard.durationText">{{ msg.shareCard.durationText }}</span>
                              <span v-if="msg.shareCard.danmaku != null">{{ msg.shareCard.danmaku }}弹幕</span>
                            </div>
                            <span class="bili-mc-video-play-badge" aria-hidden="true">
                              <AppIcon name="play" :size="14" />
                            </span>
                          </div>
                          <div class="bili-mc-video-share-title">{{ msg.shareCard.title }}</div>
                          <div v-if="msg.shareCard.attachMsg" class="bili-mc-share-attach">
                            UP主赠言：{{ msg.shareCard.attachMsg }}
                          </div>
                          <div class="bili-mc-video-share-foot">
                            <span class="bili-mc-video-up">
                              <span v-if="msg.shareCard.author || selectedPrivateItem.title" class="bili-mc-up-tag">UP</span>
                              <span>{{ msg.shareCard.author || selectedPrivateItem.title }}</span>
                            </span>
                            <span class="bili-mc-video-kind">{{ msg.shareCard.bvid ? "投稿视频" : (msg.shareCard.pubDate || "分享内容") }}</span>
                          </div>
                        </div>
                      </div>

                      <!-- 普通文本 / 图片私信气泡（对应图 1：自己消息为 B 站蓝实底白字气泡） -->
                      <div v-else class="bili-mc-msg-row" :class="{ 'is-self': msg.isSelf }">
                        <img
                          class="bili-mc-avatar xs"
                          loading="lazy"
                          referrerpolicy="no-referrer"
                          :src="msg.isSelf ? (state.userAvatar || 'assets/bilibili.svg') : (selectedPrivateItem.avatar || 'assets/bilibili.svg')"
                          alt=""
                        />
                        <div class="bili-mc-bubble" :class="{ 'is-self': msg.isSelf }">
                          <p v-if="msg.text">
                            <BiliRichText :text="msg.text" />
                          </p>
                          <div v-if="msg.imageUrl" class="bili-mc-image-box">
                            <img
                              class="bili-mc-thumb lg"
                              loading="lazy"
                              referrerpolicy="no-referrer"
                              :src="msg.imageUrl"
                              alt="图片附件"
                              title="点击查看大图"
                              @click="openImageUrl(msg.imageUrl, selectedPrivateItem.title)"
                            />
                          </div>
                          <div v-if="msg.isAutoReply" class="bili-mc-auto-reply-note">
                            此条消息为自动回复
                          </div>
                        </div>
                      </div>
                    </template>
                  </template>
                  <div v-else class="bili-mc-msg-row">
                    <img
                      class="bili-mc-avatar xs"
                      loading="lazy"
                      referrerpolicy="no-referrer"
                      :src="selectedPrivateItem.avatar || 'assets/bilibili.svg'"
                      alt=""
                    />
                    <div class="bili-mc-bubble">
                      <p v-if="selectedPrivateItem.content">
                        <BiliRichText :text="selectedPrivateItem.content" />
                      </p>
                      <div v-if="selectedPrivateItem.image" class="bili-mc-image-box">
                        <img
                          class="bili-mc-thumb lg"
                          loading="lazy"
                          referrerpolicy="no-referrer"
                          :src="selectedPrivateItem.image"
                          alt="图片附件"
                          title="点击查看大图"
                          @click="onImagePreview(selectedPrivateItem)"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <!-- 底部 B站风格私信输入区 -->
                <footer class="bili-mc-composer">
                  <div v-if="selectedPrivateItem.isSystemSession" class="bili-mc-composer-disabled">
                    官方系统通知会话仅支持查看
                  </div>
                  <template v-else>
                    <input
                      ref="imageInputRef"
                      type="file"
                      accept="image/*"
                      hidden
                      @change="onImageFileSelected"
                    />

                    <!-- 底部带表情包分栏切换的浮层（对应图 6） -->
                    <div v-if="showEmotePicker" class="bili-mc-emote-popover" @click.stop>
                      <div v-if="loadingEmotes" class="bili-mc-emote-status">正在加载 B站表情…</div>
                      <div v-else-if="!emotePackages.length" class="bili-mc-emote-status">暂无可用表情</div>
                      <template v-else>
                        <div class="bili-mc-emote-head">{{ activeEmotePack?.text || "B站表情" }}</div>
                        <div class="bili-mc-emote-grid-wrap">
                          <div
                            class="bili-mc-emote-grid"
                            :class="{ 'is-large-grid': isActivePackLarge }"
                          >
                            <button
                              v-for="em in activeEmotePack?.emote || []"
                              :key="em.text"
                              type="button"
                              class="bili-mc-emote-btn"
                              :class="{
                                'is-large': em.isLarge && !em.textOnly && !em.failed,
                                'is-text-only': em.textOnly || em.failed || !em.url
                              }"
                              :title="em.text"
                              @click="insertEmote(em.text)"
                            >
                              <img
                                v-if="!em.textOnly && !em.failed && em.url"
                                :src="em.url"
                                :alt="em.text"
                                loading="lazy"
                                referrerpolicy="no-referrer"
                                @error="em.failed = true"
                              />
                              <span v-else>{{ em.text }}</span>
                            </button>
                          </div>
                        </div>
                        <div class="bili-mc-emote-tabs">
                          <div ref="emoteTabsScrollRef" class="bili-mc-emote-tabs-list">
                            <button
                              v-for="(pack, pIdx) in emotePackages"
                              :key="pack.text"
                              type="button"
                              class="bili-mc-emote-tab"
                              :class="{ 'is-active': pIdx === activeEmotePackIndex }"
                              :title="pack.text"
                              @click="activeEmotePackIndex = pIdx"
                            >
                              <img
                                v-if="pack.iconUrl"
                                :src="pack.iconUrl"
                                :alt="pack.text"
                                loading="lazy"
                                referrerpolicy="no-referrer"
                              />
                              <span v-else>{{ pack.text.slice(0, 2) }}</span>
                            </button>
                          </div>
                          <div class="bili-mc-emote-tab-arrows">
                            <button
                              type="button"
                              class="bili-mc-emote-arrow"
                              title="上一组表情"
                              :disabled="activeEmotePackIndex <= 0"
                              @click="stepEmotePack(-1)"
                            >
                              <AppIcon name="chevron-left" :size="14" />
                            </button>
                            <button
                              type="button"
                              class="bili-mc-emote-arrow"
                              title="下一组表情"
                              :disabled="activeEmotePackIndex >= emotePackages.length - 1"
                              @click="stepEmotePack(1)"
                            >
                              <AppIcon name="chevron-right" :size="14" />
                            </button>
                          </div>
                        </div>
                      </template>
                    </div>

                    <div class="bili-mc-composer-toolbar">
                      <button
                        type="button"
                        class="bili-mc-tool-btn"
                        title="发送图片"
                        aria-label="发送图片"
                        :disabled="privateSending"
                        @click="triggerImageUpload"
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <rect x="3" y="4" width="18" height="16" rx="2.5" />
                          <circle cx="8.5" cy="9.5" r="1.5" />
                          <path d="m21 15-4.5-4.5L7 20" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        class="bili-mc-tool-btn"
                        :class="{ 'is-active': showEmotePicker }"
                        title="选择表情"
                        aria-label="选择表情"
                        @click.stop="toggleEmotePicker"
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <circle cx="12" cy="12" r="9" />
                          <path d="m8 9.5 2 1.2-2 1.2M16 9.5l-2 1.2 2 1.2" />
                          <path d="M9.5 14.5c1.4 1.3 3.6 1.3 5 0" />
                        </svg>
                      </button>
                      <span v-if="privateSendTip" class="bili-mc-send-tip" :class="{ 'is-error': privateSendIsError }">
                        {{ privateSendTip }}
                      </span>
                    </div>

                    <textarea
                      ref="privateTextareaRef"
                      v-model="privateDraft"
                      class="bili-mc-composer-input"
                      rows="3"
                      maxlength="500"
                      placeholder="请输入消息内容"
                      :disabled="privateSending"
                      @keydown="onImeEnter($event, handleSendPrivate)"
                    ></textarea>

                    <div class="bili-mc-composer-bottom">
                      <span class="bili-mc-char-count">{{ privateDraft.length }}/500</span>
                      <button
                        type="button"
                        class="bili-mc-send-btn"
                        :class="{ 'is-ready': Boolean(privateDraft.trim()) }"
                        :disabled="privateSending || !privateDraft.trim()"
                        @click="handleSendPrivate"
                      >
                        {{ privateSending ? "发送中…" : "发送" }}
                      </button>
                    </div>
                  </template>
                </footer>
              </template>
              <div v-else class="bili-mc-state">
                <span>选择左侧会话查看最近消息</span>
              </div>
            </div>
          </div>

          <!-- 回复我的 / @我的 / 收到的赞（对应图 2、3、4：左头像/双叠头像 + 中内容与动作 + 右侧引用预览） -->
          <div v-else class="bili-mc-feed-list">
            <div
              v-for="item in state.items"
              :key="item.id"
              class="bili-mc-feed-item"
              :class="{ 'is-replying': replyingItemId === item.id }"
            >
              <!-- 左侧头像 / 收到的赞双头像叠层 -->
              <div class="bili-mc-feed-avatar-slot">
                <div v-if="item.secondaryAvatar" class="bili-mc-dual-avatar">
                  <img
                    class="bili-mc-dual-back"
                    loading="lazy"
                    referrerpolicy="no-referrer"
                    :src="item.avatar || 'assets/bilibili.svg'"
                    alt=""
                  />
                  <img
                    class="bili-mc-dual-front"
                    loading="lazy"
                    referrerpolicy="no-referrer"
                    :src="item.secondaryAvatar"
                    alt=""
                  />
                </div>
                <img
                  v-else
                  class="bili-mc-avatar lg"
                  loading="lazy"
                  referrerpolicy="no-referrer"
                  :src="item.avatar || 'assets/bilibili.svg'"
                  alt=""
                />
              </div>

              <!-- 中间消息正文与动作条 -->
              <div class="bili-mc-feed-body">
                <div class="bili-mc-feed-head">
                  <strong class="bili-mc-feed-title">{{ item.title }}</strong>
                  <span v-if="item.actionText" class="bili-mc-feed-action-label">{{ item.actionText }}</span>
                  <span v-if="!item.isKnown" class="bili-mc-pink-dot" title="未读"></span>
                </div>

                <p v-if="item.content" class="bili-mc-feed-content">
                  <BiliRichText :text="item.content" />
                </p>

                <div v-if="item.image" class="bili-mc-image-box">
                  <img
                    class="bili-mc-thumb"
                    loading="lazy"
                    referrerpolicy="no-referrer"
                    :src="item.image"
                    alt="图片附件"
                    title="点击查看大图"
                    @click.stop="onImagePreview(item)"
                  />
                </div>

                <div class="bili-mc-feed-meta-row">
                  <time v-if="item.time" class="bili-mc-feed-time">{{ item.time }}</time>
                  <button
                    v-if="item.replyTarget"
                    type="button"
                    class="bili-mc-meta-btn"
                    :class="{ 'is-active': replyingItemId === item.id }"
                    @click="toggleReplyBox(item)"
                  >
                    <AppIcon name="message-square" :size="13" />
                    <span>{{ replyingItemId === item.id ? "收起" : "回复" }}</span>
                  </button>
                  <button
                    v-if="state.activeKind === 'reply' && item.replyTarget"
                    type="button"
                    class="bili-mc-meta-btn"
                    :class="{ 'is-liked': item.liked }"
                    :disabled="Boolean(likingIds[item.id])"
                    @click="handleToggleLike(item)"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M7 10v11M2 10h3v11H2zM7 10l3.7-6.8a1.7 1.7 0 0 1 3 .6c.3.7.2 1.5 0 2.2L13 9h6.3a2 2 0 0 1 2 2.3l-1.1 7a2 2 0 0 1-2 1.7H7" />
                    </svg>
                    <span>{{ item.liked ? "已赞" : "点赞" }}</span>
                  </button>
                  <span v-if="replySuccessIds[item.id]" class="bili-mc-reply-done">✓ 已回复</span>
                </div>

                <!-- 行内评论回复框 -->
                <div v-if="replyingItemId === item.id && item.replyTarget" class="bili-mc-inline-reply">
                  <textarea
                    v-model="replyDraft"
                    class="bili-mc-inline-input"
                    rows="2"
                    maxlength="1000"
                    :placeholder="`回复 ${item.title}… (Enter 发送，Shift+Enter 换行)`"
                    :disabled="replySending"
                    @keydown="onImeEnter($event, () => handleSendReply(item))"
                  ></textarea>
                  <div class="bili-mc-inline-reply-bar">
                    <span v-if="replyTip" class="bili-mc-send-tip" :class="{ 'is-error': replyTipIsError }">
                      {{ replyTip }}
                    </span>
                    <div class="bili-mc-inline-reply-btns">
                      <button
                        type="button"
                        class="bili-mc-cancel-btn"
                        :disabled="replySending"
                        @click="closeReplyBox"
                      >
                        取消
                      </button>
                      <button
                        type="button"
                        class="bili-mc-send-btn sm"
                        :class="{ 'is-ready': Boolean(replyDraft.trim()) }"
                        :disabled="replySending || !replyDraft.trim()"
                        @click="handleSendReply(item)"
                      >
                        {{ replySending ? "发送中…" : "发送回复" }}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <!-- 右侧引用原文/缩略图预览（对应图 2、3、4 右列） -->
              <a
                v-if="item.rightThumb || item.rightQuote"
                class="bili-mc-feed-right"
                :href="item.url || 'https://message.bilibili.com/'"
                target="_blank"
                rel="noreferrer"
                title="点击查看原内容"
                @click.prevent="onItemClick(item)"
              >
                <img
                  v-if="item.rightThumb"
                  class="bili-mc-feed-right-thumb"
                  :src="item.rightThumb"
                  alt=""
                  loading="lazy"
                  referrerpolicy="no-referrer"
                />
                <span v-else class="bili-mc-feed-right-quote">{{ item.rightQuote }}</span>
              </a>
            </div>
          </div>
        </div>
      </main>
    </div>
  </AppWindowFrame>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import AppIcon from "../components/AppIcon.vue";
import { onImeEnter } from "../core/ime-keyboard";
import { AppWindowFrame } from "../sdk/ui";
import { images } from "../sdk/images";
import BiliRichText from "./BiliRichText.vue";
import { biliMiniPlayerController } from "./mini-player-store";
import { parseCommentEmotePackages, type CommentEmotePackage } from "./comment-emotes";
import type { BiliPrivateShareCard, BiliPrivateThreadMessage } from "./message-center-utils";
import {
  biliMessagePanelState,
  biliMessagePanelController,
  type BiliMessageKind,
  type BiliMessageItem
} from "./message-panel-store";

const state = biliMessagePanelState;

interface TabDef {
  kind: BiliMessageKind;
  label: string;
}

const tabs: TabDef[] = [
  { kind: "private", label: "我的消息" },
  { kind: "reply", label: "回复我的" },
  { kind: "at", label: "@ 我的" },
  { kind: "like", label: "收到的赞" },
  { kind: "system", label: "系统通知" }
];

const selectedPrivateId = ref("");
const threadScrollRef = ref<HTMLElement | null>(null);
const privateTextareaRef = ref<HTMLTextAreaElement | null>(null);
const imageInputRef = ref<HTMLInputElement | null>(null);
const emoteTabsScrollRef = ref<HTMLElement | null>(null);

// 私信发送与表情状态
const privateDraft = ref("");
const privateSending = ref(false);
const privateSendTip = ref("");
const privateSendIsError = ref(false);
const showEmotePicker = ref(false);
const loadingEmotes = ref(false);
const emotePackages = ref<CommentEmotePackage[]>([]);
const activeEmotePackIndex = ref(0);

// 评论/通知行内回复与点赞状态
const replyingItemId = ref("");
const replyDraft = ref("");
const replySending = ref(false);
const replyTip = ref("");
const replyTipIsError = ref(false);
const replySuccessIds = ref<Record<string, boolean>>({});
const likingIds = ref<Record<string, boolean>>({});

const currentTabLabel = computed(() => {
  const match = tabs.find((t) => t.kind === state.activeKind);
  return match ? match.label : "消息中心";
});

const selectedPrivateItem = computed(() => {
  if (state.activeKind !== "private" || !state.items.length) return null;
  return state.items.find((item) => item.id === selectedPrivateId.value) ?? state.items[0];
});

const activeThread = computed(() => {
  const talkerId = selectedPrivateItem.value?.talkerId;
  return talkerId ? state.privateThreads[talkerId] : undefined;
});

const activeThreadMessages = computed<BiliPrivateThreadMessage[]>(() => {
  return activeThread.value?.messages || [];
});

const activeEmotePack = computed(() => {
  return emotePackages.value[activeEmotePackIndex.value] || emotePackages.value[0];
});

const isActivePackLarge = computed(() => {
  return Boolean(activeEmotePack.value?.emote.some((em) => em.isLarge && !em.textOnly));
});

function scrollThreadToBottom() {
  void nextTick(() => {
    const el = threadScrollRef.value;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  });
}

watch(
  () => [state.isOpen, state.activeKind, state.items] as const,
  ([isOpen, kind, items]) => {
    if (!isOpen) {
      showEmotePicker.value = false;
      return;
    }
    if (kind === "private" && items.length) {
      if (!items.some((it) => it.id === selectedPrivateId.value)) {
        selectedPrivateId.value = items[0].id;
      }
      const current = items.find((it) => it.id === selectedPrivateId.value) ?? items[0];
      if (current?.talkerId && !state.privateThreads[current.talkerId]) {
        void biliMessagePanelController.loadPrivateThread(current.talkerId, current.sessionType || 1);
      }
    }
  },
  { immediate: true }
);

watch(
  () => [selectedPrivateItem.value?.talkerId, activeThreadMessages.value.length] as const,
  () => {
    scrollThreadToBottom();
  }
);

function shouldShowThreadTime(messages: BiliPrivateThreadMessage[], idx: number): boolean {
  const cur = messages[idx];
  if (!cur?.timeText) return false;
  if (idx === 0) return true;
  const prev = messages[idx - 1];
  if (!prev?.timestampMs || !cur.timestampMs) return false;
  return cur.timestampMs - prev.timestampMs >= 5 * 60 * 1000;
}

function unreadCountFor(kind: BiliMessageKind): number {
  return Number(state.unreadCounts?.[kind] || 0);
}

function onSwitchKind(kind: BiliMessageKind) {
  if (state.activeKind === kind) return;
  closeReplyBox();
  showEmotePicker.value = false;
  biliMessagePanelController.switchKind(kind);
}

function selectPrivateItem(item: BiliMessageItem) {
  selectedPrivateId.value = item.id;
  privateSendTip.value = "";
  showEmotePicker.value = false;
  if (!item.isKnown) {
    biliMessagePanelController.markKnown("private", item.id);
  }
  if (item.talkerId) {
    void biliMessagePanelController.loadPrivateThread(item.talkerId, item.sessionType || 1);
  }
}

function openExternalUrl(url: string) {
  window.open(url || "https://message.bilibili.com/", "_blank", "noopener,noreferrer");
}

function openShareCard(card: BiliPrivateShareCard) {
  if (card.bvid) {
    void biliMiniPlayerController.openVideo({
      bvid: card.bvid,
      title: card.title,
      cover: card.cover,
      author: card.author,
      url: card.url
    });
    return;
  }
  openExternalUrl(card.url);
}

function triggerImageUpload() {
  if (privateSending.value) return;
  showEmotePicker.value = false;
  imageInputRef.value?.click();
}

async function onImageFileSelected(event: Event) {
  const input = event.target as HTMLInputElement | null;
  const file = input?.files?.[0];
  if (input) input.value = "";
  const item = selectedPrivateItem.value;
  if (!file || !item?.talkerId || item.isSystemSession || privateSending.value) return;

  privateSending.value = true;
  privateSendTip.value = "图片上传发送中…";
  privateSendIsError.value = false;
  try {
    const res = await biliMessagePanelController.sendPrivateImage(item.talkerId, item.sessionType || 1, file);
    if (res.ok) {
      privateSendTip.value = "";
      scrollThreadToBottom();
    } else {
      privateSendTip.value = res.message || "图片发送失败";
      privateSendIsError.value = true;
    }
  } finally {
    privateSending.value = false;
  }
}

async function toggleEmotePicker() {
  showEmotePicker.value = !showEmotePicker.value;
  if (showEmotePicker.value && !emotePackages.value.length && !loadingEmotes.value) {
    loadingEmotes.value = true;
    try {
      const resp = await fetch("https://api.bilibili.com/x/emote/user/panel/web?business=reply", {
        credentials: "include"
      });
      const json = await resp.json();
      if (json?.code === 0 && Array.isArray(json?.data?.packages)) {
        emotePackages.value = parseCommentEmotePackages(json.data.packages);
        activeEmotePackIndex.value = 0;
      }
    } catch {
      // 忽略网络错误，显示暂无可用表情
    } finally {
      loadingEmotes.value = false;
    }
  }
}

function stepEmotePack(delta: -1 | 1) {
  const nextIdx = Math.min(emotePackages.value.length - 1, Math.max(0, activeEmotePackIndex.value + delta));
  activeEmotePackIndex.value = nextIdx;
  void nextTick(() => {
    const wrap = emoteTabsScrollRef.value;
    const activeBtn = wrap?.querySelectorAll(".bili-mc-emote-tab")[nextIdx] as HTMLElement | undefined;
    activeBtn?.scrollIntoView({ behavior: "smooth", inline: "nearest", block: "nearest" });
  });
}

function insertEmote(text: string) {
  const textarea = privateTextareaRef.value;
  if (!textarea) {
    privateDraft.value += text;
  } else {
    const start = textarea.selectionStart ?? textarea.value.length;
    const end = textarea.selectionEnd ?? start;
    privateDraft.value = privateDraft.value.slice(0, start) + text + privateDraft.value.slice(end);
    void nextTick(() => {
      textarea.focus();
      const caret = start + text.length;
      textarea.setSelectionRange(caret, caret);
    });
  }
  showEmotePicker.value = false;
}

function closeEmotePickerOnOutsideClick() {
  if (showEmotePicker.value) {
    showEmotePicker.value = false;
  }
}

onMounted(() => {
  if (typeof window !== "undefined") {
    window.addEventListener("click", closeEmotePickerOnOutsideClick);
  }
});

onUnmounted(() => {
  if (typeof window !== "undefined") {
    window.removeEventListener("click", closeEmotePickerOnOutsideClick);
  }
});

async function handleSendPrivate() {
  const item = selectedPrivateItem.value;
  if (!item?.talkerId || item.isSystemSession || privateSending.value) return;
  const content = privateDraft.value.trim();
  if (!content) return;

  privateSending.value = true;
  privateSendTip.value = "";
  privateSendIsError.value = false;
  showEmotePicker.value = false;
  try {
    const res = await biliMessagePanelController.sendPrivateMessage(item.talkerId, item.sessionType || 1, content);
    if (res.ok) {
      privateDraft.value = "";
      scrollThreadToBottom();
    } else {
      privateSendTip.value = res.message || "发送失败";
      privateSendIsError.value = true;
    }
  } finally {
    privateSending.value = false;
  }
}

function toggleReplyBox(item: BiliMessageItem) {
  if (replyingItemId.value === item.id) {
    closeReplyBox();
    return;
  }
  replyingItemId.value = item.id;
  replyDraft.value = "";
  replyTip.value = "";
  replyTipIsError.value = false;
}

function closeReplyBox() {
  replyingItemId.value = "";
  replyDraft.value = "";
  replyTip.value = "";
  replyTipIsError.value = false;
}

async function handleSendReply(item: BiliMessageItem) {
  if (!item.replyTarget || replySending.value) return;
  const text = replyDraft.value.trim();
  if (!text) return;

  replySending.value = true;
  replyTip.value = "";
  replyTipIsError.value = false;
  try {
    const res = await biliMessagePanelController.sendCommentReply(item.replyTarget, text);
    if (res.ok) {
      replyDraft.value = "";
      replyTip.value = "✓ 回复已发送";
      replyTipIsError.value = false;
      replySuccessIds.value = { ...replySuccessIds.value, [item.id]: true };
      biliMessagePanelController.markKnown(state.activeKind, item.id);
      setTimeout(() => {
        if (replyingItemId.value === item.id) {
          closeReplyBox();
        }
      }, 900);
    } else {
      replyTip.value = res.message || "回复失败";
      replyTipIsError.value = true;
    }
  } finally {
    replySending.value = false;
  }
}

async function handleToggleLike(item: BiliMessageItem) {
  if (!item.replyTarget || likingIds.value[item.id]) return;
  const nextLiked = !item.liked;
  likingIds.value = { ...likingIds.value, [item.id]: true };
  try {
    const res = await biliMessagePanelController.toggleCommentLike(item.replyTarget, nextLiked);
    if (res.ok) {
      item.liked = nextLiked;
    }
  } finally {
    likingIds.value = { ...likingIds.value, [item.id]: false };
  }
}

function onItemClick(item: BiliMessageItem) {
  if (!item.isKnown) {
    biliMessagePanelController.markKnown(state.activeKind, item.id);
  }
  openExternalUrl(item.url || "https://message.bilibili.com/");
}

function onImagePreview(item: BiliMessageItem) {
  if (item.image) {
    openImageUrl(item.image, item.title);
  }
}

function openImageUrl(source: string, title: string) {
  images.open({
    source,
    title: `${title} 的图片`
  });
}

function onClose() {
  biliMessagePanelController.closePanel();
}
</script>

<style scoped>
.bili-mc-user-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  margin-left: 8px;
  padding: 2px 8px 2px 3px;
  border-radius: 999px;
  background: var(--surface);
  border: 1px solid var(--border);
}

.bili-mc-user-pill img {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  object-fit: cover;
  flex: none;
}

.bili-mc-user-name {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--heading);
  max-width: 120px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bili-mc-user-uid {
  font-size: 10.5px;
  color: var(--dim);
  white-space: nowrap;
}

.bili-mc-layout {
  flex: 1 1 0;
  min-height: 0;
  display: flex;
  overflow: hidden;
  background: var(--panel);
}

/* 左侧 B站消息中心导航栏 */
.bili-mc-sidebar {
  width: 168px;
  flex: none;
  display: flex;
  flex-direction: column;
  background: color-mix(in srgb, var(--surface) 70%, var(--panel));
  border-right: 1px solid var(--border);
  user-select: none;
}

.bili-mc-sidebar-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px 18px 12px;
  font-size: 14px;
  font-weight: 700;
  color: var(--heading);
}

.bili-mc-plane-icon {
  width: 15px;
  height: 15px;
  color: var(--heading);
  flex: none;
}

.bili-mc-nav {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 4px 10px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.bili-mc-nav-item {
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

.bili-mc-nav-item:hover {
  background: var(--surface-hover);
  color: #00aeec;
}

.bili-mc-nav-item.is-active {
  background: color-mix(in srgb, #00aeec 10%, transparent);
  color: #00aeec;
  font-weight: 600;
}

.bili-mc-nav-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--dim);
  flex: none;
  transition: background 0.14s ease, transform 0.14s ease;
}

.bili-mc-nav-item.is-active .bili-mc-nav-dot {
  background: #00aeec;
  transform: scale(1.2);
}

.bili-mc-nav-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bili-mc-unread-badge {
  min-width: 16px;
  height: 16px;
  padding: 0 5px;
  border-radius: 999px;
  background: #fb7299;
  color: #ffffff;
  font-size: 10px;
  font-weight: 700;
  line-height: 16px;
  text-align: center;
  flex: none;
}

.bili-mc-sidebar-foot {
  padding: 12px 14px;
  border-top: 1px solid var(--border);
  display: flex;
  align-items: center;
}

.bili-mc-foot-note {
  font-size: 11px;
  color: var(--muted);
}

/* 右侧内容主区域 */
.bili-mc-main {
  flex: 1 1 0;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px 14px;
  background: color-mix(in srgb, var(--surface) 55%, var(--panel));
}

.bili-mc-topbar-card {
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

.bili-mc-section-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--heading);
}

.bili-mc-section-meta {
  font-size: 11.5px;
  color: var(--dim);
}

.bili-mc-content-card {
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

.bili-mc-state {
  flex: 1;
  display: grid;
  place-items: center;
  padding: 24px;
  color: var(--muted);
  font-size: 13px;
}

/* 系统通知独立卡片流（图 5） */
.bili-mc-sys-list {
  flex: 1 1 0;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-right: 2px;
}

.bili-mc-sys-card {
  padding: 16px 20px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--panel);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
}

.bili-mc-sys-head {
  display: flex;
  align-items: center;
  gap: 10px;
}

.bili-mc-sys-title {
  margin: 0;
  font-size: 13px;
  font-weight: 700;
  color: var(--heading);
}

.bili-mc-sys-time {
  font-size: 11.5px;
  color: var(--dim);
}

.bili-mc-sys-body {
  margin: 8px 0 0;
  font-size: 12.5px;
  line-height: 1.65;
  color: var(--muted);
  overflow-wrap: anywhere;
}

.bili-mc-sys-link {
  margin-left: 6px;
  color: #00aeec;
  text-decoration: none;
  font-weight: 500;
}

.bili-mc-sys-link:hover {
  text-decoration: underline;
}

/* 私信双栏 */
.bili-mc-private-split {
  flex: 1 1 0;
  min-height: 0;
  display: grid;
  grid-template-columns: 230px minmax(0, 1fr);
}

.bili-mc-recent-col {
  min-height: 0;
  display: flex;
  flex-direction: column;
  border-right: 1px solid var(--border);
}

.bili-mc-recent-head {
  flex: none;
  padding: 10px 14px;
  border-bottom: 1px solid var(--border);
  font-size: 12px;
  font-weight: 500;
  color: var(--muted);
}

.bili-mc-recent-list {
  flex: 1 1 0;
  min-height: 0;
  overflow-y: auto;
}

.bili-mc-recent-item {
  width: 100%;
  padding: 12px 14px;
  border: 0;
  border-bottom: 1px solid color-mix(in srgb, var(--border) 55%, transparent);
  background: transparent;
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  text-align: left;
  transition: background 0.14s ease;
}

.bili-mc-recent-item:hover {
  background: var(--surface-hover);
}

.bili-mc-recent-item.is-selected {
  background: color-mix(in srgb, #00aeec 10%, var(--surface));
}

.bili-mc-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  object-fit: cover;
  flex: none;
  background: var(--surface);
  border: 1px solid var(--border);
}

.bili-mc-avatar.lg {
  width: 44px;
  height: 44px;
}

.bili-mc-avatar.is-system-avatar {
  padding: 6px;
  background: color-mix(in srgb, #00aeec 14%, var(--surface));
  border-color: color-mix(in srgb, #00aeec 35%, var(--border));
}

.bili-mc-avatar.sm {
  width: 32px;
  height: 32px;
}

.bili-mc-avatar.xs {
  width: 30px;
  height: 30px;
}

.bili-mc-recent-info {
  flex: 1;
  min-width: 0;
}

.bili-mc-recent-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.bili-mc-recent-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--heading);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bili-mc-recent-preview {
  margin: 4px 0 0;
  font-size: 11.5px;
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bili-mc-pink-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #fb7299;
  flex: none;
}

.bili-mc-detail-col {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: color-mix(in srgb, var(--surface) 45%, var(--panel));
}

.bili-mc-detail-head {
  flex: none;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 16px;
  border-bottom: 1px solid var(--border);
  background: var(--panel);
}

.bili-mc-detail-peer {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.bili-mc-detail-peer-meta {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.bili-mc-detail-peer-meta strong {
  font-size: 13px;
  color: var(--heading);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bili-mc-detail-peer-meta time {
  font-size: 10.5px;
  color: var(--dim);
}

.bili-mc-detail-body {
  flex: 1 1 0;
  min-height: 0;
  overflow-y: auto;
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.bili-mc-thread-tip {
  text-align: center;
  font-size: 12px;
  color: var(--muted);
  padding: 16px 0;
}

.bili-mc-thread-tip.is-error {
  color: #ef4444;
}

.bili-mc-time-divider {
  text-align: center;
  font-size: 11px;
  color: var(--dim);
  margin: 4px 0;
  user-select: none;
}

/* 官方结构化通知卡片 */
.bili-mc-notice-row {
  display: flex;
  justify-content: center;
}

.bili-mc-notice-card {
  width: 100%;
  max-width: 440px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--panel);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
  overflow: hidden;
}

.bili-mc-notice-title {
  margin: 0;
  padding: 14px 16px 0;
  font-size: 14px;
  font-weight: 700;
  color: var(--heading);
}

.bili-mc-notice-text {
  margin: 8px 0 0;
  padding: 0 16px;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--text);
  overflow-wrap: anywhere;
}

.bili-mc-notice-cover {
  display: block;
  width: calc(100% - 32px);
  max-height: 180px;
  margin: 10px 16px 0;
  border-radius: 8px;
  object-fit: cover;
  border: 1px solid var(--border);
}

.bili-mc-notice-modules {
  margin-top: 12px;
  padding: 0 16px 14px;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.bili-mc-notice-mod-row {
  display: grid;
  grid-template-columns: 88px minmax(0, 1fr);
  gap: 10px;
  font-size: 12px;
  line-height: 1.45;
}

.bili-mc-notice-mod-label {
  color: var(--dim);
}

.bili-mc-notice-mod-value {
  color: var(--heading);
  overflow-wrap: anywhere;
}

.bili-mc-notice-subcards {
  padding: 10px 16px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.bili-mc-notice-subcard {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--heading);
  text-decoration: none;
  font-size: 12px;
}

.bili-mc-notice-subcard:hover {
  border-color: #00aeec;
}

.bili-mc-notice-subcard img {
  width: 72px;
  height: 45px;
  border-radius: 5px;
  object-fit: cover;
  flex: none;
}

.bili-mc-notice-actions {
  border-top: 1px solid var(--border);
  display: flex;
  flex-direction: column;
}

.bili-mc-notice-action-btn {
  width: 100%;
  padding: 10px 16px;
  border: 0;
  border-top: 1px solid var(--border);
  background: transparent;
  color: var(--heading);
  font-size: 12.5px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  transition: background 0.14s ease, color 0.14s ease;
}

.bili-mc-notice-action-btn:first-child {
  border-top: 0;
}

.bili-mc-notice-action-btn:hover {
  background: var(--surface-hover);
  color: #00aeec;
}

/* 大封面视频分享卡（图 1） */
.bili-mc-video-share-card {
  width: 100%;
  max-width: 310px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--panel);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  overflow: hidden;
  cursor: pointer;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.bili-mc-video-share-card:hover {
  border-color: color-mix(in srgb, #00aeec 55%, var(--border));
  box-shadow: 0 4px 14px rgba(0, 174, 236, 0.14);
}

.bili-mc-video-cover-wrap {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 10;
  background: var(--surface);
  overflow: hidden;
}

.bili-mc-video-cover {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.bili-mc-video-overlay-meta {
  position: absolute;
  left: 8px;
  bottom: 8px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 2px 7px;
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.58);
  color: #ffffff;
  font-size: 11px;
  font-weight: 500;
}

.bili-mc-video-play-badge {
  position: absolute;
  right: 10px;
  bottom: 8px;
  width: 30px;
  height: 24px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.92);
  color: #475569;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);
}

.bili-mc-video-share-title {
  padding: 10px 12px 8px;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.45;
  color: var(--heading);
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}

.bili-mc-share-attach {
  margin: 0 12px 8px;
  padding: 6px 9px;
  border-radius: 6px;
  background: var(--surface);
  color: var(--text);
  font-size: 11.5px;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.bili-mc-video-share-foot {
  padding: 8px 12px;
  border-top: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11px;
  color: var(--dim);
}

.bili-mc-video-up {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bili-mc-up-tag {
  padding: 0 3px;
  border-radius: 3px;
  border: 1px solid var(--dim);
  font-size: 9px;
  font-weight: 700;
  line-height: 1.3;
  flex: none;
}

.bili-mc-video-kind {
  flex: none;
}

/* 聊天气泡（图 1） */
.bili-mc-msg-row {
  display: flex;
  align-items: flex-start;
  gap: 9px;
}

.bili-mc-msg-row.is-self {
  flex-direction: row-reverse;
}

.bili-mc-bubble {
  max-width: 78%;
  padding: 9px 14px;
  border-radius: 2px 14px 14px 14px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--heading);
  font-size: 13px;
  line-height: 1.55;
  overflow-wrap: anywhere;
}

.bili-mc-bubble.is-self {
  border-radius: 14px 2px 14px 14px;
  background: #00aeec;
  border-color: #00aeec;
  color: #ffffff;
}

.bili-mc-bubble.is-self :deep(.bili-rich-link) {
  color: #ffffff;
}

.bili-mc-bubble p {
  margin: 0;
}

.bili-mc-auto-reply-note {
  margin-top: 8px;
  padding-top: 6px;
  border-top: 1px solid var(--border);
  font-size: 11px;
  color: var(--dim);
}

.bili-mc-bubble.is-self .bili-mc-auto-reply-note {
  border-top-color: rgba(255, 255, 255, 0.25);
  color: rgba(255, 255, 255, 0.85);
}

/* B站官网风格私信输入区 */
.bili-mc-composer {
  position: relative;
  flex: none;
  padding: 8px 14px 10px;
  border-top: 1px solid var(--border);
  background: color-mix(in srgb, var(--surface) 40%, var(--panel));
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.bili-mc-composer-disabled {
  text-align: center;
  font-size: 11.5px;
  color: var(--dim);
  padding: 6px 0;
}

.bili-mc-composer-toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
}

.bili-mc-tool-btn {
  width: 26px;
  height: 26px;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.14s ease, color 0.14s ease;
}

.bili-mc-tool-btn svg {
  width: 18px;
  height: 18px;
}

.bili-mc-tool-btn:hover:not(:disabled),
.bili-mc-tool-btn.is-active {
  background: var(--surface-hover);
  color: #00aeec;
}

.bili-mc-tool-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.bili-mc-composer-input {
  width: 100%;
  min-height: 54px;
  padding: 2px 0;
  border: 0;
  background: transparent;
  color: var(--heading);
  font-family: inherit;
  font-size: 13px;
  line-height: 1.5;
  resize: none;
  outline: none;
}

.bili-mc-composer-input::placeholder {
  color: var(--dim);
}

.bili-mc-composer-bottom {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
}

.bili-mc-char-count {
  font-size: 11.5px;
  color: var(--dim);
  font-variant-numeric: tabular-nums;
}

.bili-mc-send-btn {
  flex: none;
  height: 30px;
  min-width: 72px;
  padding: 0 16px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--panel);
  color: var(--muted);
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s ease;
}

.bili-mc-send-btn.is-ready {
  background: #00aeec;
  border-color: #00aeec;
  color: #ffffff;
}

.bili-mc-send-btn.sm {
  height: 27px;
  min-width: 64px;
  padding: 0 12px;
  font-size: 11.5px;
}

.bili-mc-send-btn.is-ready:hover:not(:disabled) {
  filter: brightness(1.06);
}

.bili-mc-send-btn:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.bili-mc-send-tip {
  font-size: 11px;
  color: #16a34a;
}

.bili-mc-send-tip.is-error {
  color: #ef4444;
}

/* 表情包分页切换浮层（图 6） */
.bili-mc-emote-popover {
  position: absolute;
  left: 14px;
  bottom: calc(100% + 6px);
  width: 344px;
  height: 272px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--panel);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.2);
  z-index: 15;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.bili-mc-emote-status {
  flex: 1;
  display: grid;
  place-items: center;
  font-size: 12px;
  color: var(--muted);
}

.bili-mc-emote-head {
  flex: none;
  padding: 10px 14px 6px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--muted);
}

.bili-mc-emote-grid-wrap {
  flex: 1 1 0;
  min-height: 0;
  overflow-y: auto;
  padding: 4px 12px 10px;
}

.bili-mc-emote-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(34px, 1fr));
  gap: 6px;
}

.bili-mc-emote-grid.is-large-grid {
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
}

.bili-mc-emote-btn {
  width: 100%;
  aspect-ratio: 1;
  padding: 4px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.bili-mc-emote-btn.is-text-only {
  aspect-ratio: auto;
  grid-column: span 2;
  padding: 5px 6px;
  font-size: 11px;
  color: var(--text);
}

.bili-mc-emote-btn:hover {
  background: var(--surface-hover);
  border-color: var(--border);
}

.bili-mc-emote-btn img {
  width: 100%;
  height: 100%;
  max-width: 48px;
  max-height: 48px;
  object-fit: contain;
}

.bili-mc-emote-tabs {
  flex: none;
  height: 42px;
  border-top: 1px solid var(--border);
  background: var(--surface);
  display: flex;
  align-items: center;
}

.bili-mc-emote-tabs-list {
  flex: 1;
  min-width: 0;
  height: 100%;
  overflow-x: auto;
  display: flex;
  align-items: center;
  scrollbar-width: none;
}

.bili-mc-emote-tabs-list::-webkit-scrollbar {
  display: none;
}

.bili-mc-emote-tab {
  width: 48px;
  height: 100%;
  flex: none;
  border: 0;
  background: transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: var(--muted);
  font-size: 11px;
  transition: background 0.14s ease;
}

.bili-mc-emote-tab:hover {
  background: var(--surface-hover);
}

.bili-mc-emote-tab.is-active {
  background: var(--panel);
}

.bili-mc-emote-tab img {
  width: 24px;
  height: 24px;
  object-fit: contain;
}

.bili-mc-emote-tab-arrows {
  flex: none;
  height: 100%;
  display: flex;
  align-items: center;
  border-left: 1px solid var(--border);
}

.bili-mc-emote-arrow {
  width: 30px;
  height: 100%;
  border: 0;
  background: transparent;
  color: var(--muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.bili-mc-emote-arrow:hover:not(:disabled) {
  color: var(--heading);
  background: var(--surface-hover);
}

.bili-mc-emote-arrow:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

/* 回复我的 / @我的 / 收到的赞 三栏通知列表（图 2、3、4） */
.bili-mc-feed-list {
  flex: 1 1 0;
  min-height: 0;
  overflow-y: auto;
}

.bili-mc-feed-item {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 16px 20px;
  border-bottom: 1px solid color-mix(in srgb, var(--border) 65%, transparent);
  color: var(--text);
  transition: background 0.14s ease;
}

.bili-mc-feed-item:last-child {
  border-bottom: 0;
}

.bili-mc-feed-item:hover {
  background: color-mix(in srgb, var(--surface) 55%, transparent);
}

.bili-mc-feed-avatar-slot {
  width: 44px;
  height: 44px;
  flex: none;
}

.bili-mc-dual-avatar {
  position: relative;
  width: 44px;
  height: 44px;
}

.bili-mc-dual-back,
.bili-mc-dual-front {
  position: absolute;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  object-fit: cover;
  background: var(--surface);
}

.bili-mc-dual-back {
  top: 0;
  left: 0;
  border: 1px solid var(--border);
}

.bili-mc-dual-front {
  right: 0;
  bottom: 0;
  border: 2px solid var(--panel);
}

.bili-mc-feed-body {
  flex: 1;
  min-width: 0;
}

.bili-mc-feed-head {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 8px;
}

.bili-mc-feed-title {
  font-size: 13px;
  font-weight: 700;
  color: var(--heading);
}

.bili-mc-feed-action-label {
  font-size: 12.5px;
  color: var(--muted);
}

.bili-mc-feed-content {
  margin: 6px 0 0;
  font-size: 13px;
  line-height: 1.55;
  color: var(--heading);
  overflow-wrap: anywhere;
}

.bili-mc-feed-meta-row {
  margin-top: 8px;
  display: flex;
  align-items: center;
  gap: 14px;
}

.bili-mc-feed-time {
  font-size: 11.5px;
  color: var(--dim);
}

.bili-mc-meta-btn {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--muted);
  font-size: 12px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  transition: color 0.14s ease;
}

.bili-mc-meta-btn svg {
  width: 13px;
  height: 13px;
}

.bili-mc-meta-btn:hover,
.bili-mc-meta-btn.is-active,
.bili-mc-meta-btn.is-liked {
  color: #00aeec;
}

.bili-mc-meta-btn.is-liked svg {
  fill: color-mix(in srgb, #00aeec 20%, transparent);
}

.bili-mc-reply-done {
  font-size: 11.5px;
  color: #16a34a;
  font-weight: 600;
}

.bili-mc-feed-right {
  width: 84px;
  flex: none;
  text-decoration: none;
  color: var(--dim);
  font-size: 11.5px;
  line-height: 1.45;
  align-self: flex-start;
  display: flex;
  justify-content: flex-end;
}

.bili-mc-feed-right:hover .bili-mc-feed-right-quote {
  color: #00aeec;
}

.bili-mc-feed-right-quote {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  overflow: hidden;
  overflow-wrap: anywhere;
  text-align: left;
  transition: color 0.14s ease;
}

.bili-mc-feed-right-thumb {
  width: 64px;
  height: 64px;
  border-radius: 6px;
  object-fit: cover;
  border: 1px solid var(--border);
  background: var(--surface);
}

.bili-mc-inline-reply {
  margin-top: 10px;
  padding: 10px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--surface);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.bili-mc-inline-input {
  width: 100%;
  padding: 7px 10px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--heading);
  font-family: inherit;
  font-size: 12px;
  line-height: 1.45;
  resize: none;
  outline: none;
}

.bili-mc-inline-input:focus {
  border-color: var(--window-focus-color, #00aeec);
}

.bili-mc-inline-reply-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.bili-mc-inline-reply-btns {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 6px;
}

.bili-mc-cancel-btn {
  height: 27px;
  padding: 0 10px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--muted);
  font-size: 11.5px;
  cursor: pointer;
}

.bili-mc-cancel-btn:hover {
  background: var(--surface-hover);
  color: var(--heading);
}

.bili-mc-image-box {
  margin-top: 8px;
}

.bili-mc-thumb {
  width: auto;
  max-width: 160px;
  max-height: 110px;
  border-radius: 6px;
  object-fit: cover;
  display: block;
  border: 1px solid var(--border);
  background: var(--surface);
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.bili-mc-thumb.lg {
  max-width: 240px;
  max-height: 180px;
}

.bili-mc-thumb:hover {
  transform: scale(1.02);
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.12);
}

@media (max-width: 660px) {
  .bili-mc-sidebar {
    width: 138px;
  }
  .bili-mc-private-split {
    grid-template-columns: 196px minmax(0, 1fr);
  }
}
</style>
