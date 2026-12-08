<script setup lang="ts">
import { onMounted, watch } from "vue";
import BoardContextMenuShell from "./BoardContextMenuShell.vue";
import { InlineEditStatus, InlineTitleInput, useInlineTitleEdit } from "../sdk/interactions";
import { notifications } from "../sdk/notifications";

const props = withDefaults(
  defineProps<{
    anchor: { x: number; y: number };
    title: string;
    placeholder?: string;
    maxlength?: number;
    save: (name: string) => Promise<void>;
  }>(),
  {
    placeholder: "输入分区名称",
    maxlength: 100,
  }
);

const emit = defineEmits<{ close: [] }>();

const creation = useInlineTitleEdit<boolean>({
  save: async (_flag, draft) => {
    await props.save(draft);
    return draft.trim();
  },
  apply: () => emit("close"),
  detachedError: (message) => notifications.show({ appName: "分区管理", title: "创建未完成", message }),
});

watch(
  () => creation.editing.value,
  (isEditing) => {
    if (!isEditing && !creation.busy.value) {
      emit("close");
    }
  }
);

onMounted(() => {
  creation.start(true, "");
});
</script>

<template>
  <BoardContextMenuShell
    :anchor="anchor"
    :fallback-title="title"
    :locked="creation.busy.value"
    :editing="false"
    @close="emit('close')"
  >
    <div class="link-menu-header">
      <InlineTitleInput
        v-model="creation.draft.value"
        :busy="creation.busy.value"
        :revision="creation.revision.value"
        :aria-invalid="creation.failed.value || undefined"
        class="link-menu-title-input"
        :maxlength="maxlength"
        :placeholder="placeholder"
        @commit="creation.commit"
        @cancel="creation.cancel"
      />
      <InlineEditStatus :message="creation.message.value" :failed="creation.failed.value" />
    </div>
  </BoardContextMenuShell>
</template>
