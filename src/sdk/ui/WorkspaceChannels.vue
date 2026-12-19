<script setup lang="ts">
import type { WorkspaceChannelItem } from "./workspace-channels";
defineProps<{ collapsed: boolean; title: string; action: string; tip: string; items: WorkspaceChannelItem[]; count?: number; equalIcons?: boolean }>();
const emit = defineEmits<{ toggle: [] }>();
</script>
<template>
  <button type="button" class="fo-sidebar-toggle-bar" :class="{ 'is-collapsed': collapsed }"
    :title="tip" :aria-expanded="!collapsed" @click="emit('toggle')">
    <span class="fo-sidebar-toggle-title"><span class="fo-sidebar-toggle-icon" aria-hidden="true">⚡</span>
      <span>{{ title }}</span><span v-if="collapsed" class="fo-sidebar-toggle-pill">{{ count ?? items.length }}</span>
    </span>
    <span class="fo-sidebar-toggle-action"><span>{{ action }}</span><span class="fo-sidebar-toggle-chevron" aria-hidden="true">{{ collapsed ? '▾' : '▴' }}</span></span>
  </button>
  <div v-show="!collapsed" class="fo-sidebar-features-wrap" :class="{ 'use-equal-icons': equalIcons }">
    <div v-for="item in items" :key="item.id" class="fo-sidebar-sub-wrap" :class="'fo-sidebar-' + item.tone + '-wrap'">
      <button :id="item.id" type="button" class="fo-sidebar-sub-btn" :class="{ on: item.active }"
        :title="item.tip" :aria-current="item.active ? 'true' : undefined" @click="item.select">
        <span class="fo-sidebar-sub-main"><span class="fo-sidebar-sub-icon" aria-hidden="true">{{ item.icon }}</span>
          <span class="fo-sidebar-sub-text"><strong>{{ item.label }}</strong><small>{{ item.detail }}</small></span>
        </span>
        <span class="fo-sidebar-sub-badge">{{ item.badge }}</span>
      </button>
    </div>
  </div>
</template>
<style scoped>
.fo-sidebar-sub-wrap{ padding:0 4px; margin-bottom:8px; }
.fo-sidebar-sub-wrap:last-child{ margin-bottom:12px; }
.fo-sidebar-sub-btn{ display:flex; align-items:center; justify-content:space-between; width:100%; padding:8px 10px; border-radius:9px; cursor:pointer; transition:all .2s ease; text-align:left; box-sizing:border-box; }
.fo-sidebar-sub-main{ display:flex; align-items:center; gap:8px; min-width:0; }
.fo-sidebar-sub-icon{ font-size:16px; line-height:1; flex-shrink:0; }
.fo-sidebar-sub-text{ display:flex; flex-direction:column; min-width:0; gap:1px; }
.fo-sidebar-sub-text strong{ font-size:12px; font-weight:600; color:var(--heading); line-height:1.2; }
.fo-sidebar-sub-text small{ font-size:9.5px; color:var(--dim); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.fo-sidebar-sub-badge{ font-size:9px; font-weight:700; padding:2px 6px; border-radius:999px; color:#fff; letter-spacing:.5px; flex-shrink:0; }
.fo-sidebar-radio-wrap .fo-sidebar-sub-btn {
  border-color: rgba(244, 114, 182, 0.3);
  background: linear-gradient(135deg, rgba(244, 114, 182, 0.12), rgba(244, 114, 182, 0.04));
}
.fo-sidebar-radio-wrap .fo-sidebar-sub-btn:hover {
  border-color: #f472b6;
  background: linear-gradient(135deg, rgba(244, 114, 182, 0.22), rgba(244, 114, 182, 0.08));
  box-shadow: 0 4px 12px rgba(244, 114, 182, 0.16);
}
.fo-sidebar-radio-wrap .fo-sidebar-sub-badge {
  background: #ec4899;
}
.fo-sidebar-radio-wrap .fo-sidebar-sub-btn.on {
  border-color: #ec4899 !important;
  background: #ec4899 !important;
  box-shadow: 0 4px 14px rgba(236, 72, 153, 0.3) !important;
}
/* B站侧边栏快捷功能折叠条 */
.fo-sidebar-toggle-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 10px;
  margin: 0 4px 8px;
  border-radius: 8px;
  background: var(--surface-hover, rgba(0, 0, 0, 0.03));
  border: 1px solid var(--border);
  cursor: pointer;
  user-select: none;
  transition: all 0.15s ease;
}
.fo-sidebar-toggle-bar:hover {
  background: var(--brand-accent-soft, rgba(0, 174, 236, 0.08));
  border-color: rgba(0, 174, 236, 0.3);
}
.fo-sidebar-toggle-bar.is-collapsed {
  margin-bottom: 10px;
  background: linear-gradient(135deg, rgba(0, 174, 236, 0.08), rgba(0, 174, 236, 0.02));
  border-color: rgba(0, 174, 236, 0.25);
}
.fo-sidebar-toggle-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--heading);
}
.fo-sidebar-toggle-icon {
  font-size: 13px;
  line-height: 1;
}
.fo-sidebar-toggle-pill {
  display: inline-block;
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(0, 174, 236, 0.15);
  color: #00aeec;
  font-size: 9px;
  font-weight: 700;
  line-height: 1.2;
}
.fo-sidebar-toggle-action {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 6px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--dim);
  font-size: 10.5px;
  cursor: pointer;
  pointer-events: none;
  transition: color 0.15s ease;
}
.fo-sidebar-toggle-bar:hover .fo-sidebar-toggle-action {
  color: #00aeec;
}
.fo-sidebar-toggle-chevron {
  font-size: 11px;
  line-height: 1;
}
.fo-sidebar-features-wrap {
  display: flex;
  flex-direction: column;
}
/* 统一侧边栏快捷频道折叠条（B站与 GitHub 全景通用） */
.fo-sidebar-toggle-bar {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  padding: 6px 10px !important;
  margin: 0 4px 8px !important;
  border-radius: 8px !important;
  background: var(--surface-hover, rgba(0, 0, 0, 0.03)) !important;
  border: 1px solid var(--border) !important;
  cursor: pointer !important;
  user-select: none !important;
  transition: all 0.15s ease !important;
}
.fo-sidebar-toggle-bar:hover {
  background: var(--brand-accent-soft, rgba(0, 174, 236, 0.08)) !important;
  border-color: rgba(0, 174, 236, 0.3) !important;
}
.fo-sidebar-toggle-bar.is-collapsed {
  margin-bottom: 10px !important;
  background: linear-gradient(135deg, rgba(0, 174, 236, 0.08), rgba(0, 174, 236, 0.02)) !important;
  border-color: rgba(0, 174, 236, 0.25) !important;
}
.fo-sidebar-toggle-title {
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
  font-size: 11.5px !important;
  font-weight: 600 !important;
  color: var(--heading) !important;
  white-space: nowrap !important;
}
.fo-sidebar-toggle-icon {
  font-size: 13px !important;
  line-height: 1 !important;
}
.fo-sidebar-toggle-pill {
  display: inline-block !important;
  padding: 1px 6px !important;
  border-radius: 999px !important;
  background: rgba(0, 174, 236, 0.15) !important;
  color: #00aeec !important;
  font-size: 9px !important;
  font-weight: 700 !important;
  line-height: 1.2 !important;
}
.fo-sidebar-toggle-action {
  display: inline-flex !important;
  align-items: center !important;
  gap: 3px !important;
  padding: 2px 6px !important;
  border: 0 !important;
  border-radius: 5px !important;
  background: transparent !important;
  color: var(--dim) !important;
  font-size: 10.5px !important;
  cursor: pointer !important;
  pointer-events: none !important;
  white-space: nowrap !important;
  transition: color 0.15s ease !important;
}
.fo-sidebar-toggle-bar:hover .fo-sidebar-toggle-action {
  color: #00aeec !important;
}
.fo-sidebar-toggle-chevron {
  font-size: 11px !important;
  line-height: 1 !important;
}
.fo-sidebar-features-wrap {
  display: flex;
  flex-direction: column;
}
/* B站收藏夹侧边栏：订阅视频入口按钮 */
.fo-sidebar-sub-btn { border:1px solid rgba(0,174,236,.28);background:linear-gradient(135deg,rgba(0,174,236,.12),rgba(0,174,236,.04));color:var(--heading); }
.fo-sidebar-sub-btn:hover { background:linear-gradient(135deg,rgba(0,174,236,.22),rgba(0,174,236,.08));border-color:#00aeec;transform:translateY(-1px);box-shadow:0 4px 12px rgba(0,174,236,.15); }
.fo-sidebar-sub-badge { background:#00aeec; }
.fo-sidebar-sub-btn.on { background:#00aeec !important;color:#fff !important;box-shadow:0 4px 14px rgba(0,174,236,.35) !important;border-color:#00aeec !important; }
.fo-sidebar-sub-btn.on .fo-sidebar-sub-text strong,.fo-sidebar-sub-btn.on .fo-sidebar-sub-text small,.fo-sidebar-sub-btn.on .fo-sidebar-sub-badge { color:#fff !important; }
.fo-sidebar-cache-wrap .fo-sidebar-sub-btn { border-color:rgba(16,185,129,.3);background:linear-gradient(135deg,rgba(16,185,129,.12),rgba(16,185,129,.04)); }
.fo-sidebar-cache-wrap .fo-sidebar-sub-btn:hover { border-color:#10b981;background:linear-gradient(135deg,rgba(16,185,129,.2),rgba(16,185,129,.07));box-shadow:0 4px 12px rgba(16,185,129,.14); }
.fo-sidebar-cache-wrap .fo-sidebar-sub-badge { background:#10b981; }
.fo-sidebar-cache-wrap .fo-sidebar-sub-btn.on { border-color:#10b981!important;background:#10b981!important;box-shadow:0 4px 14px rgba(16,185,129,.3)!important; }
.fo-sidebar-following-wrap .fo-sidebar-sub-btn { border-color:rgba(2,132,199,.32);background:linear-gradient(135deg,rgba(2,132,199,.13),rgba(2,132,199,.04)); }
.fo-sidebar-following-wrap .fo-sidebar-sub-btn:hover { border-color:var(--brand-accent,#0284c7);background:linear-gradient(135deg,rgba(2,132,199,.22),rgba(2,132,199,.07));box-shadow:0 4px 12px rgba(2,132,199,.16); }
.fo-sidebar-following-wrap .fo-sidebar-sub-badge { background:var(--brand-accent,#0284c7); }
.fo-sidebar-following-wrap .fo-sidebar-sub-btn.on { border-color:var(--brand-accent,#0284c7)!important;background:var(--brand-accent,#0284c7)!important;box-shadow:0 4px 14px rgba(2,132,199,.3)!important; }
.fo-sidebar-recommend-wrap .fo-sidebar-sub-btn { border-color:rgba(139,92,246,.32);background:linear-gradient(135deg,rgba(139,92,246,.13),rgba(139,92,246,.04)); }
.fo-sidebar-recommend-wrap .fo-sidebar-sub-btn:hover { border-color:#8b5cf6;background:linear-gradient(135deg,rgba(139,92,246,.22),rgba(139,92,246,.07));box-shadow:0 4px 12px rgba(139,92,246,.16); }
.fo-sidebar-recommend-wrap .fo-sidebar-sub-badge { background:#8b5cf6;font-size:7.5px; }
.fo-sidebar-recommend-wrap .fo-sidebar-sub-btn.on { border-color:#8b5cf6!important;background:#8b5cf6!important;box-shadow:0 4px 14px rgba(139,92,246,.3)!important; }
.fo-sidebar-toggle-bar{width:calc(100% - 8px);font:inherit;box-sizing:border-box}
.fo-sidebar-toggle-bar:focus-visible,.fo-sidebar-sub-btn:focus-visible{outline:2px solid var(--window-focus-color,#0284c7);outline-offset:2px}
.use-equal-icons .fo-sidebar-sub-icon{display:grid;place-items:center;flex:0 0 1.25em;inline-size:1.25em;block-size:1.25em;text-align:center}
</style>
