<template>
  <section class="bookmark-filter ws-section" aria-labelledby="bookmark-filter-title" :aria-busy="loading || saving">
    <h3 id="bookmark-filter-title" class="ws-section-title">{{ t('settings.tab.privacy') }}</h3>
    <p>{{ t('settings.privacy.desc') }}</p>

    <div class="filter-controls" role="group" :aria-label="t('settings.privacy.filterLabel')">
      <CustomSelect
        v-model="selectedFolderToAdd"
        :options="availableFolderOptions"
        :placeholder="t(loading ? 'settings.privacy.reading' : 'settings.privacy.selectPlaceholder')"
        :disabled="!ready || saving || !availableFolderOptions.length"
      />
      <button type="button" :disabled="!ready || saving || !selectedFolderToAdd" @click="addIgnoredFolder">
        {{ t('settings.privacy.addFolder') }}
      </button>
    </div>

    <ul v-if="visibleIgnoredFolders.length">
      <li v-for="folder in visibleIgnoredFolders" :key="folder.rowKey">
        <span>{{ folder.path }}</span>
        <button
          type="button"
          :disabled="!ready || saving"
          :aria-label="t('settings.privacy.removeFolder', { path: folder.path })"
          @click="removeIgnoredFolder(folder.id)"
        ><AppIcon name="close" :size="12" /></button>
      </li>
    </ul>
    <p v-else-if="ready && !legacyIgnoredCount">当前未排除任何文件夹。</p>
    <p v-if="legacyIgnoredCount">{{ t('settings.privacy.legacyCount', { count: legacyIgnoredCount }) }}</p>
    <div v-if="error || folderError" class="filter-feedback">
      <p role="alert">{{ error || folderError }}</p>
      <button type="button" :disabled="loading || saving" @click="load">{{ t('settings.privacy.reload') }}</button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { AppIcon } from "../sdk/ui";
import CustomSelect, { type CustomSelectOption } from "../core/CustomSelect.vue";
import { optionsService, SEARCH_IGNORED_BOOKMARK_FOLDERS_STORAGE_KEY, type IgnoredBookmarkFolder } from "../services/options.service";
import { ignoredFolderId } from "../settings/entry-preferences";
import { t } from "../i18n";
import { readExtensionStorage } from "../core/storage-repo";
import { readBookmarkBoard } from "../bookmarks/board-data";

const key = SEARCH_IGNORED_BOOKMARK_FOLDERS_STORAGE_KEY;
const storedFolders = ref<unknown[]>();
const availableFolders = ref<IgnoredBookmarkFolder[]>([]);
const selectedFolderToAdd = ref("");
const loading = ref(false);
const saving = ref(false);
const ready = ref(false);
const error = ref("");
const folderError = ref("");
const ignoredFolders = computed(() => storedFolders.value ?? []);
const availableFolderOptions = computed<CustomSelectOption[]>(() => {
  const excludedIds = new Set(ignoredFolders.value.map(ignoredFolderId));
  return availableFolders.value
    .filter(folder => !excludedIds.has(folder.id))
    .map(folder => ({ value: folder.id, label: folder.path }));
});

async function load() {
  loading.value = true;
  ready.value = false;
  error.value = "";
  folderError.value = "";
  selectedFolderToAdd.value = "";
  const [saved, tree] = await Promise.allSettled([readExtensionStorage([key]), readBookmarkBoard()]);
  if (saved.status === "fulfilled" && (saved.value[key] === undefined || Array.isArray(saved.value[key]))) {
    storedFolders.value = saved.value[key] as unknown[] | undefined;
    ready.value = true;
  } else {
    error.value = t('settings.privacy.loadError');
  }
  if (tree.status === "fulfilled") {
    availableFolders.value = optionsService.collectBookmarkFolders(tree.value[0]);
  } else {
    availableFolders.value = [];
    folderError.value = t('settings.privacy.folderError');
  }
  loading.value = false;
}

onMounted(load);

const visibleIgnoredFolders = computed(() =>
  ignoredFolders.value.flatMap((value, index) => {
    const id = ignoredFolderId(value);
    if (id === undefined) return [];
    const folder = value as Record<string, unknown>;
    const path = typeof folder.path === "string" && folder.path
      ? folder.path
      : typeof folder.title === "string" && folder.title ? folder.title : id;
    return [{ id, path, rowKey: `${id}:${index}` }];
  })
);

const legacyIgnoredCount = computed(() => ignoredFolders.value.length - visibleIgnoredFolders.value.length);

function addIgnoredFolder() {
  const folder = availableFolders.value.find(item => item.id === selectedFolderToAdd.value);
  if (!folder || ignoredFolders.value.some(item => ignoredFolderId(item) === folder.id)) return;
  void saveIgnoredFolders([...ignoredFolders.value, folder]);
}

function removeIgnoredFolder(id: string) {
  void saveIgnoredFolders(ignoredFolders.value.filter(item => ignoredFolderId(item) !== id));
}

async function saveIgnoredFolders(next: unknown[]) {
  if (!ready.value || saving.value) return;
  saving.value = true;
  error.value = "";
  try {
    const accepted = await optionsService.saveSettings({ [key]: next }, { [key]: storedFolders.value });
    storedFolders.value = accepted[key];
    selectedFolderToAdd.value = "";
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : t('settings.privacy.saveError');
    ready.value = false;
  } finally {
    saving.value = false;
  }
}
</script>

<style scoped>
.bookmark-filter {
  display: grid;
  gap: 10px;
}

.bookmark-filter h3,
.bookmark-filter p,
.bookmark-filter ul {
  margin: 0;
}

.bookmark-filter h3 {
  color: var(--heading);
  font-size: 13px;
}

.bookmark-filter p {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.45;
}

.filter-controls,
.filter-feedback,
.bookmark-filter li {
  display: flex;
  align-items: center;
  gap: 8px;
}

.filter-controls {
  flex-wrap: wrap;
}

.filter-controls > :first-child {
  flex: 1 1 170px;
  min-width: 0;
}

.bookmark-filter button {
  flex: none;
  padding: 6px 8px;
  border: 1px solid var(--border);
  border-radius: 6px;
  color: var(--text);
  background: var(--panel);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}

.bookmark-filter button:hover:not(:disabled) {
  background: var(--surface-hover);
}

.bookmark-filter button:disabled {
  opacity: 0.55;
  cursor: default;
}

.bookmark-filter ul {
  display: grid;
  gap: 6px;
  padding: 0;
  list-style: none;
}

.bookmark-filter li {
  justify-content: space-between;
  padding: 6px 8px;
  border-radius: 6px;
  background: var(--surface);
  color: var(--text);
  font-size: 12px;
  overflow-wrap: anywhere;
}
</style>
