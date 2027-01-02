<script setup lang="ts">
import { dragReference } from '../layout/hanging-rail';
import { computed, onBeforeUnmount, ref } from 'vue';
import { AppButton, SegmentedTabs } from '../sdk/ui';
import { findHandoffVideos, videoChoice, videoSources, type VideoChoice, type HandoffVideo, type VideoSource } from './handoff-video';

const props = defineProps<{ modelValue?:HandoffVideo }>();
const emit = defineEmits<{ 'update:modelValue':[value:HandoffVideo | undefined] }>();
const expanded = ref(false), loading = ref(false), note = ref(''), input = ref('');
const choices = ref<VideoChoice[]>([]);
const manual = computed(()=>videoChoice(input.value));
const modes = [
  { value:'auto', label:'模型按需' },
  { value:'manual', label:'手动指定' },
  { value:'link', label:'仅链接' },
];
const reading = computed(()=>props.modelValue?.reading ?? 'auto');
function setMode(value:string | number) {
  const video = props.modelValue;
  if (!video || (value!=='manual' && value!=='auto' && value!=='link')) return;
  emit('update:modelValue',{...video,reading:value,sources:video.sources ?? ['transcript']});
}
function toggle(id:VideoSource) {
  const video = props.modelValue;
  if (!video || reading.value!=='manual') return;
  const sources = video.sources || [];
  emit('update:modelValue',{...video,sources:sources.includes(id) ? sources.filter(key=>key!==id) : [...sources,id]});
}
let revision = 0;
function close() {
  ++revision;
  choices.value=[]; input.value=''; note.value=''; loading.value=false; expanded.value=false;
}
function pin(choice:VideoChoice) {
  const { bvid,part,title,url } = choice;
  emit('update:modelValue',{bvid,part,title,url,reading:reading.value,sources:props.modelValue?.sources});
  close();
}
async function refresh() {
  const id=++revision;
  loading.value=true; note.value=''; choices.value=[];
  try {
    const result=await findHandoffVideos();
    if (id===revision) { choices.value=result.choices; note.value=result.note; }
  } catch { if (id===revision) note.value='无法获取视频列表，请手动指定。'; }
  finally { if (id===revision) loading.value=false; }
}
onBeforeUnmount(()=>{ ++revision; });
</script>

<template>
  <section class="video-picker" aria-label="B站视频引用" @keydown.esc.stop="close">
    <header>
      <strong>{{ props.modelValue ? '本次交接已固定视频' : 'B站视频（可选）' }}</strong>
      <AppButton class="toggle-video" size="xs" variant="secondary" :aria-expanded="expanded" @click="expanded ? close() : expanded=true">{{ expanded ? '收起' : props.modelValue ? '更换' : '选择视频' }}</AppButton>
      <AppButton v-if="props.modelValue" size="xs" variant="ghost" @click="emit('update:modelValue',undefined)">移除</AppButton>
    </header>
    <div v-if="props.modelValue" class="pinned" draggable="true" title="拖到顶部挂架"
      @dragstart.stop="dragReference($event,{kind:'video',video:props.modelValue},'B 站视频')">{{ props.modelValue.title }} · P{{ props.modelValue.part }}<br>{{ props.modelValue.url }}</div>
    <div v-if="props.modelValue" class="video-reading">
      <SegmentedTabs :options="modes" :model-value="reading" aria-label="视频资料读取方式" size="sm" @update:model-value="setMode" />
      <p v-if="reading==='auto'">模型按任务选择简介、P{{ props.modelValue.part }} 字幕或评论。无需提前加载。</p>
      <template v-else-if="reading==='manual'">
        <div class="sources">
          <label v-for="item in videoSources" :key="item.id">
            <input type="checkbox" :checked="props.modelValue.sources?.includes(item.id)" @change="toggle(item.id)" />{{ item.label }}
          </label>
        </div>
        <p v-if="!props.modelValue.sources?.length">未选择资料，按仅链接处理。</p>
      </template>
      <p v-else>要求模型只引用链接和标题，不读取其他资料。</p>
      <small>这是交接要求，不更改工具权限。实际读取取决于接收方的只读工具与授权，结果可能发送给云端模型。</small>
    </div>
    <template v-if="expanded">
      <p>选择时只查看标题和链接，不读取字幕、评论或进度。固定后不随标签页切换。</p>
      <input v-model="input" type="text" autocomplete="off" spellcheck="false" aria-label="BV 号或 B站视频链接" placeholder="粘贴 BV 号或完整视频链接（支持 ?p=2）" />
      <div v-if="manual" class="choice">
        <span>{{ manual.url }} · P{{ manual.part }}</span>
        <AppButton size="xs" class="pin-manual" @click="pin(manual)">固定此视频</AppButton>
      </div>
      <p v-else-if="input.trim()">请输入有效 BV 号或 bilibili.com/video/ 链接，不解析短链。</p>
      <AppButton class="scan-videos" size="sm" :loading="loading" @click="refresh">查看 TabProject 和浏览器中打开的 B站视频</AppButton>
      <p v-if="note" role="status">{{ note }}</p>
      <div v-if="choices.length" class="choices">
        <div v-for="choice in choices" :key="choice.url" class="choice">
          <span>{{ choice.title }}<small>{{ choice.source }} · P{{ choice.part }} · {{ choice.url }}</small></span>
          <AppButton class="pin-video" size="xs" variant="secondary" @click="pin(choice)">固定此视频</AppButton>
        </div>
      </div>
    </template>
  </section>
</template>

<style scoped>
.video-picker { margin-top:12px; padding:10px; border:1px solid var(--border); border-radius:10px; }
header,.choice { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
strong,.choice span { flex:1; min-width:120px; }
p,small { color:var(--muted); line-height:1.6; }
small { display:block; font-size:12px; }
.sources { display:flex; flex-wrap:wrap; gap:6px 12px; margin:8px 0; }
.sources label { display:flex; align-items:center; gap:4px; cursor:pointer; }
.sources input { accent-color:var(--brand-accent); }
.video-reading p { margin:6px 0; }
.video-reading { margin-bottom:8px; }
.video-picker > input { box-sizing:border-box; width:100%; background:var(--panel); color:var(--text); font:inherit; padding:8px; margin-bottom:8px; border:1px solid var(--border); border-radius:8px; }
.choices { max-height:200px; overflow:auto; }
.pinned { cursor:grab; }
.choice,.pinned { padding:8px 0; overflow-wrap:anywhere; line-height:1.5; }
.choice + .choice { border-top:1px solid var(--border); }
.pinned { color:var(--muted); }
</style>
