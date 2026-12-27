import { readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

function resolveMessage(raw, messages, fallbackMessages) {
  const key = /^__MSG_(.+)__$/.exec(raw || "")?.[1];
  return key ? (messages[key] ?? fallbackMessages[key])?.message : raw;
}

export function validateManifestLocales(manifest, locales) {
  const fallbackMessages = locales[manifest.default_locale];
  if (!fallbackMessages) throw new Error("Missing default locale");
  for (const [locale, messages] of Object.entries(locales)) {
    for (const [field, limit] of [["name", 75], ["description", 132]]) {
      const value = resolveMessage(manifest[field], messages, fallbackMessages);
      if (typeof value !== "string" || !value.trim() || value.length > limit) {
        throw new Error(`${locale}: manifest ${field} must contain 1-${limit} characters`);
      }
    }
    const extraFields = [];
    if (manifest.action?.default_title !== undefined) {
      extraFields.push(["action.default_title", manifest.action.default_title]);
    }
    for (const [cmd, def] of Object.entries(manifest.commands ?? {})) {
      if (def?.description !== undefined) {
        extraFields.push([`commands.${cmd}.description`, def.description]);
      }
    }
    for (const [label, raw] of extraFields) {
      const value = resolveMessage(raw, messages, fallbackMessages);
      if (typeof value !== "string" || !value.trim()) {
        throw new Error(`${locale}: manifest ${label} must be non-empty`);
      }
    }
  }
}

export async function checkLocales(root) {
  const manifest = JSON.parse(await readFile(path.join(root, "manifest.json"), "utf8"));
  const locales = {};
  for (const entry of await readdir(path.join(root, "_locales"), { withFileTypes: true })) {
    if (entry.isDirectory()) {
      locales[entry.name] = JSON.parse(await readFile(path.join(root, "_locales", entry.name, "messages.json"), "utf8"));
    }
  }
  validateManifestLocales(manifest, locales);
  console.log(`Manifest locale limits passed (${Object.keys(locales).length} locales).`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await checkLocales(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."));
}
