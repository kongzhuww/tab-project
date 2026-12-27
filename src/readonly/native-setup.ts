import { describeNativeStatus } from "./native-status";
import "./native-setup.css";
declare const chrome: any;
const key = "nativeReadOnlyEnabledV1";

export function mountNativeReadSetup() {
  document.body.classList.add("readonly-native-page");
  const main = document.createElement("main");
  main.className = "readonly-native-setup";
  const heading = document.createElement("h1"); heading.textContent = "本机只读工具";
  const description = document.createElement("p");
  description.textContent = "安装一次 Host 后，Pi 可通过本地 IPC 读取 B站、GitHub、Todoist及明确授权的书签、备注、剪藏、RSS，无需打开页面。工作区主动发布的临时交接单还需交接码。通道仅接受只读白名单，不提供终端命令或平台写操作。";
  const hint = document.createElement("p");
  hint.textContent = "首次安装或代码更新：先在扩展管理页重新加载开发安装，再回此页授权。支持 Windows、macOS / Linux；安装会绑定当前扩展 ID。macOS / Linux 更新时保留已有只读连接配置。";
  const status = document.createElement("p"); status.setAttribute("role", "status"); status.textContent = "尚未连接";
  const versions = document.createElement("dl"); versions.setAttribute("aria-label", "组件版本与连接状态");
  let statusGeneration = 0;
  async function refreshStatus() {
    const epoch = ++statusGeneration;
    try {
      const result = await chrome.runtime.sendMessage({ type: "readonly-native:status" });
      if (epoch !== statusGeneration) return;
      const model = describeNativeStatus(result || { ok: false });
      versions.replaceChildren();
      for (const [label, value] of model.rows) {
        const term = document.createElement("dt"), detail = document.createElement("dd");
        term.textContent = label; detail.textContent = value; versions.append(term, detail);
      }
      status.textContent = model.nextAction;
    } catch { if (epoch === statusGeneration) status.textContent = "无法联系后台；请重新加载扩展后再打开此页。"; }
  }
  const install = document.createElement("button"); install.textContent = "下载只读 Host 安装器";
  install.onclick = async () => {
    try { const { triggerInstallerDownload } = await import("../native-bridge/download"); const result = await triggerInstallerDownload(chrome.runtime.id, undefined, true); status.textContent = `请运行安装器：${result.runHint}；完成后授权并启用。`; }
    catch { status.textContent = "下载安装器失败；请检查下载权限与当前构建，未修改本机配置。"; }
  };
  const enable = document.createElement("button"); enable.textContent = "授权并启用 / 重新连接";
  enable.onclick = async () => {
    try {
      // 必须从用户点击直接申请，不由后台或 AI 自动扩大权限。
      if (!await chrome.permissions.request({ permissions: ["nativeMessaging"] })) { status.textContent = "未获得 Native Messaging 授权，未连接。"; return; }
      await chrome.storage.local.set({ [key]: true });
      await chrome.runtime.sendMessage({ type: "readonly-native:connect" });
      await refreshStatus();
    } catch { status.textContent = "连接失败；请先重新加载开发扩展，再检查本机安装。"; }
  };
  const disable = document.createElement("button"); disable.textContent = "关闭只读连接";
  disable.onclick = async () => {
    await chrome.storage.local.set({ [key]: false });
    await chrome.runtime.sendMessage({ type: "readonly-native:disconnect" }).catch(() => {});
    await refreshStatus();
  };
  main.append(heading, description, hint, install, enable, disable, status, versions);
  document.body.replaceChildren(main);
  // 加载、显式操作及回到此页时读取本地实况，不轮询账号或发起平台请求。
  void refreshStatus();
  document.addEventListener("visibilitychange", () => { if (!document.hidden) void refreshStatus(); });
}
