import { computed, nextTick, ref } from "vue";
import { todoistModuleState, withTodoistWrite } from "./module-state";
import { todoistTaskListState, todoistTaskListController, type TodoistColumnItem } from "./task-list-store";
import { todoistService } from "../services/todoist.service";
import { parseDateKeyword } from "./task-date-helper";
import { isImeKey, shouldCreateTask } from "./task-keyboard";

export interface PastedImageItem {
  file: File;
  previewUrl: string;
  name: string;
  uploading: boolean;
  uploadedUrl?: string;
}

export function getTodoistColKey(col: TodoistColumnItem, index: number): string {
  return col.sectionId || col.title || String(index);
}

export function useTodoistTaskComposer() {
  const activeComposerKey = ref<string | null>(null);
  const composerContent = ref("");
  const ignoreDetectedDate = ref(false);
  const composerPastedImages = ref<PastedImageItem[]>([]);
  const isSubmittingComposer = ref(false);

  const detectedComposerDate = computed(() => {
    if (!composerContent.value) return null;
    return parseDateKeyword(composerContent.value);
  });

  // Display only: the full cleanTitle remains unchanged when the task is created.
  const datePreviewTitle = computed(() => {
    const chars = Array.from((detectedComposerDate.value?.cleanTitle || "").replace(/\s+/g, " ").trim());
    return chars.length > 40 ? `${chars.slice(0, 40).join("")}…` : chars.join("");
  });

  const hasUploadingImages = computed(() => composerPastedImages.value.some((img) => img.uploading));

  function onComposerPaste(event: ClipboardEvent) {
    const items = event.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.indexOf("image") !== -1) {
        event.preventDefault();
        const file = item.getAsFile();
        if (!file) continue;

        const previewUrl = URL.createObjectURL(file);
        const timeStr = new Date().toLocaleTimeString("zh-CN", { hour12: false }).replace(/:/g, "");
        composerPastedImages.value.push({
          file,
          previewUrl,
          name: `截图_${timeStr}.png`,
          uploading: false,
        });
      }
    }
  }

  function removeComposerImage(index: number) {
    const removed = composerPastedImages.value.splice(index, 1)[0];
    if (removed?.previewUrl) {
      try {
        URL.revokeObjectURL(removed.previewUrl);
      } catch {}
    }
  }

  function openComposer(col: TodoistColumnItem, index: number, event: MouseEvent) {
    const button = event.currentTarget as HTMLButtonElement;
    activeComposerKey.value = getTodoistColKey(col, index);
    composerContent.value = "";
    ignoreDetectedDate.value = false;
    void nextTick(() => {
      button.nextElementSibling?.querySelector("textarea")?.focus();
    });
  }

  function clearComposerDraft() {
    activeComposerKey.value = null;
    composerContent.value = "";
    ignoreDetectedDate.value = false;
    for (const img of composerPastedImages.value) {
      try {
        URL.revokeObjectURL(img.previewUrl);
      } catch {}
    }
    composerPastedImages.value = [];
  }

  function closeComposer() {
    if (!isSubmittingComposer.value) clearComposerDraft();
  }

  async function submitComposer(col: TodoistColumnItem) {
    if (!todoistModuleState.active || isSubmittingComposer.value) return;
    const images = [...composerPastedImages.value];
    const rawText = composerContent.value.trim();
    let finalContent = rawText || images[0]?.name || "";
    if (!finalContent) return;

    let dueDate: string | undefined;
    let dueText: string | undefined;
    let dueString: string | undefined;

    if (detectedComposerDate.value && !ignoreDetectedDate.value) {
      const d = detectedComposerDate.value;
      finalContent = d.cleanTitle || finalContent;
      dueDate = d.date;
      dueText = d.label + (d.time ? ` ${d.time}` : "");
      dueString = d.time ? `${d.date} ${d.time}` : d.date;
    }

    const key = activeComposerKey.value;
    const originalText = composerContent.value;
    const view = todoistTaskListState.view;
    const projectId = col.projectId || (view === "projects" ? (todoistTaskListState.activeProjectId || undefined) : undefined);
    const sectionId = col.sectionId !== undefined ? col.sectionId : undefined;
    isSubmittingComposer.value = true;
    try {
      await withTodoistWrite(async () => {
        for (const image of images) {
          if (image.uploadedUrl) continue;
          image.uploading = true;
          try {
            const uploaded = await todoistService.uploadFile(image.file, image.name);
            image.uploadedUrl = uploaded.file_url;
          } finally {
            image.uploading = false;
          }
        }
        const ok = await todoistTaskListController.dispatch("add-task-submit", {
          content: finalContent,
          view,
          group: col,
          projectId,
          sectionId,
          dueDate,
          dueText,
          dueString,
          attachments: images.map(image => ({
            file_url: image.uploadedUrl!,
            file_name: image.name,
            file_type: image.file.type || "image/png",
          })),
        });
        if (
          ok &&
          key === activeComposerKey.value &&
          originalText === composerContent.value &&
          images.length === composerPastedImages.value.length &&
          images.every((image, index) => image === composerPastedImages.value[index])
        ) {
          clearComposerDraft();
        }
      });
    } catch {
      todoistTaskListState.emptyText = "提交未确认；保留草稿，没有自动重试。请核对后再操作。";
    } finally {
      isSubmittingComposer.value = false;
    }
  }

  function onComposerKeyDown(event: KeyboardEvent, col: TodoistColumnItem) {
    if (isImeKey(event)) return;
    if (shouldCreateTask(event)) {
      event.preventDefault();
      void submitComposer(col);
    } else if (event.key === "Escape") {
      event.preventDefault();
      closeComposer();
    }
  }

  return {
    activeComposerKey,
    composerContent,
    ignoreDetectedDate,
    detectedComposerDate,
    datePreviewTitle,
    composerPastedImages,
    hasUploadingImages,
    isSubmittingComposer,
    openComposer,
    closeComposer,
    clearComposerDraft,
    onComposerPaste,
    removeComposerImage,
    submitComposer,
    onComposerKeyDown,
  };
}
