<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import { AppModalShell, EmptyState, SearchInput } from "../sdk/ui";
import { onImeEnter } from "../core/ime-keyboard";
import { biliOrganizerDialogController, biliOrganizerDialogState } from "./organizer-dialog-store";

const create = computed(() => biliOrganizerDialogState.create);
const channelPicker = computed(() => biliOrganizerDialogState.channelPicker);
const realFolder = computed(() => create.value.kind === "bili");
const createInputRef = ref<HTMLInputElement | null>(null);
const createWindowId = computed(() => realFolder.value ? "bili-create-remote-folder" : "bili-create-local-group");
const createTitle = computed(() => realFolder.value ? "新建 B 站收藏夹" : "新建插件分组");
const createMessage = computed(() => realFolder.value ? "会同步创建到你的 B 站账号" : "只整理左侧收藏夹，不修改 B 站数据");
const createPlaceholder = computed(() => realFolder.value ? "输入收藏夹名称" : "输入分组名称");
const createConfirmText = computed(() => create.value.submitting ? "创建中…" : realFolder.value ? "创建收藏夹" : "创建分组");
const createDefaultHeight = computed(() => realFolder.value ? 276 : 210);

watch(
  () => create.value.open,
  (open) => {
    if (!open) return;
    void nextTick(() => {
      createInputRef.value?.focus();
      createInputRef.value?.select();
    });
  }
);

const visibleChannels = computed(() => {
  const state = channelPicker.value;
  const query = state.query.trim().toLowerCase();
  const group = state.groups.find((item) => item.id === state.activeGroupId);
  const mids = group ? new Set(group.mids) : null;
  return state.items.filter((item) => (!mids || mids.has(item.mid)) && (!query || item.name.toLowerCase().includes(query) || item.mid.includes(query)));
});
function submit(): void {
  if (create.value.submitting) return;
  const name = create.value.name.trim();
  if (!name) {
    biliOrganizerDialogController.updateCreate({ status: "请输入名称", error: true });
    return;
  }
  biliOrganizerDialogController.submitCreate({ name, privacy: create.value.privacy });
}
function cancelCreate(): void {
  if (create.value.submitting) return;
  biliOrganizerDialogController.closeCreate();
}
</script>

<template>
  <AppModalShell
    :open="create.open"
    :window-id="createWindowId"
    :title="createTitle"
    :aria-label="createTitle"
    :default-width="400"
    :default-height="createDefaultHeight"
    :min-width="320"
    :min-height="190"
    draggable
    :close-disabled="create.submitting"
    :close-on-outside="false"
    :z-index="2147483601"
    shell-class="bili-create-modal-shell"
    close-label="关闭"
    @close="cancelCreate"
  >
    <p class="bili-create-msg">{{ createMessage }}</p>
    <input
      ref="createInputRef"
      v-model="create.name"
      type="text"
      class="bili-create-input"
      :placeholder="createPlaceholder"
      :aria-label="createPlaceholder"
      :aria-invalid="create.error || undefined"
      :maxlength="48"
      :disabled="create.submitting"
      @keydown="onImeEnter($event, submit)"
    />
    <fieldset v-if="realFolder" class="bili-create-privacy">
      <legend>可见范围</legend>
      <label><input v-model.number="create.privacy" type="radio" :value="0" :disabled="create.submitting" /><span><b>公开</b><small>其他人可以看到</small></span></label>
      <label><input v-model.number="create.privacy" type="radio" :value="1" :disabled="create.submitting" /><span><b>私密</b><small>仅自己可见</small></span></label>
    </fieldset>
    <p v-if="create.status" role="status" class="bili-create-status" :class="{ 'is-error': create.error }">{{ create.status }}</p>
    <template #footer>
      <button type="button" class="bili-create-btn cancel" :disabled="create.submitting" @click="cancelCreate">取消</button>
      <button type="button" class="bili-create-btn confirm" :disabled="create.submitting" @click="submit">{{ createConfirmText }}</button>
    </template>
  </AppModalShell>

  <AppModalShell
    :open="channelPicker.open"
    window-id="bili-sub-channel-picker"
    :default-width="760"
    :default-height="620"
    :min-width="480"
    :min-height="380"
    resizable
    no-body-padding
    :close-disabled="!!channelPicker.submittingMid"
    :close-on-outside="false"
    :z-index="2147483600"
    shell-class="bili-sub-add-modal-shell"
    title="从我的关注中添加 UP 主"
    subtitle="沿用“正在关注”的本地分组，只能添加已关注的 UP 主"
    close-label="关闭"
    @close="biliOrganizerDialogController.closeChannelPicker()"
  >
    <div class="bili-sub-add-shell">
      <div class="bili-sub-add-toolbar">
        <div class="bili-sub-add-groups"><button type="button" class="bili-sub-add-group" :class="{ on: channelPicker.activeGroupId === '__all__' }" @click="biliOrganizerDialogController.updateChannelPicker({ activeGroupId: '__all__' })">全部关注</button><button v-for="group in channelPicker.groups" :key="group.id" type="button" class="bili-sub-add-group" :class="{ on: channelPicker.activeGroupId === group.id }" @click="biliOrganizerDialogController.updateChannelPicker({ activeGroupId: group.id })">{{ group.name }}</button></div>
        <SearchInput
          v-model="channelPicker.query"
          size="sm"
          placeholder="搜索关注的 UP 主"
          aria-label="搜索关注的 UP 主"
        />
      </div>
      <div class="bili-sub-add-list">
        <EmptyState v-if="channelPicker.loading" class="fo-bili-empty" compact variant="loading" description="正在读取关注分组…" />
        <EmptyState v-else-if="channelPicker.error" class="fo-bili-empty" compact variant="error" :description="channelPicker.error" />
        <EmptyState v-else-if="!visibleChannels.length" class="fo-bili-empty" compact icon-name="search" description="该分组中没有匹配的已关注 UP 主。" />
        <template v-else><button v-for="item in visibleChannels" :key="item.mid" type="button" class="bili-sub-add-up" :disabled="item.added || !!channelPicker.submittingMid" @click="biliOrganizerDialogController.selectChannel(item.mid)">
          <img v-if="item.face" :src="item.face" alt="" referrerpolicy="no-referrer" /><span v-else class="bili-sub-add-avatar">UP</span><span><b>{{ item.name }}</b><small>UID {{ item.mid }}</small></span><i>{{ item.added ? '已添加' : (channelPicker.submittingMid === item.mid ? '添加中…' : '＋ 添加') }}</i>
        </button></template>
      </div>
    </div>
  </AppModalShell>
</template>

<style scoped>
.bili-create-msg {
  margin: 0 0 10px;
  font-size: var(--tp-text-body);
  line-height: var(--tp-leading-body);
  color: var(--muted);
}

.bili-create-input {
  width: 100%;
  box-sizing: border-box;
  padding: var(--tp-surface-input-pad);
  border-radius: var(--tp-control-radius-sm);
  border: 1px solid var(--tp-surface-overlay-border);
  background: var(--surface);
  color: var(--text);
  font-size: 13.5px;
  outline: none;
  transition: border-color var(--tp-transition-fast), box-shadow var(--tp-transition-fast);
}

.bili-create-input:focus {
  border-color: var(--tp-control-accent);
  box-shadow: 0 0 0 2px var(--tp-control-focus-ring);
}

.bili-create-privacy {
  margin: 12px 0 0;
  padding: 0;
  border: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.bili-create-privacy legend {
  margin-bottom: 4px;
  font-size: 12px;
  color: var(--muted);
}

.bili-create-privacy label {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: var(--tp-control-radius-sm);
  border: 1px solid var(--tp-surface-overlay-border);
  cursor: pointer;
}

.bili-create-privacy label span {
  display: flex;
  flex-direction: column;
  gap: 1px;
  font-size: 12px;
}

.bili-create-privacy label small {
  color: var(--muted);
  font-size: 11px;
}

.bili-create-status {
  margin: 8px 0 0;
  color: var(--muted);
  font-size: 12px;
}

.bili-create-status.is-error {
  color: var(--tp-control-danger);
}

.bili-create-btn {
  padding: 7px 16px;
  border-radius: var(--tp-control-radius-sm);
  font-size: var(--tp-control-md);
  font-weight: 600;
  cursor: pointer;
  border: 1px solid transparent;
  transition: all var(--tp-transition-fast);
}

.bili-create-btn.cancel {
  background: transparent;
  border-color: var(--tp-surface-overlay-border);
  color: var(--muted);
}

.bili-create-btn.cancel:hover:not(:disabled) {
  background: var(--surface-hover);
  color: var(--text);
}

.bili-create-btn.confirm {
  background: var(--tp-control-accent);
  color: var(--tp-control-accent-text);
  box-shadow: var(--tp-control-shadow-accent);
}

.bili-create-btn.confirm:hover:not(:disabled) {
  background: var(--tp-control-accent-hover);
  box-shadow: var(--tp-control-shadow-accent-hover);
}

.bili-create-btn:disabled {
  opacity: var(--tp-control-disabled-opacity);
  cursor: default;
}
</style>
