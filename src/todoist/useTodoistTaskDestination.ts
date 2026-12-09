import { computed, ref } from "vue";
import {
  todoistService,
  type TodoistRawProject,
  type TodoistRawSection
} from "../services/todoist.service";
import type { CustomSelectOption } from "../core/CustomSelect.vue";
import { t } from "../i18n";

export interface UseTodoistTaskDestinationOptions {
  projectStorageKey: string;
  fallbackProjectStorageKey?: string;
  sectionStorageKey: string;
  withIcons?: boolean;
  onError?: (message: string) => void;
}

export function isTodoistInboxProject(p: TodoistRawProject): boolean {
  return Boolean(p.inbox_project || p.is_inbox_project || /^(Inbox|收件箱)$/i.test(p.name.trim()));
}

export function getTodoistProjectDisplayName(p: TodoistRawProject): string {
  return isTodoistInboxProject(p) ? t("todoist.inbox") || "收件箱" : p.name;
}

export function useTodoistTaskDestination(options: UseTodoistTaskDestinationOptions) {
  const projects = ref<TodoistRawProject[]>([]);
  const sections = ref<TodoistRawSection[]>([]);
  const selectedProjectId = ref("");
  const selectedSectionId = ref("");
  const loadingProjects = ref(false);
  const loadingSections = ref(false);

  const selectedProjectName = computed(() => {
    const p = projects.value.find(item => String(item.id) === selectedProjectId.value);
    return p ? getTodoistProjectDisplayName(p) : "未命名项目";
  });

  const selectedSectionName = computed(() => {
    if (!selectedSectionId.value) return "";
    return sections.value.find(item => String(item.id) === selectedSectionId.value)?.name || "";
  });

  const projectOptions = computed<CustomSelectOption[]>(() =>
    projects.value.map(p => ({
      value: String(p.id),
      label: getTodoistProjectDisplayName(p),
      ...(options.withIcons ? { icon: isTodoistInboxProject(p) ? "📥" : "📁" } : {})
    }))
  );

  const sectionOptions = computed<CustomSelectOption[]>(() => {
    const emptyLabel = options.withIcons ? "(无分组 / 默认项目根)" : "无分组（项目根）";
    const list: CustomSelectOption[] = [
      { value: "", label: emptyLabel, ...(options.withIcons ? { icon: "📑" } : {}) }
    ];
    for (const s of sections.value) {
      list.push({
        value: String(s.id),
        label: s.name,
        ...(options.withIcons ? { icon: "📑" } : {})
      });
    }
    return list;
  });

  async function loadSectionsForProject(projId: string) {
    loadingSections.value = true;
    try {
      const rawSections = await todoistService.getSections(projId);
      sections.value = (rawSections || []).filter(s => Boolean(s && s.id && s.name));
      let lastSectionId: string | null = null;
      try { lastSectionId = localStorage.getItem(options.sectionStorageKey); } catch {}
      if (lastSectionId && sections.value.some(s => String(s.id) === lastSectionId)) {
        selectedSectionId.value = lastSectionId;
      } else {
        selectedSectionId.value = "";
      }
    } catch {
      sections.value = [];
      selectedSectionId.value = "";
    } finally {
      loadingSections.value = false;
    }
  }

  async function loadProjectsAndSections() {
    loadingProjects.value = true;
    try {
      const rawProjects = await todoistService.getProjects();
      projects.value = (rawProjects || []).filter(p => !p.is_deleted && !p.is_archived);

      let lastProjectId: string | null = null;
      try {
        lastProjectId = localStorage.getItem(options.projectStorageKey)
          || (options.fallbackProjectStorageKey ? localStorage.getItem(options.fallbackProjectStorageKey) : null);
      } catch {}

      if (lastProjectId && projects.value.some(p => String(p.id) === lastProjectId)) {
        selectedProjectId.value = lastProjectId;
      } else if (projects.value.length > 0) {
        const inbox = projects.value.find(isTodoistInboxProject);
        selectedProjectId.value = String(inbox ? inbox.id : projects.value[0].id);
      }

      if (selectedProjectId.value) {
        await loadSectionsForProject(selectedProjectId.value);
      }
    } catch (err: any) {
      options.onError?.("加载 Todoist 项目失败: " + (err?.message || "请检查登录状态"));
    } finally {
      loadingProjects.value = false;
    }
  }

  async function onProjectChange(id: string | number) {
    selectedProjectId.value = String(id);
    try { localStorage.setItem(options.projectStorageKey, selectedProjectId.value); } catch {}
    selectedSectionId.value = "";
    try { localStorage.removeItem(options.sectionStorageKey); } catch {}
    await loadSectionsForProject(selectedProjectId.value);
  }

  function onSectionChange(id: string | number) {
    selectedSectionId.value = String(id);
    try {
      if (selectedSectionId.value) {
        localStorage.setItem(options.sectionStorageKey, selectedSectionId.value);
      } else {
        localStorage.removeItem(options.sectionStorageKey);
      }
    } catch {}
  }

  return {
    projects,
    sections,
    selectedProjectId,
    selectedSectionId,
    loadingProjects,
    loadingSections,
    selectedProjectName,
    selectedSectionName,
    projectOptions,
    sectionOptions,
    loadProjectsAndSections,
    loadSectionsForProject,
    onProjectChange,
    onSectionChange
  };
}
