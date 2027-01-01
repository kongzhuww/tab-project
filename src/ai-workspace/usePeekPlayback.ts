import { onMounted, ref, watch } from 'vue';
import { hasExtensionLocalStorage, readExtensionStorage, watchLocalStorageKeys } from '../core/storage-repo';

export function usePeekPlayback<T>(
  props: { mode: 'live' | 'replay'; replayFrames?: T[] },
  identity: () => string | undefined,
  key: string,
  interval: number,
  apply: (snapshot: T | undefined) => void,
  resetLive: () => void
) {
  const replayIndex = ref(0);
  const playing = ref(false);
  const count = () => props.replayFrames?.length ?? 0;

  function togglePlay() {
    if (count() <= 1) return;
    if (!playing.value && replayIndex.value >= count() - 1) replayIndex.value = 0;
    playing.value = !playing.value;
  }

  onMounted(() => {
    watch([() => props.mode, identity, () => props.mode === 'replay' ? props.replayFrames : undefined, count],
      ([mode], _, cleanup) => {
        replayIndex.value = 0;
        playing.value = mode === 'replay' && count() > 1;
        resetLive();
        if (mode !== 'live' || !hasExtensionLocalStorage()) return;

        // 新事件、切换任务或卸载后，不接纳较早发出的读取结果。
        let revision = 0;
        async function refresh() {
          const ticket = ++revision;
          try {
            const stored = await readExtensionStorage(key);
            if (ticket === revision) apply(stored[key] as T | undefined);
          } catch { /* 实时预览不可用时等待下一次推送。 */ }
        }
        const unwatch = watchLocalStorageKeys([key], changes => {
          revision++;
          apply(changes[key]?.newValue as T | undefined);
        });
        const visible = () => { if (!document.hidden) void refresh(); };
        document.addEventListener('visibilitychange', visible);
        void refresh();
        cleanup(() => {
          revision++;
          unwatch();
          document.removeEventListener('visibilitychange', visible);
        });
      }, { immediate: true });

    watch(playing, (active, _, cleanup) => {
      if (!active) return;
      const timer = setInterval(() => {
        if (replayIndex.value < count() - 1) replayIndex.value++;
        else playing.value = false;
      }, interval);
      cleanup(() => clearInterval(timer));
    }, { immediate: true });
  });
  return { replayIndex, playing, togglePlay };
}
