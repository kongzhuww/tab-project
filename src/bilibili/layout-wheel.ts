/**
 * Determines how wheel events behave while Bilibili organizer target-pick mode
 * is active, allowing inner transcript/scroll panels to scroll naturally while
 * routing outer wheel deltas to the folder target column.
 */
export interface WheelTargetElement {
  closest(selector: string): unknown;
}

export function resolveTargetPickWheelAction(
  isTargetPickMode: boolean,
  target: WheelTargetElement | null
): "ignore" | "native" | "redirect-folders" {
  if (!isTargetPickMode) return "ignore";
  if (target?.closest(".bili-sub-transcript-body, .bili-sub-scroll-stage")) return "native";
  if (target?.closest(".fo-bili-folder-list")) return "native";
  return "redirect-folders";
}
