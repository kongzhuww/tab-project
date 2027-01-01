import { BACKUP_MODULES, type BackupModuleDefinition, type BackupModuleId } from "../services/sync-schema";

export type BackupExportPreset = "non-sensitive" | "all" | "none";

export function resolveLocalExportFilename(rawName: string, defaultName: string): string {
  const cleaned = rawName
    .trim()
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "-")
    .replace(/^\.+/, "");
  if (!cleaned) return defaultName;
  return /\.json$/i.test(cleaned) ? cleaned : `${cleaned}.json`;
}

export function getVisibleBackupModules(officeSyncEnabled: boolean): BackupModuleDefinition[] {
  return BACKUP_MODULES.filter((mod) => officeSyncEnabled || mod.id !== "office");
}

export function toggleBackupModuleId(list: readonly BackupModuleId[], id: BackupModuleId): BackupModuleId[] {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

export function resolveExportPresetIds(
  modules: ReadonlyArray<Pick<BackupModuleDefinition, "id" | "sensitive">>,
  preset: BackupExportPreset
): BackupModuleId[] {
  if (preset === "non-sensitive") {
    return modules.filter((m) => !m.sensitive).map((m) => m.id);
  }
  if (preset === "all") {
    return modules.map((m) => m.id);
  }
  return [];
}
