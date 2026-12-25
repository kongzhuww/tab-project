import { PUBLIC_METHODS, PUBLIC_PROTOCOL, PUBLIC_CONTRACT_ID } from "./public-catalog.generated";

// 真正延迟：启动与能力发现不加载平台实现、完整帮助或资料授权模块。
let implementation: Promise<typeof import("./api")> | undefined;
const load = () => implementation ??= import("./api");
const namespaces = [...new Set(Object.keys(PUBLIC_METHODS).map(name => name.split(".")[0]))];
const apis = Object.fromEntries(namespaces.map(namespace => [namespace, Object.freeze(Object.fromEntries(
  Object.keys(PUBLIC_METHODS).filter(name => name.startsWith(namespace + ".")).map(name => {
    const action = name.slice(namespace.length + 1);
    return [action, async (input: unknown, signal?: AbortSignal) => {
      const api = (await load()).readOnlyApi as Record<string, any>;
      return api[namespace][action](input, signal);
    }];
  })
))])) as Record<string, any>;
export const readOnlyApi = Object.freeze({
  apiVersion: 1,
  capabilities() { return { apiVersion: 1, readOnly: true, protocol: PUBLIC_PROTOCOL, contractId: PUBLIC_CONTRACT_ID, methods: PUBLIC_METHODS }; },
  ...apis
});
Object.defineProperty(window, "TabProjectReadOnly", { value: readOnlyApi, writable: false, configurable: false });
declare global { interface Window { readonly TabProjectReadOnly: typeof readOnlyApi; } }
