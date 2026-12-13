<script setup lang="ts">
import { computed } from "vue";
import { AppIcon, AppModalShell, EmptyState, SearchInput } from "../sdk/ui";
import { biliOrganizerDialogController, biliOrganizerDialogState } from "./organizer-dialog-store";

const create = computed(() => biliOrganizerDialogState.create);
const channelPicker = computed(() => biliOrganizerDialogState.channelPicker);
const realFolder = computed(() => create.value.kind === "bili");
const visibleChannels = computed(() => {
  const state = channelPicker.value;
  const query = state.query.trim().toLowerCase();
  const group = state.groups.find((item) => item.id === state.activeGroupId);
  const mids = group ? new Set(group.mids) : null;
  return state.items.filter((item) => (!mids || mids.has(item.mid)) && (!query || item.name.toLowerCase().includes(query) || item.mid.includes(query)));
});
function submit(): void {
  const name = create.value.name.trim();
  if (!name) {
    biliOrganizerDialogController.updateCreate({ status: "请输入名称", error: true });
    return;
  }
  biliOrganizerDialogController.submitCreate({ name, privacy: create.value.privacy });
}
</script>

<template>
  <AppModalShell
    :open="create.open"
    window-id="bili-create-folder"
    :default-width="440"
    :default-height="create.kind === 'bili' ? 356 : 248"
    :min-width="360"
    :min-height="220"
    no-body-padding
    :close-disabled="create.submitting"
    :close-on-outside="true"
    :z-index="2147483600"
    shell-class="fo-create-modal-shell"
    close-label="关闭"
    @close="biliOrganizerDialogController.closeCreate()"
  >
    <template #header-left>
      <div class="fo-create-head-info">
        <AppIcon name="folder" :size="18" />
        <div>
          <b>{{ realFolder ? '新建 B站收藏夹' : '新建插件分组' }}</b>
          <small>{{ realFolder ? '会同步创建到你的 B站账号' : '只整理左侧收藏夹，不修改 B站数据' }}</small>
        </div>
      </div>
    </template>
    <form class="fo-create-form" @submit.prevent="submit">
      <label><span>{{ realFolder ? '收藏夹名称' : '分组名称' }}</span><input v-model="create.name" maxlength="48" autocomplete="off" placeholder="输入名称" required :disabled="create.submitting" autofocus /></label>
      <fieldset v-if="realFolder"><legend>可见范围</legend><label><input v-model.number="create.privacy" type="radio" :value="0" :disabled="create.submitting" /><span><b>公开</b><small>其他人可以看到</small></span></label><label><input v-model.number="create.privacy" type="radio" :value="1" :disabled="create.submitting" /><span><b>私密</b><small>仅自己可见</small></span></label></fieldset>
      <p class="fo-create-status" :class="{ error: create.error }" role="status">{{ create.status }}</p>
      <footer><button type="button" :disabled="create.submitting" @click="biliOrganizerDialogController.closeCreate()">取消</button><button class="primary" type="submit" :disabled="create.submitting">{{ create.submitting ? '创建中…' : (realFolder ? '创建收藏夹' : '创建分组') }}</button></footer>
    </form>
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
