import { shallowReactive } from "vue";
import type { GitHubRawRepo } from "../services/github.service";
import type { GitHubUserList } from "./lists-client";

/** Public view snapshot only; never proxy the service (which owns credentials). */
export const starBoardData = shallowReactive({
  ownerKey: "",
  searchQuery: "",
  sections: ["未分组", "默认"] as string[],
  activeSection: "未分组",
  repos: [] as GitHubRawRepo[],
  lists: [] as GitHubUserList[],
  repoListNames: new Map<string, string[]>(),
  loading: false,
  total: 0,
  allStarsLoaded: false,
  pagedByServer: false,
  selectedRepos: new Set<string>()
});

export function getStarBoardRepoFolders(fullName: string): string[] {
  return starBoardData.repoListNames.get(fullName.toLowerCase()) || [];
}
