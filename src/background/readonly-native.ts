import { createTerminalHandoff } from './terminal-handoff';
import { createHandoffReadOnlyApi } from '../readonly/handoff-api';
import { NATIVE_HOST_NAME } from "../native-bridge/installer";
import { readExtensionStorage } from "../core/storage-repo";
import { READONLY_METHOD_NAMES, READONLY_CONTROL_METHODS, READONLY_PROTOCOL, READONLY_CONTRACT_ID, READONLY_CODE_VERSION } from "../readonly/catalog";

declare const chrome: any;
export const READONLY_NATIVE_KEY = "nativeReadOnlyEnabledV1";
let port: any, connecting: Promise<any> | undefined;
let generation = 0;
let lastFailure: { code: string; message: string } | undefined;
let hostInfo: { protocol: number; hostVersion: string; hostContractId: string; methodsCompatible: boolean } | undefined;
let lastClient: { version: string; seenAt: string } | undefined;
export function readNativeVersionState() {
  const manifest = chrome.runtime.getManifest?.();
  return { protocol: READONLY_PROTOCOL, contractId: READONLY_CONTRACT_ID, codeVersion: READONLY_CODE_VERSION,
    extensionVersion: manifest?.version_name || manifest?.version || "unknown", ...(port ? hostInfo : {}), ...(lastClient ? { lastClient } : {}), accountDataRead: false };
}
const terminal = createTerminalHandoff(async () => Boolean(port && hostInfo?.hostContractId === READONLY_CONTRACT_ID &&
  await chrome.permissions.contains({permissions:['nativeMessaging']}) &&
  (await readExtensionStorage(READONLY_NATIVE_KEY))[READONLY_NATIVE_KEY] === true &&
  port && hostInfo?.hostContractId === READONLY_CONTRACT_ID));
const active = new Map<string, AbortController>();
const fail = (code: string, message: string) => ({ ok: false, error: { code, message } });

export async function connectReadOnlyNative() {
  if (port) return { ok: true, connected: true };
  if (connecting) return connecting;
  const epoch = generation;
  connecting = (async () => {
    if (!(await readExtensionStorage(READONLY_NATIVE_KEY))[READONLY_NATIVE_KEY]) return fail("DISABLED", "本机只读通道尚未显式启用");
    if (!await chrome.permissions.contains({ permissions: ["nativeMessaging"] })) return fail("NEED_PERMISSION", "请在只读设置页点击授权 Native Messaging");
    if (typeof chrome.runtime.connectNative !== "function") return fail("NATIVE_CONTEXT_NOT_READY", "当前后台上下文尚无 connectNative；请重新加载扩展后再连接。仅凭此状态不能判断浏览器不支持 Native Messaging");
    return new Promise(resolve => {
      lastFailure = undefined; lastClient = undefined; hostInfo = undefined;
      const candidate = chrome.runtime.connectNative(NATIVE_HOST_NAME);
      let ready = false, disconnected = false;
      let registry: typeof import('../readonly/api').readOnlyApi;
      const timer = setTimeout(() => { candidate.disconnect(); resolve(fail("NOT_CONNECTED", "Native Host 未在时限内连接；请检查安装并手动重连")); }, 5000);
      candidate.onMessage.addListener(async (message: any) => {
        if (message?.action === "readonly_attached") {
          clearTimeout(timer);
          if (message.ok) {
            try { registry = (await import("../readonly/api")).readOnlyApi; }
            catch {
              lastFailure = { code: "EXTENSION_RELOAD_REQUIRED", message: "只读模块未能加载，可能是构建更新后的旧后台；请重新加载扩展，未发送平台查询" };
              resolve({ ok: false, error: lastFailure }); candidate.disconnect(); return;
            }
            if (disconnected || epoch !== generation) { resolve(fail("DISABLED", "连接已取消，未启用只读通道")); candidate.disconnect(); return; }
            // The only difference in this exact predecessor contract is the absence of handoff.get.
            const legacy = READONLY_CONTRACT_ID === 'b8b57779ee150967' && message.contractId === '95977bd1100f16f3';
            const expected = [...READONLY_CONTROL_METHODS,...READONLY_METHOD_NAMES].filter(name => !legacy || name !== 'handoff.get');
            if (message.protocol !== READONLY_PROTOCOL || (!legacy && message.contractId !== READONLY_CONTRACT_ID) || !Array.isArray(message.methods) ||
                (legacy && message.methods.length !== expected.length) || !expected.every(name => message.methods.includes(name))) {
              lastFailure = { code: "HOST_UPDATE_REQUIRED", message: "Host 与当前扩展的方法或协议不匹配，请更新 Host 后重新连接；未发送平台查询" };
              resolve({ ok: false, error: lastFailure }); candidate.disconnect(); return;
            }
            if (legacy) {
              const caps = registry.capabilities();
              const methods = {...caps.methods};
              Reflect.deleteProperty(methods,'handoff.get');
              registry = {...registry,capabilities:()=>({...caps,methods})};
            } else registry = {...registry,handoff:createHandoffReadOnlyApi(terminal.lookup)};
            hostInfo = { protocol: message.protocol, hostVersion: String(message.hostVersion || "unknown").slice(0, 50), hostContractId: message.contractId, methodsCompatible: !legacy };
            lastFailure = undefined; ready = true; port = candidate;
            resolve({ ok: true, connected: true, ...hostInfo });
          } else {
            lastFailure = { code: "HOST_CONFIG_MISMATCH", message: "Host 已启动但配置或扩展 ID 不匹配，请核对只读安装绑定" };
            resolve({ ok: false, error: lastFailure }); candidate.disconnect();
          }
          return;
        }
        if (!ready || port !== candidate) return;
        if (message?.action === "readonly_cancel") { active.get(message.id)?.abort(); return; }
        if (message?.action !== "readonly_request" || typeof message.id !== "string" || !/^[A-Za-z0-9_-]{1,100}$/.test(message.id)) return;
        if (active.has(message.id) || active.size >= 8) {
          candidate.postMessage({ action: "readonly_result", id: message.id, result: fail("BUSY", "只读并发已达上限") });
          return;
        }
        if (typeof message.clientVersion === "string" && /^[A-Za-z0-9._-]{1,80}$/.test(message.clientVersion)) lastClient = { version: message.clientVersion, seenAt: new Date().toISOString() };
        const controller = new AbortController();
        active.set(message.id, controller);
        try {
          const { dispatchReadOnly } = await import("../readonly/dispatcher");
          let result = await dispatchReadOnly(message.request, controller.signal, registry);
          if (message.request?.method === "diagnostics" && result.ok) result = { ...result, ...readNativeVersionState() };
          if (port === candidate && !controller.signal.aborted) candidate.postMessage({ action: "readonly_result", id: message.id, result });
        } catch {
          if (port === candidate) candidate.postMessage({ action: "readonly_result", id: message.id, result: fail("UPSTREAM_ERROR", "只读调用失败") });
        } finally { active.delete(message.id); }
      });
      candidate.onDisconnect.addListener(() => {
        disconnected = true;
        const nativeError = String(chrome.runtime.lastError?.message || "");
        const code = /not found|not registered/i.test(nativeError) ? "HOST_NOT_FOUND" : /forbidden|not allowed/i.test(nativeError) ? "HOST_FORBIDDEN" : "HOST_DISCONNECTED";
        if (!lastFailure) lastFailure = { code, message: code === "HOST_NOT_FOUND" ? "找不到已注册的 Native Host，请检查安装" : code === "HOST_FORBIDDEN" ? "Native Host 拒绝当前扩展 ID，请检查 allowed_origins 绑定" : "Native Host 连接已断开；请在设置页手动重连，未重放平台请求" };
        clearTimeout(timer);
        if (port === candidate || !port) {
          if (port === candidate) port = undefined;
          for (const controller of active.values()) controller.abort();
          active.clear();
        }
        if (!ready) resolve({ ok: false, error: lastFailure });
      });
      candidate.postMessage({ action: "readonly_attach", extensionId: chrome.runtime.id });
    });
  })().catch(() => fail("NOT_CONNECTED", "本机只读通道无法连接"));
  try {
    const result = await connecting;
    if (!result.ok) lastFailure = result.error;
    return result;
  } finally { connecting = undefined; }
}

export function initReadOnlyNativeBridge() {
  terminal.init();
  const revoke = () => { void terminal.clear().catch(()=>{}); };
  chrome.runtime.onMessage.addListener((message: any, sender: any, respond: (value: unknown) => void) => {
    if (!message?.type?.startsWith?.("readonly-native:")) return false;
    let trusted = false;
    try { const url = new URL(sender.url); trusted = sender.id === chrome.runtime.id && url.protocol === "chrome-extension:" && url.hostname === chrome.runtime.id; } catch {}
    if (!trusted) { respond(fail("FORBIDDEN", "仅允许扩展自身设置页操作连接")); return false; }
    if (message.type === 'readonly-native:handoff') {
      void terminal.manage(sender,message).then(respond,()=>respond({ok:false,message:'无法访问临时交接单，请刷新状态。'}));
      return true;
    }
    if (message.type === "readonly-native:connect") { void connectReadOnlyNative().then(respond); return true; }
    if (message.type === "readonly-native:status") {
      void Promise.all([readExtensionStorage(READONLY_NATIVE_KEY), chrome.permissions.contains({ permissions: ["nativeMessaging"] })]).then(([stored, permission]) => respond({
        ok: true, connected: Boolean(port), connecting: Boolean(connecting), enabled: stored[READONLY_NATIVE_KEY] === true, permission,
        nativeApiAvailable: typeof chrome.runtime.connectNative === "function", ...readNativeVersionState(),
        ...(!port && lastFailure ? { lastError: lastFailure } : {})
      })).catch(() => respond(fail("STATUS_UNAVAILABLE", "连接状态读取失败；未读取平台账号")));
      return true;
    }
    if (message.type === "readonly-native:disconnect") { revoke(); generation++; port?.disconnect(); port = undefined; respond({ ok: true, connected: false }); return false; }
    respond(fail("BAD_INPUT", "未知只读连接操作"));
    return false;
  });
  chrome.storage.onChanged.addListener((changes: any, area: string) => {
    if (area !== "local" || !changes[READONLY_NATIVE_KEY]) return;
    if (changes[READONLY_NATIVE_KEY].newValue === true) void connectReadOnlyNative();
    else { revoke(); generation++; port?.disconnect(); port = undefined; }
  });
  chrome.permissions.onRemoved?.addListener((permissions: any) => {
    if (permissions.permissions?.includes("nativeMessaging")) { revoke(); generation++; port?.disconnect(); port = undefined; }
  });
  // 仅恢复用户显式启用的连接；不会读平台凭据、打开标签或申请权限。
  void connectReadOnlyNative();
}
