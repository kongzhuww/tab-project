import { computed, ref, type ComputedRef } from "vue";
import { t } from "../i18n";
import { appDialog } from "../core/app-dialog.store";
import {
  type BackupModuleId,
} from "../services/sync-schema";
import {
  getVisibleBackupModules,
  resolveExportPresetIds,
  resolveLocalExportFilename,
  toggleBackupModuleId,
  type BackupExportPreset,
} from "./local-backup-options";
import {
  createSyncBackup,
  previewSyncBackup,
  readSyncSettings,
  restoreSyncBackup,
  type SyncBackupPreview,
} from "../services/sync.service";

export interface PendingImportState {
  fileName: string;
  rawData: unknown;
  preview: SyncBackupPreview;
  selectedModules: BackupModuleId[];
}

function triggerJsonDownload(data: unknown, fileName: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return "";
}

export interface UseLocalJsonBackupOptions {
  officeSyncEnabled: ComputedRef<boolean>;
  onNotify: (message: string, isError?: boolean) => void;
}

export function useLocalJsonBackup(options: UseLocalJsonBackupOptions) {
  const localExportFilename = ref("");
  const localBackupMsg = ref("");
  const localBackupError = ref(false);
  const showModularExport = ref(false);
  const visibleExportModules = computed(() => getVisibleBackupModules(options.officeSyncEnabled.value));
  const selectedExportModules = ref<BackupModuleId[]>(
    resolveExportPresetIds(visibleExportModules.value, "non-sensitive")
  );
  const pendingImport = ref<PendingImportState | null>(null);
  const importBusy = ref(false);

  function toggleExportModule(id: BackupModuleId): void {
    selectedExportModules.value = toggleBackupModuleId(selectedExportModules.value, id);
  }

  function selectExportPreset(preset: BackupExportPreset): void {
    selectedExportModules.value = resolveExportPresetIds(visibleExportModules.value, preset);
  }

  async function handleExportLocalJson(): Promise<void> {
    const confirmed = await appDialog.confirm({
      title: t("sync.webdav.dialog.exportAllTitle"),
      message: t("sync.webdav.dialog.exportAllMsg"),
      confirmText: t("sync.webdav.dialog.exportConfirm"),
      danger: false,
    });
    if (!confirmed) return;
    localBackupError.value = false;
    try {
      const rawSettings = await readSyncSettings();
      const backup = await createSyncBackup(rawSettings);
      const defaultName = `tab-project-backup-${new Date().toISOString().slice(0, 10)}.json`;
      const fileName = resolveLocalExportFilename(localExportFilename.value, defaultName);
      triggerJsonDownload(backup, fileName);
      localBackupMsg.value = t("sync.webdav.local.exportedAll", { file: fileName });
      options.onNotify(t("sync.webdav.notify.exportedAll"));
    } catch (e: unknown) {
      localBackupError.value = true;
      localBackupMsg.value = t("sync.webdav.local.exportFailed", { error: getErrorMessage(e) });
    }
  }

  async function handleExportModularJson(): Promise<void> {
    if (!selectedExportModules.value.length) {
      localBackupError.value = true;
      localBackupMsg.value = t("sync.webdav.local.pickOneExport");
      return;
    }
    const includesCredentials = selectedExportModules.value.includes("credentials");
    if (
      includesCredentials &&
      !(await appDialog.confirm({
        title: t("sync.webdav.dialog.exportCredsTitle"),
        message: t("sync.webdav.dialog.exportCredsMsg"),
        confirmText: t("sync.webdav.dialog.exportConfirm"),
        danger: true,
      }))
    ) {
      return;
    }
    localBackupError.value = false;
    try {
      const rawSettings = await readSyncSettings();
      const backup = await createSyncBackup(rawSettings, undefined, { modules: selectedExportModules.value });
      if (!Object.keys(backup.settings).length) {
        localBackupError.value = true;
        localBackupMsg.value = t("sync.webdav.local.noExportData");
        return;
      }
      const tag = selectedExportModules.value.length === 1
        ? selectedExportModules.value[0]
        : `${selectedExportModules.value.length}modules`;
      const defaultName = `tab-project-${tag}-${new Date().toISOString().slice(0, 10)}.json`;
      const fileName = resolveLocalExportFilename(localExportFilename.value, defaultName);
      triggerJsonDownload(backup, fileName);
      localBackupMsg.value = t("sync.webdav.local.exportedModular", {
        file: fileName,
        count: Object.keys(backup.settings).length,
        note: backup.settings.imageLibraryV1 ? t("sync.webdav.local.imageIndexNote") : "",
      });
      options.onNotify(t("sync.webdav.notify.exportedModular"));
    } catch (e: unknown) {
      localBackupError.value = true;
      localBackupMsg.value = t("sync.webdav.local.exportModularFailed", { error: getErrorMessage(e) });
    }
  }

  async function handleImportLocalJson(event: Event): Promise<void> {
    const target = event.target as HTMLInputElement;
    const file = target.files?.[0];
    if (!file) return;
    localBackupError.value = false;
    localBackupMsg.value = "";
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const preview = await previewSyncBackup(data);
      const filteredModules = options.officeSyncEnabled.value
        ? preview.modules
        : preview.modules.filter((m) => m.id !== "office");
      if (!filteredModules.length) {
        throw new Error(t("sync.webdav.local.noModulesFound"));
      }
      pendingImport.value = {
        fileName: file.name,
        rawData: data,
        preview: { ...preview, modules: filteredModules },
        selectedModules: filteredModules.filter((m) => !m.sensitive).map((m) => m.id),
      };
    } catch (e: unknown) {
      pendingImport.value = null;
      localBackupError.value = true;
      localBackupMsg.value = t("sync.webdav.local.previewFailed", {
        error: getErrorMessage(e) || t("sync.webdav.local.invalidFormat"),
      });
    } finally {
      target.value = "";
    }
  }

  function toggleImportModule(id: BackupModuleId): void {
    if (!pendingImport.value) return;
    pendingImport.value.selectedModules = toggleBackupModuleId(pendingImport.value.selectedModules, id);
  }

  async function confirmImportBackup(mergeMode: boolean): Promise<void> {
    const pending = pendingImport.value;
    if (!pending) return;
    if (!pending.selectedModules.length) {
      localBackupError.value = true;
      localBackupMsg.value = t("sync.webdav.local.pickOneRestore");
      return;
    }
    const allowCredentials = pending.selectedModules.includes("credentials");
    if (
      !mergeMode &&
      !(await appDialog.confirm({
        title: t("sync.webdav.dialog.overwriteImportTitle"),
        message: t("sync.webdav.dialog.overwriteImportMsg", {
          file: pending.fileName,
          count: pending.selectedModules.length,
        }),
        confirmText: t("sync.webdav.dialog.overwriteImportConfirm"),
        danger: true,
      }))
    ) {
      return;
    }
    importBusy.value = true;
    localBackupError.value = false;
    try {
      const res = await restoreSyncBackup(pending.rawData, {
        merge: mergeMode,
        allowCredentials,
        modules: pending.selectedModules,
      });
      localBackupMsg.value = mergeMode
        ? t("sync.webdav.local.restoredMerged", { count: res.restoredCount || 0 })
        : t("sync.webdav.local.restoredOverwritten", { count: res.restoredCount || 0 });
      options.onNotify(t("sync.webdav.notify.restored", { count: res.restoredCount || 0 }));
      pendingImport.value = null;
    } catch (e: unknown) {
      localBackupError.value = true;
      localBackupMsg.value = t("sync.webdav.local.restoreFailed", {
        error: getErrorMessage(e) || t("sync.webdav.local.writeFailed"),
      });
    } finally {
      importBusy.value = false;
    }
  }

  return {
    localExportFilename,
    localBackupMsg,
    localBackupError,
    showModularExport,
    visibleExportModules,
    selectedExportModules,
    pendingImport,
    importBusy,
    toggleExportModule,
    selectExportPreset,
    handleExportLocalJson,
    handleExportModularJson,
    handleImportLocalJson,
    toggleImportModule,
    confirmImportBackup,
  };
}
