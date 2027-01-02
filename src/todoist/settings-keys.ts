// Key names only: registration must never import account services or read credentials.
export const TODOIST_TOKEN_KEY = "todoistToken";
export const TODOIST_ACTIVE_PROJECT_ID_KEY = "todoistActiveProjectIdV1";
export const TODOIST_SETTINGS_KEYS = Object.freeze([
  TODOIST_TOKEN_KEY, TODOIST_ACTIVE_PROJECT_ID_KEY
]);
