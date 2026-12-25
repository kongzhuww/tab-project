import { readFile } from "node:fs/promises";
import { parseConfiguredIds, resolveReadOnlyPage } from "./discovery.mjs";

const identityFile = new URL("./extension-id.txt", import.meta.url);
const validMethod = /^[a-zA-Z][a-zA-Z0-9]*\.[a-zA-Z][a-zA-Z0-9]*$/;

async function execute(pageFunction, argument, options = {}) {
  let task;
  try {
    let configuredIds = [];
    if (!options.extensionId) {
      try { configuredIds = parseConfiguredIds(await readFile(identityFile, "utf8")); }
      catch (error) { if (error.code !== "ENOENT") throw error; }
    }
    const name = options.taskName || "tab-project-readonly";
    const existing = (await listTaskSpaces()).find(item => item.name === name);
    if (existing && existing.ownership !== "agent") {
      throw Object.assign(new Error("Task space is controlled by the user; stop and wait for handoff."), { code: "USER_CONTROL" });
    }
    task = existing ? await useTaskSpace(name) : await createTaskSpace(name);
    const page = task.page("p1");
    await resolveReadOnlyPage(page, { ...options, configuredIds });
    const result = argument === undefined
      ? await page.evaluate(pageFunction)
      : await page.evaluate(pageFunction, argument);
    console.log(JSON.stringify(result));
    if (result?.ok === false) process.exitCode = 1;
    return result;
  } catch (error) {
    console.log(JSON.stringify({
      ok: false,
      error: { code: error?.code || "CLIENT_ERROR", message: error?.code ? error.message : "Read-only client failed; check ego connectivity and reload the extension." },
      ...(error?.candidates ? { candidates: error.candidates } : {})
    }));
    process.exitCode = 1;
  }
}

// 结果验收后的新一轮调用；不在错误或用户接管时自动关闭。
export async function finishReadOnlyTask({ taskName = "tab-project-readonly" } = {}) {
  const existing = (await listTaskSpaces()).find(item => item.name === taskName);
  if (!existing) return;
  if (existing.createdBy !== "agent" || existing.ownership !== "agent") {
    throw Object.assign(new Error("Do not finish a user-controlled task space."), { code: "USER_CONTROL" });
  }
  const task = await useTaskSpace(taskName);
  await task.finish({ keep: [] });
}

export async function getReadOnlyCapabilities(options = {}) {
  return execute(() => {
    const api = window.TabProjectReadOnly;
    if (!api) return { ok: false, error: { code: "CLIENT_ERROR", message: "Stable read-only API not loaded; reload the updated extension" } };
    return { ok: true, extension: { id: chrome.runtime.id, version: chrome.runtime.getManifest().version }, capabilities: api.capabilities() };
  }, undefined, options);
}

export async function callReadOnly(method, params = {}, options = {}) {
  if (typeof method !== "string" || !validMethod.test(method)) {
    console.log(JSON.stringify({ ok: false, error: { code: "CLIENT_ERROR", message: "Invalid read-only method" } }));
    process.exitCode = 1;
    return;
  }
  return execute(({ method, params }) => {
    const api = window.TabProjectReadOnly;
    if (!api) return { ok: false, error: { code: "CLIENT_ERROR", message: "Stable read-only API not loaded; reload the updated extension" } };
    const capabilities = api.capabilities();
    if (!Object.hasOwn(capabilities.methods || {}, method)) {
      return {
        ok: false,
        error: { code: "UNSUPPORTED_METHOD", message: "Method is not declared by the installed extension" },
        methods: Object.keys(capabilities.methods || {})
      };
    }
    const [namespace, action] = method.split(".");
    if (!Object.hasOwn(api, namespace)) {
      return { ok: false, error: { code: "UNSUPPORTED_METHOD", message: "Namespace is unavailable" } };
    }
    return api[namespace][action](params);
  }, { method, params }, options);
}
