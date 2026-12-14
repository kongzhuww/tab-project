<script setup lang="ts">
import { computed, ref, onMounted } from 'vue';
import { listDockModuleMetadata } from '../../sdk/modules';
import { pluginMarketController } from '../../modules/market-store';
import { dockLifecycleController } from '../../dock/dock-lifecycle.store';

const emit = defineEmits<{ files: []; trash: []; ran: [] }>();
const input = ref<HTMLInputElement>(), query = ref(''), index = ref(0);
const commands = computed(() => [
  { id: 'files', title: '搜索全部资料', run: () => emit('files') },
  { id: 'trash', title: '管理回收站', run: () => emit('trash') },
  ...listDockModuleMetadata()
    .filter(m => m.id !== 'file-center' && m.showInDock && pluginMarketController.isInstalled(m.id))
    .map(m => ({
      id: m.id,
      title: `打开 · ${m.title}`,
      run: () => {
        if (!pluginMarketController.isInstalled(m.id)) return;
        dockLifecycleController.openApp(m.id);
        emit('ran');
      }
    }))
].filter(item => `${item.title} ${item.id}`.toLowerCase().includes(query.value.trim().toLowerCase())));

onMounted(() => input.value?.focus());
function move(step: number) {
  const count = commands.value.length;
  if (count) index.value = (index.value + step + count) % count;
  input.value?.parentElement?.querySelectorAll('button')[index.value]?.scrollIntoView({ block: 'nearest' });
}
</script>
<template>
  <div class="commands">
    <input
      ref="input"
      v-model="query"
      placeholder="输入命令或组件名，回车执行"
      aria-label="搜索命令"
      @input="index = 0"
      @keydown.down.prevent="move(1)"
      @keydown.up.prevent="move(-1)"
      @keydown.enter.prevent="!$event.isComposing && commands[index]?.run()"
      @keydown.esc="emit('files')"
    />
    <button v-for="(cmd, i) in commands" :key="cmd.id" :class="{ active: index === i }" @click="cmd.run">{{ cmd.title }}</button>
    <p v-if="!commands.length">未找到可用命令</p>
  </div>
</template>
<style scoped>
.commands{overflow:auto}
input,button{width:100%;box-sizing:border-box;border:1px solid transparent;border-radius:8px;padding:12px;text-align:left;font:inherit;color:var(--text);background:transparent}
input{background:var(--surface);border-color:var(--border);margin-bottom:10px}
button{cursor:pointer}
button:hover,.active{background:color-mix(in srgb,#0284c7 14%,var(--surface))}
</style>
