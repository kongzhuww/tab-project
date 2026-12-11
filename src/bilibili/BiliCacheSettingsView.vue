<script setup lang="ts">
import { AppButton, AppIcon } from "../sdk/ui";
import BiliSettingsPanel from "./BiliSettingsPanel.vue";
defineProps<{ active: boolean }>();
const emit = defineEmits<{ back: [] }>();
</script>

<template>
  <section class="bili-cache-settings-view" aria-labelledby="bili-cache-settings-title">
    <div class="cache-settings-shell">
      <header class="cache-settings-header">
        <div class="cache-settings-title-wrap">
          <span class="cache-settings-hero-icon" aria-hidden="true">
            <AppIcon name="folder" :size="20" />
          </span>
          <div>
            <h3 id="bili-cache-settings-title">缓存设置</h3>
            <p>管理 B站视频的本地缓存目录</p>
          </div>
        </div>
        <AppButton variant="secondary" size="sm" class="cache-settings-back" @click="emit('back')">
          <AppIcon name="chevron-left" :size="14" />
          <span>返回缓存视频</span>
        </AppButton>
      </header>

      <div class="cache-settings-card">
        <div class="cache-card-head">
          <div class="cache-card-title-row">
            <span class="cache-card-dot" aria-hidden="true" />
            <h4>视频缓存目录</h4>
          </div>
          <p class="cache-settings-note">选择后立即保存，无需到全局设置中操作。浏览器只提供文件夹名称，不显示完整磁盘路径。</p>
        </div>
        <BiliSettingsPanel :active="active" />
      </div>
    </div>
  </section>
</template>

<style scoped>
.bili-cache-settings-view {
  padding: 24px 28px;
  color: var(--text);
}

.cache-settings-shell {
  max-width: 820px;
  margin: 0 auto;
}

.cache-settings-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 18px;
  margin-bottom: 20px;
  border-bottom: 1px solid var(--border);
}

.cache-settings-title-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.cache-settings-hero-icon {
  width: 40px;
  height: 40px;
  border-radius: 11px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: #00aeec;
  background: color-mix(in srgb, #00aeec 12%, var(--surface));
  border: 1px solid color-mix(in srgb, #00aeec 24%, var(--border));
}

.cache-settings-header h3 {
  margin: 0 0 3px;
  color: var(--heading);
  font-size: 18px;
  font-weight: 650;
  letter-spacing: -0.01em;
}

.cache-settings-header p {
  margin: 0;
  color: var(--muted);
  font-size: 12.5px;
  line-height: 1.5;
}

.cache-settings-back {
  flex-shrink: 0;
}

.cache-settings-card {
  padding: 22px 24px;
  border: 1px solid var(--border);
  border-radius: 16px;
  background: var(--panel);
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.04);
}

.cache-card-head {
  margin-bottom: 16px;
}

.cache-card-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.cache-card-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: #00aeec;
  flex-shrink: 0;
}

.cache-settings-card h4 {
  margin: 0;
  color: var(--heading);
  font-size: 15px;
  font-weight: 600;
}

.cache-settings-note {
  margin: 0;
  color: var(--muted);
  font-size: 12.5px;
  line-height: 1.6;
}

@media (max-width: 600px) {
  .bili-cache-settings-view {
    padding: 14px;
  }
  .cache-settings-header {
    align-items: flex-start;
    flex-wrap: wrap;
  }
  .cache-settings-card {
    padding: 16px;
  }
}
</style>
