<template>
  <div v-if="projects.length" class="todoist-projects-toolbar">
    <div class="todoist-projects-toolbar-inner">
      <div class="todoist-project-tabs-scroll">
        <button
          v-for="proj in projects"
          :key="proj.id"
          type="button"
          class="todoist-project-tab" draggable="true"
          @dragstart.stop="dragReference($event, {kind:'todoist', id:proj.id, title:proj.name}, 'Todoist 项目')"
          :class="{ active: String(proj.id) === String(activeProjectId) }"
          @click="$emit('switch-project', proj.id)"
        >
          <span class="todoist-project-dot" :style="{ background: proj.colorHex || 'var(--brand-accent)' }"></span>
          <span class="todoist-project-tab-name">{{ proj.name }}</span>
        </button>
        <button
          type="button"
          class="todoist-project-new-btn"
          title="创建新项目"
          @click="$emit('create-project', $event)"
        >＋ 新建项目</button>
      </div>

      <div v-if="activeProject" class="todoist-project-actions-group">
        <button
          type="button"
          class="todoist-project-action-btn"
          :title="t('todoist.renameProject')"
          @click="$emit('rename-project', activeProject, $event)"
        >
          <span class="action-icon"><AppIcon name="edit" :size="13" /></span>
          <span class="action-text">{{ t('common.rename') }}</span>
        </button>
        <button
          type="button"
          class="todoist-project-action-btn danger"
          :title="t('todoist.deleteProject')"
          @click="$emit('delete-project', activeProject, $event)"
        >
          <span class="action-icon"><AppIcon name="trash" :size="13" /></span>
          <span class="action-text">{{ t('todoist.deleteProject') }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { t } from "../i18n";
import { dragReference } from "../layout/hanging-rail";
import { AppIcon } from "../sdk/ui";
import type { TodoistProjectOption } from "./task-list-store";

defineProps<{
  projects: TodoistProjectOption[];
  activeProjectId: string | null;
  activeProject: TodoistProjectOption | null;
}>();

defineEmits<{
  "switch-project": [projectId: string];
  "create-project": [event: MouseEvent];
  "rename-project": [project: TodoistProjectOption, event: MouseEvent];
  "delete-project": [project: TodoistProjectOption, event: MouseEvent];
}>();
</script>
