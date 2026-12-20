<script setup lang="ts">
const props = defineProps<{ scope: string; label: string; items: Array<{ kind: string; label: string; count: number; unread?: boolean }>; active: string }>();
const emit = defineEmits<{ select: [kind: string] }>();
function onKeydown(event: KeyboardEvent) {
  if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
  const nodes = Array.from((event.currentTarget as HTMLElement).querySelectorAll<HTMLButtonElement>('[role="tab"]'));
  const i = nodes.indexOf(event.target as HTMLButtonElement);
  if (i < 0) return;
  let next = -1;
  if (event.key === "ArrowDown") next = (i + 1) % nodes.length;
  else if (event.key === "ArrowUp") next = (i + nodes.length - 1) % nodes.length;
  else if (event.key === "Home") next = 0;
  else if (event.key === "End") next = nodes.length - 1;
  if (next < 0) return;
  event.preventDefault();
  nodes[next]?.focus();
}
</script>
<template>
  <nav class="sdk-message-nav" role="tablist" :aria-label="label" aria-orientation="vertical" @keydown="onKeydown">
    <button v-for="(tab, index) in items" :id="scope + '-tab-' + tab.kind" :key="tab.kind" type="button" role="tab"
      :aria-selected="tab.kind === active" :tabindex="tab.kind === active || (!active && index === 0) ? 0 : -1"
      @click="emit('select', tab.kind)">
      <span class="tab-dot" aria-hidden="true"></span><span class="tab-label">{{ tab.label }}</span>
      <span v-if="tab.count" class="tab-count" :class="{ 'is-unread': tab.unread }" :title="tab.count + ' 条'">{{ tab.count > 99 ? '99+' : tab.count }}</span>
    </button>
  </nav>
</template>
<style scoped>
.sdk-message-nav { display:grid; gap:4px; min-width:0; }
button { width:100%; display:grid; grid-template-columns:6px minmax(0,1fr) auto; align-items:center; gap:8px; min-height:34px; text-align:left; border:1px solid transparent; border-radius:7px; background:transparent; color:var(--text); font:inherit; font-size:12px; cursor:pointer; padding:6px 8px; }
button:hover { background:var(--surface-hover); }
button[aria-selected="true"] { background:var(--brand-accent-soft,#00aeec20); border-color:var(--border); color:var(--heading); font-weight:600; }
button:focus-visible { outline:2px solid var(--window-focus-color,#0284c7); outline-offset:1px; }
.tab-dot { width:6px; height:6px; background:var(--dim); border-radius:50%; }
button[aria-selected="true"] .tab-dot { background:var(--window-focus-color,#0284c7); }
.tab-label { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.tab-count { background:var(--surface-hover); border-radius:999px; color:var(--muted); font-size:10px; padding:1px 5px; }
.tab-count.is-unread { background:var(--tp-surface-danger); color:#fff; }
</style>
