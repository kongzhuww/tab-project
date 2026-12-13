<script setup lang="ts">
import { onMounted, ref } from 'vue';
import AppIcon from '../components/AppIcon.vue';
import { AppSwitch } from '../sdk/ui';
import { appDialog } from '../core/app-dialog.store';
import { webdavVault } from '../services/webdav-vault';
import { autoSyncEnabled, setAutoSyncEnabled } from '../services/webdav-baseline';
import { isWallpaperBlobSyncEnabled, setWallpaperBlobSyncEnabled } from '../services/webdav-blobs';
import { isImageLibrarySyncEnabled, setImageLibrarySyncEnabled } from '../services/image-library-sync';

const props = defineProps<{ webdavPassword?: string; disabled?: boolean }>();
const emit = defineEmits<{ changed: [] }>();

const password = ref('');
const confirmation = ref('');
const remember = ref(true);
const encryptionEnabled = ref(false);
const syncCredentials = ref(false);
const configured = ref(false);
const autoSync = ref(false);
const syncWallpaperBlobs = ref(false);
const syncImageLibrary = ref(false);
const expanded = ref(false);
const ready = ref(false);
const busy = ref(false);
const message = ref('');

async function refresh() {
  try {
    encryptionEnabled.value = await webdavVault.isEncryptionEnabled();
    configured.value = Boolean(await webdavVault.get());
    syncCredentials.value = encryptionEnabled.value ? await webdavVault.isCredentialsSyncEnabled() : false;
    autoSync.value = await autoSyncEnabled();
    syncWallpaperBlobs.value = await isWallpaperBlobSyncEnabled();
    syncImageLibrary.value = await isImageLibrarySyncEnabled();
    expanded.value = encryptionEnabled.value && !configured.value;
    ready.value = true;
  } catch {
    expanded.value = false;
    message.value = '无法读取本机同步选项，请检查浏览器存储。';
  }
}

async function toggleEncryption() {
  if (!ready.value || busy.value || props.disabled) return;
  const target = encryptionEnabled.value;
  if (!target) {
    const confirmed = await appDialog.confirm({
      title: '关闭备份加密',
      message: '关闭后，同步将以普通 JSON 上传（不再包含 GitHub / Todoist 等 API 凭据，它们仅保存在本机「账号与连接」）。如果云端当前为加密备份，可先开启「强行覆盖」重置云端。确定关闭吗？',
      confirmText: '确认关闭',
      danger: false
    });
    if (!confirmed) {
      encryptionEnabled.value = true;
      return;
    }
    busy.value = true;
    message.value = '';
    try {
      await webdavVault.setEncryptionEnabled(false);
      syncCredentials.value = false;
      expanded.value = false;
      message.value = '已关闭备份加密（普通配置明文同步，API 凭据仅留在本机）。';
      emit('changed');
    } catch {
      encryptionEnabled.value = true;
      message.value = '关闭加密未确认，请重试。';
    } finally {
      busy.value = false;
    }
    return;
  }

  busy.value = true;
  message.value = '';
  try {
    await webdavVault.setEncryptionEnabled(true);
    configured.value = Boolean(await webdavVault.get());
    expanded.value = !configured.value;
    message.value = configured.value
      ? '已开启备份加密（使用当前已保存口令）。'
      : '已开启备份加密，请设置至少 8 位的加密口令并保存。';
    emit('changed');
  } catch {
    encryptionEnabled.value = false;
    message.value = '开启加密未确认，请重试。';
  } finally {
    busy.value = false;
  }
}

async function updateSyncCredentials() {
  if (!ready.value || busy.value || props.disabled || !encryptionEnabled.value) return;
  if (syncCredentials.value) {
    const ok = await appDialog.confirm({
      title: '开启账号凭据同步',
      message: '仅建议在多台个人可信设备间使用，且必须保持备份加密开启。同步内容包含 GitHub / Todoist 等访问令牌。确认开启吗？',
      confirmText: '确认开启',
      danger: false
    });
    if (!ok) {
      syncCredentials.value = false;
      return;
    }
  }
  busy.value = true;
  try {
    await webdavVault.setCredentialsSyncEnabled(syncCredentials.value);
    message.value = syncCredentials.value
      ? '已开启账号与 API 凭据加密同步。'
      : '已关闭账号凭据同步（API 凭据仅保留在本机）。';
    emit('changed');
  } catch (e: any) {
    syncCredentials.value = !syncCredentials.value;
    message.value = e?.message || '设置未确认，请重试。';
  } finally {
    busy.value = false;
  }
}

async function save() {
  if (busy.value || props.disabled || !ready.value) return;
  if (password.value.length < 8) { message.value = '备份口令至少需要 8 个字符。'; return; }
  if (password.value !== confirmation.value) { message.value = '两次输入的备份口令不一致。'; return; }
  if (props.webdavPassword && password.value === props.webdavPassword) { message.value = '备份口令需与 WebDAV 应用密码不同。'; return; }
  if (configured.value && !(await appDialog.confirm({
    title: '更换备份口令',
    message: '确定替换本机已记住的备份口令吗？若新口令与云端旧备份不同，仍需原口令才能解密旧备份。',
    confirmText: '确认更换',
    danger: false
  }))) return;
  busy.value = true;
  message.value = '';
  try {
    await webdavVault.remember(password.value, remember.value);
    await webdavVault.setCredentialsSyncEnabled(syncCredentials.value);
    password.value = '';
    confirmation.value = '';
    encryptionEnabled.value = true;
    configured.value = true;
    expanded.value = false;
    message.value = '口令已保存，备份将端到端加密后上传。';
    emit('changed');
  } catch {
    message.value = '口令保存未确认，请检查浏览器存储后重试。';
  } finally {
    busy.value = false;
  }
}

async function forget() {
  if (busy.value || props.disabled) return;
  if (!(await appDialog.confirm({
    title: '忘记本机口令',
    message: '只会清除这台设备记住的备份口令，不会删除云端文件。如需直接免口令同步，可在下方关闭「备份加密」开关。确认清除吗？',
    confirmText: '确认清除',
    danger: true
  }))) return;
  busy.value = true;
  message.value = '';
  try {
    await webdavVault.forget();
    configured.value = false;
    expanded.value = encryptionEnabled.value;
    password.value = '';
    confirmation.value = '';
    message.value = '已清除本机口令。';
    emit('changed');
  } catch {
    message.value = '清除未确认，请检查浏览器存储后重试。';
  } finally {
    busy.value = false;
  }
}

async function updateAuto() {
  if (!ready.value || busy.value || props.disabled) return;
  if (autoSync.value && encryptionEnabled.value && !configured.value) {
    autoSync.value = false;
    message.value = '当前已开启备份加密，请先设置并保存口令后再开启自动同步。';
    return;
  }
  busy.value = true;
  try {
    await setAutoSyncEnabled(autoSync.value);
    message.value = autoSync.value ? '已开启自动同步（启动、每 15 分钟与修改防抖）。' : '已关闭自动同步。';
  } catch {
    autoSync.value = !autoSync.value;
    message.value = '自动同步设置未确认，请重试。';
  } finally {
    busy.value = false;
  }
}

async function updateBlobSync() {
  if (!ready.value || busy.value || props.disabled) return;
  busy.value = true;
  try {
    await setWallpaperBlobSyncEnabled(syncWallpaperBlobs.value);
    message.value = syncWallpaperBlobs.value
      ? '已开启壁纸文件同步（≤14 MB 单文件，14–64 MB 自动分片并按内容去重）。'
      : '已关闭壁纸文件同步（仅同步配置）。';
  } catch {
    syncWallpaperBlobs.value = !syncWallpaperBlobs.value;
    message.value = '壁纸同步设置未确认，请重试。';
  } finally {
    busy.value = false;
  }
}

async function updateImageLibrarySync() {
  if (!ready.value || busy.value || props.disabled) return;
  if (syncImageLibrary.value && !(await appDialog.confirm({
    title: '同步图片库原图',
    message: '将上传当前已索引图库的原图和虚拟文件夹（单张最多 14 MB）。未开启备份加密时，图片将以未加密附件保存。云端下载会恢复到扩展内部图库，不写入本机文件夹；两端同时修改时需选择保留哪一端。确认开启吗？',
    confirmText: '开启图片同步', danger: false
  }))) { syncImageLibrary.value = false; return; }
  busy.value = true;
  try {
    await setImageLibrarySyncEnabled(syncImageLibrary.value);
    message.value = syncImageLibrary.value ? '已开启图片库同步。请先手动同步一次；换设备时也需开启此选项。' : '已关闭图片库同步；不会删除已有云端附件。';
    emit('changed');
  } catch {
    syncImageLibrary.value = !syncImageLibrary.value;
    message.value = '图片库同步设置未确认，请重试。';
  } finally { busy.value = false; }
}

onMounted(() => void refresh());
</script>

<template>
  <section class="vault-section" aria-label="备份加密与同步选项">
    <!-- 1. 备份加密总开关 -->
    <div class="vault-summary-row">
      <div class="vault-lead">
        <span class="vault-icon-badge" :class="{ 'is-off': !encryptionEnabled }">
          <AppIcon name="shield-check" :size="16" />
        </span>
        <div class="vault-copy">
          <strong>备份加密</strong>
          <span class="vault-meta">
            <template v-if="!encryptionEnabled">
              已关闭 · 普通配置明文同步，API 与账号凭据仅保留在本机「账号与连接」
            </template>
            <template v-else-if="configured">
              已开启 · 口令已就绪{{ syncCredentials ? ' · 含账号凭据' : ' · 不含 API 凭据' }}
            </template>
            <template v-else>
              已开启 · 请在下方设置至少 8 位的加密口令
            </template>
          </span>
        </div>
      </div>

      <div class="vault-header-controls">
        <button
          v-if="encryptionEnabled && configured"
          type="button"
          class="btn-secondary sync-sm-btn"
          :disabled="busy || disabled"
          @click="expanded = !expanded"
        >
          {{ expanded ? '收起口令' : '口令与选项' }}
        </button>
        <AppSwitch
          v-model="encryptionEnabled"
          :disabled="busy || disabled || !ready"
          aria-label="开启备份加密"
          :title="encryptionEnabled ? '点击关闭备份加密' : '点击开启备份加密'"
          @change="toggleEncryption"
        />
      </div>
    </div>

    <!-- 2. 加密开启时：口令与凭据同步配置 -->
    <div v-if="encryptionEnabled && (expanded || !configured)" class="vault-editor">
      <div class="vault-inputs">
        <input v-model="password" :disabled="busy || disabled" type="password" autocomplete="new-password" :placeholder="configured ? '输入新口令以替换（至少 8 位）' : '设置备份口令（至少 8 位）'" aria-label="备份口令" />
        <input v-model="confirmation" :disabled="busy || disabled" type="password" autocomplete="new-password" placeholder="再次输入确认" aria-label="确认备份口令" />
      </div>
      <div class="vault-options-list">
        <AppSwitch v-model="remember" size="sm" :disabled="busy || disabled" aria-label="在此设备上记住口令">
          在此设备上记住口令（重启浏览器后无需重输）
        </AppSwitch>
        <AppSwitch
          v-model="syncCredentials"
          size="sm"
          :disabled="busy || disabled || !ready || !configured"
          aria-label="同时加密同步账号与 API 凭据"
          @change="updateSyncCredentials"
        >
          同时加密同步账号与 API 凭据（GitHub / Todoist 等；默认关闭，建议仅本机保存）
        </AppSwitch>
      </div>
      <div class="vault-actions">
        <button v-if="!ready && message" type="button" class="btn-secondary sync-sm-btn" :disabled="busy || disabled" @click="message=''; refresh()">重试读取</button>
        <button type="button" class="btn-primary sync-sm-btn" :disabled="busy || disabled || !ready" @click="save">{{ configured ? '更新口令' : '保存口令' }}</button>
        <button v-if="configured" type="button" class="btn-secondary vault-danger-btn sync-sm-btn" :disabled="busy || disabled" @click="forget">忘记本机口令</button>
      </div>
    </div>

    <!-- 通用同步开关；二进制资料需明确同意，不随配置备份默认上传。 -->
    <div class="vault-common-options">
      <AppSwitch
        v-model="autoSync"
        size="sm"
        :disabled="busy || disabled || !ready"
        aria-label="开启自动同步"
        @change="updateAuto"
      >
        开启自动同步（启动、每 15 分钟与修改防抖，遇冲突暂停）
      </AppSwitch>
      <AppSwitch
        v-model="syncWallpaperBlobs"
        size="sm"
        :disabled="busy || disabled || !ready"
        aria-label="同步自定义壁纸文件"
        @change="updateBlobSync"
      >
        同步自定义壁纸文件（≤14 MB 单文件，14–64 MB 分片去重）
      </AppSwitch>
      <AppSwitch v-model="syncImageLibrary" size="sm" :disabled="!ready || busy || disabled" aria-label="同步图片库原图" @change="updateImageLibrarySync">
        同步图片库原图与文件夹（≤14 MB/张；下载恢复到扩展内部图库）
      </AppSwitch>
    </div>

    <p v-if="message" role="status" class="vault-hint">{{ message }}</p>
  </section>
</template>

<style scoped>
.vault-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.vault-summary-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.vault-lead {
  display: flex;
  align-items: center;
  gap: 11px;
  min-width: 0;
  flex: 1;
}
.vault-icon-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  border-radius: 9px;
  background: color-mix(in srgb, #10b981 12%, var(--surface));
  border: 1px solid color-mix(in srgb, #10b981 26%, var(--border));
  color: #10b981;
  transition: all 0.16s ease;
}
.vault-icon-badge.is-off {
  background: var(--surface);
  border-color: var(--border);
  color: var(--muted);
}
.vault-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.vault-copy strong {
  font-size: 13px;
  font-weight: 650;
  color: var(--heading);
}
.vault-meta {
  font-size: 11.5px;
  color: var(--muted);
  line-height: 1.4;
}
.vault-header-controls {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
.vault-switch {
  position: relative;
  display: inline-flex;
  align-items: center;
  width: 38px;
  height: 22px;
  cursor: pointer;
}
.vault-switch input {
  position: absolute;
  inset: 0;
  opacity: 0;
  margin: 0;
  cursor: pointer;
}
.vault-switch-track {
  position: relative;
  width: 38px;
  height: 22px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--muted) 32%, var(--surface));
  border: 1px solid var(--border);
  transition: background 0.18s ease, border-color 0.18s ease;
}
.vault-switch-track::after {
  content: "";
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.22);
  transition: transform 0.18s ease;
}
.vault-switch input:checked + .vault-switch-track {
  background: #10b981;
  border-color: #059669;
}
.vault-switch input:checked + .vault-switch-track::after {
  transform: translateX(16px);
}
.vault-editor {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  border-radius: 10px;
  background: var(--surface);
  border: 1px solid var(--border);
}
.vault-hint {
  margin: 0;
  line-height: 1.5;
  color: var(--muted);
  font-size: 11.5px;
}
.vault-inputs {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.vault-inputs input {
  width: 100%;
  box-sizing: border-box;
  min-height: 35px;
  padding: 7px 11px;
  border: 1px solid var(--border);
  border-radius: 9px;
  background: var(--panel);
  color: var(--heading);
  font: inherit;
  font-size: 12.5px;
  outline: none;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}
.vault-inputs input:focus {
  border-color: var(--window-focus-color, #0ea5e9);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--window-focus-color, #0ea5e9) 14%, transparent);
}
.vault-options-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.vault-common-options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;
  padding-top: 2px;
}
.vault-option {
  display: inline-flex;
  align-items: center;
  justify-content: flex-start;
  gap: 7px;
  margin: 0;
  font-size: 12px;
  color: var(--text);
  cursor: pointer;
}
.vault-option input {
  flex: none;
  margin: 0;
  width: 15px;
  height: 15px;
  accent-color: #0284c7;
  cursor: pointer;
}
.vault-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.vault-danger-btn:hover:not(:disabled) {
  border-color: rgba(239, 68, 68, 0.45);
  color: #ef4444;
}
@media (max-width: 640px) {
  .vault-inputs {
    grid-template-columns: 1fr;
  }
}
</style>
