// Leaf account reader: no service/store imports and no network or storage on import.
// Callers must keep credentials out of view state, logs, cache keys and non-GitHub requests.
import { hasExtensionLocalStorage, readExtensionStorage } from "../core/storage-repo";

export async function loadGitHubAccountSettings(): Promise<{ ghUser: string; ghToken: string }> {
  const stored = hasExtensionLocalStorage()
    ? await readExtensionStorage(["ghUser", "ghToken"])
    : { ghUser: localStorage.getItem("ghUser"), ghToken: localStorage.getItem("ghToken") };
  return { ghUser: typeof stored.ghUser === "string" ? stored.ghUser : "", ghToken: typeof stored.ghToken === "string" ? stored.ghToken : "" };
}
