import test from "node:test";
import assert from "node:assert/strict";
import { mergeSyncSettings } from "../../src/services/sync-merger.ts";

test("mergeSyncSettings strips legacy quickLinks and launcher keys while merging surviving prefs", () => {
  const local = {
    launcherPages: ['常用网站', 'win-work'],
    launcherPageLabels: { 'win-work': '工作' },
    launcherFolders: { '本地工具': { name: '本地工具', page: 'win-work' } },
    quickLinkGroupSizes: { '本地工具': 'large' },
    quickLinks: [{ id: '1', url: 'https://robot.example', title: 'Robot', group: '本地工具', page: 'win-work' }],
    wereadSortIds: ['book-1'],
    foGroups: ['g-old'],
    lw_webdav_config: { url: 'https://legacy.example' },
    theme: 'light',
  };
  const remote = {
    quickLinks: [{ id: '2', url: 'https://github.com', title: 'GitHub' }],
    foCollapsedGroupsV1: ['g-old'],
    theme: 'dark',
  };
  const merged = mergeSyncSettings(local, remote);
  assert.equal(merged.quickLinks, undefined);
  assert.equal(merged.launcherPages, undefined);
  assert.equal(merged.launcherFolders, undefined);
  assert.equal(merged.launcherPageLabels, undefined);
  assert.equal(merged.quickLinkGroupSizes, undefined);
  assert.equal(merged.wereadSortIds, undefined);
  assert.equal(merged.foGroups, undefined);
  assert.equal(merged.foCollapsedGroupsV1, undefined);
  assert.equal(merged.lw_webdav_config, undefined);
  assert.equal(merged.theme, 'dark');
});

test("mergeSyncSettings merges ghLocalStarGroupsV1 groups and memberships union", () => {
  const local = {
    ghLocalStarGroupsV1: {
      "ghLocalStarGroupsV1:github-id:1": {
        version: 1,
        owner: "github-id:1",
        groups: [{ id: "g1", name: "前端" }],
        memberships: {
          "vuejs/core": ["g1"]
        },
        sections: ["默认", "工作"],
        activeSection: "默认"
      }
    }
  };
  const remote = {
    ghLocalStarGroupsV1: {
      "ghLocalStarGroupsV1:github-id:1": {
        version: 1,
        owner: "github-id:1",
        groups: [
          { id: "g1", name: "前端开发" },
          { id: "g2", name: "AI模型" }
        ],
        memberships: {
          "vuejs/core": ["g1"],
          "openai/gpt": ["g2"]
        },
        sections: ["默认", "科研"],
        activeSection: "科研"
      }
    }
  };

  const merged = mergeSyncSettings(local, remote);
  const acc = merged.ghLocalStarGroupsV1["ghLocalStarGroupsV1:github-id:1"];
  assert.ok(acc);
  assert.equal(acc.groups.length, 2);
  assert.deepEqual(acc.memberships["vuejs/core"], ["g1"]);
  assert.deepEqual(acc.memberships["openai/gpt"], ["g2"]);
  assert.ok(acc.sections.includes("工作"));
  assert.ok(acc.sections.includes("科研"));
});

test("mergeSyncSettings handles non-array and corrupted values gracefully without throwing", () => {
  const local = {
    quickLinks: "invalid_links",
    ghLocalStarGroupsV1: {
      "ghLocalStarGroupsV1:user1": {
        version: 1,
        owner: "user1",
        groups: null,
        memberships: {
          "repo/a": {} // corrupted non-array
        },
        sections: "corrupted_string" // non-array
      }
    },
    gh_my_repo_groups_v2: "not_an_array",
    gh_my_repo_groups_map_v2: {
      "user/repo": {} // corrupted non-array
    }
  };
  const remote = {
    quickLinks: [{ url: "https://github.com", title: "GitHub" }],
    ghLocalStarGroupsV1: {
      "ghLocalStarGroupsV1:user1": {
        version: 1,
        owner: "user1",
        groups: [{ id: "g1", name: "Dev" }],
        memberships: {
          "repo/a": ["g1"]
        },
        sections: ["默认"]
      }
    },
    gh_my_repo_groups_v2: ["Tools"],
    gh_my_repo_groups_map_v2: {
      "user/repo": ["Tools"]
    }
  };

  const merged = mergeSyncSettings(local, remote);
  assert.equal(merged.quickLinks, undefined);
  const acc = merged.ghLocalStarGroupsV1["ghLocalStarGroupsV1:user1"];
  assert.ok(acc);
  assert.deepEqual(acc.memberships["repo/a"], ["g1"]);
  assert.deepEqual(merged.gh_my_repo_groups_map_v2["user/repo"], ["Tools"]);
});
