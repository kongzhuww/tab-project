<script setup lang="ts">
import { ref, watch } from 'vue';
import { queueTextError, type useNativeQueue } from './use-native-queue';
import { shouldSendComposer } from './composer-keyboard';
const props = defineProps<{ queue: ReturnType<typeof useNativeQueue>; busy: boolean; connected: boolean }>();
const { current, editing } = props.queue;
const text = ref('');
const confirming = ref(false);
const { shared, running } = props.queue;
watch(() => shared.value?.revision, () => { confirming.value = false; });
function confirmBatch() {
  confirming.value = false;
  void props.queue.resume(true);
}
function keydown(event: KeyboardEvent) {
  if (shouldSendComposer(event)) { event.preventDefault(); props.queue.save(text.value); }
}
</script>

<template>
  <section v-if="current?.items.length" class="queue-bar" aria-label="本机会话消息队列">
    <header>
      <strong>待发送 · {{ current.items.length }}</strong>
      <span role="status">{{ current.paused || (current.batch ? '本批后台连续执行' : '当前任务成功后按顺序发送') }}</span>
      <button v-if="!current.paused" type="button" @click="queue.pause()">暂停</button>
      <button v-else type="button" :disabled="busy || !connected || !!editing" title="使用当前会话与执行设置继续，已执行的操作可能重复" @click="queue.resume()">{{ current.items[0].failed ? '重试并继续' : '继续发送' }}</button>
    </header>
    <div v-if="shared" class="batch-controls">
      <template v-if="confirming">
        <span>按当前会话执行这 {{ current.items.length }} 条消息，关掉标签页后仍会发送。失败或停止后暂停。</span>
        <button type="button" class="confirm-batch" @click="confirmBatch">确认连续执行</button>
        <button type="button" @click="confirming=false">取消</button>
      </template>
      <template v-else>
        <span>{{ current.batch ? '仅限本批；暂停后可修改。' : '离开会话后暂停，退出浏览器清空待发消息。' }}</span>
        <button v-if="!current.batch" class="enable-batch" type="button" :disabled="!!editing || (!running && (busy || !connected))" @click="confirming=true">本批后台连续执行</button>
      </template>
    </div>
    <div class="queue-list">
      <div v-for="(item, i) in current.items" :key="item.id" class="queue-row">
        <span>{{ item.failed ? '待重试' : i + 1 }}</span>
        <template v-if="editing === item.id">
          <textarea v-model="text" rows="2" aria-label="编辑待发送消息" @keydown="keydown" @keydown.esc.stop="queue.edit(0)" />
          <button type="button" :disabled="!!queueTextError(text)" :title="queueTextError(text)" @click="queue.save(text)">保存</button>
          <button type="button" @click="queue.edit(0)">取消</button>
        </template>
        <template v-else>
          <span class="queue-text" :title="item.text">{{ item.text }}</span>
          <button type="button" :disabled="!!editing || current.batch" @click="text = item.text; queue.edit(item.id)">编辑</button>
          <button type="button" :disabled="current.batch" @click="queue.remove(item.id)">移除</button>
        </template>
      </div>
    </div>
  </section>
</template>

<style scoped>
.queue-bar { margin:6px 0; padding:6px 10px; border:1px solid var(--border); border-radius:12px; background:var(--panel); color:var(--muted); font-size:12px; }
header,.queue-row { display:flex; align-items:center; gap:8px; }
header { justify-content:space-between; flex-wrap:wrap; }
.batch-controls { display:flex; flex-wrap:wrap; align-items:center; gap:6px; margin-block:5px; }
.batch-controls span { flex:1; min-width:140px; }
.queue-list { max-height:132px; overflow:auto; overscroll-behavior:contain; }
.queue-text,textarea { flex:1; min-width:0; color:var(--text); }
.queue-text { overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }
textarea { font:inherit; resize:vertical; border:1px solid var(--border); border-radius:6px; background:var(--panel); padding:5px; }
button { flex:none; border:none; font:inherit; color:var(--brand-accent); border-radius:5px; padding:4px; background:transparent; cursor:pointer; }
button:hover { background:var(--surface); }
button:disabled { opacity:.55; cursor:default; }
</style>
