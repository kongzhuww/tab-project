import { computed, ref, watch } from "vue";
import { loadRepositoryChoices } from "./repository-picker";
import { useRepositorySnapshot } from "./useRepositorySnapshot";

type RepoChoice = Awaited<ReturnType<typeof loadRepositoryChoices>>["repos"][number];

export function usePromptRepositoryPicker(accountRevision: () => number) {
  const repoPickerOpen = ref(false), selectedRepo = ref<RepoChoice | null>(null), repoQuery = ref("");
  function clearPicker() {
    selectedRepo.value = null;
    repoPickerOpen.value = false;
    repoQuery.value = "";
  }
  const picker = useRepositorySnapshot(loadRepositoryChoices, clearPicker);
  const { loading: repoPickerLoading, error: repoPickerError, refresh: loadChoices } = picker;
  const filteredChoices = computed(() => {
    const items = picker.data.value?.repos ?? [];
    const query = repoQuery.value.trim().toLowerCase();
    return query ? items.filter(repo => repo.fullName.toLowerCase().includes(query)) : items;
  });
  function toggleRepoPicker(): void {
    repoPickerOpen.value = !repoPickerOpen.value;
    if (repoPickerOpen.value && !picker.data.value) void loadChoices();
  }
  function chooseRepo(repo: RepoChoice): void {
    selectedRepo.value = repo;
    repoPickerOpen.value = false;
    repoQuery.value = "";
  }
  watch(accountRevision, () => { picker.reset(); clearPicker(); }, { flush: "sync" });
  watch(picker.phase, phase => {
    if (phase === "unauthorized") selectedRepo.value = null;
  }, { flush: "sync" });
  return {
    repoPickerOpen, selectedRepo, repoQuery, repoPickerLoading, repoPickerError,
    repoPickerWarning: computed(() => picker.data.value?.warning),
    repoPickerPhase: picker.phase, filteredChoices, loadChoices, toggleRepoPicker, chooseRepo
  };
}
