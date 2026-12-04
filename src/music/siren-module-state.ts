import { reactive } from "vue";

export const sirenModuleState = reactive({
  visible: false,
  pendingReads: 0,
});

const pausers = new Set<() => void>();

export function onSirenPause(pause: () => void): () => void {
  pausers.add(pause);
  return () => {
    pausers.delete(pause);
  };
}

export function pauseSirenReads(): void {
  for (const pause of pausers) {
    pause();
  }
}
