import type { AppDialogState } from "../../core/app-dialog.store";

/** UI contract only. Each module owns its draft, validation and persistence. */
export type CreationPromptState = AppDialogState & { maxLength?: number; busy?: boolean; error?: boolean; status?: string };
