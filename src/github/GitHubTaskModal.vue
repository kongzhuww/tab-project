<template>
  <TodoistTaskModalShell
    :open="Boolean(state.isOpen && repository)"
    window-id="github-task-modal"
    dialog-label="仓库关联任务与创建栏"
    badge-icon="github"
    badge-label="仓库任务"
    badge-variant="github"
    subtitle="关联当前 GitHub 仓库"
    outside-ignore-selector=".fo-cover-context-menu"
    :glass="modalGlass"
    :saving="githubTaskCreation.saving"
    :error="error"
    :selected-project-id="selectedProjectId"
    :selected-section-id="selectedSectionId"
    :project-options="projectOptions"
    :section-options="sectionOptions"
    :loading-projects="loadingProjects"
    :loading-sections="loadingSections"
    :hide-form="Boolean(attempt)"
    :form-disabled="unreadable"
    v-model:content="content"
    v-model:description="description"
    v-model:due-date="dueDate"
    v-model:due-time="dueTime"
    content-placeholder="要在这个仓库上做什么？"
    description-placeholder="记录目标、步骤或想法（可选）"
    local-note="任务名称、描述和截止日期提交至 Todoist；关联仓库双向保存在本机。"
    @update:selected-project-id="selectedProjectId = $event"
    @update:selected-section-id="selectedSectionId = $event"
    @project-change="onProjectChange"
    @section-change="onSectionChange"
    @time-validity="timeValid = $event"
    @close="controller.close"
    @submit="submit"
  >
    <template #preview>
      <div v-if="repository" class="repository-reference">
        <span class="repo-ref-icon"><AppIcon name="github" :size="15" /></span>
        <div class="repo-ref-copy">
          <strong>{{ repository.fullName }}</strong>
          <small>{{ repository.description || '创建后自动关联此仓库' }}</small>
        </div>
      </div>
    </template>

    <template #receipt>
      <section v-if="attempt" class="task-receipt">
        <template v-if="attempt.taskId">
          <strong>任务已创建</strong>
          <p>{{ attempt.content }}</p>
          <button
            type="button"
            class="task-open-link"
            :disabled="githubTaskCreation.saving"
            @click="openCreatedTask(attempt.taskId!)"
          >在插件中打开任务 →</button>
          <TaskRepositoryLinks :task-id="attempt.taskId" />
          <button
            v-if="!linked"
            type="button"
            class="task-receipt-btn"
            :disabled="githubTaskCreation.saving"
            @click="repairLink"
          >仅重试仓库关联</button>
          <button v-else type="button" class="task-receipt-btn" @click="startAnother">继续创建</button>
        </template>
        <template v-else>
          <strong>{{ githubTaskCreation.saving ? '正在创建任务…' : '上次提交结果未确认' }}</strong>
          <p>{{ attempt.content }}</p>
          <small v-if="githubTaskCreation.saving">正在提交至“{{ attempt.target.title }}”，请稍候。</small>
          <template v-else>
            <small>请先在 Todoist 核对“{{ attempt.target.title }}”。未自动重新提交，避免重复创建。</small>
            <button type="button" class="task-receipt-btn" @click="acknowledge">我已核对，允许新建</button>
          </template>
        </template>
      </section>
    </template>
  </TodoistTaskModalShell>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import AppIcon from "../components/AppIcon.vue";
import { getGlassSurfaceProps } from "../toolkit";
import { githubTaskModalState as state, githubTaskModalController as controller } from "./github-task-modal-store";
import { todoistService } from "../services/todoist.service";
import { notifications } from "../sdk/notifications";
import { withTodoistWrite, todoistModuleState } from "../todoist/module-state";
import { todoistTaskListController } from "../todoist/task-list-store";
import { attachRepository, readRepositoryLinks, type RepositoryLink } from "../todoist/repository-links";
import { githubTaskCreation, type GitHubTaskTarget } from "../todoist/github-task-target";
import { openTodoistTask } from "../todoist/task-navigation";
import TaskRepositoryLinks from "../todoist/TaskRepositoryLinks.vue";
import TodoistTaskModalShell from "../todoist/TodoistTaskModalShell.vue";
import { useTodoistTaskDestination } from "../todoist/useTodoistTaskDestination";

const modalGlass = getGlassSurfaceProps({ role: "modal", active: true, radius: 12 });
const repository = computed(() => state.repository);

const content = ref("");
const description = ref("");
const dueDate = ref("");
const dueTime = ref("");
const timeValid = ref(true);
const error = ref("");
const unreadable = ref(false);
const linked = ref(false);

const {
  selectedProjectId,
  selectedSectionId,
  loadingProjects,
  loadingSections,
  selectedProjectName,
  selectedSectionName,
  projectOptions,
  sectionOptions,
  loadProjectsAndSections,
  onProjectChange,
  onSectionChange
} = useTodoistTaskDestination({
  projectStorageKey: "github_task_last_project_id",
  sectionStorageKey: "github_task_last_section_id",
  onError: (msg) => { error.value = msg; }
});

interface Attempt {
  requestId: string;
  repository: RepositoryLink;
  target: GitHubTaskTarget;
  content: string;
  taskId?: string;
}

const attempt = ref<Attempt | null>(null);
const key = computed(() => "github_task_attempt_v1:" + (repository.value?.fullName.toLowerCase() || ""));

function restoreAttempt() {
  if (!key.value) return;
  try {
    const raw = localStorage.getItem(key.value);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed.requestId !== "string" ||
      typeof parsed.content !== "string" ||
      !parsed.target ||
      typeof parsed.target.title !== "string" ||
      parsed.repository?.fullName !== repository.value?.fullName ||
      (parsed.taskId !== undefined && typeof parsed.taskId !== "string")
    ) {
      throw new Error();
    }
    attempt.value = parsed;
    if (parsed.taskId && repository.value) {
      linked.value = readRepositoryLinks(parsed.taskId).some(
        repo => repo.fullName.toLowerCase() === repository.value!.fullName.toLowerCase()
      );
    }
  } catch {
    unreadable.value = true;
    error.value = "上次提交记录不可读，为避免重复创建已暂停。未覆盖记录。";
  }
}

watch(() => [state.isOpen, state.repository], ([open, repo]) => {
  if (open && repo) {
    const r = repo as RepositoryLink;
    content.value = "";
    description.value = `GitHub 仓库: https://github.com/${r.fullName}\n${r.description || ""}`.trim();
    dueDate.value = "";
    dueTime.value = "";
    error.value = "";
    unreadable.value = false;
    attempt.value = null;
    restoreAttempt();
    void loadProjectsAndSections();
  }
}, { immediate: true });

async function submit() {
  if (
    githubTaskCreation.saving ||
    attempt.value ||
    unreadable.value ||
    !content.value.trim() ||
    !selectedProjectId.value ||
    !timeValid.value ||
    !repository.value
  ) {
    return;
  }

  const projId = selectedProjectId.value;
  const secId = selectedSectionId.value || undefined;
  const currentRepo = { ...repository.value };
  const targetTitle = selectedProjectName.value + (selectedSectionName.value ? " / " + selectedSectionName.value : "");

  const payload = {
    content: content.value.trim(),
    description: description.value.trim(),
    project_id: projId,
    section_id: secId,
    due_string: dueDate.value ? dueDate.value + (dueTime.value ? " " + dueTime.value : "") : undefined
  };

  githubTaskCreation.saving = true;
  error.value = "";

  try {
    if (!navigator.locks) throw new Error("当前环境不支持跨标签页提交保护，尚未发送。");
    await navigator.locks.request(key.value, { ifAvailable: true }, async lock => {
      if (!lock) throw new Error("另一个标签页正在创建这个仓库的任务，请稍后核对。");
      restoreAttempt();
      if (attempt.value || unreadable.value) return;

      await withTodoistWrite(async () => {
        const token = await todoistService.initToken();
        if (document.hidden || !token || token !== todoistService.getToken()) {
          throw new Error("Todoist 未登录或 Token 已变更，请检查账号设置。");
        }

        const record: Attempt = {
          requestId: crypto.randomUUID(),
          repository: currentRepo,
          target: { projectId: projId, sectionId: secId || "", title: targetTitle },
          content: payload.content
        };

        localStorage.setItem(key.value, JSON.stringify(record));
        attempt.value = record;

        try {
          const created = await todoistService.createTask(payload, record.requestId);
          if (!created || typeof created.id !== "string") throw new Error("创建任务返回数据异常");
          record.taskId = created.id;
          attempt.value = { ...record };
          try {
            localStorage.setItem(key.value, JSON.stringify(record));
          } catch {
            error.value = "任务已创建，但本机回执保存失败；不要重复创建。";
          }
          todoistService.invalidateWorkspaceSnapshots();
          repairLink();
          notifications.show({
            appName: "Todoist",
            appType: "todoist",
            title: "任务已创建",
            message: record.content,
            level: "success",
            history: true,
            target: { type: "todoist-task", taskId: created.id },
            actionLabel: "打开任务",
            duration: 7000
          });
          if (todoistModuleState.active) {
            void todoistTaskListController.loadWorkspace(undefined, undefined, true);
          }
        } catch {
          error.value = attempt.value?.taskId
            ? "任务已创建，但后续界面更新未完成；不要重复创建。"
            : "创建结果未确认，请核对 Todoist。已保留提交记录，未自动重试。";
        }
      });
    });
  } catch (failure) {
    error.value = failure instanceof Error && !attempt.value
      ? failure.message
      : "提交记录保存失败，尚未发送创建请求。";
  } finally {
    githubTaskCreation.saving = false;
  }
}

function repairLink() {
  const record = attempt.value;
  if (!record?.taskId) return;
  try {
    attachRepository(record.taskId, record.repository);
    linked.value = true;
  } catch {
    linked.value = false;
    error.value = "任务已创建，但关联仓库本地保存失败；可稍后在任务中手动添加。";
  }
}

function acknowledge() {
  if (githubTaskCreation.saving || !attempt.value) return;
  try {
    localStorage.removeItem(key.value);
    attempt.value = null;
    error.value = "";
    content.value = "";
    description.value = "";
  } catch {
    error.value = "确认记录移除失败，请检查浏览器存储；已保留记录。";
  }
}

function startAnother() {
  acknowledge();
}

function openCreatedTask(taskId: string) {
  openTodoistTask(taskId);
  controller.close();
}
</script>

<style scoped>
.repository-reference {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--surface);
}

.repo-ref-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: var(--brand-accent-soft, rgba(2, 132, 199, 0.12));
  color: var(--brand-accent, #0284c7);
  flex-shrink: 0;
}

.repo-ref-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.repo-ref-copy strong {
  font-size: 13px;
  color: var(--heading);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.repo-ref-copy small {
  font-size: 11.5px;
  color: var(--muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.task-receipt {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--surface);
}

.task-receipt strong {
  font-size: 13px;
  color: var(--heading);
}

.task-receipt p {
  margin: 0;
  font-size: 12.5px;
  color: var(--text);
}

.task-receipt small {
  font-size: 11.5px;
  color: var(--muted);
}

.task-open-link,
.task-receipt-btn {
  align-self: flex-start;
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--brand-accent, #0284c7);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.task-open-link:hover:not(:disabled),
.task-receipt-btn:hover:not(:disabled) {
  background: var(--surface-hover);
}
</style>
