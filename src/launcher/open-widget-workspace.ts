import { windowManagerController } from "../core/window-manager.store";
import { heroPlacementState } from "./hero-placement-store";

/** 卡片内的操作控件、选中文字和桌面编辑手势不触发工作区跳转。 */
export function openWidgetWorkspace(event: MouseEvent | KeyboardEvent, id: "todoist" | "siren" | "music"): void {
  if (event.defaultPrevented || heroPlacementState.editing) return;
  const target = event.target;
  if (!(target instanceof Element) || target.closest("button, input, a, select, textarea, [role=button], [role=slider]")) return;
  if (event.type === "click") {
    const selection = window.getSelection();
    if (selection && !selection.isCollapsed && event.currentTarget instanceof Element &&
        event.currentTarget.contains(selection.anchorNode)) return;
  }
  windowManagerController.open(id);
}
