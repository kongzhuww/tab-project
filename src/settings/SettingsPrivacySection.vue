<template>
  <section class="settings-panel">
    <header class="panel-head">
      <span class="panel-index">04</span>
      <div>
        <h2>{{ t('settings.privacy.title') }}</h2>
        <p>{{ t('settings.privacy.desc') }}</p>
      </div>
    </header>

    <div class="fields-grid">
      <div class="field full-width">
        <label>{{ t('settings.privacy.filterLabel') }} <em>SEARCH FILTER</em></label>
        <div style="display:flex;gap:10px;align-items:center;">
          <CustomSelect
            v-model="selectedFolderToAdd"
            :options="availableFolderOptions"
            :placeholder="availableFolders.length ? t('settings.privacy.selectPlaceholder') : t('settings.privacy.reading')"
            size="md"
            style="flex:1;"
          />
          <button type="button" class="btn-secondary" :disabled="!selectedFolderToAdd" @click="addIgnoredFolder">{{ t('settings.privacy.addFolder') }}</button>
        </div>

        <div class="ignored-folders-list" style="margin-top: 14px;">
          <div v-for="folder in visibleIgnoredFolders" :key="folder.rowKey" class="ignored-folder-row">
            <span class="folder-path">{{ folder.path }}</span>
            <button type="button" class="icon-btn-danger" @click="removeIgnoredFolder(folder.id)">✕</button>
          </div>
          <p v-if="legacyIgnoredCount" class="hint">{{ t('settings.privacy.legacyCount', { count: legacyIgnoredCount }) }}</p>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import CustomSelect, { type CustomSelectOption } from "../core/CustomSelect.vue";
import { SEARCH_IGNORED_BOOKMARK_FOLDERS_STORAGE_KEY } from "../services/options.service";
import { ignoredFolderId } from "./entry-preferences";
import { t } from "../i18n";
import { useSettingsSession } from "./settings-session";

const { availableFolders, ignoredFolders, handleSave } = useSettingsSession();

const selectedFolderToAdd = ref("");

const availableFolderOptions = computed<CustomSelectOption[]>(() => {
  return availableFolders.value.map(f => ({
    value: f.id,
    label: f.path,
    icon: "📁",
  }));
});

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
  const f = availableFolders.value.find((x) => x.id === selectedFolderToAdd.value);
  if (!f) return;
  if (!ignoredFolders.value.some((x) => ignoredFolderId(x) === f.id)) {
    ignoredFolders.value.push(f);
    void saveIgnoredFolders();
  }
  selectedFolderToAdd.value = "";
}

function removeIgnoredFolder(id: string) {
  ignoredFolders.value = ignoredFolders.value.filter((x) => ignoredFolderId(x) !== id);
  void saveIgnoredFolders();
}

async function saveIgnoredFolders() {
  await handleSave(false, false, [SEARCH_IGNORED_BOOKMARK_FOLDERS_STORAGE_KEY]);
}
</script>
