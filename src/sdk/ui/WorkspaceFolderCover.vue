<script setup lang="ts">
defineProps<{ src?: string | null }>();
</script>
<template>
  <div class="sdk-workspace-folder-cover" aria-hidden="true">
    <img v-if="src" :src="src" alt="" referrerpolicy="no-referrer" />
    <span v-else class="sdk-workspace-folder-art" />
  </div>
</template>
<style scoped>
.sdk-workspace-folder-cover {
  display: grid; place-items: center; flex: none; box-sizing: border-box;
  width: var(--sdk-folder-cover-w, 72px); height: var(--sdk-folder-cover-h, 55px);
  border: 1px solid var(--border); border-radius: 10px; overflow: hidden;
  background: var(--surface); box-shadow: 0 3px 10px rgb(0 0 0 / 5%);
}
.sdk-workspace-folder-art {
  display: block; width: 36px; height: 28px;
  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 16' fill='none'%3E%3Cpath d='M1.5 3A1.5 1.5 0 0 1 3 1.5h4.2c.4 0 .78.16 1.06.44l1.3 1.3c.28.28.66.44 1.06.44H17A1.5 1.5 0 0 1 18.5 5v8.5a1.5 1.5 0 0 1-1.5 1.5H3A1.5 1.5 0 0 1 1.5 13.5V3z' fill='%23d97706'/%3E%3Cpath d='M3.5 3.8h13a1 1 0 0 1 1 1v2H2.5V4.3a.5.5 0 0 1 .5-.5h.5z' fill='%23fef3c7' opacity='0.8'/%3E%3Cdefs%3E%3ClinearGradient id='fg' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0%25' stop-color='%23fcd34d'/%3E%3Cstop offset='100%25' stop-color='%23f59e0b'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect x='1.5' y='5.5' width='17' height='9' rx='1.5' fill='url(%23fg)'/%3E%3Cline x1='2.5' y1='6.3' x2='17.5' y2='6.3' stroke='%23fef9c3' stroke-width='0.7' stroke-linecap='round'/%3E%3C/svg%3E") center / contain no-repeat;
}
.sdk-workspace-folder-cover img { width: 100%; height: 100%; object-fit: cover; }
</style>
