// The existing registry is the only source of truth. Trusted compiled-in modules only.
export { registerDockModule, getDockModule, listDockModuleMetadata, createDockModuleCapabilityBroker } from "../modules/registry";
export type { DockModuleDefinition } from "../modules/registry";
export {
  CapabilityDeniedError,
  createModuleCapabilityBroker,
  createScopedModuleStorage,
  createScopedModuleFetch,
  createModuleLifecycleController
} from "./module-lifecycle";
export type {
  ModuleCapability,
  CapabilityDecision,
  ModulePermissionSpec,
  CapabilityPolicyContext,
  ModuleCapabilityBroker,
  ModuleLifecycleState,
  ManagedLifecycleHooks
} from "./module-lifecycle";
