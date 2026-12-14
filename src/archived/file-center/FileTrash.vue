<script setup lang="ts">
import { onBeforeUnmount, ref, shallowRef, watch } from 'vue';
import { AppButton } from '../../sdk/ui';
import { watchLocalStorageKeys } from '../../core/storage-repo';
import { pluginMarketController as market } from '../../modules/market-store';
import { createUnifiedTrashRepository, UNIFIED_TRASH_KEY, type TrashRecord } from '../../services/trash-and-history';
import { createOfficeRepository } from '../../office/repository';
import { validateOfficeDocuments } from '../../office/schema';
import { fileCenterState as state } from './module';
const emit = defineEmits<{ changed: [] }>();
const trash = createUnifiedTrashRepository(), office = createOfficeRepository();
type Row = { title: string; trashId: string; originId: string; expiresAt: number };
const items = shallowRef<Row[]>([]), confirm = ref(''), message = ref('');
const allowed = () => state.visible && market.isInstalled('file-center') && market.isInstalled('office');
let version = 0;
async function refresh() {
  const current = ++version;
  items.value = []; confirm.value = '';
  if (!allowed()) return;
  try {
    const rows = await trash.list();
    if (current === version && allowed()) items.value = rows.filter(r => r.origin.module === 'office').map(r => ({ title: r.title, trashId: r.trashId, originId: r.origin.id, expiresAt: r.expiresAt }));
  } catch (err) { message.value = String(err); }
}
async function apply(row: Row, purge: boolean) {
  if (state.writing || !allowed()) return;
  if (purge && confirm.value !== row.trashId) { confirm.value = row.trashId; return; }
  state.writing = true; message.value = '';
  try {
    if (purge) { await trash.purge(row.trashId); message.value = '已从回收站清除'; }
    else {
      const result = await trash.restoreTransactional(row.trashId, {
        activeExists: async ref => (await office.load()).some(item => item.id === ref.id),
        onConflict: 'restore-as-copy', makeCopyId: () => `office_${crypto.randomUUID()}`,
        async commitTarget({ origin, originalOrigin, snapshot }) {
          const [doc] = validateOfficeDocuments([snapshot]);
          if (!allowed() || originalOrigin.module !== 'office' || doc.id !== originalOrigin.id) throw new Error('来源不可用或快照身份不符');
          await office.create(doc.name, doc.data, origin.id);
        }
      });
      message.value = result.origin.id === row.originId
        ? `已按原 ID 恢复（保留引用关系）：${result.origin.id}`
        : `原 ID 已有文档，已恢复为副本：${result.origin.id}`;
    }
    emit('changed');
  } catch (err) { message.value = String(err); }
  finally { state.writing = false; await refresh(); }
}
watch(allowed, refresh, { immediate: true });
const stop = watchLocalStorageKeys([UNIFIED_TRASH_KEY], refresh);
onBeforeUnmount(() => { version++; stop(); });
</script>
<template>
  <section class="trash">
    <p>目前仅表格支持回收。恢复时遇到同 ID 会新建副本，不覆盖已有资料。清除操作将参与同步。</p>
    <p role="status">{{ message }}</p>
    <p v-if="!allowed()">请先启用表格编辑器。</p><p v-else-if="!items.length">回收站为空</p>
    <div v-for="item in items" :key="item.trashId">
      <span>{{ item.title }} · {{ new Date(item.expiresAt).toLocaleDateString() }} 到期</span>
      <AppButton size="xs" :disabled="state.writing" @click="apply(item,false)">恢复</AppButton>
      <AppButton v-if="confirm===item.trashId" size="xs" @click="confirm=''">取消</AppButton>
      <AppButton size="xs" variant="danger" :disabled="state.writing" @click="apply(item,true)">{{ confirm===item.trashId ? '确认永久清除' : '清除' }}</AppButton>
    </div>
  </section>
</template>
<style scoped>.trash{overflow:auto}.trash div{display:flex;align-items:center;gap:8px;padding:12px 0;border-bottom:1px solid var(--border)}span{flex:1;overflow-wrap:anywhere}p{color:var(--muted)}</style>
