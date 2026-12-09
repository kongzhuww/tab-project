<template>
  <TodoistTaskModalShell
    :open="Boolean(state.isOpen && target)"
    window-id="website-task-modal"
    :dialog-label="'网站创建任务 - ' + (target?.title || '')"
    :badge-icon="target?.source === 'bookmark' ? 'bookmark' : 'link'"
    :badge-label="target?.source === 'bookmark' ? '书签任务' : '网站任务'"
    badge-variant="web"
    subtitle="关联当前网页链接"
    outside-ignore-selector=".folder-menu, .bookmark-note-menu"
    :glass="modalGlass"
    :saving="isSubmitting"
    :error="error"
    :selected-project-id="selectedProjectId"
    :selected-section-id="selectedSectionId"
    :project-options="projectOptions"
    :section-options="sectionOptions"
    :loading-projects="loadingProjects"
    :loading-sections="loadingSections"
    v-model:content="content"
    v-model:description="description"
    v-model:due-date="dueDate"
    v-model:due-time="dueTime"
    content-placeholder="关于这个网站需要做什么？"
    description-placeholder="记录网页内容、目标或备注（可选）"
    local-note="任务提交至 Todoist，网站链接与标题将写入任务描述，便于在看板和详情中直接点击访问。"
    @update:selected-project-id="selectedProjectId = $event"
    @update:selected-section-id="selectedSectionId = $event"
    @project-change="onProjectChange"
    @section-change="onSectionChange"
    @time-validity="timeValid = $event"
    @close="controller.close"
    @submit="submit"
  >
    <template #preview>
      <div v-if="target" class="website-preview-card">
        <img
          v-if="target.icon"
          :src="target.icon"
          alt=""
          class="website-preview-icon"
          @error="handleIconError"
        />
        <span v-else class="website-preview-fallback">🌐</span>
        <div class="website-preview-info">
          <strong class="website-preview-title" :title="target.title">{{ target.title || target.url }}</strong>
          <small class="website-preview-url" :title="target.url">{{ target.url }}</small>
          <div v-if="target.note" class="website-preview-note">备注: {{ target.note }}</div>
        </div>
      </div>
    </template>
  </TodoistTaskModalShell>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { getGlassSurfaceProps } from "../toolkit";
import { webSiteTaskState as state, webSiteTaskController as controller } from "./web-task-store";
import { todoistService } from "../services/todoist.service";
import { notifications } from "../sdk/notifications";
import { withTodoistWrite, todoistModuleState } from "../todoist/module-state";
import { todoistTaskListController } from "../todoist/task-list-store";
import { attachWebSite } from "../todoist/web-site-links";
import TodoistTaskModalShell from "../todoist/TodoistTaskModalShell.vue";
import { useTodoistTaskDestination } from "../todoist/useTodoistTaskDestination";

const modalGlass = getGlassSurfaceProps({ role: "modal", active: true, radius: 12 });
const target = computed(() => state.target);

const content = ref("");
const description = ref("");
const dueDate = ref("");
const dueTime = ref("");
const timeValid = ref(true);
const isSubmitting = ref(false);
const error = ref("");

const {
  selectedProjectId,
  selectedSectionId,
  loadingProjects,
  loadingSections,
  projectOptions,
  sectionOptions,
  loadProjectsAndSections,
  onProjectChange,
  onSectionChange
} = useTodoistTaskDestination({
  projectStorageKey: "web_task_last_project_id",
  fallbackProjectStorageKey: "github_task_last_project_id",
  sectionStorageKey: "web_task_last_section_id",
  withIcons: true,
  onError: (msg) => { error.value = msg; }
});

function handleIconError(event: Event) {
  const targetEl = event.target as HTMLImageElement;
  if (targetEl) targetEl.style.display = "none";
}

watch(() => [state.isOpen, state.target], ([open, item]) => {
  if (open && item) {
    const t = item as any;
    content.value = t.title ? `浏览: ${t.title}` : `访问: ${t.url}`;
    const descParts: string[] = [];
    if (t.url) descParts.push(`网址: ${t.url}`);
    if (t.note) descParts.push(`备注: ${t.note}`);
    if (t.category) descParts.push(`分类: ${t.category}`);
    description.value = descParts.join("\n").trim();

    dueDate.value = "";
    dueTime.value = "";
    error.value = "";
    void loadProjectsAndSections();
  }
}, { immediate: true });

async function submit() {
  if (isSubmitting.value || !content.value.trim() || !selectedProjectId.value || !timeValid.value || !target.value) return;

  const currentTarget = { ...target.value };
  const projId = selectedProjectId.value;
  const secId = selectedSectionId.value || undefined;
  const taskContent = content.value.trim();
  const taskDescription = description.value.trim();

  isSubmitting.value = true;
  error.value = "";

  try {
    await withTodoistWrite(async () => {
      const token = await todoistService.initToken();
      if (!token) {
        throw new Error("Todoist 未登录，请先在设置中绑定或登录 Todoist。");
      }

      const payload = {
        content: taskContent,
        description: taskDescription,
        project_id: projId,
        section_id: secId,
        due_string: dueDate.value ? dueDate.value + (dueTime.value ? " " + dueTime.value : "") : undefined
      };

      const created = await todoistService.createTask(payload);
      if (!created || typeof created.id !== "string") {
        throw new Error("创建任务返回数据异常");
      }

      try {
        attachWebSite(created.id, {
          title: currentTarget.title || currentTarget.url,
          url: currentTarget.url,
          icon: currentTarget.icon,
          note: currentTarget.note,
          source: currentTarget.source
        });
      } catch {}

      todoistService.invalidateWorkspaceSnapshots();
      notifications.show({
        appName: "Todoist",
        appType: "todoist",
        title: "任务已创建",
        message: taskContent,
        level: "success",
        history: true,
        target: { type: "todoist-task", taskId: created.id },
        actionLabel: "打开任务",
        duration: 7000
      });

      if (todoistModuleState.active) {
        void todoistTaskListController.loadWorkspace(undefined, undefined, true);
      }

      controller.close();
    });
  } catch (err: any) {
    error.value = err?.message || "创建任务失败，请重试";
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<style scoped>
.website-preview-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--surface);
}

.website-preview-icon {
  width: 28px;
  height: 28px;
  border-radius: 7px;
  object-fit: contain;
  flex-shrink: 0;
}

.website-preview-fallback {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 7px;
  background: var(--panel);
  font-size: 16px;
  flex-shrink: 0;
}

.website-preview-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.website-preview-title {
  font-size: 13px;
  color: var(--heading);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.website-preview-url,
.website-preview-note {
  font-size: 11px;
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
