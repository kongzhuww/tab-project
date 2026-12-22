import { ref } from "vue";
import { hasExtensionLocalStorage, readExtensionStorage, syncMirroredValue, watchLocalStorageKeys } from "./storage-repo";

export type StageManagerPosition = "left" | "right" | "top" | "bottom";
export const STAGE_MANAGER_POSITION_KEY = "stageManagerPosition";

export function isValidStageManagerPosition(val: unknown): val is StageManagerPosition {
  return val === "left" || val === "right" || val === "top" || val === "bottom";
}

function readCached(): StageManagerPosition {
  try {
    const val = localStorage.getItem(STAGE_MANAGER_POSITION_KEY);
    if (isValidStageManagerPosition(val)) return val;
  } catch {}
  return "left";
}

export const stageManagerPosition = ref<StageManagerPosition>(readCached());

export function setStageManagerPosition(next: StageManagerPosition): void {
  if (!isValidStageManagerPosition(next)) return;
  stageManagerPosition.value = next;
  try {
    localStorage.setItem(STAGE_MANAGER_POSITION_KEY, next);
  } catch {}
  if (hasExtensionLocalStorage()) {
    void syncMirroredValue(STAGE_MANAGER_POSITION_KEY, next).catch(() => {});
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === STAGE_MANAGER_POSITION_KEY && isValidStageManagerPosition(e.newValue)) {
      stageManagerPosition.value = e.newValue;
    }
  });
}

if (hasExtensionLocalStorage()) {
  void readExtensionStorage([STAGE_MANAGER_POSITION_KEY]).then((data) => {
    if (isValidStageManagerPosition(data[STAGE_MANAGER_POSITION_KEY])) {
      stageManagerPosition.value = data[STAGE_MANAGER_POSITION_KEY];
    }
  }).catch(() => {});
  watchLocalStorageKeys([STAGE_MANAGER_POSITION_KEY], (changes) => {
    const next = changes[STAGE_MANAGER_POSITION_KEY]?.newValue;
    if (isValidStageManagerPosition(next)) {
      stageManagerPosition.value = next;
    }
  });
}
