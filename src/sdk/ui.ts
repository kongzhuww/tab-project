// Re-export the existing UI implementations. No second renderer, state or theme.
// Import this subpath only in application views, never in lightweight module metadata.
export { default as AppWindowFrame } from "../core/AppWindowFrame.vue";
export { default as AppModalShell } from "./ui/AppModalShell.vue";
export { default as WindowControls } from "./ui/WindowControls.vue";
export { default as CustomSelect } from "../core/CustomSelect.vue";
export type { CustomSelectOption } from "../core/CustomSelect.vue";
export { default as AppIcon } from "../components/AppIcon.vue";
export { default as AppPromptModal } from "../core/AppPromptModal.vue";
export { default as AccountSetupGuide } from "../core/AccountSetupGuide.vue";
export { default as ModuleSettingsPanel } from "../components/ModuleSettingsPanel.vue";
export { default as PaginationBar } from "./ui/PaginationBar.vue";
export { default as BatchActionBar } from "./ui/BatchActionBar.vue";
export { default as ContextMenuSurface } from "./ui/ContextMenuSurface.vue";
export { default as SearchInput } from "./ui/SearchInput.vue";
export { default as EmptyState } from "./ui/EmptyState.vue";
export type { EmptyStateVariant } from "./ui/EmptyState.vue";
export { default as SegmentedTabs } from "./ui/SegmentedTabs.vue";
export type { SegmentedTabOption, SegmentedTabsSize } from "./ui/SegmentedTabs.vue";
export { default as AppButton } from "./ui/AppButton.vue";
export type { AppButtonVariant, AppButtonSize } from "./ui/AppButton.vue";
export { default as AppSwitch } from "./ui/AppSwitch.vue";
export type { AppSwitchSize, AppSwitchTone } from "./ui/AppSwitch.vue";
export { buildPaginationItems, parseJumpPage } from "./ui/pagination";
export type { PaginationItem } from "./ui/pagination";
export { useWindowDraggable } from "../core/useWindowDraggable";
export type { UseWindowDraggableOptions, WindowRect } from "../core/useWindowDraggable";
export { computeViewportGridLayout, useViewportGridPageSize } from "./ui/useViewportGridPageSize";
export type { ViewportGridLayout, ViewportGridOptions } from "./ui/useViewportGridPageSize";
