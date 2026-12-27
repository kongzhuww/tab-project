import definition from "./methods.json";
import { READONLY_CONTRACT_ID } from "./contract.generated";

export const READONLY_CODE_VERSION = "readonly-terminal-handoff-v1";
export const READONLY_PROTOCOL = definition.protocol;
export const READONLY_VIEWS = Object.freeze(definition.views);
export const READONLY_CALL_KEYS = Object.freeze(definition.callKeys);
export const READONLY_BUDGET = Object.freeze(definition.budget);
export const READONLY_OUTPUT_DEFAULTS = Object.freeze(definition.defaultOutputChars);
export const READONLY_CONTROL_METHODS: readonly string[] = Object.freeze([...definition.controls]);
export const READONLY_METHOD_DEFINITIONS = Object.freeze(definition.methods);
export const READONLY_METHOD_NAMES = Object.freeze(Object.keys(READONLY_METHOD_DEFINITIONS));
export { READONLY_CONTRACT_ID };

export function methodDefinition(method: string): any {
  return Object.hasOwn(READONLY_METHOD_DEFINITIONS, method)
    ? READONLY_METHOD_DEFINITIONS[method as keyof typeof READONLY_METHOD_DEFINITIONS] : undefined;
}

/** 暴露的方法由定义源生成；实现仍留在各平台模块，不在此读取凭据。 */
export function bindReadNamespace(namespace: string, load: (action: string) => Promise<Record<string, (args: unknown, signal?: AbortSignal) => any>>) {
  return Object.freeze(Object.fromEntries(READONLY_METHOD_NAMES.filter(name => name.startsWith(namespace + ".")).map(name => {
    const action = name.slice(namespace.length + 1);
    return [action, async (input: unknown, signal?: AbortSignal) => {
      const api = await load(action);
      if (!Object.hasOwn(api, action) || typeof api[action] !== "function") throw new Error("Read-only implementation missing");
      return api[action](input, signal);
    }];
  })));
}
