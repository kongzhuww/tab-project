import { d as xe, b as t, e as s, f as e, F as q, l as te, n as Q, t as a, u as o, p as ne, m as w, x as M, g as ie, r as Ze, w as be, o as gt, h as yt, q as Ge, J as nt, s as ae, v as Xe, A as Tt, y as Se, D as Rt, j as lt, B as Mt, k as Be, L as Lt, G as We, i as Dt, z as mt, E as Ht } from "./vendor-vue-F3c1IavX.js";
import { u as zt } from "./useCardActivity-BiZNdHxZ.js";
import { s as oe, m as vt, a as K, R as xt, r as Wt, d as bt, G as Vt } from "./github.service-Dkf5mQVW.js";
import { t as At, u as rt, j as Yt, k as ft, G as Kt, o as Zt } from "./api-client-CwOtWpkb.js";
import { A as Xt } from "./AccountSetupGuide-CGUU7ZpS.js";
import { c as jt, e as wt, G as Qt, d as Jt } from "./trending-store-Cf5B1lVi.js";
import es from "./GitHubTrending-D95oeKBt.js";
import { _ as Ee, t as U, o as Et } from "./_plugin-vue_export-helper-BHnenOGm.js";
import { i as ts, l as ss } from "./github-resources-CWwi-Hvs.js";
import { s as Ve } from "./storage-cache.service-BYF2zxXX.js";
import { n as It } from "./store-BVpMc6vJ.js";
import { a as _t } from "./repo-detail-store-Co8GZGZ2.js";
import { l as as, a as os } from "./byok.service-CHrbFSQM.js";
import { l as ns } from "./native-bridge.service-C9gVKPWe.js";
import { r as ls, a as rs } from "./workspace-bridge-DocGV1Qx.js";
import { v as kt, w as is, x as us, f as cs } from "./drawer-store-Jz2HES9y.js";
import { m as qe } from "./core-utils-9NI7MY7O.js";
import { u as ds } from "./workspace-wallpaper-g8NbwzFR.js";
import { W as ps } from "./WorkspaceWallpaperLayer-C4f_-uOV.js";
const hs = [
  { id: "all", name: "全部清单", icon: "🌟" },
  { id: "ai", name: "AI 与大模型", icon: "🤖" },
  { id: "frontend", name: "现代前端", icon: "🎨" },
  { id: "backend", name: "后端与语言", icon: "⚡" },
  { id: "selfhosted", name: "自建服务与私有云", icon: "🏠" },
  { id: "tools", name: "CLI 与效率工具", icon: "🛠️" },
  { id: "learning", name: "计算机体系与学习", icon: "📚" }
], gs = [
  // 1. AI 与大模型
  {
    id: "awesome-generative-ai",
    name: "awesome-generative-ai",
    title: "生成式 AI 大全 (Generative AI)",
    category: "ai",
    desc: "精选各类顶尖生成式 AI 工具、模型架构、API 服务与研究论文索引。",
    stars: "18k+",
    url: "https://github.com/steven2358/awesome-generative-ai",
    tags: ["LLM", "Diffusion", "AI工具", "GPT"]
  },
  {
    id: "awesome-llm",
    name: "Awesome-LLM",
    title: "大语言模型权威全景指南",
    category: "ai",
    desc: "覆盖全球主流大语言模型（LLM）的论文、微调框架、评测基准与实战资料。",
    stars: "22k+",
    url: "https://github.com/Hannibal046/Awesome-LLM",
    tags: ["深度学习", "LLM", "论文", "微调"]
  },
  {
    id: "awesome-chatgpt-prompts",
    name: "awesome-chatgpt-prompts",
    title: "ChatGPT / Claude 提示词神级指南",
    category: "ai",
    desc: "全球最受欢迎的优质提示词合集，包含编程专家、角色扮演、写作助理等海量 Prompt。",
    stars: "120k+",
    url: "https://github.com/f/awesome-chatgpt-prompts",
    tags: ["Prompt", "ChatGPT", "Claude", "效率"]
  },
  {
    id: "awesome-langchain",
    name: "awesome-langchain",
    title: "LangChain & Agent 生态精选",
    category: "ai",
    desc: "精选基于 LangChain、LlamaIndex 等构建的智能体、RAG 向量检索与应用示例。",
    stars: "11k+",
    url: "https://github.com/kyrolabs/awesome-langchain",
    tags: ["Agent", "RAG", "向量检索", "Python"]
  },
  // 2. 现代前端
  {
    id: "awesome-vue",
    name: "awesome-vue",
    title: "Vue.js 官方精选生态资源",
    category: "frontend",
    desc: "Vue 3 官方社区维护的周边全景：UI 组件库、状态管理、模板、工具与教程。",
    stars: "72k+",
    url: "https://github.com/vuejs/awesome-vue",
    tags: ["Vue3", "UI库", "Pinia", "Vite"]
  },
  {
    id: "awesome-react",
    name: "awesome-react",
    title: "React 生态完整全景清单",
    category: "frontend",
    desc: "精选 React 核心生态资源：Next.js、Hooks、动画库、表单与全栈方案。",
    stars: "66k+",
    url: "https://github.com/enaqx/awesome-react",
    tags: ["React", "Next.js", "前端", "Hooks"]
  },
  {
    id: "awesome-tailwind-css",
    name: "awesome-tailwindcss",
    title: "Tailwind CSS 神器集合",
    category: "frontend",
    desc: "优质 Tailwind 插件、设计系统组件、配色生成器与现代排版实践。",
    stars: "16k+",
    url: "https://github.com/aniftyco/awesome-tailwindcss",
    tags: ["CSS", "Tailwind", "样式", "UI"]
  },
  {
    id: "awesome-electron",
    name: "awesome-electron",
    title: "Electron 桌面端开发精选",
    category: "frontend",
    desc: "使用 Web 技术打造跨平台桌面软件的实用框架、打包工具与知名开源软件清单。",
    stars: "26k+",
    url: "https://github.com/sindresorhus/awesome-electron",
    tags: ["桌面端", "CrossPlatform", "Node"]
  },
  // 3. 后端与多语言
  {
    id: "awesome-python",
    name: "awesome-python",
    title: "Python 顶级开源库与框架大全",
    category: "backend",
    desc: "Python 开发者必备百科全书：涵盖爬虫、Web 框架、并发、科学计算与工具库。",
    stars: "230k+",
    url: "https://github.com/vinta/awesome-python",
    tags: ["Python", "FastAPI", "自动化", "爬虫"]
  },
  {
    id: "awesome-go",
    name: "awesome-go",
    title: "Go 语言实用包与高并发工具",
    category: "backend",
    desc: "Golang 高性能后端、微服务架构、网络库、存储引擎与脚手架。",
    stars: "140k+",
    url: "https://github.com/avelino/awesome-go",
    tags: ["Go", "高并发", "微服务", "网络"]
  },
  {
    id: "awesome-rust",
    name: "awesome-rust",
    title: "Rust 语言神级开源应用与库",
    category: "backend",
    desc: "极速且安全的现代系统编程：WebAssembly、高性能网络、CLI 工具与游戏开发。",
    stars: "45k+",
    url: "https://github.com/rust-unofficial/awesome-rust",
    tags: ["Rust", "系统级", "WASM", "高性能"]
  },
  {
    id: "awesome-nodejs",
    name: "awesome-nodejs",
    title: "Node.js 实用包与服务端清单",
    category: "backend",
    desc: "高星 Node.js 库、异步处理、文件系统与现代后端运行时方案。",
    stars: "57k+",
    url: "https://github.com/sindresorhus/awesome-nodejs",
    tags: ["Node.js", "TypeScript", "后端"]
  },
  // 4. 自建服务与私有云
  {
    id: "awesome-selfhosted",
    name: "awesome-selfhosted",
    title: "Self-Hosted 自由自建私有服务大全",
    category: "selfhosted",
    desc: "摆脱云服务垄断！自建个人网盘、家庭媒体中心、个人笔记、密码管理器与 Git 服务器。",
    stars: "210k+",
    url: "https://github.com/awesome-selfhosted/awesome-selfhosted",
    tags: ["私有云", "Docker", "NAS", "本地优先"]
  },
  {
    id: "awesome-docker",
    name: "awesome-docker",
    title: "Docker 容器技术与镜像实战",
    category: "selfhosted",
    desc: "容器化部署精选、Compose 模板、轻量运维面板与极速优化工具。",
    stars: "31k+",
    url: "https://github.com/veggiemonk/awesome-docker",
    tags: ["Docker", "容器", "DevOps", "运维"]
  },
  {
    id: "awesome-sysadmin",
    name: "awesome-sysadmin",
    title: "Linux 与系统管理员神级清单",
    category: "selfhosted",
    desc: "系统监控、备份方案、自动化编排、日志分析与安全加固必备开源神器。",
    stars: "28k+",
    url: "https://github.com/kahun/awesome-sysadmin",
    tags: ["Linux", "系统管理", "监控", "备份"]
  },
  // 5. CLI 与效率工具
  {
    id: "awesome-cli",
    name: "awesome-cli-apps",
    title: "现代命令行 CLI 生产力神器",
    category: "tools",
    desc: "终极终端生产力！现代替代品（bat、eza、ripgrep、fzf）与炫酷终端增强应用。",
    stars: "25k+",
    url: "https://github.com/agarrharr/awesome-cli-apps",
    tags: ["终端", "命令行", "CLI", "效率"]
  },
  {
    id: "awesome-mac",
    name: "awesome-mac",
    title: "macOS 绝赞开源与实用软件清单",
    category: "tools",
    desc: "让 Mac 体验更进一步的顶尖开发者工具、窗口管理、效率辅助与设计软件。",
    stars: "74k+",
    url: "https://github.com/jaywcjlove/awesome-mac",
    tags: ["macOS", "桌面", "效率", "开发工具"]
  },
  {
    id: "awesome-windows",
    name: "awesome-windows",
    title: "Windows 开发者高级工具合集",
    category: "tools",
    desc: "针对 Windows 10/11 的极简美化、WSL2、终端配置、PowerToys 与效率神器。",
    stars: "11k+",
    url: "https://github.com/Awesome-Windows/Awesome",
    tags: ["Windows", "WSL", "美化", "工具"]
  },
  // 6. 计算机体系与学习
  {
    id: "awesome-cs-courses",
    name: "awesome-cs-courses",
    title: "全球顶尖名校计算机公开课汇总",
    category: "learning",
    desc: "斯坦福、MIT、伯克利等世界名校的计算机科学系统化自学路线与视频作业。",
    stars: "61k+",
    url: "https://github.com/prakhar1989/awesome-courses",
    tags: ["计算机科学", "名校课程", "算法", "操作系统"]
  },
  {
    id: "awesome-free-programming-books",
    name: "free-programming-books",
    title: "经典免费编程电子书大全",
    category: "learning",
    desc: "全语言覆盖的权威经典开源技术书籍、教程与交互式编程学习资源。",
    stars: "340k+",
    url: "https://github.com/EbookFoundation/free-programming-books",
    tags: ["电子书", "编程入门", "教程", "免费资源"]
  },
  {
    id: "awesome-algorithms",
    name: "awesome-algorithms",
    title: "数据结构与算法精选索引",
    category: "learning",
    desc: "刷题必备、算法可视化、经典数据结构实现与面试精编题解。",
    stars: "17k+",
    url: "https://github.com/tayllan/awesome-algorithms",
    tags: ["算法", "数据结构", "LeetCode", "面试"]
  }
], ms = { class: "gh-awesome-wrapper" }, fs = { class: "gh-awesome-header" }, vs = { class: "gh-awesome-pills" }, bs = ["onClick"], ys = { class: "gh-awesome-grid" }, _s = ["onClick"], ws = { class: "gh-awesome-card-head" }, ks = { class: "gh-awesome-card-name" }, $s = {
  class: "gh-awesome-stars",
  title: "GitHub Star 预估"
}, Cs = { class: "gh-awesome-desc" }, Ss = { class: "gh-awesome-footer" }, Gs = { class: "gh-awesome-tags" }, Rs = ["href"], Ms = {
  key: 0,
  class: "gh-awesome-empty"
}, As = /* @__PURE__ */ xe({
  __name: "GitHubAwesome",
  setup(b) {
    const r = M("all"), l = ie(() => gs.filter((p) => r.value === "all" || p.category === r.value));
    function u(p) {
      window.open(p, "_blank", "noreferrer");
    }
    return (p, h) => (t(), s("div", ms, [
      e("header", fs, [
        h[1] || (h[1] = e("div", { class: "gh-awesome-intro" }, [
          e("div", { class: "gh-awesome-title" }, [
            e("span", { class: "gh-awesome-mark" }, "🌟"),
            e("div", null, [
              e("h3", null, "Awesome 优质资源宝库"),
              e("small", null, "全球顶级开源清单索引 · 点击卡片即可快速直达探索")
            ])
          ])
        ], -1)),
        e("div", vs, [
          (t(!0), s(q, null, te(o(hs), (S) => (t(), s("button", {
            key: S.id,
            type: "button",
            class: Q(["gh-awesome-pill", { active: r.value === S.id }]),
            onClick: ($) => r.value = S.id
          }, [
            e("span", null, a(S.icon), 1),
            e("b", null, a(S.name), 1)
          ], 10, bs))), 128))
        ])
      ]),
      e("div", ys, [
        (t(!0), s(q, null, te(l.value, (S) => (t(), s("article", {
          key: S.id,
          class: "gh-awesome-card",
          onClick: ($) => u(S.url)
        }, [
          e("div", ws, [
            e("div", ks, [
              e("strong", null, a(S.title), 1),
              e("small", null, a(S.name), 1)
            ]),
            e("span", $s, "★ " + a(S.stars), 1)
          ]),
          e("p", Cs, a(S.desc), 1),
          e("div", Ss, [
            e("div", Gs, [
              (t(!0), s(q, null, te(S.tags, ($) => (t(), s("span", {
                key: $,
                class: "gh-awesome-tag"
              }, a($), 1))), 128))
            ]),
            e("a", {
              class: "gh-awesome-link-btn",
              href: S.url,
              target: "_blank",
              rel: "noreferrer",
              onClick: h[0] || (h[0] = ne(() => {
              }, ["stop"]))
            }, " 访问仓库 ↗ ", 8, Rs)
          ])
        ], 8, _s))), 128)),
        l.value.length ? w("", !0) : (t(), s("div", Ms, [...h[2] || (h[2] = [
          e("span", null, "⌕ 没有找到匹配的 Awesome 资源", -1)
        ])]))
      ])
    ]));
  }
}), Ts = /* @__PURE__ */ Ee(As, [["__scopeId", "data-v-d62d68b7"]]), Ye = "gh_my_repos_cache_v1", ut = "gh_my_repo_groups_v2", ct = "gh_my_repo_groups_map_v2", O = Ze({
  loading: !1,
  errorMessage: "",
  repos: [],
  customGroups: [],
  repoGroupsMap: {},
  searchQuery: "",
  editingColumnGroup: null,
  composerActiveColumnId: null
});
function tt(b) {
  return b.trim().replace(/[\r\n\t]/g, "").slice(0, 50);
}
class at {
  constructor() {
    this.abortController = null, this.inFlightPromise = null;
  }
  static getInstance() {
    return at.instance || (at.instance = new at()), at.instance;
  }
  /**
   * 初始化并加载数据（SWR 策略，支持并发防抖与请求去重）
   */
  async load(r = !1) {
    if (!r && this.inFlightPromise)
      return this.inFlightPromise;
    r && (this.abortController?.abort(), this.inFlightPromise = null), this.abortController = new AbortController();
    const l = this.abortController.signal, u = (async () => {
      await this.loadPersistedGroups();
      const p = await Ve.get(Ye);
      if (p && p.length ? this.hydrateRepos(p) : O.repos.length && this.hydrateRepos(O.repos), r || !O.repos.length) {
        O.loading = !0, O.errorMessage = "";
        try {
          await this.fetchRemote(l);
        } catch (S) {
          if (S.name === "AbortError") return;
          O.errorMessage = S.message || "获取个人仓库失败";
        } finally {
          O.loading = !1;
        }
      } else
        this.fetchRemote(l).catch(() => {
        });
    })();
    return this.inFlightPromise = u.finally(() => {
      this.inFlightPromise === u && (this.inFlightPromise = null);
    }), this.inFlightPromise;
  }
  async fetchRemote(r) {
    const { ghUser: l, ghToken: u } = await At();
    if (!l && !u) {
      O.errorMessage = "请先在 GitHub 设置中配置用户名或个人访问 Token。";
      return;
    }
    const p = rt(u), h = [], S = /* @__PURE__ */ new Set();
    if (l)
      try {
        const G = `https://api.github.com/users/${encodeURIComponent(l)}/repos?type=owner&sort=updated&per_page=100`, C = await fetch(G, { method: "GET", headers: p, signal: r });
        if (C.ok) {
          const J = await C.json();
          if (Array.isArray(J))
            for (const H of J)
              H && H.id && !S.has(H.id) && (S.add(H.id), h.push(H));
        }
      } catch (G) {
        if (G.name === "AbortError") throw G;
      }
    if (u)
      try {
        const C = await fetch("https://api.github.com/user/repos?affiliation=owner&sort=updated&per_page=100", { method: "GET", headers: p, signal: r });
        if (C.ok) {
          const J = await C.json();
          if (Array.isArray(J))
            for (const H of J)
              H && H.id && !S.has(H.id) && (S.add(H.id), h.push(H));
        }
      } catch (G) {
        if (G.name === "AbortError") throw G;
      }
    if (!h.length) {
      O.repos.length || (O.errorMessage = "未能读取到个人仓库，请检查网络或 GitHub 设置。");
      return;
    }
    const $ = h.map((G) => {
      const C = G.full_name || `${G.owner?.login || l}/${G.name}`, J = G.name, H = O.repoGroupsMap[C] || O.repoGroupsMap[J] || O.repoGroupsMap[C.toLowerCase()] || O.repoGroupsMap[J.toLowerCase()] || [];
      return {
        id: G.id,
        name: G.name,
        fullName: C,
        description: G.description || "",
        isPrivate: !!G.private,
        isFork: !!G.fork,
        htmlUrl: G.html_url || `https://github.com/${l}/${G.name}`,
        language: G.language || null,
        stargazersCount: Number(G.stargazers_count) || 0,
        forksCount: Number(G.forks_count) || 0,
        openIssuesCount: Number(G.open_issues_count) || 0,
        topics: Array.isArray(G.topics) ? G.topics.map((A) => String(A).toLowerCase()) : [],
        localGroups: H,
        updatedAt: G.updated_at || "",
        pushedAt: G.pushed_at || "",
        defaultBranch: G.default_branch || "main"
      };
    });
    this.hydrateRepos($), await Ve.set(Ye, $, { ttlMs: 30 * 86400 * 1e3 });
  }
  hydrateRepos(r) {
    let l = !1;
    O.repos = r.map((u) => {
      const p = O.repoGroupsMap[u.fullName] || O.repoGroupsMap[u.name] || O.repoGroupsMap[u.fullName.toLowerCase()] || O.repoGroupsMap[u.name.toLowerCase()], h = u.localGroups && u.localGroups.length ? u.localGroups : null, S = ts(u, O.customGroups), $ = (p && p.length ? p : null) || h || S, G = $ ? [...new Set($.filter(Boolean))] : [];
      return G.length && (!O.repoGroupsMap[u.fullName] || !O.repoGroupsMap[u.fullName].length) && (O.repoGroupsMap[u.fullName] = G, l = !0), {
        ...u,
        localGroups: G
      };
    }), l && this.persistGroupsMap();
  }
  /**
   * 将仓库添加到本地自定义分组
   */
  async addRepoToGroup(r, l) {
    const u = tt(l);
    u && (r.localGroups.includes(u) || r.localGroups.push(u), O.repoGroupsMap[r.fullName] = [...r.localGroups], await this.persistGroupsMap(), await Ve.set(Ye, O.repos, { ttlMs: 30 * 86400 * 1e3 }));
  }
  /**
   * 将仓库从指定本地分组中移出
   */
  async removeRepoFromGroup(r, l) {
    r.localGroups = r.localGroups.filter((u) => u !== l), O.repoGroupsMap[r.fullName] = [...r.localGroups], await this.persistGroupsMap(), await Ve.set(Ye, O.repos, { ttlMs: 30 * 86400 * 1e3 });
  }
  /**
   * 将仓库移动到指定分组（替换原有分组）
   */
  async moveRepoToGroup(r, l) {
    if (!l)
      r.localGroups = [];
    else {
      const u = tt(l);
      if (!u) return;
      r.localGroups = [u];
    }
    O.repoGroupsMap[r.fullName] = [...r.localGroups], await this.persistGroupsMap(), await Ve.set(Ye, O.repos, { ttlMs: 30 * 86400 * 1e3 });
  }
  /**
   * 新建一个本地分组板块
   */
  async createGroup(r) {
    const l = tt(r);
    return l ? O.customGroups.includes(l) ? (alert(`分组「${l}」已存在。`), null) : (O.customGroups.push(l), await this.persistGroups(), l) : (alert("分组名称不能为空。"), null);
  }
  /**
   * 重命名本地分组
   */
  async renameGroup(r, l) {
    const u = tt(l);
    return u ? r === u ? !0 : O.customGroups.includes(u) ? (alert(`已存在名为「${u}」的分组。`), !1) : (O.customGroups = O.customGroups.map((p) => p === r ? u : p), O.repos.forEach((p) => {
      p.localGroups.includes(r) && (p.localGroups = p.localGroups.map((h) => h === r ? u : h), O.repoGroupsMap[p.fullName] = [...p.localGroups]);
    }), await this.persistGroups(), await this.persistGroupsMap(), await Ve.set(Ye, O.repos, { ttlMs: 30 * 86400 * 1e3 }), !0) : (alert("新分组名称不能为空。"), !1);
  }
  /**
   * 删除本地分组
   */
  async deleteGroup(r) {
    const l = O.repos.filter((p) => p.localGroups.includes(r)).length, u = l > 0 ? `确定删除分组「${r}」吗？
该分组下的 ${l} 个仓库将被归入“未分类”，不会影响 GitHub 线上仓库。` : `确定删除空分组「${r}」吗？`;
    return confirm(u) ? (O.customGroups = O.customGroups.filter((p) => p !== r), O.repos.forEach((p) => {
      p.localGroups.includes(r) && (p.localGroups = p.localGroups.filter((h) => h !== r), O.repoGroupsMap[p.fullName] = [...p.localGroups]);
    }), await this.persistGroups(), await this.persistGroupsMap(), await Ve.set(Ye, O.repos, { ttlMs: 30 * 86400 * 1e3 }), !0) : !1;
  }
  async loadPersistedGroups() {
    try {
      let r = null, l = null;
      if (typeof chrome < "u" && chrome.storage?.local) {
        const u = await chrome.storage.local.get([ut, ct]);
        r = u?.[ut], l = u?.[ct];
      }
      if (!r || !Array.isArray(r)) {
        const u = localStorage.getItem(ut);
        u && (r = JSON.parse(u));
      }
      if (!l || typeof l != "object") {
        const u = localStorage.getItem(ct);
        u && (l = JSON.parse(u));
      }
      Array.isArray(r) && (O.customGroups = r.map(tt).filter(Boolean)), l && typeof l == "object" && (O.repoGroupsMap = l);
    } catch {
    }
  }
  async persistGroupsMap() {
    try {
      const r = { ...O.repoGroupsMap };
      typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.set({ [ct]: r }), localStorage.setItem(ct, JSON.stringify(r));
    } catch {
    }
  }
  async persistGroups() {
    const r = Array.from(new Set(O.customGroups.map(tt).filter(Boolean)));
    try {
      typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.set({ [ut]: r }), localStorage.setItem(ut, JSON.stringify(r));
    } catch {
    }
  }
}
const Ce = at.getInstance(), Ls = { class: "my-repos-workspace" }, Ds = {
  key: 0,
  class: "error-banner"
}, Hs = { class: "shelf-header" }, xs = { class: "shelf-left" }, Es = { class: "shelf-badge" }, Is = { class: "shelf-right" }, Us = ["title"], Ns = ["onDragstart", "onContextmenu"], Ps = { class: "repo-card-head" }, Os = ["title", "onClick"], Fs = {
  key: 0,
  class: "badge-repo-visibility private"
}, js = {
  key: 1,
  class: "badge-repo-visibility fork"
}, Bs = ["title"], qs = {
  key: 1,
  class: "repo-topics-row"
}, zs = { class: "repo-card-footer" }, Ws = { class: "meta-left" }, Vs = {
  key: 0,
  class: "meta-item lang"
}, Ys = { class: "meta-item" }, Ks = {
  key: 1,
  class: "meta-item"
}, Zs = ["title"], Xs = { class: "board-columns-track" }, Qs = ["onDragover", "onDragleave", "onDrop"], Js = { class: "column-header" }, ea = {
  key: 0,
  class: "column-title-group"
}, ta = ["title"], sa = { class: "badge-count" }, aa = {
  key: 1,
  class: "column-rename-group"
}, oa = ["onKeydown"], na = ["onClick"], la = { class: "column-actions" }, ra = ["onClick"], ia = {
  key: 0,
  class: "col-popover-menu"
}, ua = ["onClick"], ca = ["onClick"], da = { class: "column-cards-scroll" }, pa = ["onDragstart", "onContextmenu"], ha = { class: "repo-card-head" }, ga = ["title", "onClick"], ma = {
  key: 0,
  class: "badge-repo-visibility private"
}, fa = {
  key: 1,
  class: "badge-repo-visibility fork"
}, va = ["title"], ba = { class: "repo-topics-row" }, ya = { class: "topic-chip active-chip" }, _a = ["onClick"], wa = { class: "repo-card-footer" }, ka = { class: "meta-left" }, $a = {
  key: 0,
  class: "meta-item lang"
}, Ca = { class: "meta-item" }, Sa = {
  key: 1,
  class: "meta-item"
}, Ga = { class: "meta-date" }, Ra = {
  key: 0,
  class: "empty-column-placeholder"
}, Ma = { class: "board-column new-column-slot" }, Aa = {
  key: 1,
  class: "new-column-composer"
}, Ta = { class: "composer-actions" }, La = ["onClick"], Da = /* @__PURE__ */ xe({
  __name: "GitHubMyRepos",
  props: {
    active: { type: Boolean }
  },
  setup(b) {
    const r = b, l = M(""), u = M(!1), p = M(null), h = M(""), S = M(null), $ = M(null), G = M(null), C = M(!1);
    function J() {
      C.value = !C.value;
    }
    function H(m) {
      const g = G.value;
      g && (Math.abs(m.deltaX) > Math.abs(m.deltaY) && m.deltaX !== 0 || m.deltaY !== 0 && (m.preventDefault(), g.scrollLeft += m.deltaY));
    }
    const A = M(null), y = M(null), T = M(null);
    let x = null, Z = 0;
    const I = Ze({
      visible: !1,
      x: 0,
      y: 0,
      repo: null,
      fromGroup: null
    }), N = M(null), E = M(!1);
    function W() {
      I.visible = !1, N.value = null;
    }
    function pe(m, g, f) {
      m.preventDefault(), m.stopPropagation();
      let L = m.clientX, v = m.clientY;
      L > window.innerWidth - 200 && (L = window.innerWidth - 210), v > window.innerHeight - 240 && (v = window.innerHeight - 245), I.x = L, I.y = v, I.repo = g, I.fromGroup = f, I.visible = !0, N.value = "folder", E.value = L > window.innerWidth - 380;
    }
    async function de() {
      const m = I.repo;
      W(), m && await Ce.moveRepoToGroup(m, null);
    }
    async function le(m) {
      const g = I.repo;
      W(), g && await Ce.moveRepoToGroup(g, m);
    }
    async function P() {
      const m = I.repo;
      if (W(), !!m)
        try {
          await navigator.clipboard.writeText(m.htmlUrl), It.show({
            appName: "GitHub",
            title: U("github.myRepos.copiedUrlTitle"),
            message: U("github.myRepos.copiedUrlMsg", { name: m.name })
          });
        } catch {
        }
    }
    async function z() {
      const m = I.repo;
      if (W(), !!m)
        try {
          const g = `git clone ${m.htmlUrl}.git`;
          await navigator.clipboard.writeText(g), It.show({
            appName: "GitHub",
            title: U("github.myRepos.copiedCloneTitle"),
            message: g
          });
        } catch {
        }
    }
    function X() {
      const m = I.repo;
      W(), m && ze(m.htmlUrl);
    }
    function F() {
      const m = I.repo;
      W(), m && jt.open({
        fullName: m.fullName,
        description: m.description || "",
        stars: m.stargazersCount,
        language: m.language || void 0,
        updated: m.pushedAt
      });
    }
    function B(m) {
      m.target?.closest(".gh-repo-context-menu") || I.visible && W();
    }
    function ue(m) {
      m.key === "Escape" && I.visible && W();
    }
    const me = ie(() => O.customGroups), ce = ie(() => O.repos), re = ie(() => ce.value.filter((m) => !m.localGroups.length));
    function ke(m) {
      return ce.value.filter((g) => g.localGroups.includes(m));
    }
    async function ye() {
      const m = l.value.trim();
      if (!m) return;
      await Ce.createGroup(m) && (l.value = "", u.value = !1);
    }
    function Ae(m) {
      S.value = m, h.value = m, p.value = null;
    }
    async function Ie(m) {
      const g = h.value.trim();
      if (!g || g === m) {
        S.value = null;
        return;
      }
      await Ce.renameGroup(m, g) && (S.value = null);
    }
    async function De(m) {
      p.value = null, await Ce.deleteGroup(m);
    }
    async function Ue(m, g) {
      await Ce.removeRepoFromGroup(m, g);
    }
    function Oe(m) {
      const g = $.value;
      if (!g) return;
      const L = m.target?.closest(".column-cards-scroll");
      if (L && L.scrollHeight > L.clientHeight && !m.shiftKey && m.deltaX === 0) {
        const v = L.scrollTop <= 0 && m.deltaY < 0, d = L.scrollTop + L.clientHeight >= L.scrollHeight - 1 && m.deltaY > 0;
        if (!v && !d)
          return;
      }
      Math.abs(m.deltaX) > Math.abs(m.deltaY) && m.deltaX !== 0 || m.deltaY !== 0 && (m.preventDefault(), g.scrollLeft += m.deltaY);
    }
    function Te(m) {
      if (!A.value || !$.value) return;
      m.preventDefault();
      const g = m.deltaX !== 0 ? m.deltaX : m.deltaY;
      $.value.scrollLeft += g;
    }
    function Le() {
      if (x !== null) return;
      const m = () => {
        $.value && Z !== 0 ? ($.value.scrollLeft += Z, x = requestAnimationFrame(m)) : Re();
      };
      x = requestAnimationFrame(m);
    }
    function Re() {
      x !== null && (cancelAnimationFrame(x), x = null), Z = 0;
    }
    function j(m) {
      if (!A.value || !$.value) return;
      const g = $.value.getBoundingClientRect(), f = 100;
      if (m > g.right - f) {
        const L = Math.min(1, Math.max(0.1, (m - (g.right - f)) / f));
        Z = Math.round(L * 20), Le();
      } else if (m < g.left + f) {
        const L = Math.min(1, Math.max(0.1, (g.left + f - m) / f));
        Z = -Math.round(L * 20), Le();
      } else
        Re();
    }
    function k(m) {
      A.value && (m.preventDefault(), j(m.clientX));
    }
    function V(m, g, f) {
      W(), A.value = g, y.value = f, m.dataTransfer && (m.dataTransfer.effectAllowed = "move", m.dataTransfer.setData("text/plain", `${g.id}:${f}`)), window.addEventListener("wheel", Te, { passive: !1 });
    }
    function we() {
      A.value = null, y.value = null, T.value = null, Re(), window.removeEventListener("wheel", Te);
    }
    function Fe(m, g) {
      A.value && (m.preventDefault(), m.dataTransfer && (m.dataTransfer.dropEffect = "move"), T.value = g, j(m.clientX));
    }
    function Ne(m, g) {
      const f = m.currentTarget, L = m.relatedTarget;
      f?.contains(L) || T.value === g && (T.value = null);
    }
    async function Qe(m, g) {
      m.preventDefault();
      const f = A.value, L = y.value;
      we(), f && (g === "default" ? L && L !== "default" ? await Ce.removeRepoFromGroup(f, L) : await Ce.moveRepoToGroup(f, null) : (await Ce.addRepoToGroup(f, g), L && L !== "default" && L !== g && await Ce.removeRepoFromGroup(f, L)));
    }
    function ze(m) {
      window.open(m, "_blank", "noopener,noreferrer");
    }
    function Je(m) {
      if (!m) return "";
      try {
        const g = new Date(m);
        return `${g.getFullYear()}-${String(g.getMonth() + 1).padStart(2, "0")}-${String(g.getDate()).padStart(2, "0")}`;
      } catch {
        return "";
      }
    }
    return be(
      () => r.active,
      (m) => {
        W(), m && Ce.load();
      }
    ), gt(() => {
      window.addEventListener("pointerdown", B), window.addEventListener("keydown", ue), Ce.load();
    }), yt(() => {
      Re(), window.removeEventListener("wheel", Te), window.removeEventListener("pointerdown", B), window.removeEventListener("keydown", ue);
    }), (m, g) => (t(), s("div", Ls, [
      o(O).errorMessage ? (t(), s("div", Ds, [
        e("span", null, "⚠️ " + a(o(O).errorMessage), 1),
        e("button", {
          type: "button",
          class: "btn-retry",
          onClick: g[0] || (g[0] = (f) => o(Ce).load(!0))
        }, "重试")
      ])) : w("", !0),
      e("section", {
        class: Q(["default-shelf-area", { "is-collapsed": C.value, "drop-active": T.value === "default" }]),
        onDragover: g[1] || (g[1] = (f) => Fe(f, "default")),
        onDragleave: g[2] || (g[2] = (f) => Ne(f, "default")),
        onDrop: g[3] || (g[3] = (f) => Qe(f, "default"))
      }, [
        e("header", Hs, [
          e("div", xs, [
            g[21] || (g[21] = e("span", { class: "shelf-icon" }, "📁", -1)),
            g[22] || (g[22] = e("span", { class: "shelf-title" }, "未分类仓库", -1)),
            e("span", Es, a(re.value.length), 1),
            g[23] || (g[23] = e("span", { class: "shelf-sub-tip" }, "（拖入此处即可取消分组归属，不会修改 GitHub 远端 Topics）", -1))
          ]),
          e("div", Is, [
            re.value.length ? (t(), s("button", {
              key: 0,
              type: "button",
              class: "shelf-toggle-btn",
              title: C.value ? o(U)("github.myRepos.expandShelf") : o(U)("github.myRepos.collapseShelf"),
              onClick: J
            }, a(C.value ? o(U)("github.myRepos.expandBtn") : o(U)("github.myRepos.collapseBtn")), 9, Us)) : w("", !0)
          ])
        ]),
        re.value.length ? Ge((t(), s("div", {
          key: 0,
          ref_key: "shelfScrollRef",
          ref: G,
          class: "shelf-cards-scroll",
          onWheel: H
        }, [
          (t(!0), s(q, null, te(re.value, (f) => (t(), s("div", {
            key: f.id,
            class: Q(["repo-card shelf-card", { "card-dragging": A.value?.id === f.id }]),
            draggable: "true",
            onDragstart: (L) => V(L, f, "default"),
            onDragend: we,
            onContextmenu: (L) => pe(L, f, "default")
          }, [
            e("div", Ps, [
              e("span", {
                class: "repo-name",
                title: f.fullName,
                onClick: (L) => ze(f.htmlUrl)
              }, a(f.name), 9, Os),
              f.isPrivate ? (t(), s("span", Fs, "私有")) : w("", !0),
              f.isFork ? (t(), s("span", js, "Fork")) : w("", !0)
            ]),
            f.description ? (t(), s("p", {
              key: 0,
              class: "repo-desc",
              title: f.description
            }, a(f.description), 9, Bs)) : w("", !0),
            f.topics.length ? (t(), s("div", qs, [
              (t(!0), s(q, null, te(f.topics, (L) => (t(), s("span", {
                key: L,
                class: "topic-chip-tag",
                title: "GitHub 远端引流标签"
              }, " #" + a(L), 1))), 128))
            ])) : w("", !0),
            e("div", zs, [
              e("div", Ws, [
                f.language ? (t(), s("span", Vs, [
                  g[24] || (g[24] = e("span", { class: "lang-color" }, null, -1)),
                  ae(a(f.language), 1)
                ])) : w("", !0),
                e("span", Ys, "⭐ " + a(f.stargazersCount), 1),
                f.forksCount ? (t(), s("span", Ks, "🍴 " + a(f.forksCount), 1)) : w("", !0)
              ]),
              e("span", {
                class: "meta-date",
                title: "最后更新：" + f.updatedAt
              }, a(Je(f.pushedAt || f.updatedAt)), 9, Zs)
            ])
          ], 42, Ns))), 128))
        ], 544)), [
          [nt, !C.value]
        ]) : w("", !0)
      ], 34),
      e("div", {
        ref_key: "boardViewportRef",
        ref: $,
        class: "board-viewport",
        onWheel: Oe,
        onDragover: k
      }, [
        e("div", Xs, [
          (t(!0), s(q, null, te(me.value, (f) => (t(), s("section", {
            key: f,
            class: Q(["board-column topic-column", { "drop-active": T.value === f }]),
            onDragover: (L) => Fe(L, f),
            onDragleave: (L) => Ne(L, f),
            onDrop: (L) => Qe(L, f)
          }, [
            e("header", Js, [
              S.value !== f ? (t(), s("div", ea, [
                g[25] || (g[25] = e("span", { class: "col-dot topic-dot" }, null, -1)),
                e("h3", {
                  class: "column-title",
                  title: "自定义分组: " + f
                }, " 📁 " + a(f), 9, ta),
                e("span", sa, a(ke(f).length), 1)
              ])) : (t(), s("div", aa, [
                Ge(e("input", {
                  "onUpdate:modelValue": g[4] || (g[4] = (L) => h.value = L),
                  type: "text",
                  class: "rename-input",
                  onKeydown: [
                    (L) => o(Et)(L, () => Ie(f)),
                    g[5] || (g[5] = Tt((L) => S.value = null, ["esc"]))
                  ],
                  autofocus: ""
                }, null, 40, oa), [
                  [Xe, h.value]
                ]),
                e("button", {
                  type: "button",
                  class: "btn-confirm-rename",
                  onClick: (L) => Ie(f)
                }, "✓", 8, na),
                e("button", {
                  type: "button",
                  class: "btn-cancel-rename",
                  onClick: g[6] || (g[6] = (L) => S.value = null)
                }, "✕")
              ])),
              e("div", la, [
                e("button", {
                  type: "button",
                  class: "col-more-btn",
                  title: "分组操作",
                  onClick: (L) => p.value = p.value === f ? null : f
                }, "•••", 8, ra),
                p.value === f ? (t(), s("div", ia, [
                  e("button", {
                    type: "button",
                    class: "menu-item",
                    onClick: (L) => Ae(f)
                  }, " 重命名分组 ", 8, ua),
                  e("button", {
                    type: "button",
                    class: "menu-item danger",
                    onClick: (L) => De(f)
                  }, " 删除分组 ", 8, ca)
                ])) : w("", !0)
              ])
            ]),
            e("div", da, [
              (t(!0), s(q, null, te(ke(f), (L) => (t(), s("div", {
                key: L.id,
                class: Q(["repo-card", { "card-dragging": A.value?.id === L.id }]),
                draggable: "true",
                onDragstart: (v) => V(v, L, f),
                onDragend: we,
                onContextmenu: (v) => pe(v, L, f)
              }, [
                e("div", ha, [
                  e("span", {
                    class: "repo-name",
                    title: L.fullName,
                    onClick: (v) => ze(L.htmlUrl)
                  }, a(L.name), 9, ga),
                  L.isPrivate ? (t(), s("span", ma, "私有")) : w("", !0),
                  L.isFork ? (t(), s("span", fa, "Fork")) : w("", !0)
                ]),
                L.description ? (t(), s("p", {
                  key: 0,
                  class: "repo-desc",
                  title: L.description
                }, a(L.description), 9, va)) : w("", !0),
                e("div", ba, [
                  e("span", ya, [
                    ae(" 📁 " + a(f) + " ", 1),
                    e("i", {
                      class: "remove-topic-btn",
                      title: "从该分组移出",
                      onClick: ne((v) => Ue(L, f), ["stop"])
                    }, "✕", 8, _a)
                  ]),
                  (t(!0), s(q, null, te(L.topics, (v) => (t(), s("span", {
                    key: v,
                    class: "topic-chip-tag",
                    title: "GitHub 远端引流标签"
                  }, " #" + a(v), 1))), 128))
                ]),
                e("div", wa, [
                  e("div", ka, [
                    L.language ? (t(), s("span", $a, [
                      g[26] || (g[26] = e("span", { class: "lang-color" }, null, -1)),
                      ae(a(L.language), 1)
                    ])) : w("", !0),
                    e("span", Ca, "⭐ " + a(L.stargazersCount), 1),
                    L.forksCount ? (t(), s("span", Sa, "🍴 " + a(L.forksCount), 1)) : w("", !0)
                  ]),
                  e("span", Ga, a(Je(L.pushedAt || L.updatedAt)), 1)
                ])
              ], 42, pa))), 128)),
              ke(f).length ? w("", !0) : (t(), s("div", Ra, [...g[27] || (g[27] = [
                e("span", null, "暂无仓库，可从上方或其它列拖入", -1)
              ])]))
            ])
          ], 42, Qs))), 128)),
          e("section", Ma, [
            u.value ? (t(), s("div", Aa, [
              g[29] || (g[29] = e("header", { class: "composer-header" }, [
                e("strong", null, "新建分组板块"),
                e("small", null, "支持中文命名，仅在插件内归类，不影响 GitHub 远端 Topics")
              ], -1)),
              Ge(e("input", {
                "onUpdate:modelValue": g[8] || (g[8] = (f) => l.value = f),
                type: "text",
                placeholder: "输入分组名称（如：前端工具、深度学习）",
                class: "composer-input",
                onKeydown: [
                  g[9] || (g[9] = (f) => o(Et)(f, ye)),
                  g[10] || (g[10] = Tt((f) => u.value = !1, ["esc"]))
                ],
                autofocus: ""
              }, null, 544), [
                [Xe, l.value]
              ]),
              e("div", Ta, [
                e("button", {
                  type: "button",
                  class: "btn-primary",
                  onClick: ye
                }, "创建"),
                e("button", {
                  type: "button",
                  class: "btn-cancel",
                  onClick: g[11] || (g[11] = (f) => u.value = !1)
                }, a(o(U)("common.cancel")), 1)
              ])
            ])) : (t(), s("div", {
              key: 0,
              class: "new-column-placeholder",
              onClick: g[7] || (g[7] = (f) => u.value = !0)
            }, [...g[28] || (g[28] = [
              e("span", { class: "plus-icon" }, "＋", -1),
              e("span", { class: "new-col-text" }, "新建分组板块", -1)
            ])]))
          ])
        ])
      ], 544),
      (t(), Se(Rt, { to: "body" }, [
        I.visible && I.repo ? (t(), s("div", {
          key: 0,
          class: "fo-cover-context-menu gh-repo-context-menu",
          style: lt({ left: `${I.x}px`, top: `${I.y}px` }),
          onClick: g[19] || (g[19] = ne(() => {
          }, ["stop"])),
          onContextmenu: g[20] || (g[20] = ne(() => {
          }, ["prevent"]))
        }, [
          e("div", {
            class: Q(["gh-menu-has-sub", { "is-active": N.value === "folder" }]),
            onMouseenter: g[14] || (g[14] = (f) => N.value = "folder")
          }, [
            e("button", {
              class: "fo-cover-menu-item with-sub-arrow",
              type: "button",
              onClick: g[12] || (g[12] = ne((f) => N.value = N.value === "folder" ? null : "folder", ["stop"]))
            }, [...g[30] || (g[30] = [
              e("span", null, "移动到分组", -1),
              e("span", { class: "sub-arrow" }, "›", -1)
            ])]),
            e("div", {
              class: Q(["gh-sub-flyout", { "flyout-left": E.value }]),
              onClick: g[13] || (g[13] = ne(() => {
              }, ["stop"]))
            }, [
              e("button", {
                class: Q(["fo-cover-menu-item", { primary: !I.repo.localGroups.length }]),
                type: "button",
                onClick: de
              }, a(I.repo.localGroups.length ? "  " : "✓ ") + "设为未分类 ", 3),
              (t(!0), s(q, null, te(me.value, (f) => (t(), s("button", {
                key: f,
                class: Q(["fo-cover-menu-item", { primary: I.repo.localGroups.includes(f) }]),
                type: "button",
                onClick: (L) => le(f)
              }, a(I.repo.localGroups.includes(f) ? "✓ " : "  ") + "📁 " + a(f), 11, La))), 128))
            ], 2)
          ], 34),
          e("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: g[15] || (g[15] = (f) => N.value = null),
            onClick: P
          }, a(o(U)("github.myRepos.copyRepoUrl")), 33),
          e("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: g[16] || (g[16] = (f) => N.value = null),
            onClick: z
          }, a(o(U)("github.myRepos.copyCloneCmd")), 33),
          e("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: g[17] || (g[17] = (f) => N.value = null),
            onClick: F
          }, " 创建任务 ", 32),
          e("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: g[18] || (g[18] = (f) => N.value = null),
            onClick: X
          }, a(o(U)("github.myRepos.openInGitHub")), 33)
        ], 36)) : w("", !0)
      ]))
    ]));
  }
}), Ha = /* @__PURE__ */ Ee(Da, [["__scopeId", "data-v-de5acea6"]]), He = Ze({
  uncatPage: 1,
  pageSize: 10
});
class ot {
  static getInstance() {
    return ot.instance || (ot.instance = new ot()), ot.instance;
  }
  nextUncatPage() {
    this.uncatPage < this.uncatTotalPages && He.uncatPage++;
  }
  prevUncatPage() {
    He.uncatPage > 1 && He.uncatPage--;
  }
  setUncatPage(r) {
    const l = Math.max(1, Math.min(r, this.uncatTotalPages));
    He.uncatPage = l;
  }
  get uncatPage() {
    return He.uncatPage;
  }
  get uncatTotalPages() {
    const r = this.filteredUncatRepos.length;
    return Math.max(1, Math.ceil(r / He.pageSize));
  }
  /**
   * 未分类的所有 Star 仓库（带搜索过滤）
   */
  get filteredUncatRepos() {
    const r = oe.searchQuery.trim().toLowerCase(), l = oe.repos.filter((u) => vt(u.full_name).length === 0);
    return r ? l.filter(
      (u) => u.full_name.toLowerCase().includes(r) || u.description && u.description.toLowerCase().includes(r) || u.language && u.language.toLowerCase().includes(r) || u.topics && u.topics.some((p) => p.toLowerCase().includes(r))
    ) : l;
  }
  /**
   * 当前页切片的 10 个未分类 Star 仓库
   */
  get pagedUncatRepos() {
    const r = this.filteredUncatRepos, u = (Math.min(He.uncatPage, this.uncatTotalPages) - 1) * He.pageSize;
    return r.slice(u, u + He.pageSize);
  }
  /**
   * 各个本地分组板块列表（根据当前激活的大分组标签过滤）
   */
  get lists() {
    const r = oe.activeSection || "默认";
    return oe.lists.filter((l) => (l.section || "默认") === r);
  }
  /**
   * 获取归属于指定 GitHub List 的 Star 仓库（带搜索过滤）
   */
  getReposForList(r) {
    const l = oe.searchQuery.trim().toLowerCase(), u = oe.repos.filter((p) => vt(p.full_name).includes(r));
    return l ? u.filter(
      (p) => p.full_name.toLowerCase().includes(l) || p.description && p.description.toLowerCase().includes(l) || p.language && p.language.toLowerCase().includes(l) || p.topics && p.topics.some((h) => h.toLowerCase().includes(l))
    ) : u;
  }
  /**
   * 拖拽归入指定 List（若 target 为 'uncategorized' 则从所有 List 移出）
   */
  async moveRepoToList(r, l) {
    await K.dropRepositoryIntoFolder(r, l);
  }
  /**
   * 从指定 List 移出仓库
   */
  async removeRepoFromList(r, l) {
    await K.toggleRepoList(r, l);
  }
}
const se = ot.getInstance(), st = {
  mode: "idle",
  activeDragRepo: null,
  activeDragFromList: null,
  hoverTargetColumn: null,
  draggingColumnId: null,
  hoverColumnId: null,
  repoMenu: null,
  columnMenu: null
};
class xa {
  constructor() {
    this._state = { ...st }, this._listeners = /* @__PURE__ */ new Set(), typeof window < "u" && (window.__TAB_MACHINES__ = window.__TAB_MACHINES__ || {}, window.__TAB_MACHINES__.githubStarsBoard = this);
  }
  get state() {
    return this._state;
  }
  get mode() {
    return this._state.mode;
  }
  get isDraggingRepo() {
    return this._state.mode === "dragging_repo";
  }
  get isDraggingColumn() {
    return this._state.mode === "dragging_column";
  }
  get activeDragRepo() {
    return this._state.activeDragRepo;
  }
  get activeDragFromList() {
    return this._state.activeDragFromList;
  }
  get hoverTargetColumn() {
    return this._state.hoverTargetColumn;
  }
  get draggingColumnId() {
    return this._state.draggingColumnId;
  }
  get hoverColumnId() {
    return this._state.hoverColumnId;
  }
  get repoMenu() {
    return this._state.repoMenu;
  }
  get columnMenu() {
    return this._state.columnMenu;
  }
  subscribe(r) {
    return this._listeners.add(r), () => {
      this._listeners.delete(r);
    };
  }
  _setState(r) {
    this._state = r;
    for (const l of this._listeners)
      l(r);
  }
  send(r) {
    const l = this._state;
    switch (r.type) {
      case "START_DRAG_REPO":
        return this._setState({
          mode: "dragging_repo",
          activeDragRepo: r.repo,
          activeDragFromList: r.fromList,
          hoverTargetColumn: null,
          draggingColumnId: null,
          hoverColumnId: null,
          repoMenu: null,
          columnMenu: null
        }), !0;
      case "HOVER_TARGET_COLUMN":
        return l.mode === "dragging_repo" ? (this._setState({
          ...l,
          hoverTargetColumn: r.columnId
        }), !0) : !1;
      case "END_DRAG_REPO":
        return l.mode === "dragging_repo" ? (this._setState({ ...st }), !0) : !1;
      case "START_DRAG_COLUMN":
        return this._setState({
          mode: "dragging_column",
          activeDragRepo: null,
          activeDragFromList: null,
          hoverTargetColumn: null,
          draggingColumnId: r.columnId,
          hoverColumnId: null,
          repoMenu: null,
          columnMenu: null
        }), !0;
      case "HOVER_COLUMN_REORDER":
        return l.mode === "dragging_column" ? (this._setState({
          ...l,
          hoverColumnId: r.columnId
        }), !0) : !1;
      case "END_DRAG_COLUMN":
        return l.mode === "dragging_column" ? (this._setState({ ...st }), !0) : !1;
      case "OPEN_REPO_MENU":
        return this._setState({
          mode: "repo_context_menu",
          activeDragRepo: null,
          activeDragFromList: null,
          hoverTargetColumn: null,
          draggingColumnId: null,
          hoverColumnId: null,
          repoMenu: r.payload,
          columnMenu: null
        }), !0;
      case "CLOSE_REPO_MENU":
        return l.mode === "repo_context_menu" ? (this._setState({ ...st }), !0) : !1;
      case "OPEN_COLUMN_MENU":
        return this._setState({
          mode: "column_menu",
          activeDragRepo: null,
          activeDragFromList: null,
          hoverTargetColumn: null,
          draggingColumnId: null,
          hoverColumnId: null,
          repoMenu: null,
          columnMenu: r.payload
        }), !0;
      case "CLOSE_COLUMN_MENU":
        return l.mode === "column_menu" ? (this._setState({ ...st }), !0) : !1;
      case "RESET_IDLE":
        return this._setState({ ...st }), !0;
      default:
        return !1;
    }
  }
}
const Ea = { class: "stars-board-workspace" }, Ia = ["data-gh-list-drop"], Ua = { class: "shelf-header" }, Na = { class: "shelf-left" }, Pa = { class: "shelf-badge" }, Oa = { class: "shelf-right" }, Fa = {
  key: 0,
  class: "shelf-pager"
}, ja = ["disabled"], Ba = { class: "pager-text" }, qa = ["disabled"], za = ["title"], Wa = {
  key: 0,
  class: "shelf-cards-scroll"
}, Va = ["onClick", "onDragstart", "onContextmenu"], Ya = ["onClick"], Ka = { class: "gh-card-head" }, Za = ["src"], Xa = ["href", "title"], Qa = { class: "owner" }, Ja = { class: "gh-card-body" }, eo = { class: "gh-card-badges" }, to = ["title"], so = ["title"], ao = ["title"], oo = { class: "meta" }, no = { class: "gh-stars" }, lo = {
  key: 0,
  class: "gh-lang"
}, ro = { class: "gh-updated" }, io = { class: "shelf-next-content" }, uo = { class: "shelf-next-sub" }, co = {
  key: 2,
  class: "shelf-empty",
  role: "status"
}, po = {
  key: 0,
  class: "gh-drilldown-header"
}, ho = { class: "gh-drilldown-current" }, go = { class: "gh-drilldown-sub-count" }, mo = {
  key: 0,
  class: "board-columns-track"
}, fo = { class: "column-cards-scroll" }, vo = {
  key: 1,
  class: "board-columns-track"
}, bo = ["data-gh-list-drop", "onDragover", "onDragleave", "onDrop"], yo = ["title"], _o = ["onClick"], wo = ["title"], ko = {
  key: 0,
  class: "col-pinned-icon",
  title: "已置顶分组"
}, $o = ["title"], Co = ["title"], So = { class: "column-actions" }, Go = ["onDragstart", "onClick"], Ro = { class: "column-cards-scroll" }, Mo = ["onClick", "onDragstart", "onContextmenu"], Ao = ["onClick"], To = { class: "gh-card-head" }, Lo = ["src"], Do = ["href", "title"], Ho = { class: "owner" }, xo = { class: "gh-card-body" }, Eo = { class: "gh-card-badges" }, Io = ["title"], Uo = ["onClick"], No = ["title"], Po = ["title"], Oo = ["title"], Fo = { class: "meta" }, jo = { class: "gh-stars" }, Bo = {
  key: 0,
  class: "gh-lang"
}, qo = { class: "gh-updated" }, zo = {
  key: 0,
  class: "empty-column-dropzone"
}, Wo = { class: "board-column add-column-panel" }, Vo = ["title"], Yo = ["onClick"], Ko = /* @__PURE__ */ xe({
  __name: "GitHubStarsBoard",
  props: {
    active: { type: Boolean }
  },
  setup(b) {
    const r = b, l = M(null), u = M(null), p = M(!1);
    function h() {
      p.value = !p.value;
    }
    function S(n) {
      const i = u.value;
      i && (Math.abs(n.deltaX) > Math.abs(n.deltaY) && n.deltaX !== 0 || n.deltaY !== 0 && (n.preventDefault(), i.scrollLeft += n.deltaY));
    }
    const $ = ie(() => oe.loading), G = ie(() => $.value && !oe.repos.length), C = M(null);
    function J(n) {
      if (!n) return null;
      const i = n.match(/^(.+)[/／]([^/／]+)$/);
      if (!i) return null;
      const c = i[1].trim(), _ = i[2].trim();
      return !c || !_ ? null : { parentPrefix: c, childName: _ };
    }
    function H(n) {
      const i = J(n);
      if (!i) return null;
      const c = i.parentPrefix.toLowerCase(), _ = se.lists.find((ee) => ee.name.trim().toLowerCase() === c);
      return _ ? _.name : null;
    }
    function A(n) {
      const i = n.trim().toLowerCase();
      return se.lists.filter((c) => {
        const _ = J(c.name);
        return _ !== null && _.parentPrefix.toLowerCase() === i;
      });
    }
    function y(n) {
      return A(n).length > 0;
    }
    const T = ie(() => C.value ? A(C.value).length : 0);
    function x(n) {
      C.value = n, l.value && (l.value.scrollLeft = 0);
    }
    function Z() {
      C.value && (C.value = H(C.value));
    }
    const I = ie(() => {
      const n = se.lists;
      if (!C.value)
        return n.filter((ee) => H(ee.name) === null);
      const i = C.value.trim().toLowerCase(), c = n.find((ee) => ee.name.trim().toLowerCase() === i), _ = A(C.value);
      return !c && !_.length ? (C.value = null, n.filter((ee) => H(ee.name) === null)) : c ? [c, ..._] : _;
    });
    be(() => oe.activeSection, () => {
      C.value = null;
    });
    function N() {
      K.promptCreateFolder(C.value || void 0);
    }
    const E = new xa(), W = M(E.activeDragRepo), pe = M(E.activeDragFromList), de = M(E.hoverTargetColumn);
    let le = null, P = 0;
    function z() {
      le === null && (le = window.setInterval(() => {
        !l.value || P === 0 || (l.value.scrollLeft += P);
      }, 16));
    }
    function X() {
      le !== null && (clearInterval(le), le = null), P = 0;
    }
    const F = Ze({
      visible: !1,
      x: 0,
      y: 0,
      list: null
    }), B = Ze({
      visible: !1,
      x: 0,
      y: 0,
      repo: null,
      fromList: null
    }), ue = M(null), me = M(!1), ce = M(E.draggingColumnId), re = M(E.hoverColumnId), ke = E.subscribe((n) => {
      W.value = n.activeDragRepo, pe.value = n.activeDragFromList, de.value = n.hoverTargetColumn, ce.value = n.draggingColumnId, re.value = n.hoverColumnId, F.visible = n.mode === "column_menu" && n.columnMenu !== null, F.x = n.columnMenu?.x ?? 0, F.y = n.columnMenu?.y ?? 0, F.list = n.columnMenu?.list ?? null, B.visible = n.mode === "repo_context_menu" && n.repoMenu !== null, B.x = n.repoMenu?.x ?? 0, B.y = n.repoMenu?.y ?? 0, B.repo = n.repoMenu?.repo ?? null, B.fromList = n.repoMenu?.fromList ?? null, ue.value = n.repoMenu?.activeSubMenu ?? null, me.value = n.repoMenu?.isFlyoutLeft ?? !1;
    });
    function ye() {
      E.send({ type: "CLOSE_COLUMN_MENU" });
    }
    function Ae(n, i) {
      n.preventDefault(), n.stopPropagation();
      const c = 160, _ = 175, ee = Math.min(n.clientX, window.innerWidth - c - 10), et = Math.min(n.clientY, window.innerHeight - _ - 10);
      E.send({ type: "OPEN_COLUMN_MENU", payload: { x: ee, y: et, list: i } });
    }
    async function Ie() {
      const n = F.list;
      ye(), n && await K.promptCreateFolder(n.name);
    }
    async function De() {
      const n = F.list;
      ye(), n && await K.renameFolder(n.id, n.name);
    }
    async function Ue() {
      const n = F.list;
      ye(), n && await K.pinFolder(n.id);
    }
    async function Oe() {
      const n = F.list;
      ye(), n && await K.deleteFolder(n.name);
    }
    function Te(n, i) {
      E.send({ type: "START_DRAG_COLUMN", columnId: i.id }), n.dataTransfer && (n.dataTransfer.effectAllowed = "move", n.dataTransfer.setData("application/x-gh-col-id", i.id));
    }
    function Le() {
      E.send({ type: "END_DRAG_COLUMN" });
    }
    function Re(n, i) {
      !ce.value || ce.value === i || (n.preventDefault(), n.dataTransfer && (n.dataTransfer.dropEffect = "move"), E.send({ type: "HOVER_COLUMN_REORDER", columnId: i }));
    }
    function j(n, i) {
      re.value === i && E.send({ type: "HOVER_COLUMN_REORDER", columnId: null });
    }
    async function k(n, i) {
      if (!ce.value || ce.value === i) return;
      n.preventDefault();
      const c = ce.value;
      Le(), await K.reorderFolders(c, i);
    }
    function V() {
      E.send({ type: "CLOSE_REPO_MENU" });
    }
    function we(n, i, c) {
      n.preventDefault(), n.stopPropagation();
      const _ = 190, ee = 270, et = Math.min(n.clientX, window.innerWidth - _ - 10), qt = Math.min(n.clientY, window.innerHeight - ee - 10);
      E.send({
        type: "OPEN_REPO_MENU",
        payload: {
          x: et,
          y: qt,
          repo: i,
          fromList: c,
          activeSubMenu: "folder",
          isFlyoutLeft: et > window.innerWidth - 380
        }
      });
    }
    async function Fe() {
      const n = B.repo;
      V(), n && await se.moveRepoToList(n.full_name, K.UNCAT);
    }
    async function Ne(n) {
      const i = B.repo;
      V(), i && await se.moveRepoToList(i.full_name, n);
    }
    async function Qe() {
      const n = B.repo;
      if (V(), !!n?.html_url)
        try {
          await navigator.clipboard.writeText(n.html_url);
        } catch {
        }
    }
    async function ze() {
      const n = B.repo;
      if (V(), !!n?.full_name)
        try {
          await navigator.clipboard.writeText(`git clone https://github.com/${n.full_name}.git`);
        } catch {
        }
    }
    function Je() {
      const n = B.repo;
      V(), n && jt.open({
        fullName: n.full_name,
        description: n.description || "",
        stars: n.stargazers_count,
        language: n.language || void 0,
        updated: n.updated_at
      });
    }
    function m() {
      const n = B.repo;
      V(), n?.html_url && ge(n.html_url);
    }
    function g(n) {
      const i = n.target;
      !i?.closest(".fo-cover-context-menu") && !i?.closest(".col-popover-menu") && !i?.closest(".gh-list-col-menu") && E.send({ type: "RESET_IDLE" });
    }
    function f(n) {
      if (n.key === "Escape") {
        if (C.value) {
          Z();
          return;
        }
        E.send({ type: "RESET_IDLE" });
      }
    }
    function L(n) {
      const i = l.value;
      if (!i) return;
      const _ = n.target?.closest(".column-cards-scroll");
      if (_ && _.scrollHeight > _.clientHeight && !n.shiftKey && n.deltaX === 0) {
        const ee = _.scrollTop === 0 && n.deltaY < 0, et = Math.ceil(_.scrollTop + _.clientHeight) >= _.scrollHeight && n.deltaY > 0;
        if (!ee && !et)
          return;
      }
      Math.abs(n.deltaX) > Math.abs(n.deltaY) && n.deltaX !== 0 || n.deltaY !== 0 && (n.preventDefault(), i.scrollLeft += n.deltaY);
    }
    function v(n) {
      if (!W.value || !l.value) return;
      n.preventDefault();
      const i = n.deltaY !== 0 ? n.deltaY : n.deltaX;
      l.value.scrollLeft += i;
    }
    function d(n) {
      const i = l.value;
      if (!i) return;
      const c = i.getBoundingClientRect(), _ = 100;
      if (n > c.right - _) {
        const ee = Math.min(1, Math.max(0.1, (n - (c.right - _)) / _));
        P = Math.round(ee * 20), z();
      } else if (n < c.left + _) {
        const ee = Math.min(1, Math.max(0.1, (c.left + _ - n) / _));
        P = -Math.round(ee * 20), z();
      } else
        X();
    }
    function R(n) {
      d(n.clientX);
    }
    function _e(n, i, c) {
      E.send({ type: "START_DRAG_REPO", repo: i, fromList: c }), n.dataTransfer && (n.dataTransfer.effectAllowed = "move", n.dataTransfer.setData(xt, i.full_name), n.dataTransfer.setData("text/plain", `${i.full_name}:${c || "uncategorized"}`)), window.addEventListener("wheel", v, { passive: !1 });
    }
    function fe() {
      E.send({ type: "END_DRAG_REPO" }), X(), window.removeEventListener("wheel", v);
    }
    function he(n, i) {
      !r.active || !W.value && !Array.from(n.dataTransfer?.types || []).includes(xt) || (n.preventDefault(), n.dataTransfer && (n.dataTransfer.dropEffect = "move"), E.send({ type: "HOVER_TARGET_COLUMN", columnId: i }));
    }
    function ve(n, i) {
      const c = n.currentTarget;
      c && n.relatedTarget instanceof Node && c.contains(n.relatedTarget) || de.value === i && E.send({ type: "HOVER_TARGET_COLUMN", columnId: null });
    }
    async function Me(n, i) {
      n.preventDefault();
      const c = W.value?.full_name || Wt(n.dataTransfer);
      fe(), !(!r.active || !c) && await se.moveRepoToList(c, i === "uncategorized" ? K.UNCAT : i);
    }
    function $e(n) {
      _t.open(n.full_name, void 0, n);
    }
    function ge(n) {
      window.open(n, "_blank", "noopener,noreferrer");
    }
    function it(n) {
      const i = se.getReposForList(n.name).length, c = Number(n?.totalCount || 0);
      return !oe.searchQuery.trim() && c > i ? `${i}/${c}` : String(i);
    }
    function je(n) {
      const i = se.getReposForList(n.name).length, c = Number(n?.totalCount || 0);
      return !oe.searchQuery.trim() && c > i ? oe.loading ? `已加载 ${i} 个，本地共记录 ${c} 个（正在补全 Star 列表…）` : `已显示 ${i} 个，本地共记录 ${c} 个（其余可能尚未拉取或已在 GitHub 取消 Star）` : `共 ${i} 个仓库`;
    }
    function Pe(n) {
      if (!n) return "";
      try {
        const i = new Date(n);
        return `${i.getFullYear()}-${String(i.getMonth() + 1).padStart(2, "0")}-${String(i.getDate()).padStart(2, "0")}`;
      } catch {
        return "";
      }
    }
    return gt(() => {
      window.addEventListener("pointerdown", g), window.addEventListener("keydown", f);
    }), yt(() => {
      ke(), E.send({ type: "RESET_IDLE" }), X(), window.removeEventListener("wheel", v), window.removeEventListener("pointerdown", g), window.removeEventListener("keydown", f);
    }), (n, i) => (t(), s("div", Ea, [
      e("section", {
        class: Q(["default-shelf-area", { "is-collapsed": p.value, "drop-active": de.value === "uncategorized" }]),
        "data-gh-list-drop": o(K).UNCAT,
        onDragover: i[5] || (i[5] = (c) => he(c, "uncategorized")),
        onDragleave: i[6] || (i[6] = (c) => ve(c, "uncategorized")),
        onDrop: i[7] || (i[7] = (c) => Me(c, "uncategorized"))
      }, [
        e("header", Ua, [
          e("div", Na, [
            i[24] || (i[24] = e("span", { class: "shelf-icon" }, "📁", -1)),
            i[25] || (i[25] = e("span", { class: "shelf-title" }, "未分类 Star 收藏", -1)),
            e("span", Pa, a(o(se).filteredUncatRepos.length), 1),
            i[26] || (i[26] = e("span", { class: "shelf-sub-tip" }, "（拖入此处即可取消本地分组归属；单排 10 个一页）", -1))
          ]),
          e("div", Oa, [
            o(se).filteredUncatRepos.length > o(He).pageSize ? (t(), s("div", Fa, [
              e("button", {
                type: "button",
                class: "pager-btn",
                disabled: o(se).uncatPage <= 1,
                title: "上一页",
                onClick: i[0] || (i[0] = //@ts-ignore
                (...c) => o(se).prevUncatPage && o(se).prevUncatPage(...c))
              }, "‹", 8, ja),
              e("span", Ba, a(o(se).uncatPage) + " / " + a(o(se).uncatTotalPages) + " 页", 1),
              e("button", {
                type: "button",
                class: "pager-btn",
                disabled: o(se).uncatPage >= o(se).uncatTotalPages,
                title: "下一页",
                onClick: i[1] || (i[1] = //@ts-ignore
                (...c) => o(se).nextUncatPage && o(se).nextUncatPage(...c))
              }, "›", 8, qa)
            ])) : w("", !0),
            o(se).filteredUncatRepos.length ? (t(), s("button", {
              key: 1,
              type: "button",
              class: "shelf-toggle-btn",
              title: p.value ? "展开托盘" : "收起托盘",
              onClick: h
            }, a(p.value ? "展开 ▼" : "收起 ▲"), 9, za)) : w("", !0)
          ])
        ]),
        G.value ? Ge((t(), s("div", Wa, [
          (t(), s(q, null, te(6, (c) => e("div", {
            key: "skel-shelf-" + c,
            class: "repo gh-card shelf-card skel-card"
          }, [...i[27] || (i[27] = [
            e("div", { class: "skel-line skel-title" }, null, -1),
            e("div", { class: "skel-line skel-desc" }, null, -1),
            e("div", { class: "skel-line skel-meta" }, null, -1)
          ])])), 64))
        ], 512)), [
          [nt, !p.value]
        ]) : o(se).filteredUncatRepos.length ? Ge((t(), s("div", {
          key: 1,
          ref_key: "shelfScrollRef",
          ref: u,
          class: "shelf-cards-scroll",
          onWheel: S
        }, [
          (t(!0), s(q, null, te(o(se).pagedUncatRepos, (c) => (t(), s("article", {
            key: c.full_name,
            class: Q(["repo gh-card shelf-card", { "card-dragging": W.value?.full_name === c.full_name }]),
            draggable: "true",
            onClick: (_) => $e(c),
            onDragstart: (_) => _e(_, c, null),
            onDragend: fe,
            onContextmenu: (_) => we(_, c, null)
          }, [
            e("button", {
              class: "fo-card-more",
              type: "button",
              "aria-label": "更多操作",
              title: "更多操作",
              onClick: ne((_) => we(_, c, null), ["stop"])
            }, "⋮", 8, Ya),
            e("div", Ka, [
              e("img", {
                class: "gh-owner-avatar",
                src: c.owner?.avatar_url || "assets/github-star.svg",
                alt: "",
                loading: "lazy",
                referrerpolicy: "no-referrer",
                onError: i[2] || (i[2] = (_) => _.target.src = "assets/github-star.svg")
              }, null, 40, Za),
              e("a", {
                href: c.html_url,
                target: "_blank",
                rel: "noreferrer",
                class: "name",
                title: c.full_name,
                onClick: i[3] || (i[3] = ne(() => {
                }, ["stop"]))
              }, [
                e("span", Qa, a(c.owner?.login || c.full_name.split("/")[0]) + "/", 1),
                ae(a(c.name), 1)
              ], 8, Xa)
            ]),
            e("div", Ja, [
              e("div", eo, [
                i[28] || (i[28] = e("span", { class: "gh-badge-folder uncat" }, "＋ 未分类", -1)),
                c.topics && c.topics.length ? (t(), s(q, { key: 0 }, [
                  (t(!0), s(q, null, te(c.topics.slice(0, 2), (_) => (t(), s("span", {
                    key: _,
                    class: "gh-badge-topic-chip",
                    title: "Topic: " + _
                  }, " #" + a(_), 9, to))), 128)),
                  c.topics.length > 2 ? (t(), s("span", {
                    key: 0,
                    class: "gh-badge-topic-chip more",
                    title: c.topics.slice(2).map((_) => "#" + _).join(" ")
                  }, " +" + a(c.topics.length - 2), 9, so)) : w("", !0)
                ], 64)) : w("", !0)
              ]),
              e("p", {
                class: "desc",
                title: c.description || ""
              }, a(c.description || "暂无描述"), 9, ao)
            ]),
            e("div", oo, [
              e("span", no, "★ " + a(c.stargazers_count), 1),
              c.language ? (t(), s("span", lo, a(c.language), 1)) : w("", !0),
              e("span", ro, "更新 " + a(Pe(c.updated_at)), 1)
            ])
          ], 42, Va))), 128)),
          o(se).uncatPage < o(se).uncatTotalPages ? (t(), s("div", {
            key: 0,
            class: "repo gh-card shelf-card shelf-next-card",
            title: "点击翻到下一页",
            onClick: i[4] || (i[4] = //@ts-ignore
            (...c) => o(se).nextUncatPage && o(se).nextUncatPage(...c))
          }, [
            e("div", io, [
              i[29] || (i[29] = e("span", { class: "shelf-next-icon" }, "➔", -1)),
              i[30] || (i[30] = e("span", { class: "shelf-next-title" }, "下一页", -1)),
              e("span", uo, a(o(se).uncatPage + 1) + " / " + a(o(se).uncatTotalPages) + " 页", 1)
            ])
          ])) : w("", !0)
        ], 544)), [
          [nt, !p.value]
        ]) : p.value ? w("", !0) : (t(), s("p", co, a(o(oe).searchQuery ? "没有匹配的未分类仓库" : "暂无未分类 Star 仓库"), 1))
      ], 42, Ia),
      C.value ? (t(), s("div", po, [
        e("button", {
          type: "button",
          class: "gh-drilldown-back-btn",
          title: "返回上一级分组 (Esc)",
          onClick: Z
        }, a(H(C.value) ? "‹ 返回上一级" : "‹ 返回全部"), 1),
        i[31] || (i[31] = e("span", { class: "gh-drilldown-sep" }, "/", -1)),
        e("span", ho, "📁 " + a(C.value), 1),
        e("span", go, " (含 " + a(T.value) + " 个子分组) ", 1),
        e("button", {
          type: "button",
          class: "gh-drilldown-exit-btn",
          title: "退出下钻视图",
          onClick: i[8] || (i[8] = (c) => C.value = null)
        }, " ✕ ")
      ])) : w("", !0),
      e("div", {
        ref_key: "boardViewportRef",
        ref: l,
        class: "board-viewport",
        onWheel: L,
        onDragover: R
      }, [
        $.value && !I.value.length ? (t(), s("div", mo, [
          (t(), s(q, null, te(4, (c) => e("div", {
            key: "skel-col-" + c,
            class: "board-column skel-column"
          }, [
            i[33] || (i[33] = e("div", { class: "column-header" }, [
              e("div", {
                class: "skel-line",
                style: { width: "120px", height: "16px" }
              })
            ], -1)),
            e("div", fo, [
              (t(), s(q, null, te(3, (_) => e("div", {
                key: "skel-col-card-" + _,
                class: "repo gh-card skel-card"
              }, [...i[32] || (i[32] = [
                e("div", { class: "skel-line skel-title" }, null, -1),
                e("div", { class: "skel-line skel-desc" }, null, -1),
                e("div", { class: "skel-line skel-meta" }, null, -1)
              ])])), 64))
            ])
          ])), 64))
        ])) : (t(), s("div", vo, [
          (t(!0), s(q, null, te(I.value, (c) => (t(), s("section", {
            key: c.id,
            class: Q(["board-column list-column", {
              "drop-active": de.value === c.name,
              "col-dragging": ce.value === c.id,
              "col-hover-target": re.value === c.id
            }]),
            "data-gh-list-drop": c.name,
            onDragover: (_) => W.value ? he(_, c.name) : Re(_, c.id),
            onDragleave: (_) => W.value ? ve(_, c.name) : j(_, c.id),
            onDrop: (_) => W.value ? Me(_, c.name) : k(_, c.id)
          }, [
            e("header", {
              class: "column-header",
              title: y(c.name) && c.name !== C.value ? `📁 ${c.name}（包含 ${A(c.name).length} 个子分组，点击下钻进入）` : "拖动此列可调换位置；右侧更多可创建子分类、重命名、置顶或删除"
            }, [
              e("div", {
                class: Q(["column-title-group", { "is-parent-folder": y(c.name) && c.name !== C.value }]),
                onClick: (_) => y(c.name) && c.name !== C.value && x(c.name)
              }, [
                i[34] || (i[34] = e("span", { class: "col-dot list-dot" }, null, -1)),
                e("h3", {
                  class: Q(["column-title", { "title-clickable": y(c.name) && c.name !== C.value }]),
                  title: c.description || "本地分组: " + c.name
                }, " 📁 " + a(c.name), 11, wo),
                c.pinned ? (t(), s("span", ko, "📌")) : w("", !0),
                e("span", {
                  class: "badge-count",
                  title: je(c)
                }, a(it(c)), 9, $o),
                y(c.name) && c.name !== C.value ? (t(), s("span", {
                  key: 1,
                  class: "col-sub-badge",
                  title: `点击下钻查看 ${A(c.name).length} 个子分组（当前列仅显示直接归属「${c.name}」的仓库）`
                }, a(A(c.name).length) + "个子分组 › ", 9, Co)) : w("", !0)
              ], 10, _o),
              e("div", So, [
                e("button", {
                  type: "button",
                  class: "col-more-btn col-drag-handle",
                  title: "按住拖动可调换分组位置；点击打开更多操作",
                  draggable: "true",
                  "aria-label": "分组操作与拖拽手柄",
                  onDragstart: (_) => Te(_, c),
                  onDragend: Le,
                  onClick: ne((_) => Ae(_, c), ["stop"])
                }, "⋮", 40, Go)
              ])
            ], 8, yo),
            e("div", Ro, [
              (t(!0), s(q, null, te(o(se).getReposForList(c.name), (_) => (t(), s("article", {
                key: _.full_name,
                class: Q(["repo gh-card", { "card-dragging": W.value?.full_name === _.full_name }]),
                draggable: "true",
                onClick: (ee) => $e(_),
                onDragstart: (ee) => _e(ee, _, c.name),
                onDragend: fe,
                onContextmenu: (ee) => we(ee, _, c.name)
              }, [
                e("button", {
                  class: "fo-card-more",
                  type: "button",
                  "aria-label": "更多操作",
                  title: "更多操作",
                  onClick: ne((ee) => we(ee, _, c.name), ["stop"])
                }, "⋮", 8, Ao),
                e("div", To, [
                  e("img", {
                    class: "gh-owner-avatar",
                    src: _.owner?.avatar_url || "assets/github-star.svg",
                    alt: "",
                    loading: "lazy",
                    referrerpolicy: "no-referrer",
                    onError: i[9] || (i[9] = (ee) => ee.target.src = "assets/github-star.svg")
                  }, null, 40, Lo),
                  e("a", {
                    href: _.html_url,
                    target: "_blank",
                    rel: "noreferrer",
                    class: "name",
                    title: _.full_name,
                    onClick: i[10] || (i[10] = ne(() => {
                    }, ["stop"]))
                  }, [
                    e("span", Ho, a(_.owner?.login || _.full_name.split("/")[0]) + "/", 1),
                    ae(a(_.name), 1)
                  ], 8, Do)
                ]),
                e("div", xo, [
                  e("div", Eo, [
                    e("span", {
                      class: "gh-badge-folder",
                      title: "属于列表: " + c.name
                    }, [
                      ae(" 📁 " + a(c.name) + " ", 1),
                      e("span", {
                        class: "btn-inline-remove",
                        title: "从该列表中移出",
                        role: "button",
                        tabindex: "0",
                        onClick: ne((ee) => o(se).removeRepoFromList(_.full_name, c.name), ["stop"])
                      }, "×", 8, Uo)
                    ], 8, Io),
                    _.topics && _.topics.length ? (t(), s(q, { key: 0 }, [
                      (t(!0), s(q, null, te(_.topics.slice(0, 2), (ee) => (t(), s("span", {
                        key: ee,
                        class: "gh-badge-topic-chip",
                        title: "Topic: " + ee
                      }, " #" + a(ee), 9, No))), 128)),
                      _.topics.length > 2 ? (t(), s("span", {
                        key: 0,
                        class: "gh-badge-topic-chip more",
                        title: _.topics.slice(2).map((ee) => "#" + ee).join(" ")
                      }, " +" + a(_.topics.length - 2), 9, Po)) : w("", !0)
                    ], 64)) : w("", !0)
                  ]),
                  e("p", {
                    class: "desc",
                    title: _.description || ""
                  }, a(_.description || "暂无描述"), 9, Oo)
                ]),
                e("div", Fo, [
                  e("span", jo, "★ " + a(_.stargazers_count), 1),
                  _.language ? (t(), s("span", Bo, a(_.language), 1)) : w("", !0),
                  e("span", qo, "更新 " + a(Pe(_.updated_at)), 1)
                ])
              ], 42, Mo))), 128)),
              o(se).getReposForList(c.name).length ? w("", !0) : (t(), s("div", zo, [...i[35] || (i[35] = [
                e("span", null, "暂无仓库，可从上方或其它列拖入", -1)
              ])]))
            ])
          ], 42, bo))), 128)),
          e("section", Wo, [
            e("button", {
              type: "button",
              class: "btn-trigger-add-col",
              title: C.value ? `在「${C.value}」下新建子分组` : "新建本地分组",
              onClick: N
            }, [
              i[36] || (i[36] = e("span", { class: "plus-icon" }, "＋", -1)),
              e("span", null, a(C.value ? `新建 ${C.value} 子分组` : "新建本地分组"), 1)
            ], 8, Vo)
          ])
        ]))
      ], 544),
      (t(), Se(Rt, { to: "body" }, [
        B.visible && B.repo ? (t(), s("div", {
          key: 0,
          class: "fo-cover-context-menu gh-repo-context-menu",
          style: lt({ left: `${B.x}px`, top: `${B.y}px` }),
          onClick: i[20] || (i[20] = ne(() => {
          }, ["stop"])),
          onContextmenu: i[21] || (i[21] = ne(() => {
          }, ["prevent"]))
        }, [
          e("div", {
            class: Q(["gh-menu-has-sub", { "is-active": ue.value === "folder" }]),
            onMouseenter: i[13] || (i[13] = (c) => ue.value = "folder")
          }, [
            e("button", {
              class: "fo-cover-menu-item with-sub-arrow",
              type: "button",
              onClick: i[11] || (i[11] = ne((c) => ue.value = ue.value === "folder" ? null : "folder", ["stop"]))
            }, [...i[37] || (i[37] = [
              e("span", null, "移动/加入本地分组", -1),
              e("span", { class: "sub-arrow" }, "›", -1)
            ])]),
            e("div", {
              class: Q(["gh-sub-flyout", { "flyout-left": me.value }]),
              onClick: i[12] || (i[12] = ne(() => {
              }, ["stop"]))
            }, [
              e("button", {
                class: "fo-cover-menu-item",
                type: "button",
                onClick: Fe
              }, " 设为未分类 "),
              (t(!0), s(q, null, te(o(se).lists, (c) => (t(), s("button", {
                key: c.id,
                class: Q(["fo-cover-menu-item", { primary: o(vt)(B.repo.full_name).includes(c.name) }]),
                type: "button",
                onClick: (_) => Ne(c.name)
              }, a(o(vt)(B.repo.full_name).includes(c.name) ? "✓ " : "  ") + "📁 " + a(c.name), 11, Yo))), 128))
            ], 2)
          ], 34),
          e("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: i[14] || (i[14] = (c) => ue.value = null),
            onClick: i[15] || (i[15] = (c) => $e(B.repo))
          }, " 查看仓库详情 ", 32),
          e("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: i[16] || (i[16] = (c) => ue.value = null),
            onClick: Qe
          }, " 复制仓库链接 ", 32),
          e("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: i[17] || (i[17] = (c) => ue.value = null),
            onClick: ze
          }, " 复制克隆命令 (git clone) ", 32),
          e("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: i[18] || (i[18] = (c) => ue.value = null),
            onClick: Je
          }, " 创建任务 ", 32),
          e("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: i[19] || (i[19] = (c) => ue.value = null),
            onClick: m
          }, " 在 GitHub 打开 ", 32)
        ], 36)) : w("", !0),
        F.visible && F.list ? (t(), s("div", {
          key: 1,
          class: "fo-cover-context-menu gh-list-col-menu",
          style: lt({ left: `${F.x}px`, top: `${F.y}px` }),
          onClick: i[22] || (i[22] = ne(() => {
          }, ["stop"])),
          onContextmenu: i[23] || (i[23] = ne(() => {
          }, ["prevent"]))
        }, [
          e("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onClick: Ie
          }, " ➕ 创建子分类 "),
          e("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onClick: De
          }, " ✏️ 重命名分组 "),
          e("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onClick: Ue
          }, [
            e("span", null, a(F.list?.pinned ? "📍 取消置顶" : "📌 置顶此分组"), 1)
          ]),
          e("button", {
            class: "fo-cover-menu-item danger",
            type: "button",
            onClick: Oe
          }, " 🗑️ 删除分组 ")
        ], 36)) : w("", !0)
      ]))
    ]));
  }
}), Zo = /* @__PURE__ */ Ee(Ko, [["__scopeId", "data-v-0780da30"]]), Xo = { class: "star-wrap" }, Qo = ["disabled", "title", "aria-label"], Jo = {
  key: 0,
  class: "star-error",
  role: "status"
}, en = /* @__PURE__ */ xe({
  __name: "GitHubStarButton",
  props: {
    repo: {},
    alreadyStarred: { type: Boolean }
  },
  setup(b) {
    const r = b, l = M(!1), u = M(""), p = M(""), h = ie(() => !!(r.alreadyStarred || oe.ownerKey && u.value === oe.ownerKey || K.token && oe.repos.some(($) => $.full_name.toLowerCase() === r.repo.full_name.toLowerCase())));
    be(() => [oe.ownerKey, r.repo.full_name], () => {
      u.value = "", p.value = "";
    });
    async function S() {
      if (l.value || h.value) return;
      if (!K.token) {
        p.value = "请先在 GitHub 账号设置中配置 Token。";
        return;
      }
      const $ = oe.ownerKey;
      if (!$) {
        p.value = "GitHub 账号正在加载，请稍后再试。";
        return;
      }
      l.value = !0, p.value = "";
      try {
        const G = await K.starRepository(r.repo, !0);
        if ($ !== oe.ownerKey) return;
        G ? u.value = $ : p.value = bt.actionText || "Star 未完成，请稍后重试。";
      } catch {
        $ === oe.ownerKey && (p.value = "Star 结果未确认，请先刷新核对，勿重复提交。");
      } finally {
        l.value = !1;
      }
    }
    return ($, G) => (t(), s("span", Xo, [
      e("button", {
        type: "button",
        class: Q(["star-action", { starred: h.value }]),
        disabled: l.value || h.value,
        title: h.value ? "已 Star" : "点击 Star，未点击时状态可能尚未核对",
        "aria-label": h.value ? "已 Star" : `Star ${b.repo.full_name}`,
        onClick: ne(S, ["stop"])
      }, a(l.value ? "…" : h.value ? "★" : "☆"), 11, Qo),
      p.value ? (t(), s("span", Jo, a(p.value), 1)) : w("", !0)
    ]));
  }
}), Bt = /* @__PURE__ */ Ee(en, [["__scopeId", "data-v-9c3ae954"]]), tn = { class: "gh-global-header" }, sn = {
  key: 1,
  class: "gh-global-message",
  role: "status"
}, an = {
  key: 2,
  class: "gh-global-message",
  role: "alert"
}, on = { class: "gh-global-summary" }, nn = { key: 0 }, ln = {
  key: 0,
  class: "gh-global-message"
}, rn = {
  key: 1,
  class: "gh-global-grid"
}, un = { class: "gh-global-card-head" }, cn = ["onClick"], dn = { class: "gh-global-meta" }, pn = { key: 0 }, hn = {
  key: 2,
  class: "gh-global-pager"
}, gn = ["disabled"], mn = ["disabled"], $t = 20, fn = /* @__PURE__ */ xe({
  __name: "GitHubGlobalSearch",
  props: {
    query: {},
    requestId: {},
    rule: {},
    embedded: { type: Boolean }
  },
  emits: ["back"],
  setup(b, { emit: r }) {
    const l = b, u = r, p = M(l.query), h = M(""), S = M(1), $ = M(0), G = M(!1), C = M([]), J = M(!1), H = M("");
    let A;
    function y(Z) {
      if (l.rule === "exact") return `"${Z.replace(/"/g, "")}" in:name,description`;
      if (l.rule === "topic") return `topic:${Z.replace(/\s+/g, "-")}`;
      if (l.rule === "smart") {
        const I = Vt[Z.toLowerCase()] || [];
        if (I.length) return `${Z} ${I.slice(0, 3).join(" OR ")}`;
      }
      return Z;
    }
    async function T(Z, I = 1) {
      const N = Z.trim();
      if (!N) return;
      A?.abort();
      const E = new AbortController();
      A = E, p.value = N, h.value = N, S.value = I, C.value = [], $.value = 0, G.value = !1, H.value = "", J.value = !0;
      try {
        const W = await Yt(E.signal), pe = new URLSearchParams({ q: y(N), sort: "stars", order: "desc", per_page: String($t), page: String(I) }), { data: de } = await ft(`/search/repositories?${pe}`, { headers: W, signal: E.signal, maxBytes: 2 * 1024 * 1024 });
        if (A !== E || E.signal.aborted) return;
        if (!Array.isArray(de?.items)) throw new Error("GitHub 搜索响应格式异常");
        C.value = de.items.filter((le) => typeof le?.full_name == "string" && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(le.full_name)), $.value = typeof de.total_count == "number" ? Math.max(0, de.total_count) : 0, G.value = de.incomplete_results === !0;
      } catch (W) {
        if (A !== E || E.signal.aborted) return;
        H.value = W instanceof Kt || W instanceof Error ? W.message : "请稍后重试";
      } finally {
        A === E && (J.value = !1);
      }
    }
    function x(Z) {
      _t.open(Z.full_name, void 0, Z);
    }
    return be(() => l.requestId, () => {
      T(l.query);
    }, { immediate: !0 }), Mt(() => {
      A?.abort();
    }), (Z, I) => (t(), s("div", {
      class: Q(["gh-global-search", { "is-embedded": b.embedded }])
    }, [
      e("header", tn, [
        I[6] || (I[6] = e("div", null, [
          e("h3", null, "GitHub 仓库搜索"),
          e("p", null, "在插件内查看公开仓库和 README")
        ], -1)),
        e("button", {
          type: "button",
          class: "gh-global-back",
          onClick: I[0] || (I[0] = (N) => u("back"))
        }, a(b.embedded ? "返回首页" : "返回收藏"), 1)
      ]),
      b.embedded ? w("", !0) : (t(), s("form", {
        key: 0,
        class: "gh-global-form",
        role: "search",
        onSubmit: I[2] || (I[2] = ne((N) => T(p.value), ["prevent"]))
      }, [
        Ge(e("input", {
          "onUpdate:modelValue": I[1] || (I[1] = (N) => p.value = N),
          type: "search",
          placeholder: "搜索 GitHub 仓库…",
          "aria-label": "搜索 GitHub 仓库"
        }, null, 512), [
          [Xe, p.value]
        ]),
        I[7] || (I[7] = e("button", { type: "submit" }, "搜索", -1))
      ], 32)),
      J.value ? (t(), s("p", sn, "正在搜索 GitHub 仓库…")) : H.value ? (t(), s("div", an, [
        e("p", null, "搜索失败：" + a(H.value), 1),
        e("button", {
          type: "button",
          class: "gh-global-back",
          onClick: I[3] || (I[3] = (N) => T(h.value, S.value))
        }, "重试")
      ])) : (t(), s(q, { key: 3 }, [
        e("p", on, [
          ae("“" + a(h.value) + "” · " + a($.value.toLocaleString()) + " 个结果", 1),
          G.value ? (t(), s("span", nn, " · GitHub 标记为不完整结果")) : w("", !0)
        ]),
        C.value.length ? (t(), s("div", rn, [
          (t(!0), s(q, null, te(C.value, (N) => (t(), s("article", {
            key: N.full_name,
            class: "gh-global-card"
          }, [
            e("div", un, [
              e("button", {
                type: "button",
                class: "gh-global-repo",
                onClick: (E) => x(N)
              }, a(N.full_name), 9, cn),
              Be(Bt, { repo: N }, null, 8, ["repo"])
            ]),
            e("p", null, a(N.description || "暂无描述"), 1),
            e("div", dn, [
              N.language ? (t(), s("span", pn, a(N.language), 1)) : w("", !0),
              e("span", null, "★ " + a((N.stargazers_count || 0).toLocaleString()), 1),
              e("span", null, "⑂ " + a((N.forks_count || 0).toLocaleString()), 1)
            ])
          ]))), 128))
        ])) : (t(), s("p", ln, "没有找到仓库，换个关键词试试。")),
        S.value > 1 || S.value * $t < Math.min($.value, 1e3) ? (t(), s("div", hn, [
          e("button", {
            type: "button",
            disabled: S.value <= 1,
            onClick: I[4] || (I[4] = (N) => T(h.value, S.value - 1))
          }, "‹ 上一页", 8, gn),
          e("span", null, "第 " + a(S.value) + " 页", 1),
          e("button", {
            type: "button",
            disabled: S.value * $t >= Math.min($.value, 1e3),
            onClick: I[5] || (I[5] = (N) => T(h.value, S.value + 1))
          }, "下一页 ›", 8, mn)
        ])) : w("", !0)
      ], 64))
    ], 2));
  }
}), Ut = /* @__PURE__ */ Ee(fn, [["__scopeId", "data-v-884d7e7b"]]), vn = { class: "local-search" }, bn = {
  key: 0,
  class: "notice"
}, yn = {
  key: 1,
  class: "summary"
}, _n = {
  key: 2,
  class: "notice"
}, wn = {
  key: 3,
  class: "grid"
}, kn = { class: "repo-head" }, $n = ["onClick"], Cn = { class: "meta" }, Sn = { key: 0 }, Gn = {
  key: 4,
  class: "pager"
}, Rn = ["disabled"], Mn = ["disabled"], An = /* @__PURE__ */ xe({
  __name: "GitHubLocalSearch",
  emits: ["back"],
  setup(b, { emit: r }) {
    const l = r, u = M(1), p = ie(() => (oe.repos, oe.repoListNames, oe.searchQuery, oe.activeSection, oe.loading, K.getDashboardSearchResults())), h = ie(() => p.value.slice((u.value - 1) * 20, u.value * 20)), S = ie(() => Math.max(1, Math.ceil(p.value.length / 20)));
    return be(() => oe.searchQuery, () => {
      u.value = 1;
    }), be(S, ($) => {
      u.value > $ && (u.value = $);
    }), ($, G) => (t(), s("div", vn, [
      e("header", null, [
        e("div", null, [
          G[3] || (G[3] = e("h3", null, "当前分类搜索", -1)),
          e("p", null, a(o(K).active) + " · “" + a(o(oe).searchQuery) + "”", 1)
        ]),
        e("button", {
          type: "button",
          onClick: G[0] || (G[0] = (C) => l("back"))
        }, "返回首页")
      ]),
      o(bt).accountConfigured === !1 ? (t(), s("p", bn, "请先在账号设置中配置 GitHub 用户名，然后搜索已加载的 Star 仓库。")) : (t(), s("p", yn, a(o(oe).loading ? "正在读取 Star 仓库，结果可能尚未完整 · " : "") + a(p.value.length) + " 个结果", 1)),
      !p.value.length && o(bt).accountConfigured !== !1 ? (t(), s("p", _n, a(o(oe).loading ? "正在读取仓库…" : "当前分类没有匹配的仓库。"), 1)) : w("", !0),
      h.value.length ? (t(), s("div", wn, [
        (t(!0), s(q, null, te(h.value, (C) => (t(), s("article", {
          key: C.full_name,
          class: "repo-card"
        }, [
          e("div", kn, [
            e("button", {
              type: "button",
              class: "repo-name",
              onClick: (J) => o(_t).open(C.full_name, void 0, C)
            }, a(C.full_name), 9, $n),
            Be(Bt, {
              repo: C,
              "already-starred": ""
            }, null, 8, ["repo"])
          ]),
          e("p", null, a(C.description || "暂无描述"), 1),
          e("div", Cn, [
            C.language ? (t(), s("span", Sn, a(C.language), 1)) : w("", !0),
            e("span", null, "★ " + a((C.stargazers_count || 0).toLocaleString()), 1),
            e("span", null, "⑂ " + a((C.forks_count || 0).toLocaleString()), 1)
          ])
        ]))), 128))
      ])) : w("", !0),
      S.value > 1 ? (t(), s("div", Gn, [
        e("button", {
          type: "button",
          disabled: u.value <= 1,
          onClick: G[1] || (G[1] = (C) => u.value--)
        }, "‹ 上一页", 8, Rn),
        e("span", null, a(u.value) + " / " + a(S.value), 1),
        e("button", {
          type: "button",
          disabled: u.value >= S.value,
          onClick: G[2] || (G[2] = (C) => u.value++)
        }, "下一页 ›", 8, Mn)
      ])) : w("", !0)
    ]));
  }
}), Tn = /* @__PURE__ */ Ee(An, [["__scopeId", "data-v-a9f57bdb"]]), Ln = { class: "gh-dashboard" }, Dn = { class: "dashboard-layout" }, Hn = { class: "dashboard-main" }, xn = { class: "dashboard-search" }, En = { key: 0 }, In = { class: "dashboard-home-content" }, Un = { class: "dashboard-heading" }, Nn = { class: "heading-copy" }, Pn = { class: "eyebrow-row" }, On = {
  key: 0,
  class: "user-pill"
}, Fn = ["disabled"], jn = { class: "dashboard-composer" }, Bn = {
  class: "composer-prompts",
  "aria-label": "快捷提问"
}, qn = ["onClick"], zn = { class: "composer-bottom" }, Wn = { class: "composer-left" }, Vn = { class: "repo-picker-anchor" }, Yn = ["aria-expanded"], Kn = {
  key: 0,
  class: "repo-picker"
}, Zn = { class: "repo-picker-head" }, Xn = ["disabled"], Qn = {
  key: 0,
  class: "repo-picker-hint"
}, Jn = {
  key: 1,
  class: "repo-picker-hint",
  role: "alert"
}, el = {
  key: 2,
  class: "repo-picker-hint"
}, tl = { class: "repo-picker-list" }, sl = ["onClick"], al = {
  key: 0,
  class: "repo-picker-hint"
}, ol = { class: "model-picker-anchor" }, nl = ["aria-expanded"], ll = {
  key: 0,
  class: "repo-picker model-picker"
}, rl = { class: "repo-picker-list" }, il = ["onClick"], ul = ["disabled"], cl = { class: "dashboard-section" }, dl = { class: "dashboard-list" }, pl = {
  key: 0,
  class: "skeleton-list",
  "aria-hidden": "true"
}, hl = {
  key: 1,
  class: "empty"
}, gl = ["onClick"], ml = { class: "row-copy" }, fl = {
  key: 2,
  class: "inline-error"
}, vl = { class: "dashboard-section" }, bl = { class: "section-heading" }, yl = ["href"], _l = { class: "dashboard-list" }, wl = {
  key: 0,
  class: "skeleton-list",
  "aria-hidden": "true"
}, kl = {
  key: 1,
  class: "empty"
}, $l = {
  key: 2,
  class: "inline-error"
}, Cl = {
  key: 3,
  class: "empty"
}, Sl = ["href"], Gl = { class: "row-copy" }, Rl = { class: "meta-pill" }, Ml = { class: "row-meta" }, Al = { class: "dashboard-side" }, Tl = { class: "side-card" }, Ll = { class: "side-heading" }, Dl = {
  key: 0,
  class: "skeleton-list compact",
  "aria-hidden": "true"
}, Hl = {
  key: 1,
  class: "side-empty"
}, xl = {
  key: 2,
  class: "inline-error"
}, El = {
  key: 3,
  class: "side-empty"
}, Il = {
  key: 4,
  class: "repo-rows"
}, Ul = ["onClick"], Nl = ["title"], Pl = { class: "repo-info" }, Ol = {
  key: 0,
  class: "repo-owner"
}, Fl = { class: "side-card quick-card" }, jl = { class: "quick-links" }, Nt = "lw-gh-dashboard-cache-v1", Bl = 300 * 1e3, ql = /* @__PURE__ */ xe({
  __name: "GitHubDashboard",
  props: {
    active: { type: Boolean },
    accountRevision: {},
    showResults: { type: Boolean }
  },
  emits: ["channel", "settings", "notifications"],
  setup(b, { emit: r }) {
    const l = b, u = r, p = M(""), h = M(""), S = M(!1), $ = M(!1), G = M(""), C = M(""), J = M([]), H = M(null), A = M(""), y = ie(() => {
      const v = A.value.trim().toLowerCase();
      return v ? J.value.filter((d) => d.fullName.toLowerCase().includes(v)) : J.value;
    });
    let T;
    async function x() {
      T?.abort();
      const v = new AbortController();
      T = v, $.value = !0, G.value = "", C.value = "";
      try {
        const d = await ss(v.signal);
        if (T !== v || v.signal.aborted) return;
        J.value = d.repos, C.value = d.warning;
      } catch (d) {
        T === v && !v.signal.aborted && (G.value = d instanceof Error ? d.message : "仓库读取失败。");
      } finally {
        T === v && ($.value = !1);
      }
    }
    function Z() {
      S.value = !S.value, S.value && !J.value.length && !$.value && x();
    }
    function I(v) {
      H.value = v, S.value = !1, A.value = "";
    }
    be(() => l.accountRevision, () => {
      T?.abort(), T = void 0, J.value = [], H.value = null, $.value = !1, S.value = !1;
    });
    const N = M([]), E = M([]), W = M([]), pe = M(!1), de = M(!1), le = M(""), P = M(""), z = M(""), X = M(""), F = M(null), B = M(!1);
    let ue, me = 0;
    const ce = M(!1), re = M([]), ke = M(""), ye = ie(
      () => re.value.find((v) => v.key === ke.value) || re.value[0] || null
    );
    async function Ae() {
      const [v, d] = await Promise.allSettled([as(), ns()]), R = [];
      if (v.status === "fulfilled" && v.value.configured) {
        const ve = v.value, Me = ve.models.length ? ve.models : ve.model ? [ve.model] : [];
        for (const $e of Me)
          R.push({
            key: `deepseek:${$e}`,
            label: $e,
            provider: ve.label || "AI 模型",
            target: { service: "deepseek", model: $e }
          });
      }
      const _e = d.status === "fulfilled" ? d.value : null, fe = _e?.selectedAgentId || "pi", he = _e?.piModel || "";
      R.push({
        key: `native:${fe}:${he}`,
        label: he ? he.includes("/") ? he.split("/").slice(1).join("/") : he : "本地 Agent",
        provider: fe === "pi" ? "Pi 本地" : fe,
        target: { service: "native", nativeAgentId: fe, model: he }
      }), re.value = R, R.some((ve) => ve.key === ke.value) || (ke.value = R[0]?.key || "");
    }
    function Ie() {
      S.value = !1, ce.value = !ce.value, ce.value && Ae();
    }
    function De(v) {
      ke.value = v.key, ce.value = !1;
    }
    function Ue(v) {
      const d = v.target;
      d?.closest(".repo-picker-anchor") || (S.value = !1), d?.closest(".model-picker-anchor") || (ce.value = !1);
    }
    gt(() => {
      document.addEventListener("pointerdown", Ue), Ae();
    });
    const Oe = ie(() => {
      const v = (/* @__PURE__ */ new Date()).getHours();
      return v < 6 ? "夜深了" : v < 11 ? "早上好" : v < 14 ? "中午好" : v < 18 ? "下午好" : "晚上好";
    });
    function Te(v) {
      if (!v) return "";
      const d = new Date(v).getTime();
      if (!Number.isFinite(d)) return "";
      const R = Math.max(0, Math.floor((Date.now() - d) / 6e4));
      return R < 60 ? R < 1 ? "刚刚" : `${R} 分钟前` : R < 1440 ? `${Math.floor(R / 60)} 小时前` : R < 43200 ? `${Math.floor(R / 1440)} 天前` : new Date(d).toLocaleDateString();
    }
    const Le = (v) => v instanceof Error ? v.message : "读取失败，请稍后重试。";
    function Re(v) {
      return typeof v?.full_name == "string" && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(v.full_name);
    }
    function j(v) {
      try {
        const d = new URL(String(v));
        return d.protocol === "https:" && d.hostname === "github.com" && /^\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/pull\/\d+\/?$/.test(d.pathname) ? d.href : "";
      } catch {
        return "";
      }
    }
    function k() {
      try {
        const v = localStorage.getItem(Nt);
        if (!v) return null;
        const d = JSON.parse(v);
        return !d || typeof d.username != "string" || !Array.isArray(d.repos) || !Array.isArray(d.pulls) ? null : {
          username: d.username,
          repos: d.repos.filter(Re).slice(0, 6),
          pulls: d.pulls.filter((R) => R && typeof R.title == "string" && j(R.html_url)).slice(0, 5),
          cachedAt: Number(d.cachedAt) || 0
        };
      } catch {
        return null;
      }
    }
    function V(v) {
      try {
        localStorage.setItem(Nt, JSON.stringify(v));
      } catch {
      }
    }
    async function we(v = !1) {
      if (!v && F.value === l.accountRevision) return;
      ue?.abort();
      const d = new AbortController();
      ue = d;
      const R = ++me, _e = l.accountRevision, fe = () => l.active && R === me && !d.signal.aborted;
      B.value = !0;
      const he = k(), ve = !!(he && he.username);
      if (ve && he && !v ? (p.value = he.username, N.value = he.repos, E.value = he.pulls, le.value = "", P.value = "", z.value = "") : (v || F.value === null || F.value !== _e) && (p.value = "", N.value = [], E.value = [], W.value = [], le.value = "", P.value = "", z.value = "", X.value = ""), pe.value = !ve || v, de.value = !W.value.length, Ae(), (async () => {
        try {
          const Me = await os();
          if (!fe()) return;
          const $e = Me.map((ge) => ({
            kind: "deepseek",
            id: ge.id,
            title: ge.title || "未命名对话",
            updated: Number(ge.updatedAt) || 0,
            model: ge.model
          }));
          W.value = $e.sort((ge, it) => it.updated - ge.updated).slice(0, 4);
        } catch {
          fe() && (X.value = "DeepSeek 本机会话读取失败");
        } finally {
          fe() && (de.value = !1);
        }
      })(), !v && ve && he && Date.now() - he.cachedAt < Bl) {
        F.value = _e, B.value = !1, pe.value = !1;
        return;
      }
      try {
        const Me = await At();
        if (!fe()) return;
        const $e = rt(Me.ghToken);
        let ge = Me.ghUser.trim();
        if (!ge && Me.ghToken) {
          const n = await ft("/user", { headers: $e, signal: d.signal, maxBytes: 131072 });
          ge = typeof n.data?.login == "string" ? n.data.login : "";
        }
        if (!fe()) return;
        if (!ge) {
          le.value = "配置 GitHub 用户名后即可查看仓库和 Pull Request。", F.value = _e;
          return;
        }
        if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(ge)) throw new Error("GitHub 用户名格式无效，请检查设置。");
        p.value = ge;
        const it = new URLSearchParams({ q: `is:pr is:open author:${ge}`, sort: "updated", order: "desc", per_page: "5" }), [je, Pe] = await Promise.allSettled([
          ft(`/users/${encodeURIComponent(ge)}/repos?type=owner&sort=updated&per_page=6`, { headers: $e, signal: d.signal, maxBytes: 1024 * 1024 }),
          ft(`/search/issues?${it}`, { headers: $e, signal: d.signal, maxBytes: 1024 * 1024 })
        ]);
        if (!fe()) return;
        je.status === "fulfilled" && Array.isArray(je.value.data) ? N.value = je.value.data.filter(Re).slice(0, 6) : ve || (P.value = je.status === "rejected" ? Le(je.reason) : "仓库响应格式异常。"), Pe.status === "fulfilled" && Array.isArray(Pe.value.data?.items) ? E.value = Pe.value.data.items.filter((n) => n && typeof n.title == "string" && j(n.html_url)).slice(0, 5) : ve || (z.value = Pe.status === "rejected" ? Le(Pe.reason) : "Pull Request 响应格式异常。"), (je.status === "fulfilled" || Pe.status === "fulfilled") && V({
          username: ge,
          repos: N.value,
          pulls: E.value,
          cachedAt: Date.now()
        }), F.value = _e;
      } catch (Me) {
        fe() && (le.value = Le(Me));
      } finally {
        R === me && (B.value = !1, pe.value = !1, de.value = !1);
      }
    }
    be(() => [l.active, l.accountRevision], ([v, d]) => {
      v ? F.value !== d && we() : B.value && (++me, ue?.abort(), B.value = !1);
    }, { immediate: !0 }), Mt(() => {
      document.removeEventListener("pointerdown", Ue), ++me, ue?.abort(), T?.abort();
    });
    function Fe() {
      if (!h.value.trim()) return;
      const v = H.value, d = v ? { kind: "github", id: v.fullName, title: v.fullName, url: `https://github.com/${v.fullName}`, description: v.description, language: v.language, visibility: v.isPrivate ? "private" : "public" } : void 0;
      ls(h.value.trim(), d, ye.value?.target), kt("multica");
    }
    function Ne(v) {
      rs("deepseek", v.id), kt("multica");
    }
    function Qe() {
      kt("multica");
    }
    function ze(v) {
      const d = j(v.html_url);
      return d ? new URL(d).pathname.split("/").slice(1, 3).join("/") : "";
    }
    const Je = [
      "总结这个仓库的核心架构",
      "帮我起草一个 PR 描述",
      "排查最近的构建或类型报错",
      "梳理下一步优化清单"
    ];
    function m(v) {
      const d = h.value.trim();
      h.value = d ? `${d}
${v}` : v;
    }
    function g(v) {
      const d = v.indexOf("/");
      return d === -1 ? { owner: "", name: v } : { owner: v.slice(0, d), name: v.slice(d + 1) };
    }
    const f = {
      TypeScript: "#3178c6",
      JavaScript: "#f1e05a",
      Vue: "#41b883",
      Python: "#3572a5",
      Go: "#00add8",
      Rust: "#dea584",
      Java: "#b07219",
      "C++": "#f34b7d",
      C: "#555555",
      "C#": "#178600",
      HTML: "#e34c26",
      CSS: "#563d7c",
      SCSS: "#c6538c",
      Shell: "#89e051",
      Swift: "#f05138",
      Kotlin: "#a97bff",
      Dart: "#00b4ab"
    };
    function L(v) {
      return v && f[v] || "#94a3b8";
    }
    return (v, d) => (t(), s("div", Ln, [
      e("div", Dn, [
        e("main", Hn, [
          e("div", xn, [
            Lt(v.$slots, "search", {}, void 0, !0)
          ]),
          b.showResults ? (t(), s("div", En, [
            Lt(v.$slots, "results", {}, void 0, !0)
          ])) : w("", !0),
          Ge(e("div", In, [
            e("div", Un, [
              e("div", Nn, [
                e("div", Pn, [
                  d[10] || (d[10] = e("span", { class: "eyebrow" }, "GITHUB WORKSPACE", -1)),
                  p.value ? (t(), s("span", On, [
                    d[9] || (d[9] = e("i", {
                      class: "user-pill-dot",
                      "aria-hidden": "true"
                    }, null, -1)),
                    ae(" @" + a(p.value), 1)
                  ])) : w("", !0)
                ]),
                e("h2", null, [
                  ae(a(Oe.value), 1),
                  p.value ? (t(), s(q, { key: 0 }, [
                    ae("，" + a(p.value), 1)
                  ], 64)) : w("", !0),
                  d[11] || (d[11] = ae("。", -1))
                ])
              ]),
              e("button", {
                type: "button",
                class: "refresh-btn",
                disabled: pe.value,
                title: "刷新 GitHub 数据",
                onClick: d[0] || (d[0] = (R) => we(!0))
              }, " ↻ " + a(pe.value ? "刷新中" : "刷新"), 9, Fn)
            ]),
            e("div", jn, [
              Ge(e("textarea", {
                "onUpdate:modelValue": d[1] || (d[1] = (R) => h.value = R),
                placeholder: "有什么想法？输入问题或选择仓库，在 AI 工作区继续探索…",
                "aria-label": "发送到 AI 工作区的草稿",
                maxlength: "100000"
              }, null, 512), [
                [Xe, h.value]
              ]),
              e("div", Bn, [
                (t(), s(q, null, te(Je, (R) => e("button", {
                  key: R,
                  type: "button",
                  class: "prompt-chip",
                  onClick: (_e) => m(R)
                }, " + " + a(R), 9, qn)), 64))
              ]),
              e("div", zn, [
                e("div", Wn, [
                  e("div", Vn, [
                    e("button", {
                      type: "button",
                      class: Q(["repo-picker-toggle", { selected: !!H.value }]),
                      "aria-expanded": S.value,
                      onClick: Z
                    }, [
                      d[12] || (d[12] = e("svg", {
                        viewBox: "0 0 16 16",
                        "aria-hidden": "true"
                      }, [
                        e("path", {
                          fill: "currentColor",
                          d: "M2 2.5A2.5 2.5 0 0 1 4.5 0h8.75a.75.75 0 0 1 .75.75v12.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1 0-1.5h1.75v-2h-8a1 1 0 0 0-.714 1.7.75.75 0 1 1-1.072 1.05A2.495 2.495 0 0 1 2 11.5Zm10.5-1h-8a1 1 0 0 0-1 1v6.708A2.486 2.486 0 0 1 4.5 9h8Z"
                        })
                      ], -1)),
                      e("span", null, a(H.value ? H.value.fullName : "选择仓库"), 1),
                      d[13] || (d[13] = e("span", { class: "caret" }, "▾", -1))
                    ], 10, Yn),
                    S.value ? (t(), s("div", Kn, [
                      e("div", Zn, [
                        d[14] || (d[14] = e("strong", null, "选择我的仓库", -1)),
                        e("button", {
                          type: "button",
                          title: "刷新仓库",
                          disabled: $.value,
                          onClick: x
                        }, "↻", 8, Xn)
                      ]),
                      Ge(e("input", {
                        "onUpdate:modelValue": d[2] || (d[2] = (R) => A.value = R),
                        placeholder: "搜索仓库名称…",
                        "aria-label": "搜索我的仓库"
                      }, null, 512), [
                        [Xe, A.value]
                      ]),
                      $.value ? (t(), s("p", Qn, "正在读取仓库…")) : G.value ? (t(), s("p", Jn, [
                        ae(a(G.value) + " ", 1),
                        e("button", {
                          type: "button",
                          onClick: x
                        }, "重试")
                      ])) : w("", !0),
                      C.value ? (t(), s("p", el, a(C.value), 1)) : w("", !0),
                      e("div", tl, [
                        (t(!0), s(q, null, te(y.value, (R) => (t(), s("button", {
                          key: R.fullName,
                          type: "button",
                          onClick: (_e) => I(R)
                        }, [
                          e("span", null, a(R.fullName), 1),
                          e("small", null, a(R.isPrivate ? "私有" : "公开"), 1)
                        ], 8, sl))), 128)),
                        !$.value && !G.value && !y.value.length ? (t(), s("p", al, "没有找到仓库。")) : w("", !0)
                      ]),
                      H.value ? (t(), s("button", {
                        key: 3,
                        type: "button",
                        class: "repo-picker-clear",
                        onClick: d[3] || (d[3] = (R) => {
                          H.value = null, S.value = !1;
                        })
                      }, "不选择仓库")) : w("", !0),
                      d[15] || (d[15] = e("p", { class: "repo-picker-hint" }, "仅附带仓库链接与简介；发送时会共享所选信息，README 需手动读取。", -1))
                    ])) : w("", !0)
                  ]),
                  e("div", ol, [
                    e("button", {
                      type: "button",
                      class: "repo-picker-toggle model-toggle",
                      "aria-expanded": ce.value,
                      onClick: Ie
                    }, [
                      d[16] || (d[16] = e("svg", {
                        viewBox: "0 0 16 16",
                        "aria-hidden": "true"
                      }, [
                        e("path", {
                          fill: "currentColor",
                          d: "M8 1.2l1.65 4.15L13.8 7l-4.15 1.65L8 12.8 6.35 8.65 2.2 7l4.15-1.65L8 1.2Z"
                        })
                      ], -1)),
                      e("span", null, a(ye.value ? ye.value.label : "选择模型"), 1),
                      d[17] || (d[17] = e("span", { class: "caret" }, "▾", -1))
                    ], 8, nl),
                    ce.value ? (t(), s("div", ll, [
                      e("div", { class: "repo-picker-head" }, [
                        d[18] || (d[18] = e("strong", null, "选择 AI 模型（同步 Agent / AI 设置）", -1)),
                        e("button", {
                          type: "button",
                          title: "刷新模型列表",
                          onClick: Ae
                        }, "↻")
                      ]),
                      e("div", rl, [
                        (t(!0), s(q, null, te(re.value, (R) => (t(), s("button", {
                          key: R.key,
                          type: "button",
                          class: Q({ chosen: ye.value?.key === R.key }),
                          onClick: (_e) => De(R)
                        }, [
                          e("span", null, a(R.label), 1),
                          e("small", null, a(R.provider), 1)
                        ], 10, il))), 128))
                      ]),
                      d[19] || (d[19] = e("p", { class: "repo-picker-hint" }, "模型列表读取自 AI 工作区 / 数字员工同一套配置，跳转后不会自动发送。", -1))
                    ])) : w("", !0)
                  ]),
                  d[20] || (d[20] = e("span", { class: "ai-safe-tag" }, [
                    e("small", null, "· 不会自动发送")
                  ], -1))
                ]),
                e("button", {
                  type: "button",
                  class: "composer-submit",
                  disabled: !h.value.trim(),
                  onClick: Fe
                }, [...d[21] || (d[21] = [
                  ae(" 继续到 AI 工作区 ", -1),
                  e("span", null, "↗", -1)
                ])], 8, ul)
              ])
            ]),
            e("section", cl, [
              e("div", { class: "section-heading" }, [
                d[23] || (d[23] = e("div", null, [
                  e("h3", null, "最近会话"),
                  e("small", null, "DeepSeek 本机记录")
                ], -1)),
                e("button", {
                  type: "button",
                  onClick: Qe
                }, [...d[22] || (d[22] = [
                  ae("查看全部 ", -1),
                  e("span", null, "→", -1)
                ])])
              ]),
              e("div", dl, [
                de.value ? (t(), s("div", pl, [...d[24] || (d[24] = [
                  We('<div class="skeleton-row" data-v-bb1c80fc><i class="sk-dot" data-v-bb1c80fc></i><div class="sk-lines" data-v-bb1c80fc><span class="sk-line w-60" data-v-bb1c80fc></span><span class="sk-line w-35" data-v-bb1c80fc></span></div></div><div class="skeleton-row" data-v-bb1c80fc><i class="sk-dot" data-v-bb1c80fc></i><div class="sk-lines" data-v-bb1c80fc><span class="sk-line w-48" data-v-bb1c80fc></span><span class="sk-line w-30" data-v-bb1c80fc></span></div></div>', 2)
                ])])) : W.value.length ? w("", !0) : (t(), s("p", hl, "暂无可显示的会话，打开 AI 工作区开始对话。")),
                (t(!0), s(q, null, te(W.value, (R) => (t(), s("button", {
                  key: `${R.kind}:${R.id}`,
                  type: "button",
                  class: "list-row",
                  onClick: (_e) => Ne(R)
                }, [
                  d[26] || (d[26] = e("span", { class: "row-badge session" }, [
                    e("svg", {
                      viewBox: "0 0 16 16",
                      "aria-hidden": "true"
                    }, [
                      e("path", {
                        fill: "currentColor",
                        d: "M2.75 2h10.5c.966 0 1.75.784 1.75 1.75v6.5A1.75 1.75 0 0 1 13.25 12H6.81l-2.93 2.56A.5.5 0 0 1 3 14.18V12h-.25A1.75 1.75 0 0 1 1 10.25v-6.5C1 2.784 1.784 2 2.75 2Z"
                      })
                    ])
                  ], -1)),
                  e("span", ml, [
                    e("strong", null, a(R.title), 1),
                    e("small", null, [
                      d[25] || (d[25] = e("span", { class: "meta-pill" }, "DeepSeek", -1)),
                      e("span", null, a(R.model), 1),
                      R.updated ? (t(), s(q, { key: 0 }, [
                        ae(" · " + a(Te(R.updated)), 1)
                      ], 64)) : w("", !0)
                    ])
                  ]),
                  d[27] || (d[27] = e("span", { class: "row-arrow" }, "↗", -1))
                ], 8, gl))), 128)),
                X.value ? (t(), s("p", fl, a(X.value), 1)) : w("", !0)
              ])
            ]),
            e("section", vl, [
              e("div", bl, [
                d[28] || (d[28] = e("div", null, [
                  e("h3", null, "Pull requests"),
                  e("small", null, "由你创建、尚未关闭")
                ], -1)),
                p.value ? (t(), s("a", {
                  key: 0,
                  href: `https://github.com/pulls?q=${encodeURIComponent(`is:pr is:open author:${p.value}`)}`,
                  target: "_blank",
                  rel: "noopener noreferrer"
                }, "查看全部 ↗", 8, yl)) : w("", !0)
              ]),
              e("div", _l, [
                pe.value ? (t(), s("div", wl, [...d[29] || (d[29] = [
                  We('<div class="skeleton-row" data-v-bb1c80fc><i class="sk-dot" data-v-bb1c80fc></i><div class="sk-lines" data-v-bb1c80fc><span class="sk-line w-65" data-v-bb1c80fc></span><span class="sk-line w-40" data-v-bb1c80fc></span></div></div><div class="skeleton-row" data-v-bb1c80fc><i class="sk-dot" data-v-bb1c80fc></i><div class="sk-lines" data-v-bb1c80fc><span class="sk-line w-52" data-v-bb1c80fc></span><span class="sk-line w-32" data-v-bb1c80fc></span></div></div>', 2)
                ])])) : le.value ? (t(), s("p", kl, a(le.value), 1)) : z.value ? (t(), s("p", $l, a(z.value), 1)) : E.value.length ? w("", !0) : (t(), s("p", Cl, "没有找到未关闭的 Pull Request。")),
                (t(!0), s(q, null, te(E.value, (R) => (t(), s("a", {
                  key: R.html_url,
                  class: "list-row",
                  href: j(R.html_url),
                  target: "_blank",
                  rel: "noopener noreferrer"
                }, [
                  d[30] || (d[30] = e("span", { class: "row-badge pull" }, [
                    e("svg", {
                      viewBox: "0 0 16 16",
                      "aria-hidden": "true"
                    }, [
                      e("path", {
                        fill: "currentColor",
                        d: "M1.5 3.25a2.25 2.25 0 1 1 3 2.122v5.256a2.251 2.251 0 1 1-1.5 0V5.372A2.25 2.25 0 0 1 1.5 3.25Zm5.677-.177L9.573.677A.25.25 0 0 1 10 .854V2.5h1A2.5 2.5 0 0 1 13.5 5v5.628a2.251 2.251 0 1 1-1.5 0V5a1 1 0 0 0-1-1h-1v1.646a.25.25 0 0 1-.427.177L7.177 3.427a.25.25 0 0 1 0-.354ZM3.75 2.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm0 9.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm8.25.75a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0Z"
                      })
                    ])
                  ], -1)),
                  e("span", Gl, [
                    e("strong", null, a(R.title), 1),
                    e("small", null, [
                      e("span", Rl, a(ze(R)), 1),
                      e("span", null, "#" + a(R.number), 1),
                      R.updated_at ? (t(), s(q, { key: 0 }, [
                        ae(" · 更新于 " + a(Te(R.updated_at)), 1)
                      ], 64)) : w("", !0)
                    ])
                  ]),
                  e("span", Ml, a(R.comments || 0) + " 条评论 ↗", 1)
                ], 8, Sl))), 128))
              ])
            ])
          ], 512), [
            [nt, !b.showResults]
          ])
        ]),
        e("aside", Al, [
          e("section", Tl, [
            e("div", Ll, [
              d[31] || (d[31] = e("div", null, [
                e("h3", null, "最近更新的仓库"),
                e("small", null, "GitHub 公开仓库")
              ], -1)),
              e("button", {
                type: "button",
                onClick: d[4] || (d[4] = (R) => u("channel", "repos"))
              }, "全部 →")
            ]),
            pe.value ? (t(), s("div", Dl, [...d[32] || (d[32] = [
              We('<div class="skeleton-row" data-v-bb1c80fc><i class="sk-dot sm" data-v-bb1c80fc></i><div class="sk-lines" data-v-bb1c80fc><span class="sk-line w-70" data-v-bb1c80fc></span><span class="sk-line w-45" data-v-bb1c80fc></span></div></div><div class="skeleton-row" data-v-bb1c80fc><i class="sk-dot sm" data-v-bb1c80fc></i><div class="sk-lines" data-v-bb1c80fc><span class="sk-line w-60" data-v-bb1c80fc></span><span class="sk-line w-40" data-v-bb1c80fc></span></div></div><div class="skeleton-row" data-v-bb1c80fc><i class="sk-dot sm" data-v-bb1c80fc></i><div class="sk-lines" data-v-bb1c80fc><span class="sk-line w-65" data-v-bb1c80fc></span><span class="sk-line w-35" data-v-bb1c80fc></span></div></div>', 3)
            ])])) : le.value ? (t(), s("p", Hl, a(le.value), 1)) : P.value ? (t(), s("p", xl, a(P.value), 1)) : N.value.length ? (t(), s("div", Il, [
              (t(!0), s(q, null, te(N.value, (R) => (t(), s("button", {
                key: R.full_name,
                type: "button",
                class: "repo-row",
                onClick: (_e) => o(_t).open(R.full_name, void 0, R)
              }, [
                e("span", {
                  class: "repo-lang-dot",
                  style: lt({ background: L(R.language) }),
                  title: R.language || "仓库"
                }, null, 12, Nl),
                e("span", Pl, [
                  e("strong", null, [
                    g(R.full_name).owner ? (t(), s("span", Ol, a(g(R.full_name).owner) + "/", 1)) : w("", !0),
                    ae(a(g(R.full_name).name), 1)
                  ]),
                  e("small", null, [
                    ae(a(R.language || "仓库") + " ", 1),
                    R.stargazers_count ? (t(), s(q, { key: 0 }, [
                      ae(" · ★ " + a(R.stargazers_count), 1)
                    ], 64)) : w("", !0),
                    R.updated_at ? (t(), s(q, { key: 1 }, [
                      ae(" · " + a(Te(R.updated_at)), 1)
                    ], 64)) : w("", !0)
                  ])
                ])
              ], 8, Ul))), 128))
            ])) : (t(), s("p", El, "暂无公开仓库。"))
          ]),
          e("section", Fl, [
            d[37] || (d[37] = e("div", { class: "side-heading" }, [
              e("div", null, [
                e("h3", null, "快捷入口"),
                e("small", null, "你的 GitHub 工作台")
              ])
            ], -1)),
            e("div", jl, [
              e("button", {
                type: "button",
                onClick: d[5] || (d[5] = (R) => u("channel", "stars"))
              }, [...d[33] || (d[33] = [
                We('<span class="quick-left" data-v-bb1c80fc><i class="quick-icon star" data-v-bb1c80fc><svg viewBox="0 0 16 16" aria-hidden="true" data-v-bb1c80fc><path fill="currentColor" d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.751.751 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z" data-v-bb1c80fc></path></svg></i> Star 收藏 </span><span class="quick-arrow" data-v-bb1c80fc>→</span>', 2)
              ])]),
              e("button", {
                type: "button",
                onClick: d[6] || (d[6] = (R) => u("channel", "trending"))
              }, [...d[34] || (d[34] = [
                We('<span class="quick-left" data-v-bb1c80fc><i class="quick-icon trending" data-v-bb1c80fc><svg viewBox="0 0 16 16" aria-hidden="true" data-v-bb1c80fc><path fill="currentColor" d="M8 16c3.314 0 6-2 6-5.5 0-1.5-.5-4-2.5-6 .25 1.5-1.25 2-1.25 2C11 4 9 .5 6 0c.357 2 .5 4-2 6-1.25 1-2 2.729-2 4.5C2 14 4.686 16 8 16Zm0-1c-1.657 0-3-1-3-2.75 0-.75.25-2 1.25-3C6.125 10 7 10.5 7 10.5c-.375-1.25.5-3.25 2-3.5-.179 1-.25 2 1 3 .625.5 1 1.364 1 2.25C11 14 9.657 15 8 15Z" data-v-bb1c80fc></path></svg></i> 开源发现 </span><span class="quick-arrow" data-v-bb1c80fc>→</span>', 2)
              ])]),
              e("button", {
                type: "button",
                onClick: d[7] || (d[7] = (R) => u("notifications"))
              }, [...d[35] || (d[35] = [
                We('<span class="quick-left" data-v-bb1c80fc><i class="quick-icon notify" data-v-bb1c80fc><svg viewBox="0 0 16 16" aria-hidden="true" data-v-bb1c80fc><path fill="currentColor" d="M8 16a2 2 0 0 0 1.985-1.75c.017-.137-.097-.25-.235-.25h-3.5c-.138 0-.252.113-.235.25A2 2 0 0 0 8 16ZM3 5a5 5 0 0 1 10 0v2.947c0 .05.015.098.042.139l1.703 2.555A1.519 1.519 0 0 1 13.482 13H2.518a1.519 1.519 0 0 1-1.263-2.36l1.703-2.554A.255.255 0 0 0 3 7.947V5Z" data-v-bb1c80fc></path></svg></i> GitHub 通知 </span><span class="quick-arrow" data-v-bb1c80fc>→</span>', 2)
              ])]),
              e("button", {
                type: "button",
                onClick: d[8] || (d[8] = (R) => u("settings", R.currentTarget))
              }, [...d[36] || (d[36] = [
                We('<span class="quick-left" data-v-bb1c80fc><i class="quick-icon settings" data-v-bb1c80fc><svg viewBox="0 0 16 16" aria-hidden="true" data-v-bb1c80fc><path fill="currentColor" d="M8 0a8.2 8.2 0 0 1 .701.031C9.444.095 9.99.645 10.162 1.4l.164.716a.25.25 0 0 0 .353.17l.657-.329c.688-.344 1.5-.195 2.02.371.482.523.597 1.31.287 1.948l-.33.658a.25.25 0 0 0 .171.353l.716.164c.755.172 1.305.718 1.369 1.461a8.2 8.2 0 0 1 0 1.402c-.064.743-.614 1.289-1.369 1.461l-.716.164a.25.25 0 0 0-.171.353l.33.658c.31.638.195 1.425-.287 1.948-.52.566-1.332.715-2.02.371l-.657-.329a.25.25 0 0 0-.353.17l-.164.716c-.172.755-.718 1.305-1.461 1.369a8.2 8.2 0 0 1-1.402 0c-.743-.064-1.289-.614-1.461-1.369l-.164-.716a.25.25 0 0 0-.353-.17l-.657.329c-.688.344-1.5.195-2.02-.371-.482-.523-.597-1.31-.287-1.948l.33-.658a.25.25 0 0 0-.171-.353l-.716-.164C.645 9.99.095 9.444.031 8.701a8.2 8.2 0 0 1 0-1.402C.095 6.556.645 6.01 1.4 5.838l.716-.164a.25.25 0 0 0 .17-.353l-.33-.658c-.31-.638-.195-1.425.287-1.948.52-.566 1.332-.715 2.02-.371l.657.329a.25.25 0 0 0 .353-.17l.164-.716C6.01.645 6.556.095 7.299.031A8.2 8.2 0 0 1 8 0ZM5.5 8a2.5 2.5 0 1 0 5 0 2.5 2.5 0 0 0-5 0Z" data-v-bb1c80fc></path></svg></i> 账号设置 </span><span class="quick-arrow" data-v-bb1c80fc>→</span>', 2)
              ])])
            ])
          ])
        ])
      ])
    ]));
  }
}), zl = /* @__PURE__ */ Ee(ql, [["__scopeId", "data-v-bb1c80fc"]]);
function Wl(b) {
  const r = b.subject?.url, l = b.repository?.html_url || "https://github.com";
  if (!r) return l;
  const u = b.subject?.type;
  return u === "Issue" ? r.replace("https://api.github.com/repos/", "https://github.com/") : u === "PullRequest" ? r.replace("https://api.github.com/repos/", "https://github.com/").replace("/pulls/", "/pull/") : u === "Release" ? r.replace("https://api.github.com/repos/", "https://github.com/").replace("/releases/", "/releases/tag/") : r.replace("https://api.github.com/repos/", "https://github.com/");
}
function Vl(b) {
  try {
    const r = Date.now() - new Date(b).getTime();
    if (r < 6e4) return "刚刚";
    const l = Math.floor(r / 6e4);
    if (l < 60) return `${l} 分钟前`;
    const u = Math.floor(l / 60);
    if (u < 24) return `${u} 小时前`;
    const p = Math.floor(u / 24);
    return p < 30 ? `${p} 天前` : b.slice(5, 10);
  } catch {
    return "";
  }
}
const Y = Ze({
  isOpen: !1,
  loading: !1,
  error: "",
  activeKind: "all",
  items: [],
  unreadCount: 0,
  lastFetchedAt: 0
}), Ke = {
  open() {
    Y.isOpen = !0, (!Y.items.length || Date.now() - Y.lastFetchedAt > 12e4) && this.refresh();
  },
  close() {
    Y.isOpen = !1;
  },
  toggle() {
    Y.isOpen ? this.close() : this.open();
  },
  setTab(b) {
    Y.activeKind = b;
  },
  async refresh() {
    const b = K.token?.trim();
    if (!b) {
      Y.items = [], Y.unreadCount = 0, Y.error = "未配置 GitHub Token，请在设置中配置带有 notifications 权限的 Token。";
      return;
    }
    Y.loading = !0, Y.error = "";
    try {
      const r = {
        ...rt(b),
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28"
      }, l = await fetch("https://api.github.com/notifications?all=true&per_page=50", {
        headers: r
      });
      if (!l.ok)
        throw l.status === 401 ? new Error("GitHub Token 无效或已过期") : l.status === 403 ? new Error("当前 Token 缺少 notifications 作用域，请前往 GitHub 生成带有 notifications 权限的 Personal Access Token。") : new Error(`请求失败 (HTTP ${l.status})`);
      const u = await l.json();
      if (!Array.isArray(u))
        throw new Error("GitHub 返回数据异常");
      const p = u.map((h) => ({
        id: String(h.id),
        unread: !!h.unread,
        reason: String(h.reason || ""),
        updatedAt: h.updated_at,
        formattedTime: Vl(h.updated_at),
        subject: {
          title: String(h.subject?.title || "未命名通知"),
          url: String(h.subject?.url || ""),
          type: String(h.subject?.type || "Issue"),
          latestCommentUrl: h.subject?.latest_comment_url
        },
        repository: {
          id: Number(h.repository?.id || 0),
          name: String(h.repository?.name || ""),
          fullName: String(h.repository?.full_name || ""),
          owner: {
            login: String(h.repository?.owner?.login || ""),
            avatarUrl: h.repository?.owner?.avatar_url
          },
          htmlUrl: String(h.repository?.html_url || "")
        },
        url: String(h.url || ""),
        htmlUrl: Wl(h)
      }));
      Y.items = p, Y.unreadCount = p.filter((h) => h.unread).length, Y.lastFetchedAt = Date.now();
    } catch (r) {
      console.warn("[GitHubNotifications] 读取失败:", r), Y.error = r?.message || "网络请求异常";
    } finally {
      Y.loading = !1;
    }
  },
  openTarget(b) {
    typeof window < "u" && window.open(b.htmlUrl, "_blank", "noopener,noreferrer");
  }
}, D = Ze({
  isOpen: !1,
  loading: !1,
  error: "",
  data: null,
  notificationItem: null
});
function pt(b) {
  try {
    const r = Date.now() - new Date(b).getTime(), l = Math.floor(r / 6e4);
    if (l < 1) return "刚刚";
    if (l < 60) return `${l}分钟前`;
    const u = Math.floor(l / 60);
    if (u < 24) return `${u}小时前`;
    const p = Math.floor(u / 24);
    if (p < 30) return `${p}天前`;
    const h = new Date(b);
    return `${h.getFullYear()}/${h.getMonth() + 1}/${h.getDate()}`;
  } catch {
    return "";
  }
}
function ht(b) {
  switch (b) {
    case "OWNER":
      return "所有者";
    case "MEMBER":
      return "成员";
    case "COLLABORATOR":
      return "维护者";
    case "CONTRIBUTOR":
      return "贡献者";
    case "FIRST_TIME_CONTRIBUTOR":
      return "初次贡献";
    case "FIRST_TIMER":
      return "新人";
    case "AUTHOR":
      return "作者";
    default:
      return "";
  }
}
function Yl(b) {
  return b ? {
    ":triangular_flag_on_post:": "🚩",
    ":speech_balloon:": "💬",
    ":bulb:": "💡",
    ":mega:": "📢",
    ":sparkles:": "✨",
    ":books:": "📚",
    ":tada:": "🎉",
    ":pray:": "🙏",
    ":question:": "❓",
    ":hammer:": "🔨",
    ":zap:": "⚡",
    ":fire:": "🔥",
    ":heart:": "❤️",
    ":rocket:": "🚀",
    ":eyes:": "👀"
  }[b] || (b.startsWith(":") && b.endsWith(":") ? b.slice(1, -1) : b) : "";
}
function Ct(b) {
  if (!Array.isArray(b)) return [];
  const r = {
    THUMBS_UP: "👍",
    THUMBS_DOWN: "👎",
    LAUGH: "😄",
    HOORAY: "🎉",
    CONFUSED: "😕",
    HEART: "❤️",
    ROCKET: "🚀",
    EYES: "👀"
  };
  return b.map((l) => ({
    emoji: r[l.content] || l.content,
    count: l.reactors?.totalCount || l.users?.totalCount || 0
  })).filter((l) => l.count > 0);
}
function Pt(b) {
  if (!b || typeof b != "object") return [];
  const r = {
    "+1": "👍",
    "-1": "👎",
    laugh: "😄",
    hooray: "🎉",
    confused: "😕",
    heart: "❤️",
    rocket: "🚀",
    eyes: "👀"
  }, l = [];
  for (const [u, p] of Object.entries(r)) {
    const h = Number(b[u] || 0);
    h > 0 && l.push({ emoji: p, count: h });
  }
  return l;
}
async function Kl(b, r) {
  if (!b) return "";
  try {
    const l = await fetch("https://api.github.com/markdown", {
      method: "POST",
      cache: "no-store",
      headers: {
        ...rt(r),
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ text: b, mode: "gfm" })
    });
    if (l.ok)
      return await l.text();
  } catch {
  }
  return qe.renderMarkdown(b);
}
async function Zl(b, r, l, u) {
  const p = `
    query($owner: String!, $name: String!, $num: Int!) {
      repository(owner: $owner, name: $name) {
        discussion(number: $num) {
          title
          body
          bodyHTML
          author { login avatarUrl }
          authorAssociation
          createdAt
          url
          category {
            name
            emoji
          }
          reactionGroups {
            content
            reactors {
              totalCount
            }
          }
          comments(first: 30) {
            totalCount
            nodes {
              id
              body
              bodyHTML
              createdAt
              author { login avatarUrl }
              authorAssociation
              reactionGroups {
                content
                reactors {
                  totalCount
                }
              }
              replies(first: 30) {
                totalCount
                nodes {
                  id
                  body
                  bodyHTML
                  createdAt
                  author { login avatarUrl }
                  authorAssociation
                  reactionGroups {
                    content
                    reactors {
                      totalCount
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  `;
  try {
    const h = await fetch("https://api.github.com/graphql", {
      method: "POST",
      cache: "no-store",
      headers: {
        ...rt(u),
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        query: p,
        variables: { owner: b, name: r, num: l }
      })
    });
    if (!h.ok) return null;
    const $ = (await h.json())?.data?.repository?.discussion;
    if (!$) return null;
    let G = 0;
    const C = ($.comments?.nodes || []).map((A) => {
      const y = A.replies?.nodes || [];
      G += y.length;
      const T = y.map((x) => ({
        id: x.id,
        author: {
          login: x.author?.login || "匿名",
          avatarUrl: x.author?.avatarUrl || "",
          association: ht(x.authorAssociation)
        },
        createdAt: x.createdAt,
        formattedTime: pt(x.createdAt),
        body: x.body || "",
        bodyHtml: x.bodyHTML || (x.body ? qe.renderMarkdown(x.body) : ""),
        reactions: Ct(x.reactionGroups)
      }));
      return {
        id: A.id,
        author: {
          login: A.author?.login || "匿名",
          avatarUrl: A.author?.avatarUrl || "",
          association: ht(A.authorAssociation)
        },
        createdAt: A.createdAt,
        formattedTime: pt(A.createdAt),
        body: A.body || "",
        bodyHtml: A.bodyHTML || (A.body ? qe.renderMarkdown(A.body) : "<p>（评论内容为空）</p>"),
        reactions: Ct(A.reactionGroups),
        replies: T
      };
    }), J = $.body || "", H = $.bodyHTML && $.bodyHTML.trim().length > 10 ? $.bodyHTML : J ? qe.renderMarkdown(J) : "<p>（主贴内容为空）</p>";
    return {
      title: $.title,
      number: l,
      state: "discussion",
      category: $.category ? {
        name: $.category.name,
        emoji: Yl($.category.emoji)
      } : void 0,
      author: {
        login: $.author?.login || "未知",
        avatarUrl: $.author?.avatarUrl || "",
        association: ht($.authorAssociation)
      },
      createdAt: $.createdAt,
      formattedTime: pt($.createdAt),
      body: J,
      bodyHtml: H,
      htmlUrl: $.url,
      commentsCount: $.comments?.totalCount || C.length,
      totalRepliesCount: G,
      comments: C,
      reactions: Ct($.reactionGroups)
    };
  } catch {
    return null;
  }
}
let Ot = 0;
function Ft(b) {
  if (!b) return !1;
  try {
    const r = new URL(b);
    return r.protocol === "https:" && r.hostname === "api.github.com";
  } catch {
    return !1;
  }
}
function dt(b) {
  if (!b) return "";
  if (typeof DOMParser > "u")
    return b.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "").replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "").replace(/\b(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '$1="#"');
  try {
    const r = new DOMParser().parseFromString(b, "text/html");
    return r.querySelectorAll("script, style, iframe, object, embed, form, base, meta, link").forEach((u) => u.remove()), r.body.querySelectorAll("*").forEach((u) => {
      for (const p of Array.from(u.attributes)) {
        const h = p.name.toLowerCase(), S = p.value.trim();
        (h.startsWith("on") || h === "srcdoc" || (h === "href" || h === "src" || h === "xlink:href") && /^(?:javascript|vbscript):/i.test(S) || h === "href" && /^data:/i.test(S) || h === "src" && /^data:/i.test(S) && !/^data:image\/(png|jpeg|gif|webp);/i.test(S)) && u.removeAttribute(p.name);
      }
    }), r.body.innerHTML;
  } catch {
    return "";
  }
}
const Gt = {
  async open(b) {
    const r = ++Ot, l = () => r !== Ot || !D.isOpen;
    D.isOpen = !0, D.loading = !0, D.error = "", D.data = null, D.notificationItem = b;
    const u = K.token?.trim() || "", p = {
      ...rt(u),
      Accept: "application/vnd.github.html+json",
      "X-GitHub-Api-Version": "2022-11-28"
    };
    try {
      const h = b.subject?.url, S = b.subject?.type, $ = b.repository?.fullName || "", [G, C] = $.split("/"), J = h?.match(/\/(\d+)$/), H = J ? Number(J[1]) : void 0;
      if (S === "Discussion" && G && C && H) {
        const A = await Zl(G, C, H, u);
        if (l()) return;
        if (A) {
          const y = (A.comments || []).map((T) => ({
            ...T,
            bodyHtml: dt(T.bodyHtml || ""),
            replies: T.replies?.map((x) => ({ ...x, bodyHtml: dt(x.bodyHtml || "") }))
          }));
          D.data = {
            notificationId: b.id,
            title: A.title || b.subject.title,
            number: H,
            state: "discussion",
            category: A.category,
            author: A.author || { login: b.repository.owner.login, avatarUrl: b.repository.owner.avatarUrl || "" },
            createdAt: A.createdAt || b.updatedAt,
            formattedTime: A.formattedTime || b.formattedTime,
            body: A.body || "",
            bodyHtml: dt(A.bodyHtml || (A.body ? qe.renderMarkdown(A.body) : "")),
            htmlUrl: A.htmlUrl || b.htmlUrl,
            commentsCount: A.commentsCount || 0,
            totalRepliesCount: A.totalRepliesCount || 0,
            comments: y,
            reactions: A.reactions || [],
            repositoryFullName: $,
            type: "Discussion"
          };
          return;
        }
      }
      if (Ft(h)) {
        const A = await fetch(h, { headers: p, cache: "no-store" });
        if (l()) return;
        if (A.ok) {
          const y = await A.json();
          if (l()) return;
          let T = [];
          if (Ft(y.comments_url) && y.comments > 0)
            try {
              const I = await fetch(`${y.comments_url}?per_page=50`, { headers: p, cache: "no-store" });
              if (l()) return;
              if (I.ok) {
                const N = await I.json();
                if (l()) return;
                Array.isArray(N) && (T = N.map((E) => {
                  const W = E.body_html || (E.body ? qe.renderMarkdown(E.body) : "");
                  return {
                    id: E.id,
                    author: {
                      login: E.user?.login || "匿名",
                      avatarUrl: E.user?.avatar_url || "",
                      association: ht(E.author_association)
                    },
                    createdAt: E.created_at,
                    formattedTime: pt(E.created_at),
                    body: E.body || "",
                    bodyHtml: dt(W),
                    reactions: Pt(E.reactions)
                  };
                }));
              }
            } catch (I) {
              console.warn("[GitHubNotificationDetail] 拉取评论失败:", I);
            }
          if (l()) return;
          const x = y.body || "";
          let Z = y.body_html || "";
          if (!Z && x && (Z = await Kl(x, u)), !Z && x && (Z = qe.renderMarkdown(x)), l()) return;
          D.data = {
            notificationId: b.id,
            title: y.title || y.name || b.subject.title,
            number: y.number || H,
            state: y.merged ? "merged" : y.state || y.conclusion || "open",
            author: {
              login: y.user?.login || y.author?.login || b.repository.owner.login,
              avatarUrl: y.user?.avatar_url || y.author?.avatar_url || b.repository.owner.avatarUrl || "",
              association: ht(y.author_association)
            },
            createdAt: y.created_at || y.published_at || b.updatedAt,
            formattedTime: pt(y.created_at || y.published_at || b.updatedAt),
            body: x,
            bodyHtml: dt(Z) || "<p style='color: var(--dim);'>（正文内容为空）</p>",
            htmlUrl: y.html_url || b.htmlUrl,
            commentsCount: typeof y.comments == "number" ? y.comments : T.length,
            comments: T,
            reactions: Pt(y.reactions),
            repositoryFullName: $,
            type: S || "Issue"
          };
          return;
        }
      }
      D.data = {
        notificationId: b.id,
        title: b.subject.title,
        number: H,
        state: "open",
        author: {
          login: b.repository.owner.login,
          avatarUrl: b.repository.owner.avatarUrl || ""
        },
        createdAt: b.updatedAt,
        formattedTime: b.formattedTime,
        body: "",
        bodyHtml: "<p style='color: var(--muted);'>未能通过 API 读取到详细正文，请点击右上角「在网页打开」直达原帖。</p>",
        htmlUrl: b.htmlUrl,
        commentsCount: 0,
        comments: [],
        repositoryFullName: $,
        type: S || "通知"
      };
    } catch (h) {
      console.warn("[GitHubNotificationDetail] 读取异常:", h), D.error = h?.message || "网络请求异常";
    } finally {
      D.loading = !1;
    }
  },
  close() {
    D.isOpen = !1, D.data = null, D.error = "";
  }
}, Xl = { class: "vue-gh-notification-panel-wrapper" }, Ql = { class: "gh-msg-header" }, Jl = { class: "gh-msg-account" }, er = { class: "gh-msg-subtitle" }, tr = {
  class: "gh-msg-tabs",
  role: "tablist"
}, sr = ["onClick"], ar = { class: "gh-msg-list" }, or = {
  key: 0,
  class: "gh-msg-loading"
}, nr = {
  key: 1,
  class: "gh-msg-error"
}, lr = {
  key: 2,
  class: "gh-msg-empty"
}, rr = ["onClick"], ir = { class: "gh-card-indicator-col" }, ur = {
  key: 0,
  class: "gh-unread-dot",
  title: "未读通知"
}, cr = {
  key: 1,
  class: "gh-read-dot-placeholder"
}, dr = { class: "gh-card-type-col" }, pr = ["title"], hr = { class: "gh-card-main-col" }, gr = { class: "gh-card-repo-row" }, mr = ["title"], fr = { class: "gh-card-reason-tag" }, vr = { class: "gh-card-time" }, br = ["title"], yr = { class: "gh-card-footer-row" }, _r = { class: "gh-card-type-label" }, wr = ["onClick"], kr = /* @__PURE__ */ xe({
  __name: "GitHubNotificationPanel",
  setup(b) {
    const r = M(null), l = ie(() => [
      { kind: "all", label: "所有", count: Y.items.length },
      { kind: "unread", label: "未读", count: Y.items.filter((y) => y.unread).length },
      { kind: "mention", label: "提及", count: Y.items.filter((y) => y.reason === "mention").length },
      { kind: "author", label: "作者", count: Y.items.filter((y) => y.reason === "author").length },
      { kind: "ci", label: "CI 活动", count: Y.items.filter((y) => y.reason === "ci_activity" || y.subject.type === "CheckSuite").length }
    ]), u = ie(() => {
      const y = Y.items;
      switch (Y.activeKind) {
        case "unread":
          return y.filter((T) => T.unread);
        case "mention":
          return y.filter((T) => T.reason === "mention");
        case "author":
          return y.filter((T) => T.reason === "author");
        case "ci":
          return y.filter((T) => T.reason === "ci_activity" || T.subject.type === "CheckSuite");
        default:
          return y;
      }
    });
    function p(y, T) {
      if (T === "ci_activity" || y === "CheckSuite")
        return "⚡";
      switch (y) {
        case "Issue":
          return "🟢";
        case "PullRequest":
          return "🔀";
        case "Release":
          return "🏷️";
        case "Discussion":
          return "💡";
        default:
          return "📦";
      }
    }
    function h(y) {
      switch (y) {
        case "mention":
          return "提及";
        case "author":
          return "作者";
        case "ci_activity":
          return "CI 活动";
        case "review_requested":
          return "待我审查";
        case "comment":
          return "新评论";
        case "subscribed":
          return "关注动态";
        case "assign":
          return "指派给我";
        default:
          return y || "通知";
      }
    }
    function S() {
      typeof window < "u" && window.open("https://github.com/notifications", "_blank", "noopener,noreferrer");
    }
    function $() {
      Ke.refresh();
    }
    function G() {
      Ke.close();
    }
    function C(y) {
      Gt.open(y);
    }
    function J(y) {
      Ke.openTarget(y);
    }
    function H(y) {
      if (!Y.isOpen) return;
      const T = y.target;
      !r.value?.contains(T) && !T?.closest("#gh-header-msg-center-btn") && Ke.close();
    }
    function A(y) {
      y.key === "Escape" && Y.isOpen && Ke.close();
    }
    return gt(() => {
      typeof window < "u" && (window.addEventListener("pointerdown", H), window.addEventListener("keydown", A));
    }), yt(() => {
      typeof window < "u" && (window.removeEventListener("pointerdown", H), window.removeEventListener("keydown", A));
    }), (y, T) => (t(), s("div", Xl, [
      o(Y).isOpen ? (t(), s("section", {
        key: 0,
        ref_key: "panelRef",
        ref: r,
        class: "gh-notification-panel",
        role: "dialog",
        "aria-label": "GitHub 消息通知中心",
        onClick: T[0] || (T[0] = ne(() => {
        }, ["stop"]))
      }, [
        e("header", Ql, [
          e("div", Jl, [
            T[2] || (T[2] = e("div", { class: "gh-msg-octo-avatar" }, [
              e("svg", {
                viewBox: "0 0 24 24",
                width: "18",
                height: "18",
                fill: "currentColor"
              }, [
                e("path", { d: "M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" })
              ])
            ], -1)),
            e("div", null, [
              T[1] || (T[1] = e("h2", { class: "gh-msg-title" }, "GitHub 消息通知", -1)),
              e("p", er, " 共 " + a(o(Y).items.length) + " 条通知 · " + a(o(Y).unreadCount) + " 条未读（完整保留不标记） ", 1)
            ])
          ]),
          T[3] || (T[3] = e("span", { class: "grow" }, null, -1)),
          e("button", {
            type: "button",
            class: "gh-panel-btn",
            title: "在 GitHub 网页版查看通知列表",
            onClick: S
          }, " ↗ "),
          e("button", {
            type: "button",
            class: Q(["gh-panel-btn", { "is-spinning": o(Y).loading }]),
            title: "重新拉取最新 GitHub 消息通知",
            onClick: $
          }, " ↻ ", 2),
          e("button", {
            type: "button",
            class: "gh-panel-btn close-btn",
            title: "关闭通知中心",
            onClick: G
          }, " ✕ ")
        ]),
        e("nav", tr, [
          (t(!0), s(q, null, te(l.value, (x) => (t(), s("button", {
            key: x.kind,
            type: "button",
            class: Q(["gh-msg-tab", { active: o(Y).activeKind === x.kind }]),
            onClick: (Z) => o(Y).activeKind = x.kind
          }, [
            ae(a(x.label) + " ", 1),
            x.count > 0 ? (t(), s("span", {
              key: 0,
              class: Q(["gh-tab-pill", { "is-unread-pill": x.kind === "unread" }])
            }, a(x.count), 3)) : w("", !0)
          ], 10, sr))), 128))
        ]),
        e("div", ar, [
          o(Y).loading && !o(Y).items.length ? (t(), s("div", or, [...T[4] || (T[4] = [
            e("div", { class: "gh-msg-spinner" }, null, -1),
            e("span", null, "正在拉取 GitHub 全量消息通知…", -1)
          ])])) : o(Y).error ? (t(), s("div", nr, [
            T[5] || (T[5] = e("span", { class: "error-icon" }, "⚠️", -1)),
            e("p", null, a(o(Y).error), 1),
            e("button", {
              type: "button",
              class: "gh-retry-btn",
              onClick: $
            }, "重试")
          ])) : u.value.length === 0 ? (t(), s("div", lr, [...T[6] || (T[6] = [
            e("span", { class: "empty-emoji" }, "☕", -1),
            e("strong", null, "当前分类下暂无相关通知", -1),
            e("small", null, "你参与或关注的项目在 GitHub 上产生动态时会汇聚在此", -1)
          ])])) : (t(!0), s(q, { key: 3 }, te(u.value, (x) => (t(), s("article", {
            key: x.id,
            class: Q(["gh-notification-card", { "is-unread": x.unread }]),
            title: "点击打开通知详情预览抽屉",
            onClick: (Z) => C(x)
          }, [
            e("div", ir, [
              x.unread ? (t(), s("span", ur)) : (t(), s("span", cr))
            ]),
            e("div", dr, [
              e("span", {
                class: "gh-type-badge",
                title: x.subject.type
              }, a(p(x.subject.type, x.reason)), 9, pr)
            ]),
            e("div", hr, [
              e("div", gr, [
                e("span", {
                  class: "gh-card-repo-name",
                  title: x.repository.fullName
                }, a(x.repository.fullName), 9, mr),
                e("span", fr, a(h(x.reason)), 1),
                e("time", vr, a(x.formattedTime), 1)
              ]),
              e("h4", {
                class: "gh-card-subject-title",
                title: x.subject.title
              }, a(x.subject.title), 9, br),
              e("div", yr, [
                e("span", _r, a(x.subject.type), 1),
                e("span", {
                  class: "gh-card-jump-hint",
                  title: "直接在 GitHub 网页打开",
                  onClick: ne((Z) => J(x), ["stop"])
                }, "在网页打开 ↗", 8, wr)
              ])
            ])
          ], 10, rr))), 128))
        ])
      ], 512)) : w("", !0)
    ]));
  }
}), $r = /* @__PURE__ */ Ee(kr, [["__scopeId", "data-v-4271efab"]]), Cr = {
  key: 0,
  class: "gh-nonmodal-backdrop"
}, Sr = ["aria-label"], Gr = { class: "gh-modal-title-wrap" }, Rr = { class: "gh-modal-octo-icon" }, Mr = ["href"], Ar = { class: "gh-owner" }, Tr = { class: "gh-name" }, Lr = {
  key: 1,
  class: "gh-modal-repo-name"
}, Dr = { class: "gh-name" }, Hr = { class: "gh-modal-actions" }, xr = { class: "gh-modal-content" }, Er = {
  key: 0,
  class: "gh-content-loading"
}, Ir = {
  key: 1,
  class: "gh-content-error"
}, Ur = { class: "gh-discussion-title-header" }, Nr = { class: "gh-discussion-h1" }, Pr = {
  key: 0,
  class: "gh-discussion-num"
}, Or = { class: "gh-discussion-sub-meta" }, Fr = {
  key: 0,
  class: "gh-category-pill"
}, jr = {
  key: 0,
  class: "cat-emoji"
}, Br = {
  key: 1,
  class: "gh-category-pill"
}, qr = { class: "gh-sub-author" }, zr = { class: "gh-sub-verb" }, Wr = {
  key: 2,
  class: "gh-sub-comments-count"
}, Vr = { class: "gh-op-post-card" }, Yr = { class: "gh-op-post-head" }, Kr = { class: "gh-op-author-left" }, Zr = ["src"], Xr = { class: "gh-op-meta" }, Qr = { class: "gh-op-name-row" }, Jr = { class: "gh-op-name" }, ei = {
  key: 0,
  class: "gh-role-pill"
}, ti = { class: "gh-op-time" }, si = ["innerHTML"], ai = {
  key: 0,
  class: "gh-reactions-bar"
}, oi = { class: "rx-emoji" }, ni = { class: "rx-count" }, li = {
  key: 0,
  class: "gh-comments-block"
}, ri = { class: "gh-comments-header" }, ii = { class: "gh-comments-count-pill" }, ui = { class: "gh-comments-feed" }, ci = { class: "gh-comment-head" }, di = ["src"], pi = { class: "gh-comment-meta" }, hi = { class: "gh-comment-author" }, gi = {
  key: 0,
  class: "gh-role-pill small"
}, mi = { class: "gh-comment-time" }, fi = ["innerHTML"], vi = {
  key: 0,
  class: "gh-reactions-bar comment-rx"
}, bi = { class: "rx-emoji" }, yi = { class: "rx-count" }, _i = {
  key: 1,
  class: "gh-comment-replies-thread"
}, wi = { class: "gh-replies-thread-title" }, ki = { class: "gh-reply-head" }, $i = ["src"], Ci = { class: "gh-reply-meta" }, Si = { class: "gh-reply-author" }, Gi = {
  key: 0,
  class: "gh-role-pill tiny"
}, Ri = { class: "gh-reply-time" }, Mi = ["innerHTML"], Ai = {
  key: 0,
  class: "gh-reactions-bar reply-rx"
}, Ti = { class: "rx-emoji" }, Li = { class: "rx-count" }, Di = {
  key: 1,
  class: "gh-no-comments"
}, Hi = /* @__PURE__ */ xe({
  __name: "GitHubNotificationDetailDrawer",
  setup(b) {
    const r = M(null), l = M(null), u = M(null);
    let p = !1, h = 0, S = 0, $ = 0, G = 0, C = () => {
    };
    const J = ie(() => (D.data?.repositoryFullName || D.notificationItem?.repository.fullName || "").split("/")[0] || ""), H = ie(() => {
      const P = D.data?.repositoryFullName || D.notificationItem?.repository.fullName || "";
      return P.split("/")[1] || P;
    }), A = ie(() => {
      if (!D.data) return "";
      const P = D.data.bodyHtml?.trim() || "";
      if (P.length > 20) return P;
      const z = D.data.body?.trim() || "";
      return z.length > 0 ? qe.renderMarkdown(z) : "<p style='color: var(--muted);'>（主贴正文内容为空）</p>";
    }), y = ie(() => u.value ? {
      position: "fixed",
      left: `${u.value.x}px`,
      top: `${u.value.y}px`,
      transform: "none"
    } : {});
    be(
      () => D.isOpen,
      (P) => {
        P && (u.value = null, Dt(() => {
          l.value && (l.value.scrollTop = 0);
        }));
      }
    ), be(
      () => D.data,
      (P) => {
        P && Dt(() => {
          l.value && (l.value.scrollTop = 0);
        });
      }
    );
    function T(P) {
      if (P.target.closest("button, a, input")) return;
      C();
      const z = r.value;
      if (!z || !D.isOpen) return;
      p = !0;
      const X = z.getBoundingClientRect();
      $ = X.left, G = X.top, h = P.clientX, S = P.clientY, u.value = { x: $, y: G };
      const F = (ue) => {
        if (!p) return;
        const me = ue.clientX - h, ce = ue.clientY - S;
        u.value = {
          x: Math.max(10, Math.min(window.innerWidth - 100, $ + me)),
          y: Math.max(10, Math.min(window.innerHeight - 80, G + ce))
        };
      }, B = () => {
        p = !1, window.removeEventListener("mousemove", F), window.removeEventListener("mouseup", B);
      };
      C = B, window.addEventListener("mousemove", F), window.addEventListener("mouseup", B);
    }
    function x() {
      Gt.close();
    }
    function Z(P) {
      try {
        const z = new URL(P);
        return z.protocol === "https:" || z.protocol === "http:";
      } catch {
        return !1;
      }
    }
    function I() {
      const P = D.data?.htmlUrl || D.notificationItem?.htmlUrl;
      P && Z(P) && typeof window < "u" && window.open(P, "_blank", "noopener,noreferrer");
    }
    function N(P) {
      const X = P.target?.closest("a");
      X && X.href && Z(X.href) && (P.preventDefault(), P.stopPropagation(), window.open(X.href, "_blank", "noopener,noreferrer"));
    }
    function E() {
      D.notificationItem && Gt.open(D.notificationItem);
    }
    function W(P) {
      switch (P) {
        case "Discussion":
          return "💡";
        case "Issue":
          return "🟢";
        case "PullRequest":
          return "🔀";
        case "Release":
          return "🏷️";
        case "CheckSuite":
          return "⚡";
        default:
          return "🐙";
      }
    }
    function pe(P) {
      switch (P) {
        case "Discussion":
          return "Discussion 讨论";
        case "Issue":
          return "Issue 议题";
        case "PullRequest":
          return "Pull Request 合并请求";
        case "Release":
          return "Release 发行版";
        case "CheckSuite":
          return "CI 流水线";
        default:
          return P || "通知详情";
      }
    }
    function de(P) {
      switch (P) {
        case "open":
          return "Open 开启";
        case "closed":
          return "Closed 已关闭";
        case "merged":
          return "Merged 已合并";
        case "discussion":
          return "活跃中";
        case "success":
          return "构建成功";
        case "failure":
          return "构建失败";
        default:
          return P || "";
      }
    }
    function le(P) {
      P.key === "Escape" && D.isOpen && x();
    }
    return gt(() => {
      Zt(), window.addEventListener("keydown", le);
    }), yt(() => {
      window.removeEventListener("keydown", le), C();
    }), (P, z) => (t(), Se(Rt, { to: "body" }, [
      o(D).isOpen ? (t(), s("div", Cr, [
        e("div", {
          ref_key: "windowRef",
          ref: r,
          class: "gh-nonmodal-window",
          style: lt(y.value),
          role: "dialog",
          "aria-modal": "false",
          "aria-label": o(D).data?.title || "GitHub 详情"
        }, [
          e("header", {
            class: "gh-modal-header",
            onMousedown: T
          }, [
            e("div", Gr, [
              e("span", Rr, a(W(o(D).data?.type || o(D).notificationItem?.subject.type)), 1),
              o(D).data?.htmlUrl || o(D).notificationItem?.htmlUrl ? (t(), s("a", {
                key: 0,
                href: o(D).data?.htmlUrl || o(D).notificationItem?.htmlUrl,
                target: "_blank",
                rel: "noreferrer",
                class: "gh-modal-repo-name",
                title: "在 GitHub 新标签页打开原帖"
              }, [
                e("span", Ar, a(J.value), 1),
                z[0] || (z[0] = e("span", { class: "gh-sep" }, "/", -1)),
                e("strong", Tr, a(H.value), 1),
                z[1] || (z[1] = e("span", { class: "gh-external-arrow" }, "↗", -1))
              ], 8, Mr)) : (t(), s("span", Lr, [
                e("strong", Dr, a(o(D).data?.repositoryFullName || "GitHub 详情"), 1)
              ]))
            ]),
            e("div", Hr, [
              o(D).data?.state ? (t(), s("span", {
                key: 0,
                class: Q(["gh-detail-state-pill", o(D).data.state])
              }, a(de(o(D).data.state)), 3)) : w("", !0),
              o(D).data?.htmlUrl || o(D).notificationItem?.htmlUrl ? (t(), s("button", {
                key: 1,
                type: "button",
                class: "gh-btn gh-btn-action",
                title: "在 GitHub 网页中打开原帖",
                onClick: I
              }, " 在网页打开 ↗ ")) : w("", !0),
              e("button", {
                type: "button",
                class: "gh-btn gh-btn-close",
                title: "关闭视窗 (Esc)",
                "aria-label": "关闭视窗",
                onClick: x
              }, " ✕ ")
            ])
          ], 32),
          e("div", xr, [
            o(D).loading ? (t(), s("div", Er, [
              z[2] || (z[2] = e("div", { class: "gh-loading-spinner" }, null, -1)),
              e("span", null, "正在获取并排版 " + a(o(D).notificationItem?.repository.fullName) + " 的贴子详情与对话流 …", 1)
            ])) : o(D).error ? (t(), s("div", Ir, [
              z[3] || (z[3] = e("span", { class: "error-icon" }, "⚠️", -1)),
              e("p", null, a(o(D).error), 1),
              e("div", { class: "error-actions" }, [
                e("button", {
                  type: "button",
                  class: "gh-btn",
                  onClick: E
                }, "重试"),
                e("button", {
                  type: "button",
                  class: "gh-btn gh-btn-action",
                  onClick: I
                }, "在 GitHub 打开 ↗")
              ])
            ])) : o(D).data ? (t(), s("div", {
              key: 2,
              ref_key: "scrollContainerRef",
              ref: l,
              class: "gh-detail-scrollable",
              onClick: N
            }, [
              e("div", Ur, [
                e("h1", Nr, [
                  ae(a(o(D).data.title) + " ", 1),
                  o(D).data.number ? (t(), s("span", Pr, "#" + a(o(D).data.number), 1)) : w("", !0)
                ]),
                e("div", Or, [
                  o(D).data.category ? (t(), s("span", Fr, [
                    o(D).data.category.emoji ? (t(), s("span", jr, a(o(D).data.category.emoji), 1)) : w("", !0),
                    e("span", null, a(o(D).data.category.name), 1)
                  ])) : (t(), s("span", Br, a(pe(o(D).data.type)), 1)),
                  e("span", qr, a(o(D).data.author.login), 1),
                  e("span", zr, "发布于 " + a(o(D).data.formattedTime), 1),
                  o(D).data.commentsCount ? (t(), s("span", Wr, [
                    ae(" · " + a(o(D).data.commentsCount) + " 条讨论主题 ", 1),
                    o(D).data.totalRepliesCount ? (t(), s(q, { key: 0 }, [
                      ae(" （含 " + a(o(D).data.totalRepliesCount) + " 条互动对话） ", 1)
                    ], 64)) : w("", !0)
                  ])) : w("", !0)
                ])
              ]),
              e("article", Vr, [
                e("div", Yr, [
                  e("div", Kr, [
                    e("img", {
                      class: "gh-op-avatar",
                      src: o(D).data.author.avatarUrl || "assets/icon-48.png",
                      alt: "",
                      loading: "lazy"
                    }, null, 8, Zr),
                    e("div", Xr, [
                      e("div", Qr, [
                        e("strong", Jr, a(o(D).data.author.login), 1),
                        o(D).data.author.association ? (t(), s("span", ei, a(o(D).data.author.association), 1)) : w("", !0)
                      ]),
                      e("time", ti, a(o(D).data.formattedTime), 1)
                    ])
                  ]),
                  z[4] || (z[4] = e("span", { class: "gh-op-badge" }, "楼主", -1))
                ]),
                z[5] || (z[5] = e("div", { class: "gh-op-divider" }, null, -1)),
                e("div", {
                  class: "gh-post-markdown markdown-rendered",
                  innerHTML: A.value
                }, null, 8, si),
                o(D).data.reactions?.length ? (t(), s("div", ai, [
                  (t(!0), s(q, null, te(o(D).data.reactions, (X) => (t(), s("span", {
                    key: X.emoji,
                    class: "gh-reaction-pill"
                  }, [
                    e("span", oi, a(X.emoji), 1),
                    e("span", ni, a(X.count), 1)
                  ]))), 128))
                ])) : w("", !0)
              ]),
              o(D).data.comments.length ? (t(), s("div", li, [
                e("div", ri, [
                  z[6] || (z[6] = e("strong", null, "💬 讨论回复与对话流", -1)),
                  e("span", ii, [
                    ae(a(o(D).data.commentsCount) + " 条主题 ", 1),
                    o(D).data.totalRepliesCount ? (t(), s(q, { key: 0 }, [
                      ae(" · " + a(o(D).data.totalRepliesCount) + " 条楼内对话 ", 1)
                    ], 64)) : w("", !0)
                  ])
                ]),
                e("div", ui, [
                  (t(!0), s(q, null, te(o(D).data.comments, (X) => (t(), s("div", {
                    key: X.id,
                    class: "gh-comment-item-card"
                  }, [
                    e("div", ci, [
                      e("img", {
                        class: "gh-comment-avatar",
                        src: X.author.avatarUrl || "assets/icon-48.png",
                        alt: "",
                        loading: "lazy"
                      }, null, 8, di),
                      e("div", pi, [
                        e("span", hi, a(X.author.login), 1),
                        X.author.association ? (t(), s("span", gi, a(X.author.association), 1)) : w("", !0),
                        e("time", mi, a(X.formattedTime), 1)
                      ])
                    ]),
                    z[7] || (z[7] = e("div", { class: "gh-op-divider" }, null, -1)),
                    e("div", {
                      class: "gh-post-markdown markdown-rendered",
                      innerHTML: X.bodyHtml
                    }, null, 8, fi),
                    X.reactions?.length ? (t(), s("div", vi, [
                      (t(!0), s(q, null, te(X.reactions, (F) => (t(), s("span", {
                        key: F.emoji,
                        class: "gh-reaction-pill"
                      }, [
                        e("span", bi, a(F.emoji), 1),
                        e("span", yi, a(F.count), 1)
                      ]))), 128))
                    ])) : w("", !0),
                    X.replies?.length ? (t(), s("div", _i, [
                      e("div", wi, [
                        e("span", null, "💬 " + a(X.replies.length) + " 条回复对话", 1)
                      ]),
                      (t(!0), s(q, null, te(X.replies, (F) => (t(), s("div", {
                        key: F.id,
                        class: "gh-reply-item-card"
                      }, [
                        e("div", ki, [
                          e("img", {
                            class: "gh-reply-avatar",
                            src: F.author.avatarUrl || "assets/icon-48.png",
                            alt: "",
                            loading: "lazy"
                          }, null, 8, $i),
                          e("div", Ci, [
                            e("strong", Si, a(F.author.login), 1),
                            F.author.association ? (t(), s("span", Gi, a(F.author.association), 1)) : w("", !0),
                            e("time", Ri, a(F.formattedTime), 1)
                          ])
                        ]),
                        e("div", {
                          class: "gh-post-markdown gh-reply-markdown markdown-rendered",
                          innerHTML: F.bodyHtml
                        }, null, 8, Mi),
                        F.reactions?.length ? (t(), s("div", Ai, [
                          (t(!0), s(q, null, te(F.reactions, (B) => (t(), s("span", {
                            key: B.emoji,
                            class: "gh-reaction-pill"
                          }, [
                            e("span", Ti, a(B.emoji), 1),
                            e("span", Li, a(B.count), 1)
                          ]))), 128))
                        ])) : w("", !0)
                      ]))), 128))
                    ])) : w("", !0)
                  ]))), 128))
                ])
              ])) : (t(), s("div", Di, [...z[8] || (z[8] = [
                e("span", null, "暂无后续讨论回复 · 可点击右上角直达 GitHub 原帖留言", -1)
              ])]))
            ], 512)) : w("", !0)
          ])
        ], 12, Sr)
      ])) : w("", !0)
    ]));
  }
}), xi = /* @__PURE__ */ Ee(Hi, [["__scopeId", "data-v-e9592672"]]), Ei = [
  {
    chapterTitle: "基础篇 · 收藏与本地分类",
    left: { tag: "第 1 篇 · 数据边界", title: "⭐ 收藏从哪里来？", badge: "先看这里", steps: [
      { icon: "🔗", title: "连接 GitHub 账号", desc: "在右上角设置填写 GitHub 用户名。Token 可选，用于读取账号收藏、提高请求额度；本地分类不需要 GitHub Lists 写权限。" },
      { icon: "📥", title: "只把收藏读取到工作台", desc: "刷新会读取 GitHub 的 Star 收藏。同账号刷新保留已有卡片，完整读取成功后再替换；网络失败时保留上次内容并提示。" },
      { icon: "💾", title: "分类只存在本机", desc: "分组、仓库归属和左栏排序保存在当前浏览器的扩展数据中，不会同步修改 GitHub 官方 Lists。", tip: "首次切换会保留本机已有列表缓存作为分组初始数据；官网原有 Lists 不会被删除或改写。" }
    ] },
    right: { tag: "第 2 篇 · 整理收藏", title: "📁 像常用网站一样整理", badge: "本地分组", steps: [
      { icon: "➕", title: "创建与打开文件夹", desc: "点击左侧分组标题右边的 +，输入名称创建本地分组。左栏每行两个图标：文件夹代表分组，独立图标代表未分组仓库。" },
      { icon: "🖱️", title: "拖动归类，边缘排序", desc: "把仓库拖到文件夹中心可加入分组，保留其他分组归属；拖到图标边缘可以调整左栏顺序。点击文件夹会打开独立、实心的无模态窗口。", tip: "分组不支持嵌套；把两个仓库图标叠放只调整顺序，不会偷偷创建分组。" },
      { icon: "↩️", title: "右键移到未分组", desc: "右键仓库图标，选择“移到未分组”，即可移除它的所有本地分组归属。删除分组只影响本地整理，不会取消 GitHub Star。" }
    ] }
  },
  {
    chapterTitle: "进阶篇 · 检索、阅读与安全边界",
    left: { tag: "第 3 篇 · 查找与阅读", title: "🔎 快速找到有用的仓库", badge: "效率技巧", steps: [
      { icon: "⌨️", title: "统一使用顶部搜索", desc: "顶部选择本地搜索后，可按仓库名称、简介、语言或主题标签筛选已读取的收藏。未分组托盘和分组看板共用这一个搜索词。" },
      { icon: "📑", title: "托盘翻页与横向看板", desc: "顶部未分组收藏保持单排，每页 10 个；使用翻页按钮浏览。下方是本地分组的多列看板，支持横向滚动及拖拽归类。" },
      { icon: "📖", title: "打开 README 详情", desc: "点击仓库图标或卡片打开详情，查看说明文档与标题目录；可读取仓库提供的中文版本。近期读过的详情有短时内存缓存。", tip: "图片由原站提供；私有、已删除或网络不可达的资源仍可能加载失败。" }
    ] },
    right: { tag: "第 4 篇 · 使用须知", title: "🛡️ 哪些操作会改变什么？", badge: "真实边界", steps: [
      { icon: "🏠", title: "本地分组不跨设备同步", desc: "不同账号分开保存；首次导入后，刷新收藏不会用官网 Lists 覆盖本地分类。清理扩展数据、卸载扩展或更换扩展 ID 可能丢失本地分组，请谨慎操作。" },
      { icon: "⚠️", title: "Star 操作与分类不同", desc: "分类不修改云端；如果你主动使用已有的 Star / 取消 Star 功能，则仍会真实修改 GitHub 收藏。创建关联任务也会通过对应任务服务执行。" },
      { icon: "❔", title: "遇到加载或拖动问题", desc: "读取失败先检查网络、Token 或请求额度，不要连续重复刷新。Esc 可取消图标拖动、收起菜单或关闭当前说明书；点击窗口外也能收起说明书。", tip: "说明书底部可切换章节，键盘左右方向键也能翻页。" }
    ] }
  }
], Ii = ["inert"], Ui = {
  key: 0,
  class: "muted small",
  role: "status"
}, Ni = {
  class: "gh-main-pane",
  id: "gh-pane-main"
}, Pi = {
  class: "gh-bili-sidebar fo-bili-sidebar",
  id: "gh-bili-sidebar"
}, Oi = ["title"], Fi = { class: "fo-sidebar-toggle-title" }, ji = {
  key: 0,
  class: "fo-sidebar-toggle-pill"
}, Bi = ["aria-expanded", "title"], qi = { class: "fo-sidebar-toggle-chevron" }, zi = {
  key: 0,
  class: "fo-sidebar-features-wrap"
}, Wi = { class: "fo-sidebar-sub-wrap" }, Vi = { class: "fo-sidebar-sub-wrap" }, Yi = ["title"], Ki = { class: "fo-sidebar-sub-main" }, Zi = { class: "fo-sidebar-sub-text" }, Xi = { class: "fo-sidebar-sub-wrap fo-sidebar-following-wrap" }, Qi = ["title"], Ji = { class: "fo-sidebar-sub-main" }, eu = { class: "fo-sidebar-sub-text" }, tu = { class: "fo-sidebar-sub-wrap fo-sidebar-cache-wrap" }, su = ["title"], au = { class: "fo-sidebar-sub-main" }, ou = { class: "fo-sidebar-sub-text" }, nu = { class: "fo-sidebar-sub-wrap fo-sidebar-repos-wrap" }, lu = ["title"], ru = { class: "fo-sidebar-sub-main" }, iu = { class: "fo-sidebar-sub-text" }, uu = { class: "gh-bili-sidebar-head" }, cu = { style: { "font-size": "13px", display: "flex", "align-items": "center", gap: "6px" } }, du = { style: { color: "var(--dim)", "font-size": "9.5px" } }, pu = ["title", "aria-label"], hu = {
  class: "gh-bili-folder-list",
  id: "gh-folder-list"
}, gu = {
  class: "gh-bili-main",
  id: "gh-bili-main"
}, mu = { class: "card-fullscreen-gh-search" }, fu = ["title"], vu = { class: "gh-mode-icon" }, bu = { class: "gh-mode-text" }, yu = ["placeholder"], _u = ["title"], wu = { class: "gh-search-rule-icon" }, ku = { class: "gh-search-rule-text" }, $u = ["title"], Cu = {
  class: "gh-bili-hero",
  id: "gh-hero"
}, Su = {
  class: "card-fullscreen-gh-search gh-hero-search-box-wrap",
  id: "gh-head-search-wrap"
}, Gu = ["title"], Ru = {
  id: "gh-mode-icon",
  class: "gh-mode-icon"
}, Mu = {
  id: "gh-mode-text",
  class: "gh-mode-text"
}, Au = ["placeholder"], Tu = ["title"], Lu = { class: "gh-search-rule-icon" }, Du = { class: "gh-search-rule-text" }, Hu = ["title"], xu = ["title"], Eu = { class: "gh-header-msg-label" }, Iu = {
  key: 0,
  class: "gh-header-msg-badge"
}, Uu = { class: "gh-settings-anchor" }, Nu = ["aria-expanded", "aria-label", "title"], Pu = {
  id: "vue-github-repositories-root",
  style: { flex: "1", "min-height": "0", display: "flex", "flex-direction": "column" }
}, St = "lw-github-active-channel", Ou = /* @__PURE__ */ xe({
  __name: "GitHubWorkspaceCard",
  setup(b) {
    const r = Ht(() => import("./GitHubSettingsModal-Clrcf-1j.js")), l = Ht(() => import("./LauncherBookGuideDialog-BscOFNqo.js")), { style: u, media: p } = ds("github"), { active: h } = zt("card-github", "/github.html");
    let S = 0, $ = !1, G;
    const C = M("");
    function J() {
      try {
        const j = sessionStorage.getItem(St);
        if (j === "dashboard" || j === "stars" || j === "trending" || j === "awesome" || j === "repos")
          return j;
      } catch {
      }
      return "dashboard";
    }
    const H = M(J());
    H.value === "trending" && wt.switchTab("trending"), be(() => h.value && H.value === "stars", (j) => K.setAiViewActive(j), { immediate: !0, flush: "sync" });
    const A = M(!1), y = M("local"), T = M(""), x = M(""), Z = M(0), I = M("fuzzy"), N = M(null), E = M(!1), W = M(!1);
    be(h, (j) => {
      j || (W.value = !1);
    });
    const pe = M(0);
    function de() {
      h.value && (E.value = !0, ++pe.value);
    }
    const le = M(!1);
    be(E, (j) => {
      j && (le.value = !0);
    });
    const P = M(null), z = M(0);
    function X(j) {
      P.value = j || document.getElementById("gh-sidebar-stars-btn"), E.value = !0;
    }
    let F = 0;
    function B(j) {
      if (j === "dashboard" && (N.value = null), H.value = j, j !== "search")
        try {
          sessionStorage.setItem(St, j);
        } catch {
        }
      j === "trending" ? wt.switchTab("trending") : wt.switchTab("stars");
    }
    function ue() {
      H.value = "stars";
      try {
        sessionStorage.setItem(St, "stars");
      } catch {
      }
    }
    const me = ie(() => [
      { id: "exact", icon: "🎯", name: U("search.rule.exact"), desc: U("search.rule.exactDesc") },
      { id: "fuzzy", icon: "🔍", name: U("search.rule.fuzzy"), desc: U("search.rule.fuzzyDesc") },
      { id: "topic", icon: "🏷️", name: U("search.rule.topic"), desc: U("search.rule.topicDesc") },
      { id: "smart", icon: "✨", name: U("search.rule.smart"), desc: U("search.rule.smartDesc") }
    ]), ce = M(K.searchRule || "exact"), re = ie(() => me.value.find((j) => j.id === ce.value) || me.value[0]);
    function ke() {
      const j = K.cycleSearchRule();
      ce.value = j;
    }
    const ye = ie(() => y.value === "global" ? U("github.searchGlobalPlaceholder") : U("github.searchLocalPlaceholder", { rule: re.value.name }));
    function Ae() {
      clearTimeout(F), !(!h.value || y.value !== "local") && (F = window.setTimeout(() => K.setSearchQuery(T.value.trim().toLowerCase()), 180));
    }
    function Ie() {
      y.value = y.value === "local" ? "global" : "local", y.value === "local" && Ae();
    }
    function De() {
      N.value = null, T.value = "", clearTimeout(F), K.resetLocalSearch();
    }
    function Ue(j, k) {
      const V = j.trim();
      V && (clearTimeout(F), x.value = V, I.value = k, Z.value++, y.value = "global", T.value = V, B("dashboard"), N.value = "global");
    }
    function Oe() {
      const j = T.value.trim();
      y.value === "local" ? (clearTimeout(F), K.setSearchQuery(j.toLowerCase())) : j && Ue(j, "fuzzy");
    }
    be(() => [h.value, us.github?.id], ([j, k]) => {
      if (!j || !k) return;
      const V = is("github");
      V && Ue(V.keyword, K.searchRule || "exact");
    }, { immediate: !0 });
    function Te() {
      T.value.trim() && (y.value === "local" ? (clearTimeout(F), K.setSearchQuery(T.value.trim().toLowerCase()), N.value = "local") : Oe());
    }
    function Le() {
      ++z.value, ++S, $ = !0, C.value = "";
    }
    be(h, async (j) => {
      if (clearTimeout(F), !j) return;
      const k = ++S;
      if ((!G || G.signal.aborted) && (G = new AbortController(), K.setRepositoryViewSignal(G.signal)), $) {
        await K.resumeRepositoryReads();
        return;
      }
      if (K.repos.length || K.loadingAllStars || K.loadingPage) {
        $ = !0;
        return;
      }
      try {
        const V = await At();
        if (k !== S || G.signal.aborted) return;
        $ = !0, await K.loadGitHub(V.ghUser, V.ghToken);
      } catch {
        if (k !== S || G?.signal.aborted) return;
        $ = !1, C.value = U("github.initError");
      }
    }, { immediate: !0, flush: "sync" });
    let Re = "";
    return be(
      () => [h.value, H.value, oe.loading, oe.ownerKey, z.value],
      ([j, k, V, we, Fe]) => {
        if (!j || k !== "stars" || V || !we || K.allStarsLoaded || K.loadingAllStars || !K.baseUrl || !K.total) return;
        const Ne = `${we}:${Fe}`;
        Re !== Ne && (Re = Ne, K.ensureAllStarsLoaded());
      },
      { immediate: !0 }
    ), Mt(() => {
      K.setAiViewActive(!1), ++S, G?.abort(), clearTimeout(F);
    }), (j, k) => (t(), s("section", {
      class: Q(["card wide", { "card-fullscreen": o(cs).activeId === "card-github" }]),
      id: "card-github",
      inert: !o(h)
    }, [
      k[35] || (k[35] = e("header", { class: "card-head" }, [
        e("span", {
          class: "bar",
          style: { background: "linear-gradient(180deg,#22c55e,#06b6d4)" }
        }),
        e("h2", null, "GitHub"),
        e("span", {
          id: "gh-user",
          class: "muted small",
          style: { "margin-left": "8px" }
        })
      ], -1)),
      C.value ? (t(), s("p", Ui, a(C.value), 1)) : w("", !0),
      e("div", Ni, [
        e("div", {
          class: Q(["gh-bili-layout", { "has-workspace-wallpaper": !!o(u) }]),
          style: lt(o(u))
        }, [
          Be(ps, { media: o(p) }, null, 8, ["media"]),
          e("aside", Pi, [
            e("div", {
              class: Q(["fo-sidebar-toggle-bar", { "is-collapsed": A.value }]),
              title: A.value ? o(U)("github.channel.toggleExpand") : o(U)("github.channel.toggleCollapse"),
              onClick: k[0] || (k[0] = (V) => A.value = !A.value)
            }, [
              e("div", Fi, [
                k[17] || (k[17] = e("span", { class: "fo-sidebar-toggle-icon" }, "⚡", -1)),
                e("span", null, a(o(U)("github.channel.channels")), 1),
                A.value ? (t(), s("span", ji, "5")) : w("", !0)
              ]),
              e("button", {
                type: "button",
                class: "fo-sidebar-toggle-action",
                "aria-expanded": !A.value,
                title: A.value ? o(U)("github.expand") : o(U)("github.collapse")
              }, [
                e("span", null, a(A.value ? o(U)("github.expand") : o(U)("github.collapse")), 1),
                e("span", qi, a(A.value ? "▾" : "▴"), 1)
              ], 8, Bi)
            ], 10, Oi),
            A.value ? w("", !0) : (t(), s("div", zi, [
              e("div", Wi, [
                e("button", {
                  id: "gh-sidebar-dashboard-btn",
                  type: "button",
                  class: Q(["fo-sidebar-sub-btn", { on: H.value === "dashboard" }]),
                  title: "GitHub 首页",
                  onClick: k[1] || (k[1] = (V) => B("dashboard"))
                }, [...k[18] || (k[18] = [
                  e("div", { class: "fo-sidebar-sub-main" }, [
                    e("span", { class: "fo-sidebar-sub-icon" }, "⌂"),
                    e("div", { class: "fo-sidebar-sub-text" }, [
                      e("strong", null, "首页"),
                      e("small", null, "工作区概览")
                    ])
                  ], -1),
                  e("span", {
                    class: "fo-sidebar-sub-badge",
                    style: { background: "var(--surface-hover)", color: "var(--muted)" }
                  }, "HOME", -1)
                ])], 2)
              ]),
              e("div", Vi, [
                e("button", {
                  id: "gh-sidebar-stars-btn",
                  type: "button",
                  class: Q(["fo-sidebar-sub-btn", { on: H.value === "stars" }]),
                  title: o(U)("github.channel.starsTitle"),
                  onClick: k[2] || (k[2] = (V) => B("stars"))
                }, [
                  e("div", Ki, [
                    k[19] || (k[19] = e("span", { class: "fo-sidebar-sub-icon" }, "⭐", -1)),
                    e("div", Zi, [
                      e("strong", null, a(o(U)("github.channel.stars")), 1),
                      e("small", null, a(o(U)("github.channel.starsSub")), 1)
                    ])
                  ]),
                  k[20] || (k[20] = e("span", {
                    class: "fo-sidebar-sub-badge",
                    style: { background: "linear-gradient(135deg, #f59e0b, #d97706)" }
                  }, "STAR", -1))
                ], 10, Yi)
              ]),
              e("div", Xi, [
                e("button", {
                  id: "gh-sidebar-trending-btn",
                  type: "button",
                  class: Q(["fo-sidebar-sub-btn", { on: H.value === "trending" }]),
                  title: o(U)("github.channel.trendingTitle"),
                  onClick: k[3] || (k[3] = (V) => B("trending"))
                }, [
                  e("div", Ji, [
                    k[21] || (k[21] = e("span", { class: "fo-sidebar-sub-icon" }, "🔥", -1)),
                    e("div", eu, [
                      e("strong", null, a(o(U)("github.channel.trending")), 1),
                      e("small", null, a(o(U)("github.channel.trendingSub")), 1)
                    ])
                  ]),
                  k[22] || (k[22] = e("span", {
                    class: "fo-sidebar-sub-badge",
                    style: { background: "linear-gradient(135deg, #ef4444, #f97316)" }
                  }, "HOT", -1))
                ], 10, Qi)
              ]),
              e("div", tu, [
                e("button", {
                  id: "gh-sidebar-awesome-btn",
                  type: "button",
                  class: Q(["fo-sidebar-sub-btn", { on: H.value === "awesome" }]),
                  title: o(U)("github.channel.awesomeTitle"),
                  onClick: k[4] || (k[4] = (V) => B("awesome"))
                }, [
                  e("div", au, [
                    k[23] || (k[23] = e("span", { class: "fo-sidebar-sub-icon" }, "🌟", -1)),
                    e("div", ou, [
                      e("strong", null, a(o(U)("github.channel.awesome")), 1),
                      e("small", null, a(o(U)("github.channel.awesomeSub")), 1)
                    ])
                  ]),
                  k[24] || (k[24] = e("span", {
                    class: "fo-sidebar-sub-badge",
                    style: { background: "linear-gradient(135deg, #6366f1, #a855f7)" }
                  }, "AWESOME", -1))
                ], 10, su)
              ]),
              e("div", nu, [
                e("button", {
                  id: "gh-sidebar-repos-btn",
                  type: "button",
                  class: Q(["fo-sidebar-sub-btn", { on: H.value === "repos" }]),
                  title: o(U)("github.channel.reposTitle"),
                  onClick: k[5] || (k[5] = (V) => B("repos"))
                }, [
                  e("div", ru, [
                    k[25] || (k[25] = e("span", { class: "fo-sidebar-sub-icon" }, "📦", -1)),
                    e("div", iu, [
                      e("strong", null, a(o(U)("github.channel.repos")), 1),
                      e("small", null, a(o(U)("github.channel.reposSub")), 1)
                    ])
                  ]),
                  k[26] || (k[26] = e("span", {
                    class: "fo-sidebar-sub-badge",
                    style: { background: "linear-gradient(135deg, #0284c7, #0ea5e9)" }
                  }, "REPOS", -1))
                ], 10, lu)
              ])
            ])),
            e("header", uu, [
              e("div", null, [
                e("b", cu, [
                  k[27] || (k[27] = e("i", { class: "fo-folder-icon" }, null, -1)),
                  ae(" " + a(o(U)("github.lists.title")), 1)
                ]),
                e("small", du, a(o(U)("github.lists.sub")), 1)
              ]),
              e("button", {
                class: "fo-sidebar-add",
                id: "gh-folder-add-btn",
                type: "button",
                title: o(U)("github.lists.new"),
                "aria-label": o(U)("github.lists.new"),
                onClick: k[6] || (k[6] = (V) => o(K).promptCreateFolder())
              }, "＋", 8, pu)
            ]),
            e("nav", hu, [
              Be(Qt, {
                active: o(h),
                onSelect: ue
              }, null, 8, ["active"])
            ])
          ]),
          e("section", gu, [
            H.value === "dashboard" ? (t(), Se(zl, {
              key: 0,
              active: o(h),
              "account-revision": z.value,
              "show-results": !!N.value,
              onChannel: B,
              onSettings: X,
              onNotifications: k[8] || (k[8] = (V) => o(Ke).open())
            }, {
              search: mt(() => [
                e("div", mu, [
                  e("form", {
                    class: "gh-search-box",
                    role: "search",
                    onSubmit: ne(Te, ["prevent"])
                  }, [
                    e("button", {
                      type: "button",
                      class: "gh-search-mode-toggle",
                      title: y.value === "local" ? o(U)("github.searchScope.toGlobal") : o(U)("github.searchScope.toLocal"),
                      onClick: Ie
                    }, [
                      e("span", vu, a(y.value === "local" ? "⭐" : "🌐"), 1),
                      e("span", bu, a(y.value === "local" ? o(U)("github.searchScope.local") : o(U)("github.searchScope.global")), 1),
                      k[28] || (k[28] = e("span", { class: "gh-mode-arrow" }, "▾", -1))
                    ], 8, fu),
                    Ge(e("input", {
                      "onUpdate:modelValue": k[7] || (k[7] = (V) => T.value = V),
                      placeholder: ye.value,
                      "aria-label": "搜索 GitHub 仓库",
                      autocomplete: "off"
                    }, null, 8, yu), [
                      [Xe, T.value]
                    ]),
                    y.value === "local" ? (t(), s("button", {
                      key: 0,
                      type: "button",
                      class: Q(["gh-search-rule-btn", `rule-${re.value.id}`]),
                      title: o(U)("github.ruleHint", { rule: re.value.name, desc: re.value.desc }),
                      onClick: ne(ke, ["stop"])
                    }, [
                      e("span", wu, a(re.value.icon), 1),
                      e("span", ku, a(re.value.name), 1)
                    ], 10, _u)) : w("", !0),
                    Ge(e("button", {
                      type: "button",
                      class: "gh-search-clear-btn",
                      title: o(U)("github.clearSearch"),
                      onClick: De
                    }, "✕", 8, $u), [
                      [nt, T.value]
                    ]),
                    k[29] || (k[29] = e("button", {
                      type: "submit",
                      title: "搜索",
                      "aria-label": "搜索"
                    }, "⌕", -1))
                  ], 32)
                ])
              ]),
              results: mt(() => [
                N.value === "global" ? (t(), Se(Ut, {
                  key: 0,
                  embedded: "",
                  query: x.value,
                  "request-id": Z.value,
                  rule: I.value,
                  onBack: De
                }, null, 8, ["query", "request-id", "rule"])) : N.value === "local" ? (t(), Se(Tn, {
                  key: 1,
                  onBack: De
                })) : w("", !0)
              ]),
              _: 1
            }, 8, ["active", "account-revision", "show-results"])) : H.value === "search" ? (t(), Se(Ut, {
              key: 1,
              query: x.value,
              "request-id": Z.value,
              rule: I.value,
              onBack: k[9] || (k[9] = (V) => B("stars"))
            }, null, 8, ["query", "request-id", "rule"])) : H.value === "stars" && o(bt).accountConfigured === !1 ? (t(), Se(Xt, {
              key: 2,
              icon: "⭐",
              title: "尚未配置 GitHub 账号",
              description: "填写 GitHub 用户名即可查看 Star 收藏；Token 可选，用于提高访问额度及管理 Star。",
              onConfigure: k[10] || (k[10] = (V) => X())
            })) : H.value === "stars" ? (t(), s(q, { key: 3 }, [
              e("header", Cu, [
                Be(Jt, {
                  onOpenAiSettings: de,
                  onOpenGuide: k[14] || (k[14] = (V) => W.value = !0)
                }, {
                  search: mt(() => [
                    e("div", Su, [
                      e("form", {
                        id: "gh-search-form",
                        class: "gh-search-box",
                        onSubmit: ne(Oe, ["prevent"])
                      }, [
                        e("button", {
                          type: "button",
                          id: "gh-search-mode-toggle",
                          class: "gh-search-mode-toggle",
                          title: y.value === "local" ? o(U)("github.searchScope.toGlobal") : o(U)("github.searchScope.toLocal"),
                          onClick: Ie
                        }, [
                          e("span", Ru, a(y.value === "local" ? "⭐" : "🌐"), 1),
                          e("span", Mu, a(y.value === "local" ? o(U)("github.searchScope.local") : o(U)("github.searchScope.global")), 1),
                          k[30] || (k[30] = e("span", { class: "gh-mode-arrow" }, "▾", -1))
                        ], 8, Gu),
                        Ge(e("input", {
                          id: "gh-search-input",
                          "onUpdate:modelValue": k[11] || (k[11] = (V) => T.value = V),
                          placeholder: ye.value,
                          autocomplete: "off",
                          onInput: Ae
                        }, null, 40, Au), [
                          [Xe, T.value]
                        ]),
                        y.value === "local" ? (t(), s("button", {
                          key: 0,
                          type: "button",
                          class: Q(["gh-search-rule-btn", `rule-${re.value.id}`]),
                          title: o(U)("github.ruleHint", { rule: re.value.name, desc: re.value.desc }),
                          onClick: ne(ke, ["stop"])
                        }, [
                          e("span", Lu, a(re.value.icon), 1),
                          e("span", Du, a(re.value.name), 1)
                        ], 10, Tu)) : w("", !0),
                        Ge(e("button", {
                          type: "button",
                          id: "gh-search-clear-btn",
                          class: "gh-search-clear-btn",
                          title: o(U)("github.clearSearch"),
                          onClick: De
                        }, "✕", 8, Hu), [
                          [nt, T.value]
                        ]),
                        k[31] || (k[31] = e("button", {
                          type: "submit",
                          id: "gh-search-submit-btn",
                          title: "搜索"
                        }, "⌕", -1))
                      ], 32),
                      k[32] || (k[32] = e("div", {
                        id: "gh-search-options",
                        class: "gh-search-options",
                        "aria-label": "搜索来源",
                        hidden: ""
                      }, [
                        e("label", { title: "精确：严格用你的原关键词搜索仓库名和描述" }, [
                          e("input", {
                            type: "checkbox",
                            value: "exact",
                            checked: ""
                          }),
                          ae("精确")
                        ]),
                        e("label", { title: "宽松匹配：把关键词拆开搜索，并按名称/描述/语言/主题的相似度本地重排" }, [
                          e("input", {
                            type: "checkbox",
                            value: "loose"
                          }),
                          ae("宽松匹配")
                        ]),
                        e("label", { title: "近义词：自动扩展相关英文词，例如 ai → llm / machine learning" }, [
                          e("input", {
                            type: "checkbox",
                            value: "related"
                          }),
                          ae("近义词")
                        ]),
                        e("label", { title: "主题标签：搜索 GitHub Topics 标签，例如 topic:llm" }, [
                          e("input", {
                            type: "checkbox",
                            value: "topic"
                          }),
                          ae("主题标签")
                        ]),
                        e("label", { title: "说明文档：搜索仓库 README 内容" }, [
                          e("input", {
                            type: "checkbox",
                            value: "readme"
                          }),
                          ae("说明文档")
                        ])
                      ], -1)),
                      k[33] || (k[33] = e("div", {
                        id: "gh-search-suggest",
                        class: "gh-search-suggest",
                        hidden: ""
                      }, null, -1))
                    ])
                  ]),
                  "actions-prefix": mt(() => [
                    e("button", {
                      id: "gh-header-msg-center-btn",
                      class: Q(["gh-header-msg-btn", { "has-unread": o(Y).unreadCount > 0, "is-active": o(Y).isOpen }]),
                      type: "button",
                      title: o(Y).unreadCount > 0 ? o(U)("github.header.msgUnread", { count: o(Y).unreadCount }) : o(U)("github.header.msgCenter"),
                      onClick: k[12] || (k[12] = (V) => o(Ke).toggle())
                    }, [
                      k[34] || (k[34] = e("span", { class: "gh-header-msg-icon" }, "🔔", -1)),
                      e("span", Eu, a(o(U)("github.header.msg")), 1),
                      o(Y).unreadCount > 0 ? (t(), s("span", Iu, a(o(Y).unreadCount > 99 ? "99+" : o(Y).unreadCount), 1)) : w("", !0)
                    ], 10, xu),
                    e("div", Uu, [
                      e("button", {
                        type: "button",
                        ref_key: "settingsButton",
                        ref: P,
                        "aria-expanded": E.value,
                        "aria-label": o(U)("github.settings"),
                        class: "gh-head-settings-btn",
                        title: o(U)("github.header.settings"),
                        onClick: k[13] || (k[13] = (V) => E.value = !E.value)
                      }, " ⚙️ ", 8, Nu)
                    ])
                  ]),
                  _: 1
                })
              ]),
              e("div", Pu, [
                Be(Zo, {
                  active: o(h) && H.value === "stars"
                }, null, 8, ["active"])
              ])
            ], 64)) : H.value === "trending" ? (t(), Se(es, { key: 4 })) : H.value === "awesome" ? (t(), Se(Ts, { key: 5 })) : H.value === "repos" ? (t(), Se(Ha, {
              key: 6,
              active: o(h) && H.value === "repos"
            }, null, 8, ["active"])) : w("", !0)
          ])
        ], 6)
      ]),
      le.value ? (t(), Se(o(r), {
        key: 1,
        visible: o(h) && E.value,
        anchor: P.value,
        "ai-request": pe.value,
        onAccountReload: Le,
        onClose: k[15] || (k[15] = (V) => E.value = !1)
      }, null, 8, ["visible", "anchor", "ai-request"])) : w("", !0),
      W.value ? (t(), Se(o(l), {
        key: 2,
        open: W.value,
        title: "GitHub 使用手册",
        spreads: o(Ei),
        "help-selector": ".gh-github-help-btn",
        onClose: k[16] || (k[16] = (V) => W.value = !1)
      }, null, 8, ["open", "spreads"])) : w("", !0),
      Be($r),
      Be(xi)
    ], 10, Ii));
  }
}), lc = /* @__PURE__ */ Ee(Ou, [["__scopeId", "data-v-0bd50c86"]]);
export {
  lc as default
};
