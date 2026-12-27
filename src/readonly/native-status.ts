import { READONLY_CODE_VERSION, READONLY_CONTRACT_ID, READONLY_PROTOCOL } from "./catalog";

const guides: Record<string, string> = {
  HOST_UPDATE_REQUIRED: "Host 合同已过期：更新 Host 脚本，保留现有 IPC 配置和密钥，再重新连接。",
  HOST_NOT_FOUND: "未找到 Native Host：检查安装注册；平台账号不需要重新登录。",
  HOST_FORBIDDEN: "Host 拒绝当前扩展：核对 allowed_origins 和安装绑定 ID，不要扩大平台权限。",
  HOST_CONFIG_MISMATCH: "Host 已启动但配置不匹配：检查绑定的扩展 ID，不要输出配置密钥。",
  EXTENSION_RELOAD_REQUIRED: "后台模块已过期：重新加载扩展后再连接，无需重新授权平台账号。",
  NATIVE_CONTEXT_NOT_READY: "当前后台 API 未就绪：先重新加载扩展；这不代表浏览器不支持 Native Messaging。",
  HOST_DISCONNECTED: "连接已断开：手动重新连接；不会重放先前平台请求。",
  NOT_CONNECTED: "连接未建立：检查 Host 安装状态后手动重连。"
};

/** 只解释已读取的连接状态，不主动连账号、不推测 Pi 当前是否在线。 */
export function describeNativeStatus(state: any, pageContractId = READONLY_CONTRACT_ID) {
  const rows: [string, string][] = [
    ["扩展版本", state.extensionVersion || "未知"],
    ["页面代码", `${READONLY_CODE_VERSION} / ${pageContractId}`],
    ["后台代码", state.codeVersion ? `${state.codeVersion} / ${state.contractId || "未知合同"}` : "不可用"],
    ["Host", state.connected ? `${state.hostVersion || "未知版本"} / ${state.hostContractId || "未知合同"}` : "未连接（不代表未安装）"],
    ["协议", `${state.protocol ?? "未知"}（当前页面要求 ${READONLY_PROTOCOL}）`],
    ["权限 / 通道", `${state.permission ? "已授权" : "未授权"} / ${state.enabled ? "已启用" : "未启用"}`],
    ["Pi / 本机客户端", state.lastClient ? `最近观察：${state.lastClient.version}，${state.lastClient.seenAt}；不代表仍在线` : "尚未观察到调用；Pi /reload 后运行 diagnostics 可确认"]
  ];
  let nextAction: string;
  if (state.contractId && state.contractId !== pageContractId) nextAction = "设置页与后台合同不同：重新加载扩展并重新打开此页，不要重装平台账号。";
  else if (state.ok === false) nextAction = "无法读取后台状态：重新加载扩展后再打开此页；未读取账号。";
  else if (!state.enabled) nextAction = "通道未启用：完成 Host 安装后点击授权并启用。";
  else if (!state.permission) nextAction = "尚未授权 Native Messaging：点击授权并启用；不需要平台 Token。";
  else if (!state.nativeApiAvailable) nextAction = guides.NATIVE_CONTEXT_NOT_READY;
  else if (state.lastError) nextAction = guides[state.lastError.code] || "连接发生错误：检查 Host 后手动重连，不自动重放查询。";
  else if (state.connected && state.methodsCompatible === false) nextAction = "旧版只读方法已连接。终端交接需更新本机 Host 后重新连接。";
  else if (state.connected) nextAction = "已连接，无需重装。Pi 若仍显示旧工具参数，执行 /reload；diagnostics 不读取账号。";
  else if (state.connecting) nextAction = "正在连接 Host，尚未发送平台查询。";
  else nextAction = "Host 尚未连接：点击重新连接；不会自动启动浏览器或重放查询。";
  return { rows, nextAction };
}
