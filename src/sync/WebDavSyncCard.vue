<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import BackupEncryptionSettings from "./BackupEncryptionSettings.vue";
import { compareLocalAndRemote } from "../services/sync-diff";
import {
  BACKUP_MODULES,
  NON_SENSITIVE_BACKUP_MODULE_IDS,
  type BackupModuleId
} from "../services/sync-schema";
import {
  createSyncBackup,
  previewSyncBackup,
  readSyncSettings,
  restoreSyncBackup,
  type SyncBackupPreview
} from "../services/sync.service";
import { formatBackpackOverwritePrompt, webDavService } from "../services/webdav.service";
import { loadWebDavSettings, saveWebDavSettings, toWebDavConfig, type WebDavSettings } from "./settings";
import { ensureOriginPermission } from "../core/origin-permissions";

const emit = defineEmits<{
  notify: [message: string, isError?: boolean];
}>();

const webdavDraft = reactive<WebDavSettings>({
  webdavUrl: "https://dav.jianguoyun.com/dav/LogicWeaver/",
  webdavUsername: "",
  webdavPassword: "",
  webdavFilename: "logicweaver-settings.json"
});
const webdavInitial = ref<WebDavSettings>({ ...webdavDraft });
const webdavStatusMsg = ref("");
const webdavBusy = ref(false);
const localBackupMsg = ref("");
const localBackupError = ref(false);
const localExportFilename = ref("");
const remoteSyncMeta = ref<any>(null);

const showModularExport = ref(false);
const selectedExportModules = ref<BackupModuleId[]>([...NON_SENSITIVE_BACKUP_MODULE_IDS]);

interface PendingImportState {
  fileName: string;
  rawData: unknown;
  preview: SyncBackupPreview;
  selectedModules: BackupModuleId[];
}
const pendingImport = ref<PendingImportState | null>(null);
const importBusy = ref(false);

function formatTimeAgo(dateStr: string): string {
  try {
    const delta = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
    if (delta < 60) return "刚刚";
    if (delta < 3600) return `${Math.floor(delta / 60)} 分钟前`;
    if (delta < 86400) return `${Math.floor(delta / 3600)} 小时前`;
    return `${Math.floor(delta / 86400)} 天前`;
  } catch {
    return dateStr;
  }
}

async function ensureWebDavOrigin(request = true): Promise<boolean> {
  const targetUrl = toWebDavConfig(webdavDraft).url;
  const granted = await ensureOriginPermission(targetUrl, { request, label: "WebDAV 服务器地址" });
  if (!granted && request) {
    webdavStatusMsg.value = "✕ 未授予该 WebDAV 域名的网络访问权限，未发起请求";
  }
  return granted;
}

async function handleInspectRemoteSync(silent = false) {
  if (webdavBusy.value) return;
  if (!silent) {
    webdavBusy.value = true;
    webdavStatusMsg.value = "正在读取云端最新修改动态…";
  }
  try {
    if (!(await ensureWebDavOrigin(!silent))) return;
    const config = toWebDavConfig(webdavDraft);
    const res = await webDavService.download(config);
    if (res.ok && res.data) {
      const data = res.data;
      const remoteSettings = data.settings || data;
      const localSettings = await readSyncSettings();
      const summaries = compareLocalAndRemote(localSettings, remoteSettings);

      remoteSyncMeta.value = {
        deviceName: data.deviceName || (data.clientDevice === "macOS" ? "Mac" : "Windows PC"),
        clientDevice: data.clientDevice || "PC",
        exportedAt: data.exportedAt,
        timeAgo: data.exportedAt ? formatTimeAgo(data.exportedAt) : "未知时间",
        changeSummary: summaries
      };
      if (!silent) {
        webdavStatusMsg.value = `✓ 已获取云端设备动态（来自 ${remoteSyncMeta.value.deviceName}，${remoteSyncMeta.value.timeAgo}）`;
      }
    } else if (!silent) {
      webdavStatusMsg.value = `✕ 读取失败: ${res.error || "云端无有效记录"}`;
    }
  } catch (e: any) {
    if (!silent) webdavStatusMsg.value = `✕ 异常: ${e.message}`;
  } finally {
    if (!silent) webdavBusy.value = false;
  }
}

async function initWebDav() {
  try {
    const s = await loadWebDavSettings();
    webdavInitial.value = { ...s };
    Object.assign(webdavDraft, s);
    if (webdavDraft.webdavUrl && webdavDraft.webdavUsername && webdavDraft.webdavPassword) {
      void handleInspectRemoteSync(true);
    }
  } catch {}
}

async function handleSaveWebDav() {
  if (webdavBusy.value) return;
  webdavBusy.value = true;
  webdavStatusMsg.value = "";
  try {
    if (!(await ensureWebDavOrigin(true))) return;
    await saveWebDavSettings(webdavDraft, webdavInitial.value);
    webdavInitial.value = { ...webdavDraft };
    webdavStatusMsg.value = "✓ WebDAV 连接设置已保存";
    emit("notify", "WebDAV 连接设置已保存");
  } catch (e: any) {
    webdavStatusMsg.value = `保存失败: ${e.message || "请检查URL格式"}`;
  } finally {
    webdavBusy.value = false;
  }
}

async function handleTestWebDav() {
  if (webdavBusy.value) return;
  webdavBusy.value = true;
  webdavStatusMsg.value = "正在连接 WebDAV 服务器…";
  try {
    if (!(await ensureWebDavOrigin(true))) return;
    const config = toWebDavConfig(webdavDraft);
    const res = await webDavService.testConnection(config);
    if (res.ok) {
      webdavStatusMsg.value = "✓ WebDAV 连接成功！服务器响应正常。";
      emit("notify", "WebDAV 连通性测试通过！");
    } else {
      webdavStatusMsg.value = `✕ 连接失败: ${res.message || "请检查服务器地址与密码"}`;
    }
  } catch (e: any) {
    webdavStatusMsg.value = `✕ 测试异常: ${e.message}`;
  } finally {
    webdavBusy.value = false;
  }
}

async function handlePushWebDav(mergeMode = false) {
  if (webdavBusy.value) return;
  if (mergeMode && !confirm("当前合并会对 GitHub 分组等集合做并集融合（不会识别旧设备上的删除操作），背包、RSS、音乐或数字员工存在差异时将提示拦截。请先备份两端数据；确定继续合并上传吗？")) return;
  webdavBusy.value = true;
  webdavStatusMsg.value = mergeMode ? "正在与云端合并并上传…" : "正在上传本地配置到云端…";
  let shouldRefreshRemote = false;
  try {
    if (!(await ensureWebDavOrigin(true))) return;
    const config = toWebDavConfig(webdavDraft);
    let res = await webDavService.pushCurrentConfig(config, { mergeRemote: mergeMode });
    if (!mergeMode && !res.ok && res.missingCloudBackpack) {
      if (confirm(formatBackpackOverwritePrompt(res.backpackDiff))) {
        webdavStatusMsg.value = "正在按本机当前背包状态覆盖上传到云端…";
        res = await webDavService.pushCurrentConfig(config, { mergeRemote: false, allowBackpackOverwrite: true });
      }
    }
    if (res.ok) {
      webdavStatusMsg.value = mergeMode
        ? `✓ 已合并并上传云端（${res.byteLength || 0} 字节）；本机未自动覆盖，可选择合并云端到本地。`
        : `✓ 上传成功！已将当前本地配置保存至云端 (${res.byteLength || 0} 字节)`;
      if (!res.baselineRecorded) webdavStatusMsg.value += " 但两端未完全一致或服务器未提供 ETag，自动同步基准未建立；请手动核对。";
      emit("notify", mergeMode ? "已合并上传至云端，本机未自动覆盖。" : "已成功上传至云端备份！");
      shouldRefreshRemote = true;
    } else {
      webdavStatusMsg.value = `✕ 上传失败: ${res.error || "请检查写入权限"}`;
    }
  } catch (e: any) {
    webdavStatusMsg.value = `✕ 上传异常: ${e.message}`;
  } finally {
    webdavBusy.value = false;
  }
  if (shouldRefreshRemote) void handleInspectRemoteSync(true);
}

async function handleMigrateWebDav() {
  if (webdavBusy.value) return;
  if (!confirm("这会读取并合并旧版明文备份，然后将同名云端文件替换为加密备份。请先在 WebDAV 保存旧文件的副本；服务器历史版本可能仍保留明文。合并不会识别旧设备上的删除操作，确认迁移吗？")) return;
  webdavBusy.value = true;
  webdavStatusMsg.value = "正在合并旧备份并加密…";
  let shouldRefreshRemote = false;
  try {
    if (!(await ensureWebDavOrigin(true))) return;
    const result = await webDavService.pushCurrentConfig(toWebDavConfig(webdavDraft), { mergeRemote: true, migrateLegacy: true });
    webdavStatusMsg.value = result.ok
      ? `✓ 已迁移并加密；请检查云端历史版本是否仍含明文。${result.baselineRecorded ? "" : " 两端未完全一致，自动同步基准未建立，请手动核对。"}`
      : `✕ 迁移失败：${result.error || "未确认上传"}`;
    shouldRefreshRemote = result.ok;
  } catch {
    webdavStatusMsg.value = "✕ 迁移未确认，请先检查云端状态，不要重复上传。";
  } finally {
    webdavBusy.value = false;
  }
  if (shouldRefreshRemote) void handleInspectRemoteSync(true);
}

async function handlePullWebDav(mergeMode = true) {
  if (webdavBusy.value) return;
  const promptText = mergeMode
    ? "确定合并云端到本地吗？GitHub 分组与通用偏好将与云端合并（不会识别旧设备的删除操作），背包、RSS、音乐或数字员工若存在差异会提示保护。请先备份两端数据。"
    : "确定用云端覆盖本地配置吗？云端包含的提示词和文章也会覆盖本地对应数据；本机已有账号连接会保留。请先备份当前数据。";
  if (!confirm(promptText)) return;
  webdavBusy.value = true;
  webdavStatusMsg.value = mergeMode ? "正在合并云端到本地…" : "正在用云端全量覆盖本地…";
  let shouldRefreshRemote = false;
  try {
    if (!(await ensureWebDavOrigin(true))) return;
    const config = toWebDavConfig(webdavDraft);
    const res = await webDavService.pullCurrentConfig(config, { merge: mergeMode });
    if (res.ok) {
      webdavStatusMsg.value = mergeMode
        ? "✓ 合并成功！已无损融合云端配置。请刷新页面查看。"
        : `✓ 覆盖成功！已还原 ${res.restoredCount || 0} 项配置。请刷新页面查看。`;
      if (res.credentialResult === "restored") webdavStatusMsg.value += " 历史备份凭据已恢复。";
      if (res.credentialResult === "kept") webdavStatusMsg.value += " 已保留本机原有凭据。";
      if (!res.baselineRecorded) webdavStatusMsg.value += " 两端未完全一致或服务器未提供 ETag，自动同步基准未建立；请手动核对。";
      emit("notify", mergeMode ? "已成功合并云端配置！" : `覆盖成功！已还原 ${res.restoredCount || 0} 项配置`);
      shouldRefreshRemote = true;
    } else {
      webdavStatusMsg.value = `✕ ${mergeMode ? "合并失败" : "覆盖失败"}: ${res.error || "未在服务器找到对应备份文件"}`;
    }
  } catch (e: any) {
    webdavStatusMsg.value = `✕ 操作异常: ${e.message}`;
  } finally {
    webdavBusy.value = false;
  }
  if (shouldRefreshRemote) void handleInspectRemoteSync(true);
}

function resolveLocalExportFilename(defaultName: string): string {
  const cleaned = localExportFilename.value
    .trim()
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "-")
    .replace(/^\.+/, "");
  if (!cleaned) return defaultName;
  return /\.json$/i.test(cleaned) ? cleaned : `${cleaned}.json`;
}

function triggerJsonDownload(data: unknown, fileName: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

async function handleExportLocalJson() {
  if (!confirm("完整本地 JSON 不加密，可能包含 GitHub、Todoist 等凭据。请只保存到可信位置，不要分享。确认导出吗？")) return;
  localBackupError.value = false;
  try {
    const rawSettings = await readSyncSettings();
    const backup = await createSyncBackup(rawSettings);
    const defaultName = `tab-project-backup-${new Date().toISOString().slice(0, 10)}.json`;
    const fileName = resolveLocalExportFilename(defaultName);
    triggerJsonDownload(backup, fileName);
    localBackupMsg.value = `✓ 完整本地备份已导出（${fileName}）！`;
    emit("notify", "本地配置快照已成功导出");
  } catch (e: any) {
    localBackupError.value = true;
    localBackupMsg.value = `导出失败: ${e.message}`;
  }
}

function toggleExportModule(id: BackupModuleId) {
  const idx = selectedExportModules.value.indexOf(id);
  if (idx >= 0) selectedExportModules.value.splice(idx, 1);
  else selectedExportModules.value.push(id);
}

function selectExportPreset(preset: "non-sensitive" | "all" | "none") {
  if (preset === "non-sensitive") selectedExportModules.value = [...NON_SENSITIVE_BACKUP_MODULE_IDS];
  else if (preset === "all") selectedExportModules.value = BACKUP_MODULES.map((m) => m.id);
  else selectedExportModules.value = [];
}

async function handleExportModularJson() {
  if (!selectedExportModules.value.length) {
    localBackupError.value = true;
    localBackupMsg.value = "请至少选择一个要导出的模块。";
    return;
  }
  const includesCredentials = selectedExportModules.value.includes("credentials");
  if (includesCredentials && !confirm("已勾选「账号连接与凭据」，导出文件将包含明文 Token，请勿分享给他人。确认导出吗？")) {
    return;
  }
  localBackupError.value = false;
  try {
    const rawSettings = await readSyncSettings();
    const backup = await createSyncBackup(rawSettings, undefined, { modules: selectedExportModules.value });
    if (!Object.keys(backup.settings).length) {
      localBackupError.value = true;
      localBackupMsg.value = "所选模块当前暂无可导出的数据。";
      return;
    }
    const tag = selectedExportModules.value.length === 1 ? selectedExportModules.value[0] : `${selectedExportModules.value.length}modules`;
    const defaultName = `tab-project-${tag}-${new Date().toISOString().slice(0, 10)}.json`;
    const fileName = resolveLocalExportFilename(defaultName);
    triggerJsonDownload(backup, fileName);
    localBackupMsg.value = `✓ 已按模块导出 ${fileName}（${selectedExportModules.value.length} 个模块，${Object.keys(backup.settings).length} 项配置）！`;
    emit("notify", "分模块备份已成功导出");
  } catch (e: any) {
    localBackupError.value = true;
    localBackupMsg.value = `分模块导出失败: ${e.message}`;
  }
}

async function handleImportLocalJson(event: Event) {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;
  localBackupError.value = false;
  localBackupMsg.value = "";
  try {
    const text = await file.text();
    const data = JSON.parse(text);
    const preview = await previewSyncBackup(data);
    if (!preview.modules.length) {
      throw new Error("备份文件中未检测到可识别的模块数据");
    }
    pendingImport.value = {
      fileName: file.name,
      rawData: data,
      preview,
      selectedModules: preview.modules.filter((m) => !m.sensitive).map((m) => m.id)
    };
  } catch (e: any) {
    pendingImport.value = null;
    localBackupError.value = true;
    localBackupMsg.value = `预检失败: ${e.message || "文件格式不匹配"}`;
  } finally {
    target.value = "";
  }
}

function toggleImportModule(id: BackupModuleId) {
  if (!pendingImport.value) return;
  const list = pendingImport.value.selectedModules;
  const idx = list.indexOf(id);
  if (idx >= 0) list.splice(idx, 1);
  else list.push(id);
}

async function confirmImportBackup(mergeMode: boolean) {
  const pending = pendingImport.value;
  if (!pending) return;
  if (!pending.selectedModules.length) {
    localBackupError.value = true;
    localBackupMsg.value = "请至少勾选一个要恢复的模块。";
    return;
  }
  const allowCredentials = pending.selectedModules.includes("credentials");
  if (!mergeMode && !confirm(`确定用「${pending.fileName}」覆盖所选 ${pending.selectedModules.length} 个模块吗？（未选中的其他模块不受影响）`)) {
    return;
  }
  importBusy.value = true;
  localBackupError.value = false;
  try {
    const res = await restoreSyncBackup(pending.rawData, {
      merge: mergeMode,
      allowCredentials,
      modules: pending.selectedModules
    });
    localBackupMsg.value = `✓ ${mergeMode ? "合并导入" : "覆盖恢复"}成功！已处理 ${res.restoredCount || 0} 项配置。`;
    emit("notify", `成功导入 ${res.restoredCount || 0} 项配置！建议刷新页面。`);
    pendingImport.value = null;
  } catch (e: any) {
    localBackupError.value = true;
    localBackupMsg.value = `恢复失败: ${e.message || "写入失败"}`;
  } finally {
    importBusy.value = false;
  }
}

onMounted(() => {
  void initWebDav();
});
</script>

<template>
  <!-- 1. WebDAV 云端备份与漫游 -->
  <div class="field full-width">
    <label>☁️ WebDAV 多端云端漫游 <em>WEBDAV CLOUD SYNC</em></label>
    <p class="hint" style="margin: 0 0 10px;">
      支持坚果云、Nextcloud、私有 NAS 或 VPS 搭建的 WebDAV 服务。配置后可实现不同电脑间配置一键漫游同步。
    </p>

    <div style="display: flex; flex-direction: column; gap: 10px; background: color-mix(in srgb, var(--panel) 92%, var(--text) 8%); padding: 14px; border-radius: 10px; border: 1px solid var(--border);">
      <div>
        <label style="font-size: 11.5px; color: var(--text);">WebDAV 服务器地址</label>
        <input
          v-model="webdavDraft.webdavUrl"
          type="url"
          placeholder="https://dav.jianguoyun.com/dav/LogicWeaver/"
          style="width: 100%; box-sizing: border-box; padding: 7px 10px; border: 1px solid var(--border); border-radius: 7px; background: var(--panel); color: var(--text); font-size: 12px;"
        />
        <small style="font-size: 10px; color: var(--muted); margin-top: 2px; display: block;">坚果云用户推荐在应用管理生成应用密码，地址填写根目录或子文件夹。</small>
      </div>

      <div style="display: flex; gap: 10px; flex-wrap: wrap;">
        <div style="flex: 1; min-width: 180px;">
          <label style="font-size: 11.5px; color: var(--text);">账号 / 邮箱</label>
          <input
            v-model="webdavDraft.webdavUsername"
            type="text"
            placeholder="account@example.com"
            style="width: 100%; box-sizing: border-box; padding: 7px 10px; border: 1px solid var(--border); border-radius: 7px; background: var(--panel); color: var(--text); font-size: 12px;"
          />
        </div>
        <div style="flex: 1; min-width: 180px;">
          <label style="font-size: 11.5px; color: var(--text);">应用专用密码</label>
          <input
            v-model="webdavDraft.webdavPassword"
            type="password"
            placeholder="••••••••••••"
            style="width: 100%; box-sizing: border-box; padding: 7px 10px; border: 1px solid var(--border); border-radius: 7px; background: var(--panel); color: var(--text); font-size: 12px;"
          />
        </div>
        <div style="flex: 1; min-width: 160px;">
          <label style="font-size: 11.5px; color: var(--text);">备份文件名</label>
          <input
            v-model="webdavDraft.webdavFilename"
            type="text"
            placeholder="logicweaver-settings.json"
            style="width: 100%; box-sizing: border-box; padding: 7px 10px; border: 1px solid var(--border); border-radius: 7px; background: var(--panel); color: var(--text); font-size: 12px;"
          />
        </div>
      </div>

      <BackupEncryptionSettings :webdav-password="webdavDraft.webdavPassword" :disabled="webdavBusy" @changed="() => handleInspectRemoteSync(true)" />

      <!-- WebDAV 连接配置操作栏 -->
      <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin-top: 4px;">
        <button type="button" class="btn-primary" :disabled="webdavBusy" @click="handleSaveWebDav">
          保存连接设置
        </button>
        <button type="button" class="btn-save-green" :disabled="webdavBusy" title="将当前本地配置（含添加与删除）上传至云端保存" @click="() => handlePushWebDav(false)">
          ⬆️ 上传到云端
        </button>
        <button type="button" class="btn-secondary" :disabled="webdavBusy" @click="handleTestWebDav">
          测试连接
        </button>
      </div>

      <!-- 提示反馈 -->
      <div v-if="webdavStatusMsg" style="font-size: 11px; padding: 6px 10px; border-radius: 6px; background: var(--panel); border: 1px solid var(--border); color: var(--text);">
        {{ webdavStatusMsg }}
      </div>

      <!-- 云端最新设备与改动动态看板 -->
      <div v-if="remoteSyncMeta" style="margin-top: 6px; padding: 12px 14px; border-radius: 8px; background: var(--panel); border: 1px solid var(--border); display: flex; flex-direction: column; gap: 10px;">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <div style="display: flex; align-items: center; gap: 6px;">
            <span style="font-size: 14px;">{{ remoteSyncMeta.clientDevice === 'macOS' ? '💻' : '🖥️' }}</span>
            <strong style="font-size: 12px; color: var(--heading);">{{ remoteSyncMeta.deviceName || remoteSyncMeta.clientDevice }}</strong>
            <span style="font-size: 10px; color: var(--muted); background: var(--surface); padding: 2px 6px; border-radius: 4px;">{{ remoteSyncMeta.timeAgo }}</span>
          </div>
          <span style="font-size: 10px; color: var(--muted);">云端最新版本</span>
        </div>

        <div v-if="remoteSyncMeta.changeSummary && remoteSyncMeta.changeSummary.length" style="display: flex; flex-direction: column; gap: 6px;">
          <span style="font-size: 10.5px; color: var(--muted);">两端数据对比明细：</span>
          <ul style="margin: 0; padding-left: 0; list-style: none; display: flex; flex-direction: column; gap: 4px; font-size: 11px; color: var(--text);">
            <li
              v-for="(item, idx) in remoteSyncMeta.changeSummary"
              :key="idx"
              style="display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 4px 8px; background: var(--surface); border-radius: 6px;"
            >
              <div style="display: flex; align-items: center; gap: 6px;">
                <strong style="color: var(--heading);">[{{ item.categoryLabel }}]</strong>
                <span>{{ item.text }}</span>
              </div>
              <span
                v-if="item.badge"
                :style="{
                  fontSize: '10px',
                  fontWeight: '700',
                  padding: '1px 6px',
                  borderRadius: '4px',
                  whiteSpace: 'nowrap',
                  fontFamily: 'monospace',
                  backgroundColor: item.badge.type === 'plus' ? 'rgba(16, 185, 129, 0.15)' : item.badge.type === 'minus' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(59, 130, 246, 0.15)',
                  color: item.badge.type === 'plus' ? '#10b981' : item.badge.type === 'minus' ? '#ef4444' : '#3b82f6',
                  border: `1px solid ${item.badge.type === 'plus' ? 'rgba(16, 185, 129, 0.3)' : item.badge.type === 'minus' ? 'rgba(239, 68, 68, 0.3)' : 'rgba(59, 130, 246, 0.3)'}`
                }"
              >
                {{ item.badge.text }}
              </span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </div>

  <!-- 2. 本地数据快照文件 -->
  <div class="field full-width">
    <label>📦 本地数据快照文件 <em>LOCAL BACKUP & RESTORE</em></label>
    <div style="display: flex; flex-direction: column; gap: 10px; background: color-mix(in srgb, var(--panel) 92%, var(--text) 8%); padding: 12px 14px; border-radius: 10px; border: 1px solid var(--border);">
      <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
        <label for="local-export-filename" style="font-size: 11.5px; color: var(--text); white-space: nowrap;">自定义导出文件名</label>
        <input
          id="local-export-filename"
          v-model="localExportFilename"
          type="text"
          :placeholder="`留空默认 tab-project-backup-${new Date().toISOString().slice(0, 10)}.json`"
          style="flex: 1; min-width: 210px; box-sizing: border-box; padding: 6px 10px; border: 1px solid var(--border); border-radius: 7px; background: var(--panel); color: var(--text); font-size: 12px;"
        />
      </div>
      <div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">
        <button type="button" class="btn-secondary" @click="handleExportLocalJson">
          💾 导出全部配置
        </button>
        <button type="button" class="btn-secondary" @click="showModularExport = !showModularExport">
          🧩 {{ showModularExport ? "收起分模块导出" : "按模块分开导出" }}
        </button>
        <label class="btn-secondary" style="cursor: pointer; margin: 0; display: inline-flex; align-items: center;">
          📂 导入本地 JSON 恢复
          <input type="file" accept=".json,application/json" style="display: none;" @change="handleImportLocalJson" />
        </label>
        <span v-if="localBackupMsg" :style="{ fontSize: '11px', color: localBackupError ? '#ef4444' : '#10b981', fontWeight: 'bold' }">
          {{ localBackupMsg }}
        </span>
      </div>

      <!-- 分模块选择导出面板 -->
      <div v-if="showModularExport" style="padding: 10px 12px; border-radius: 8px; background: var(--panel); border: 1px solid var(--border); display: flex; flex-direction: column; gap: 8px;">
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px;">
          <strong style="font-size: 11.5px; color: var(--heading);">选择要打包导出的模块（凭据默认不勾选，可安全分享）</strong>
          <div style="display: flex; gap: 6px; font-size: 11px;">
            <button type="button" class="btn-secondary" style="padding: 2px 8px; font-size: 11px;" @click="selectExportPreset('non-sensitive')">全选非敏感</button>
            <button type="button" class="btn-secondary" style="padding: 2px 8px; font-size: 11px;" @click="selectExportPreset('all')">全选含凭据</button>
            <button type="button" class="btn-secondary" style="padding: 2px 8px; font-size: 11px;" @click="selectExportPreset('none')">清空</button>
          </div>
        </div>
        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 6px;">
          <label
            v-for="mod in BACKUP_MODULES"
            :key="mod.id"
            style="display: flex; align-items: flex-start; gap: 6px; padding: 6px 8px; border-radius: 6px; background: var(--surface); border: 1px solid var(--border); cursor: pointer; font-size: 11px;"
          >
            <input
              type="checkbox"
              :checked="selectedExportModules.includes(mod.id)"
              style="margin-top: 2px;"
              @change="toggleExportModule(mod.id)"
            />
            <span style="display: flex; flex-direction: column; gap: 2px;">
              <strong style="color: var(--heading);">
                {{ mod.label }}
                <span v-if="mod.sensitive" style="color: #ef4444; font-size: 10px; font-weight: 600;">[明文]</span>
              </strong>
              <span style="color: var(--muted); font-size: 10px; line-height: 1.3;">{{ mod.description }}</span>
            </span>
          </label>
        </div>
        <div style="display: flex; align-items: center; gap: 8px;">
          <button type="button" class="btn-primary" @click="handleExportModularJson">
            导出所选模块（{{ selectedExportModules.length }}）
          </button>
        </div>
      </div>

      <!-- 导入预检面板 -->
      <div v-if="pendingImport" style="padding: 10px 12px; border-radius: 8px; background: var(--panel); border: 1px solid var(--border); display: flex; flex-direction: column; gap: 8px;">
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px;">
          <strong style="font-size: 12px; color: var(--heading);">
            🔍 导入预检：{{ pendingImport.fileName }}
          </strong>
          <span style="font-size: 10.5px; color: var(--muted);">
            {{ pendingImport.preview.scope === 'modules' ? '分模块备份' : '完整备份' }} ·
            来源 {{ pendingImport.preview.deviceName || pendingImport.preview.clientDevice }} ·
            共 {{ pendingImport.preview.totalKeys }} 项（{{ (pendingImport.preview.byteLength / 1024).toFixed(1) }} KB）
          </span>
        </div>
        <div v-if="pendingImport.preview.credentialsIncluded" style="font-size: 11px; color: #f59e0b; padding: 4px 8px; border-radius: 6px; background: var(--surface); border: 1px solid var(--border);">
          ⚠️ 该文件包含账号连接与凭据（Token），默认未勾选恢复；如需同步请手动勾选。
        </div>
        <div style="display: flex; flex-direction: column; gap: 4px;">
          <label
            v-for="mod in pendingImport.preview.modules"
            :key="mod.id"
            style="display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 5px 8px; border-radius: 6px; background: var(--surface); border: 1px solid var(--border); cursor: pointer; font-size: 11px;"
          >
            <span style="display: flex; align-items: center; gap: 6px;">
              <input
                type="checkbox"
                :checked="pendingImport.selectedModules.includes(mod.id)"
                @change="toggleImportModule(mod.id)"
              />
              <strong style="color: var(--heading);">{{ mod.label }}</strong>
              <span v-if="mod.sensitive" style="color: #ef4444; font-size: 10px;">[敏感凭据]</span>
            </span>
            <span style="color: var(--muted); font-size: 10.5px;">
              包内 {{ mod.itemCount }} 条 / 本机现有 {{ mod.existingItemCount }} 条
            </span>
          </label>
        </div>
        <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
          <button type="button" class="btn-save-green" :disabled="importBusy" @click="confirmImportBackup(true)">
            智能合并导入所选
          </button>
          <button type="button" class="btn-secondary" :disabled="importBusy" @click="confirmImportBackup(false)">
            覆盖所选模块
          </button>
          <button type="button" class="btn-secondary" :disabled="importBusy" @click="pendingImport = null">
            取消
          </button>
        </div>
      </div>

      <small style="color: var(--muted); font-size: 10.5px;">
        提示：分模块导出默认不包含 GitHub、Todoist、WebDAV 等凭据，适合跨设备同步特定板块或安全分享；导入时会先预检明细，不会误覆盖未选中的模块。
      </small>
    </div>
  </div>
</template>
