import { ensureViewStyles } from "../core/view-styles";
import { ensureIntegrationPanelsStyles } from "../styles/lazy-loaders";

let stylesPromise: Promise<void> | null = null;

export function ensureTodoistWorkspaceStyles(): Promise<void> {
  if (!stylesPromise) {
    stylesPromise = Promise.all([
      import("../styles/todoist-workspace.css?inline"),
      import("../styles/todoist-calendar.css?inline"),
      import("./todoist-theme.css?inline"),
      ensureIntegrationPanelsStyles()
    ]).then(([workspace, calendar, theme]) => {
      ensureViewStyles("logicweaver-todoist-styles", workspace.default, "components");
      ensureViewStyles("logicweaver-todoist-calendar-styles", calendar.default, "components");
      ensureViewStyles("logicweaver-todoist-theme-styles", theme.default, "components");
    }).catch(error => {
      stylesPromise = null;
      throw error;
    });
  }
  return stylesPromise;
}
