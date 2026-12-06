import { d as Ie, e as t, f as s, i as e, F as B, k as te, h as X, t as o, u as a, m as ne, l as k, s as R, x as ie, r as Xe, w as ve, b as gt, o as yt, p as Me, I as nt, q as Z, v as Qe, A as Dt, y as Re, D as Tt, g as lt, B as At, j as ue, L as Ht, J as kt, n as wt, z as mt, E as xt } from "./vendor-vue-DOKIb4WN.js";
import { u as Wt } from "./useCardActivity-BUkUIkLY.js";
import { s as oe, m as vt, a as K, R as Et, r as Yt, d as bt, G as Vt } from "./github.service-Ge3etkjb.js";
import { t as Lt, u as rt, j as Kt, k as ft, G as Xt, o as Qt } from "./api-client-BN2purJU.js";
import { A as Jt } from "./AccountSetupGuide-9eXUs8c5.js";
import { c as zt, e as $t, G as Zt, d as es } from "./trending-store-BoF_WL8M.js";
import ts from "./GitHubTrending-BBPs-H5e.js";
import { _ as Ue, t as U, o as It } from "./_plugin-vue_export-helper-ChBdJx0p.js";
import { i as ss, l as os } from "./github-resources-Zbsh026w.js";
import { s as Ye } from "./storage-cache.service-BYF2zxXX.js";
import { n as Ut } from "./store-BB1cxibH.js";
import { a as _t } from "./repo-detail-store-BlaQ8Wlm.js";
import { A as $e } from "./AppIcon-CffZG8Sg.js";
import { l as as, a as ns } from "./byok.service-CHrbFSQM.js";
import { l as ls } from "./native-bridge.service-C9gVKPWe.js";
import { r as rs, a as is } from "./workspace-bridge-D-IEwknM.js";
import { v as Ct, w as us, x as cs, f as ds } from "./drawer-store-DqG4xkyB.js";
import { m as qe } from "./core-utils-9NI7MY7O.js";
import { g as ps } from "./glass-surface-BAxKpsVS.js";
import { a as hs } from "./nested-wheel-scroll-NKhZepcT.js";
import { u as gs } from "./workspace-wallpaper-Du8jvldo.js";
import { W as ms } from "./WorkspaceWallpaperLayer-zijPA7T1.js";
const fs = [
  { id: "all", name: "全部清单", icon: "🌟" },
  { id: "ai", name: "AI 与大模型", icon: "🤖" },
  { id: "frontend", name: "现代前端", icon: "🎨" },
  { id: "backend", name: "后端与语言", icon: "⚡" },
  { id: "selfhosted", name: "自建服务与私有云", icon: "🏠" },
  { id: "tools", name: "CLI 与效率工具", icon: "🛠️" },
  { id: "learning", name: "计算机体系与学习", icon: "📚" }
], vs = [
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
], bs = { class: "gh-awesome-wrapper" }, ys = { class: "gh-awesome-header" }, _s = { class: "gh-awesome-pills" }, ks = ["onClick"], ws = { class: "gh-awesome-grid" }, $s = ["onClick"], Cs = { class: "gh-awesome-card-head" }, Ss = { class: "gh-awesome-card-name" }, Gs = {
  class: "gh-awesome-stars",
  title: "GitHub Star 预估"
}, Rs = { class: "gh-awesome-desc" }, Ms = { class: "gh-awesome-footer" }, Ts = { class: "gh-awesome-tags" }, As = ["href"], Ls = {
  key: 0,
  class: "gh-awesome-empty"
}, Ds = /* @__PURE__ */ Ie({
  __name: "GitHubAwesome",
  setup(b) {
    const r = R("all"), l = ie(() => vs.filter((p) => r.value === "all" || p.category === r.value));
    function u(p) {
      window.open(p, "_blank", "noreferrer");
    }
    return (p, h) => (t(), s("div", bs, [
      e("header", ys, [
        h[1] || (h[1] = e("div", { class: "gh-awesome-intro" }, [
          e("div", { class: "gh-awesome-title" }, [
            e("span", { class: "gh-awesome-mark" }, "🌟"),
            e("div", null, [
              e("h3", null, "Awesome 优质资源宝库"),
              e("small", null, "全球顶级开源清单索引 · 点击卡片即可快速直达探索")
            ])
          ])
        ], -1)),
        e("div", _s, [
          (t(!0), s(B, null, te(a(fs), (S) => (t(), s("button", {
            key: S.id,
            type: "button",
            class: X(["gh-awesome-pill", { active: r.value === S.id }]),
            onClick: ($) => r.value = S.id
          }, [
            e("span", null, o(S.icon), 1),
            e("b", null, o(S.name), 1)
          ], 10, ks))), 128))
        ])
      ]),
      e("div", ws, [
        (t(!0), s(B, null, te(l.value, (S) => (t(), s("article", {
          key: S.id,
          class: "gh-awesome-card",
          onClick: ($) => u(S.url)
        }, [
          e("div", Cs, [
            e("div", Ss, [
              e("strong", null, o(S.title), 1),
              e("small", null, o(S.name), 1)
            ]),
            e("span", Gs, "★ " + o(S.stars), 1)
          ]),
          e("p", Rs, o(S.desc), 1),
          e("div", Ms, [
            e("div", Ts, [
              (t(!0), s(B, null, te(S.tags, ($) => (t(), s("span", {
                key: $,
                class: "gh-awesome-tag"
              }, o($), 1))), 128))
            ]),
            e("a", {
              class: "gh-awesome-link-btn",
              href: S.url,
              target: "_blank",
              rel: "noreferrer",
              onClick: h[0] || (h[0] = ne(() => {
              }, ["stop"]))
            }, " 访问仓库 ↗ ", 8, As)
          ])
        ], 8, $s))), 128)),
        l.value.length ? k("", !0) : (t(), s("div", Ls, [...h[2] || (h[2] = [
          e("span", null, "⌕ 没有找到匹配的 Awesome 资源", -1)
        ])]))
      ])
    ]));
  }
}), Hs = /* @__PURE__ */ Ue(Ds, [["__scopeId", "data-v-ce110d1d"]]), Ve = "gh_my_repos_cache_v1", ut = "gh_my_repo_groups_v2", ct = "gh_my_repo_groups_map_v2", j = Xe({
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
class ot {
  constructor() {
    this.abortController = null, this.inFlightPromise = null;
  }
  static getInstance() {
    return ot.instance || (ot.instance = new ot()), ot.instance;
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
      const p = await Ye.get(Ve);
      if (p && p.length ? this.hydrateRepos(p) : j.repos.length && this.hydrateRepos(j.repos), r || !j.repos.length) {
        j.loading = !0, j.errorMessage = "";
        try {
          await this.fetchRemote(l);
        } catch (S) {
          if (S.name === "AbortError") return;
          j.errorMessage = S.message || "获取个人仓库失败";
        } finally {
          j.loading = !1;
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
    const { ghUser: l, ghToken: u } = await Lt();
    if (!l && !u) {
      j.errorMessage = "请先在 GitHub 设置中配置用户名或个人访问 Token。";
      return;
    }
    const p = rt(u), h = [], S = /* @__PURE__ */ new Set();
    if (l)
      try {
        const M = `https://api.github.com/users/${encodeURIComponent(l)}/repos?type=owner&sort=updated&per_page=100`, C = await fetch(M, { method: "GET", headers: p, signal: r });
        if (C.ok) {
          const V = await C.json();
          if (Array.isArray(V))
            for (const H of V)
              H && H.id && !S.has(H.id) && (S.add(H.id), h.push(H));
        }
      } catch (M) {
        if (M.name === "AbortError") throw M;
      }
    if (u)
      try {
        const C = await fetch("https://api.github.com/user/repos?affiliation=owner&sort=updated&per_page=100", { method: "GET", headers: p, signal: r });
        if (C.ok) {
          const V = await C.json();
          if (Array.isArray(V))
            for (const H of V)
              H && H.id && !S.has(H.id) && (S.add(H.id), h.push(H));
        }
      } catch (M) {
        if (M.name === "AbortError") throw M;
      }
    if (!h.length) {
      j.repos.length || (j.errorMessage = "未能读取到个人仓库，请检查网络或 GitHub 设置。");
      return;
    }
    const $ = h.map((M) => {
      const C = M.full_name || `${M.owner?.login || l}/${M.name}`, V = M.name, H = j.repoGroupsMap[C] || j.repoGroupsMap[V] || j.repoGroupsMap[C.toLowerCase()] || j.repoGroupsMap[V.toLowerCase()] || [];
      return {
        id: M.id,
        name: M.name,
        fullName: C,
        description: M.description || "",
        isPrivate: !!M.private,
        isFork: !!M.fork,
        htmlUrl: M.html_url || `https://github.com/${l}/${M.name}`,
        language: M.language || null,
        stargazersCount: Number(M.stargazers_count) || 0,
        forksCount: Number(M.forks_count) || 0,
        openIssuesCount: Number(M.open_issues_count) || 0,
        topics: Array.isArray(M.topics) ? M.topics.map((T) => String(T).toLowerCase()) : [],
        localGroups: H,
        updatedAt: M.updated_at || "",
        pushedAt: M.pushed_at || "",
        defaultBranch: M.default_branch || "main"
      };
    });
    this.hydrateRepos($), await Ye.set(Ve, $, { ttlMs: 30 * 86400 * 1e3 });
  }
  hydrateRepos(r) {
    let l = !1;
    j.repos = r.map((u) => {
      const p = j.repoGroupsMap[u.fullName] || j.repoGroupsMap[u.name] || j.repoGroupsMap[u.fullName.toLowerCase()] || j.repoGroupsMap[u.name.toLowerCase()], h = u.localGroups && u.localGroups.length ? u.localGroups : null, S = ss(u, j.customGroups), $ = (p && p.length ? p : null) || h || S, M = $ ? [...new Set($.filter(Boolean))] : [];
      return M.length && (!j.repoGroupsMap[u.fullName] || !j.repoGroupsMap[u.fullName].length) && (j.repoGroupsMap[u.fullName] = M, l = !0), {
        ...u,
        localGroups: M
      };
    }), l && this.persistGroupsMap();
  }
  /**
   * 将仓库添加到本地自定义分组
   */
  async addRepoToGroup(r, l) {
    const u = tt(l);
    u && (r.localGroups.includes(u) || r.localGroups.push(u), j.repoGroupsMap[r.fullName] = [...r.localGroups], await this.persistGroupsMap(), await Ye.set(Ve, j.repos, { ttlMs: 30 * 86400 * 1e3 }));
  }
  /**
   * 将仓库从指定本地分组中移出
   */
  async removeRepoFromGroup(r, l) {
    r.localGroups = r.localGroups.filter((u) => u !== l), j.repoGroupsMap[r.fullName] = [...r.localGroups], await this.persistGroupsMap(), await Ye.set(Ve, j.repos, { ttlMs: 30 * 86400 * 1e3 });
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
    j.repoGroupsMap[r.fullName] = [...r.localGroups], await this.persistGroupsMap(), await Ye.set(Ve, j.repos, { ttlMs: 30 * 86400 * 1e3 });
  }
  /**
   * 新建一个本地分组板块
   */
  async createGroup(r) {
    const l = tt(r);
    return l ? j.customGroups.includes(l) ? (alert(`分组「${l}」已存在。`), null) : (j.customGroups.push(l), await this.persistGroups(), l) : (alert("分组名称不能为空。"), null);
  }
  /**
   * 重命名本地分组
   */
  async renameGroup(r, l) {
    const u = tt(l);
    return u ? r === u ? !0 : j.customGroups.includes(u) ? (alert(`已存在名为「${u}」的分组。`), !1) : (j.customGroups = j.customGroups.map((p) => p === r ? u : p), j.repos.forEach((p) => {
      p.localGroups.includes(r) && (p.localGroups = p.localGroups.map((h) => h === r ? u : h), j.repoGroupsMap[p.fullName] = [...p.localGroups]);
    }), await this.persistGroups(), await this.persistGroupsMap(), await Ye.set(Ve, j.repos, { ttlMs: 30 * 86400 * 1e3 }), !0) : (alert("新分组名称不能为空。"), !1);
  }
  /**
   * 删除本地分组
   */
  async deleteGroup(r) {
    const l = j.repos.filter((p) => p.localGroups.includes(r)).length, u = l > 0 ? `确定删除分组「${r}」吗？
该分组下的 ${l} 个仓库将被归入“未分类”，不会影响 GitHub 线上仓库。` : `确定删除空分组「${r}」吗？`;
    return confirm(u) ? (j.customGroups = j.customGroups.filter((p) => p !== r), j.repos.forEach((p) => {
      p.localGroups.includes(r) && (p.localGroups = p.localGroups.filter((h) => h !== r), j.repoGroupsMap[p.fullName] = [...p.localGroups]);
    }), await this.persistGroups(), await this.persistGroupsMap(), await Ye.set(Ve, j.repos, { ttlMs: 30 * 86400 * 1e3 }), !0) : !1;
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
      Array.isArray(r) && (j.customGroups = r.map(tt).filter(Boolean)), l && typeof l == "object" && (j.repoGroupsMap = l);
    } catch {
    }
  }
  async persistGroupsMap() {
    try {
      const r = { ...j.repoGroupsMap };
      typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.set({ [ct]: r }), localStorage.setItem(ct, JSON.stringify(r));
    } catch {
    }
  }
  async persistGroups() {
    const r = Array.from(new Set(j.customGroups.map(tt).filter(Boolean)));
    try {
      typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.set({ [ut]: r }), localStorage.setItem(ut, JSON.stringify(r));
    } catch {
    }
  }
}
const Ge = ot.getInstance(), xs = { class: "my-repos-workspace" }, Es = {
  key: 0,
  class: "error-banner"
}, Is = { class: "shelf-header" }, Us = { class: "shelf-left" }, Ns = { class: "shelf-badge" }, Ps = { class: "shelf-right" }, Os = ["title"], Fs = ["onDragstart", "onContextmenu"], js = { class: "repo-card-head" }, zs = ["title", "onClick"], Bs = {
  key: 0,
  class: "badge-repo-visibility private"
}, qs = {
  key: 1,
  class: "badge-repo-visibility fork"
}, Ws = ["title"], Ys = {
  key: 1,
  class: "repo-topics-row"
}, Vs = { class: "repo-card-footer" }, Ks = { class: "meta-left" }, Xs = {
  key: 0,
  class: "meta-item lang"
}, Qs = { class: "meta-item" }, Js = {
  key: 1,
  class: "meta-item"
}, Zs = ["title"], eo = { class: "board-columns-track" }, to = ["onDragover", "onDragleave", "onDrop"], so = { class: "column-header" }, oo = {
  key: 0,
  class: "column-title-group"
}, ao = ["title"], no = { class: "badge-count" }, lo = {
  key: 1,
  class: "column-rename-group"
}, ro = ["onKeydown"], io = ["onClick"], uo = { class: "column-actions" }, co = ["onClick"], po = {
  key: 0,
  class: "col-popover-menu"
}, ho = ["onClick"], go = ["onClick"], mo = { class: "column-cards-scroll" }, fo = ["onDragstart", "onContextmenu"], vo = { class: "repo-card-head" }, bo = ["title", "onClick"], yo = {
  key: 0,
  class: "badge-repo-visibility private"
}, _o = {
  key: 1,
  class: "badge-repo-visibility fork"
}, ko = ["title"], wo = { class: "repo-topics-row" }, $o = { class: "topic-chip active-chip" }, Co = ["onClick"], So = { class: "repo-card-footer" }, Go = { class: "meta-left" }, Ro = {
  key: 0,
  class: "meta-item lang"
}, Mo = { class: "meta-item" }, To = {
  key: 1,
  class: "meta-item"
}, Ao = { class: "meta-date" }, Lo = {
  key: 0,
  class: "empty-column-placeholder"
}, Do = { class: "board-column new-column-slot" }, Ho = {
  key: 1,
  class: "new-column-composer"
}, xo = { class: "composer-actions" }, Eo = ["onClick"], Io = /* @__PURE__ */ Ie({
  __name: "GitHubMyRepos",
  props: {
    active: { type: Boolean }
  },
  setup(b) {
    const r = b, l = R(""), u = R(!1), p = R(null), h = R(""), S = R(null), $ = R(null), M = R(null), C = R(!1);
    function V() {
      C.value = !C.value;
    }
    function H(m) {
      const g = M.value;
      g && (Math.abs(m.deltaX) > Math.abs(m.deltaY) && m.deltaX !== 0 || m.deltaY !== 0 && (m.preventDefault(), g.scrollLeft += m.deltaY));
    }
    const T = R(null), y = R(null), D = R(null);
    let x = null, Q = 0;
    const I = Xe({
      visible: !1,
      x: 0,
      y: 0,
      repo: null,
      fromGroup: null
    }), O = R(null), E = R(!1);
    function q() {
      I.visible = !1, O.value = null;
    }
    function pe(m, g, f) {
      m.preventDefault(), m.stopPropagation();
      let A = m.clientX, v = m.clientY;
      A > window.innerWidth - 200 && (A = window.innerWidth - 210), v > window.innerHeight - 240 && (v = window.innerHeight - 245), I.x = A, I.y = v, I.repo = g, I.fromGroup = f, I.visible = !0, O.value = "folder", E.value = A > window.innerWidth - 380;
    }
    async function de() {
      const m = I.repo;
      q(), m && await Ge.moveRepoToGroup(m, null);
    }
    async function le(m) {
      const g = I.repo;
      q(), g && await Ge.moveRepoToGroup(g, m);
    }
    async function he() {
      const m = I.repo;
      if (q(), !!m)
        try {
          await navigator.clipboard.writeText(m.htmlUrl), Ut.show({
            appName: "GitHub",
            title: U("github.myRepos.copiedUrlTitle"),
            message: U("github.myRepos.copiedUrlMsg", { name: m.name })
          });
        } catch {
        }
    }
    async function me() {
      const m = I.repo;
      if (q(), !!m)
        try {
          const g = `git clone ${m.htmlUrl}.git`;
          await navigator.clipboard.writeText(g), Ut.show({
            appName: "GitHub",
            title: U("github.myRepos.copiedCloneTitle"),
            message: g
          });
        } catch {
        }
    }
    function F() {
      const m = I.repo;
      q(), m && We(m.htmlUrl);
    }
    function P() {
      const m = I.repo;
      q(), m && zt.open({
        fullName: m.fullName,
        description: m.description || "",
        stars: m.stargazersCount,
        language: m.language || void 0,
        updated: m.pushedAt
      });
    }
    function N(m) {
      m.target?.closest(".gh-repo-context-menu") || I.visible && q();
    }
    function J(m) {
      m.key === "Escape" && I.visible && q();
    }
    const ce = ie(() => j.customGroups), re = ie(() => j.repos), ae = ie(() => re.value.filter((m) => !m.localGroups.length));
    function _e(m) {
      return re.value.filter((g) => g.localGroups.includes(m));
    }
    async function ke() {
      const m = l.value.trim();
      if (!m) return;
      await Ge.createGroup(m) && (l.value = "", u.value = !1);
    }
    function Le(m) {
      S.value = m, h.value = m, p.value = null;
    }
    async function Ne(m) {
      const g = h.value.trim();
      if (!g || g === m) {
        S.value = null;
        return;
      }
      await Ge.renameGroup(m, g) && (S.value = null);
    }
    async function xe(m) {
      p.value = null, await Ge.deleteGroup(m);
    }
    async function Pe(m, g) {
      await Ge.removeRepoFromGroup(m, g);
    }
    function je(m) {
      const g = $.value;
      if (!g) return;
      const A = m.target?.closest(".column-cards-scroll");
      if (A && A.scrollHeight > A.clientHeight && !m.shiftKey && m.deltaX === 0) {
        const v = A.scrollTop <= 0 && m.deltaY < 0, d = A.scrollTop + A.clientHeight >= A.scrollHeight - 1 && m.deltaY > 0;
        if (!v && !d)
          return;
      }
      Math.abs(m.deltaX) > Math.abs(m.deltaY) && m.deltaX !== 0 || m.deltaY !== 0 && (m.preventDefault(), g.scrollLeft += m.deltaY);
    }
    function De(m) {
      if (!T.value || !$.value) return;
      m.preventDefault();
      const g = m.deltaX !== 0 ? m.deltaX : m.deltaY;
      $.value.scrollLeft += g;
    }
    function He() {
      if (x !== null) return;
      const m = () => {
        $.value && Q !== 0 ? ($.value.scrollLeft += Q, x = requestAnimationFrame(m)) : Te();
      };
      x = requestAnimationFrame(m);
    }
    function Te() {
      x !== null && (cancelAnimationFrame(x), x = null), Q = 0;
    }
    function z(m) {
      if (!T.value || !$.value) return;
      const g = $.value.getBoundingClientRect(), f = 100;
      if (m > g.right - f) {
        const A = Math.min(1, Math.max(0.1, (m - (g.right - f)) / f));
        Q = Math.round(A * 20), He();
      } else if (m < g.left + f) {
        const A = Math.min(1, Math.max(0.1, (g.left + f - m) / f));
        Q = -Math.round(A * 20), He();
      } else
        Te();
    }
    function w(m) {
      T.value && (m.preventDefault(), z(m.clientX));
    }
    function W(m, g, f) {
      q(), T.value = g, y.value = f, m.dataTransfer && (m.dataTransfer.effectAllowed = "move", m.dataTransfer.setData("text/plain", `${g.id}:${f}`)), window.addEventListener("wheel", De, { passive: !1 });
    }
    function Ce() {
      T.value = null, y.value = null, D.value = null, Te(), window.removeEventListener("wheel", De);
    }
    function ze(m, g) {
      T.value && (m.preventDefault(), m.dataTransfer && (m.dataTransfer.dropEffect = "move"), D.value = g, z(m.clientX));
    }
    function Oe(m, g) {
      const f = m.currentTarget, A = m.relatedTarget;
      f?.contains(A) || D.value === g && (D.value = null);
    }
    async function Je(m, g) {
      m.preventDefault();
      const f = T.value, A = y.value;
      Ce(), f && (g === "default" ? A && A !== "default" ? await Ge.removeRepoFromGroup(f, A) : await Ge.moveRepoToGroup(f, null) : (await Ge.addRepoToGroup(f, g), A && A !== "default" && A !== g && await Ge.removeRepoFromGroup(f, A)));
    }
    function We(m) {
      window.open(m, "_blank", "noopener,noreferrer");
    }
    function Ze(m) {
      if (!m) return "";
      try {
        const g = new Date(m);
        return `${g.getFullYear()}-${String(g.getMonth() + 1).padStart(2, "0")}-${String(g.getDate()).padStart(2, "0")}`;
      } catch {
        return "";
      }
    }
    return ve(
      () => r.active,
      (m) => {
        q(), m && Ge.load();
      }
    ), gt(() => {
      window.addEventListener("pointerdown", N), window.addEventListener("keydown", J), Ge.load();
    }), yt(() => {
      Te(), window.removeEventListener("wheel", De), window.removeEventListener("pointerdown", N), window.removeEventListener("keydown", J);
    }), (m, g) => (t(), s("div", xs, [
      a(j).errorMessage ? (t(), s("div", Es, [
        e("span", null, "⚠️ " + o(a(j).errorMessage), 1),
        e("button", {
          type: "button",
          class: "btn-retry",
          onClick: g[0] || (g[0] = (f) => a(Ge).load(!0))
        }, "重试")
      ])) : k("", !0),
      e("section", {
        class: X(["default-shelf-area", { "is-collapsed": C.value, "drop-active": D.value === "default" }]),
        onDragover: g[1] || (g[1] = (f) => ze(f, "default")),
        onDragleave: g[2] || (g[2] = (f) => Oe(f, "default")),
        onDrop: g[3] || (g[3] = (f) => Je(f, "default"))
      }, [
        e("header", Is, [
          e("div", Us, [
            g[21] || (g[21] = e("span", { class: "shelf-icon" }, "📁", -1)),
            g[22] || (g[22] = e("span", { class: "shelf-title" }, "未分类仓库", -1)),
            e("span", Ns, o(ae.value.length), 1),
            g[23] || (g[23] = e("span", { class: "shelf-sub-tip" }, "（拖入此处即可取消分组归属，不会修改 GitHub 远端 Topics）", -1))
          ]),
          e("div", Ps, [
            ae.value.length ? (t(), s("button", {
              key: 0,
              type: "button",
              class: "shelf-toggle-btn",
              title: C.value ? a(U)("github.myRepos.expandShelf") : a(U)("github.myRepos.collapseShelf"),
              onClick: V
            }, o(C.value ? a(U)("github.myRepos.expandBtn") : a(U)("github.myRepos.collapseBtn")), 9, Os)) : k("", !0)
          ])
        ]),
        ae.value.length ? Me((t(), s("div", {
          key: 0,
          ref_key: "shelfScrollRef",
          ref: M,
          class: "shelf-cards-scroll",
          onWheel: H
        }, [
          (t(!0), s(B, null, te(ae.value, (f) => (t(), s("div", {
            key: f.id,
            class: X(["repo-card shelf-card", { "card-dragging": T.value?.id === f.id }]),
            draggable: "true",
            onDragstart: (A) => W(A, f, "default"),
            onDragend: Ce,
            onContextmenu: (A) => pe(A, f, "default")
          }, [
            e("div", js, [
              e("span", {
                class: "repo-name",
                title: f.fullName,
                onClick: (A) => We(f.htmlUrl)
              }, o(f.name), 9, zs),
              f.isPrivate ? (t(), s("span", Bs, "私有")) : k("", !0),
              f.isFork ? (t(), s("span", qs, "Fork")) : k("", !0)
            ]),
            f.description ? (t(), s("p", {
              key: 0,
              class: "repo-desc",
              title: f.description
            }, o(f.description), 9, Ws)) : k("", !0),
            f.topics.length ? (t(), s("div", Ys, [
              (t(!0), s(B, null, te(f.topics, (A) => (t(), s("span", {
                key: A,
                class: "topic-chip-tag",
                title: "GitHub 远端引流标签"
              }, " #" + o(A), 1))), 128))
            ])) : k("", !0),
            e("div", Vs, [
              e("div", Ks, [
                f.language ? (t(), s("span", Xs, [
                  g[24] || (g[24] = e("span", { class: "lang-color" }, null, -1)),
                  Z(o(f.language), 1)
                ])) : k("", !0),
                e("span", Qs, "⭐ " + o(f.stargazersCount), 1),
                f.forksCount ? (t(), s("span", Js, "🍴 " + o(f.forksCount), 1)) : k("", !0)
              ]),
              e("span", {
                class: "meta-date",
                title: "最后更新：" + f.updatedAt
              }, o(Ze(f.pushedAt || f.updatedAt)), 9, Zs)
            ])
          ], 42, Fs))), 128))
        ], 544)), [
          [nt, !C.value]
        ]) : k("", !0)
      ], 34),
      e("div", {
        ref_key: "boardViewportRef",
        ref: $,
        class: "board-viewport",
        onWheel: je,
        onDragover: w
      }, [
        e("div", eo, [
          (t(!0), s(B, null, te(ce.value, (f) => (t(), s("section", {
            key: f,
            class: X(["board-column topic-column", { "drop-active": D.value === f }]),
            onDragover: (A) => ze(A, f),
            onDragleave: (A) => Oe(A, f),
            onDrop: (A) => Je(A, f)
          }, [
            e("header", so, [
              S.value !== f ? (t(), s("div", oo, [
                g[25] || (g[25] = e("span", { class: "col-dot topic-dot" }, null, -1)),
                e("h3", {
                  class: "column-title",
                  title: "自定义分组: " + f
                }, " 📁 " + o(f), 9, ao),
                e("span", no, o(_e(f).length), 1)
              ])) : (t(), s("div", lo, [
                Me(e("input", {
                  "onUpdate:modelValue": g[4] || (g[4] = (A) => h.value = A),
                  type: "text",
                  class: "rename-input",
                  onKeydown: [
                    (A) => a(It)(A, () => Ne(f)),
                    g[5] || (g[5] = Dt((A) => S.value = null, ["esc"]))
                  ],
                  autofocus: ""
                }, null, 40, ro), [
                  [Qe, h.value]
                ]),
                e("button", {
                  type: "button",
                  class: "btn-confirm-rename",
                  onClick: (A) => Ne(f)
                }, "✓", 8, io),
                e("button", {
                  type: "button",
                  class: "btn-cancel-rename",
                  onClick: g[6] || (g[6] = (A) => S.value = null)
                }, "✕")
              ])),
              e("div", uo, [
                e("button", {
                  type: "button",
                  class: "col-more-btn",
                  title: "分组操作",
                  onClick: (A) => p.value = p.value === f ? null : f
                }, "•••", 8, co),
                p.value === f ? (t(), s("div", po, [
                  e("button", {
                    type: "button",
                    class: "menu-item",
                    onClick: (A) => Le(f)
                  }, " 重命名分组 ", 8, ho),
                  e("button", {
                    type: "button",
                    class: "menu-item danger",
                    onClick: (A) => xe(f)
                  }, " 删除分组 ", 8, go)
                ])) : k("", !0)
              ])
            ]),
            e("div", mo, [
              (t(!0), s(B, null, te(_e(f), (A) => (t(), s("div", {
                key: A.id,
                class: X(["repo-card", { "card-dragging": T.value?.id === A.id }]),
                draggable: "true",
                onDragstart: (v) => W(v, A, f),
                onDragend: Ce,
                onContextmenu: (v) => pe(v, A, f)
              }, [
                e("div", vo, [
                  e("span", {
                    class: "repo-name",
                    title: A.fullName,
                    onClick: (v) => We(A.htmlUrl)
                  }, o(A.name), 9, bo),
                  A.isPrivate ? (t(), s("span", yo, "私有")) : k("", !0),
                  A.isFork ? (t(), s("span", _o, "Fork")) : k("", !0)
                ]),
                A.description ? (t(), s("p", {
                  key: 0,
                  class: "repo-desc",
                  title: A.description
                }, o(A.description), 9, ko)) : k("", !0),
                e("div", wo, [
                  e("span", $o, [
                    Z(" 📁 " + o(f) + " ", 1),
                    e("i", {
                      class: "remove-topic-btn",
                      title: "从该分组移出",
                      onClick: ne((v) => Pe(A, f), ["stop"])
                    }, "✕", 8, Co)
                  ]),
                  (t(!0), s(B, null, te(A.topics, (v) => (t(), s("span", {
                    key: v,
                    class: "topic-chip-tag",
                    title: "GitHub 远端引流标签"
                  }, " #" + o(v), 1))), 128))
                ]),
                e("div", So, [
                  e("div", Go, [
                    A.language ? (t(), s("span", Ro, [
                      g[26] || (g[26] = e("span", { class: "lang-color" }, null, -1)),
                      Z(o(A.language), 1)
                    ])) : k("", !0),
                    e("span", Mo, "⭐ " + o(A.stargazersCount), 1),
                    A.forksCount ? (t(), s("span", To, "🍴 " + o(A.forksCount), 1)) : k("", !0)
                  ]),
                  e("span", Ao, o(Ze(A.pushedAt || A.updatedAt)), 1)
                ])
              ], 42, fo))), 128)),
              _e(f).length ? k("", !0) : (t(), s("div", Lo, [...g[27] || (g[27] = [
                e("span", null, "暂无仓库，可从上方或其它列拖入", -1)
              ])]))
            ])
          ], 42, to))), 128)),
          e("section", Do, [
            u.value ? (t(), s("div", Ho, [
              g[29] || (g[29] = e("header", { class: "composer-header" }, [
                e("strong", null, "新建分组板块"),
                e("small", null, "支持中文命名，仅在插件内归类，不影响 GitHub 远端 Topics")
              ], -1)),
              Me(e("input", {
                "onUpdate:modelValue": g[8] || (g[8] = (f) => l.value = f),
                type: "text",
                placeholder: "输入分组名称（如：前端工具、深度学习）",
                class: "composer-input",
                onKeydown: [
                  g[9] || (g[9] = (f) => a(It)(f, ke)),
                  g[10] || (g[10] = Dt((f) => u.value = !1, ["esc"]))
                ],
                autofocus: ""
              }, null, 544), [
                [Qe, l.value]
              ]),
              e("div", xo, [
                e("button", {
                  type: "button",
                  class: "btn-primary",
                  onClick: ke
                }, "创建"),
                e("button", {
                  type: "button",
                  class: "btn-cancel",
                  onClick: g[11] || (g[11] = (f) => u.value = !1)
                }, o(a(U)("common.cancel")), 1)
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
      (t(), Re(Tt, { to: "body" }, [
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
            class: X(["gh-menu-has-sub", { "is-active": O.value === "folder" }]),
            onMouseenter: g[14] || (g[14] = (f) => O.value = "folder")
          }, [
            e("button", {
              class: "fo-cover-menu-item with-sub-arrow",
              type: "button",
              onClick: g[12] || (g[12] = ne((f) => O.value = O.value === "folder" ? null : "folder", ["stop"]))
            }, [...g[30] || (g[30] = [
              e("span", null, "移动到分组", -1),
              e("span", { class: "sub-arrow" }, "›", -1)
            ])]),
            e("div", {
              class: X(["gh-sub-flyout", { "flyout-left": E.value }]),
              onClick: g[13] || (g[13] = ne(() => {
              }, ["stop"]))
            }, [
              e("button", {
                class: X(["fo-cover-menu-item", { primary: !I.repo.localGroups.length }]),
                type: "button",
                onClick: de
              }, o(I.repo.localGroups.length ? "  " : "✓ ") + "设为未分类 ", 3),
              (t(!0), s(B, null, te(ce.value, (f) => (t(), s("button", {
                key: f,
                class: X(["fo-cover-menu-item", { primary: I.repo.localGroups.includes(f) }]),
                type: "button",
                onClick: (A) => le(f)
              }, o(I.repo.localGroups.includes(f) ? "✓ " : "  ") + "📁 " + o(f), 11, Eo))), 128))
            ], 2)
          ], 34),
          e("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: g[15] || (g[15] = (f) => O.value = null),
            onClick: he
          }, o(a(U)("github.myRepos.copyRepoUrl")), 33),
          e("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: g[16] || (g[16] = (f) => O.value = null),
            onClick: me
          }, o(a(U)("github.myRepos.copyCloneCmd")), 33),
          e("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: g[17] || (g[17] = (f) => O.value = null),
            onClick: P
          }, " 创建任务 ", 32),
          e("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: g[18] || (g[18] = (f) => O.value = null),
            onClick: F
          }, o(a(U)("github.myRepos.openInGitHub")), 33)
        ], 36)) : k("", !0)
      ]))
    ]));
  }
}), Uo = /* @__PURE__ */ Ue(Io, [["__scopeId", "data-v-85f0a216"]]), Ee = Xe({
  uncatPage: 1,
  pageSize: 10
});
class at {
  static getInstance() {
    return at.instance || (at.instance = new at()), at.instance;
  }
  nextUncatPage() {
    this.uncatPage < this.uncatTotalPages && Ee.uncatPage++;
  }
  prevUncatPage() {
    Ee.uncatPage > 1 && Ee.uncatPage--;
  }
  setUncatPage(r) {
    const l = Math.max(1, Math.min(r, this.uncatTotalPages));
    Ee.uncatPage = l;
  }
  get uncatPage() {
    return Ee.uncatPage;
  }
  get uncatTotalPages() {
    const r = this.filteredUncatRepos.length;
    return Math.max(1, Math.ceil(r / Ee.pageSize));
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
    const r = this.filteredUncatRepos, u = (Math.min(Ee.uncatPage, this.uncatTotalPages) - 1) * Ee.pageSize;
    return r.slice(u, u + Ee.pageSize);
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
const se = at.getInstance(), st = {
  mode: "idle",
  activeDragRepo: null,
  activeDragFromList: null,
  hoverTargetColumn: null,
  draggingColumnId: null,
  hoverColumnId: null,
  repoMenu: null,
  columnMenu: null
};
class No {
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
const Po = { class: "stars-board-workspace" }, Oo = ["data-gh-list-drop"], Fo = { class: "shelf-header" }, jo = { class: "shelf-left" }, zo = { class: "shelf-badge" }, Bo = { class: "shelf-right" }, qo = {
  key: 0,
  class: "shelf-pager"
}, Wo = ["disabled"], Yo = { class: "pager-text" }, Vo = ["disabled"], Ko = ["title"], Xo = {
  key: 0,
  class: "shelf-cards-scroll"
}, Qo = ["onClick", "onDragstart", "onContextmenu"], Jo = ["onClick"], Zo = { class: "gh-card-head" }, ea = ["src"], ta = ["href", "title"], sa = { class: "owner" }, oa = { class: "gh-card-body" }, aa = { class: "gh-card-badges" }, na = ["title"], la = ["title"], ra = ["title"], ia = { class: "meta" }, ua = { class: "gh-stars" }, ca = {
  key: 0,
  class: "gh-lang"
}, da = { class: "gh-updated" }, pa = { class: "shelf-next-content" }, ha = { class: "shelf-next-sub" }, ga = {
  key: 2,
  class: "shelf-empty",
  role: "status"
}, ma = {
  key: 0,
  class: "gh-drilldown-header"
}, fa = { class: "gh-drilldown-current" }, va = { class: "gh-drilldown-sub-count" }, ba = {
  key: 0,
  class: "board-columns-track"
}, ya = { class: "column-cards-scroll" }, _a = {
  key: 1,
  class: "board-columns-track"
}, ka = ["data-gh-list-drop", "onDragover", "onDragleave", "onDrop"], wa = ["title"], $a = ["onClick"], Ca = ["title"], Sa = {
  key: 0,
  class: "col-pinned-icon",
  title: "已置顶分组"
}, Ga = ["title"], Ra = ["title"], Ma = { class: "column-actions" }, Ta = ["onDragstart", "onClick"], Aa = { class: "column-cards-scroll" }, La = ["onClick", "onDragstart", "onContextmenu"], Da = ["onClick"], Ha = { class: "gh-card-head" }, xa = ["src"], Ea = ["href", "title"], Ia = { class: "owner" }, Ua = { class: "gh-card-body" }, Na = { class: "gh-card-badges" }, Pa = ["title"], Oa = ["onClick"], Fa = ["title"], ja = ["title"], za = ["title"], Ba = { class: "meta" }, qa = { class: "gh-stars" }, Wa = {
  key: 0,
  class: "gh-lang"
}, Ya = { class: "gh-updated" }, Va = {
  key: 0,
  class: "empty-column-dropzone"
}, Ka = { class: "board-column add-column-panel" }, Xa = ["title"], Qa = ["onClick"], Ja = /* @__PURE__ */ Ie({
  __name: "GitHubStarsBoard",
  props: {
    active: { type: Boolean }
  },
  setup(b) {
    const r = b, l = R(null), u = R(null), p = R(!1);
    function h() {
      p.value = !p.value;
    }
    function S(n) {
      const i = u.value;
      i && (Math.abs(n.deltaX) > Math.abs(n.deltaY) && n.deltaX !== 0 || n.deltaY !== 0 && (n.preventDefault(), i.scrollLeft += n.deltaY));
    }
    const $ = ie(() => oe.loading), M = ie(() => $.value && !oe.repos.length), C = R(null);
    function V(n) {
      if (!n) return null;
      const i = n.match(/^(.+)[/／]([^/／]+)$/);
      if (!i) return null;
      const c = i[1].trim(), _ = i[2].trim();
      return !c || !_ ? null : { parentPrefix: c, childName: _ };
    }
    function H(n) {
      const i = V(n);
      if (!i) return null;
      const c = i.parentPrefix.toLowerCase(), _ = se.lists.find((ee) => ee.name.trim().toLowerCase() === c);
      return _ ? _.name : null;
    }
    function T(n) {
      const i = n.trim().toLowerCase();
      return se.lists.filter((c) => {
        const _ = V(c.name);
        return _ !== null && _.parentPrefix.toLowerCase() === i;
      });
    }
    function y(n) {
      return T(n).length > 0;
    }
    const D = ie(() => C.value ? T(C.value).length : 0);
    function x(n) {
      C.value = n, l.value && (l.value.scrollLeft = 0);
    }
    function Q() {
      C.value && (C.value = H(C.value));
    }
    const I = ie(() => {
      const n = se.lists;
      if (!C.value)
        return n.filter((ee) => H(ee.name) === null);
      const i = C.value.trim().toLowerCase(), c = n.find((ee) => ee.name.trim().toLowerCase() === i), _ = T(C.value);
      return !c && !_.length ? (C.value = null, n.filter((ee) => H(ee.name) === null)) : c ? [c, ..._] : _;
    });
    ve(() => oe.activeSection, () => {
      C.value = null;
    });
    function O() {
      K.promptCreateFolder(C.value || void 0);
    }
    const E = new No(), q = R(E.activeDragRepo), pe = R(E.activeDragFromList), de = R(E.hoverTargetColumn);
    let le = null, he = 0;
    function me() {
      le === null && (le = window.setInterval(() => {
        !l.value || he === 0 || (l.value.scrollLeft += he);
      }, 16));
    }
    function F() {
      le !== null && (clearInterval(le), le = null), he = 0;
    }
    const P = Xe({
      visible: !1,
      x: 0,
      y: 0,
      list: null
    }), N = Xe({
      visible: !1,
      x: 0,
      y: 0,
      repo: null,
      fromList: null
    }), J = R(null), ce = R(!1), re = R(E.draggingColumnId), ae = R(E.hoverColumnId), _e = E.subscribe((n) => {
      q.value = n.activeDragRepo, pe.value = n.activeDragFromList, de.value = n.hoverTargetColumn, re.value = n.draggingColumnId, ae.value = n.hoverColumnId, P.visible = n.mode === "column_menu" && n.columnMenu !== null, P.x = n.columnMenu?.x ?? 0, P.y = n.columnMenu?.y ?? 0, P.list = n.columnMenu?.list ?? null, N.visible = n.mode === "repo_context_menu" && n.repoMenu !== null, N.x = n.repoMenu?.x ?? 0, N.y = n.repoMenu?.y ?? 0, N.repo = n.repoMenu?.repo ?? null, N.fromList = n.repoMenu?.fromList ?? null, J.value = n.repoMenu?.activeSubMenu ?? null, ce.value = n.repoMenu?.isFlyoutLeft ?? !1;
    });
    function ke() {
      E.send({ type: "CLOSE_COLUMN_MENU" });
    }
    function Le(n, i) {
      n.preventDefault(), n.stopPropagation();
      const c = 160, _ = 175, ee = Math.min(n.clientX, window.innerWidth - c - 10), et = Math.min(n.clientY, window.innerHeight - _ - 10);
      E.send({ type: "OPEN_COLUMN_MENU", payload: { x: ee, y: et, list: i } });
    }
    async function Ne() {
      const n = P.list;
      ke(), n && await K.promptCreateFolder(n.name);
    }
    async function xe() {
      const n = P.list;
      ke(), n && await K.renameFolder(n.id, n.name);
    }
    async function Pe() {
      const n = P.list;
      ke(), n && await K.pinFolder(n.id);
    }
    async function je() {
      const n = P.list;
      ke(), n && await K.deleteFolder(n.name);
    }
    function De(n, i) {
      E.send({ type: "START_DRAG_COLUMN", columnId: i.id }), n.dataTransfer && (n.dataTransfer.effectAllowed = "move", n.dataTransfer.setData("application/x-gh-col-id", i.id));
    }
    function He() {
      E.send({ type: "END_DRAG_COLUMN" });
    }
    function Te(n, i) {
      !re.value || re.value === i || (n.preventDefault(), n.dataTransfer && (n.dataTransfer.dropEffect = "move"), E.send({ type: "HOVER_COLUMN_REORDER", columnId: i }));
    }
    function z(n, i) {
      ae.value === i && E.send({ type: "HOVER_COLUMN_REORDER", columnId: null });
    }
    async function w(n, i) {
      if (!re.value || re.value === i) return;
      n.preventDefault();
      const c = re.value;
      He(), await K.reorderFolders(c, i);
    }
    function W() {
      E.send({ type: "CLOSE_REPO_MENU" });
    }
    function Ce(n, i, c) {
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
    async function ze() {
      const n = N.repo;
      W(), n && await se.moveRepoToList(n.full_name, K.UNCAT);
    }
    async function Oe(n) {
      const i = N.repo;
      W(), i && await se.moveRepoToList(i.full_name, n);
    }
    async function Je() {
      const n = N.repo;
      if (W(), !!n?.html_url)
        try {
          await navigator.clipboard.writeText(n.html_url);
        } catch {
        }
    }
    async function We() {
      const n = N.repo;
      if (W(), !!n?.full_name)
        try {
          await navigator.clipboard.writeText(`git clone https://github.com/${n.full_name}.git`);
        } catch {
        }
    }
    function Ze() {
      const n = N.repo;
      W(), n && zt.open({
        fullName: n.full_name,
        description: n.description || "",
        stars: n.stargazers_count,
        language: n.language || void 0,
        updated: n.updated_at
      });
    }
    function m() {
      const n = N.repo;
      W(), n?.html_url && fe(n.html_url);
    }
    function g(n) {
      const i = n.target;
      !i?.closest(".fo-cover-context-menu") && !i?.closest(".col-popover-menu") && !i?.closest(".gh-list-col-menu") && E.send({ type: "RESET_IDLE" });
    }
    function f(n) {
      if (n.key === "Escape") {
        if (C.value) {
          Q();
          return;
        }
        E.send({ type: "RESET_IDLE" });
      }
    }
    function A(n) {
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
      if (!q.value || !l.value) return;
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
        he = Math.round(ee * 20), me();
      } else if (n < c.left + _) {
        const ee = Math.min(1, Math.max(0.1, (c.left + _ - n) / _));
        he = -Math.round(ee * 20), me();
      } else
        F();
    }
    function G(n) {
      d(n.clientX);
    }
    function we(n, i, c) {
      E.send({ type: "START_DRAG_REPO", repo: i, fromList: c }), n.dataTransfer && (n.dataTransfer.effectAllowed = "move", n.dataTransfer.setData(Et, i.full_name), n.dataTransfer.setData("text/plain", `${i.full_name}:${c || "uncategorized"}`)), window.addEventListener("wheel", v, { passive: !1 });
    }
    function be() {
      E.send({ type: "END_DRAG_REPO" }), F(), window.removeEventListener("wheel", v);
    }
    function ge(n, i) {
      !r.active || !q.value && !Array.from(n.dataTransfer?.types || []).includes(Et) || (n.preventDefault(), n.dataTransfer && (n.dataTransfer.dropEffect = "move"), E.send({ type: "HOVER_TARGET_COLUMN", columnId: i }));
    }
    function ye(n, i) {
      const c = n.currentTarget;
      c && n.relatedTarget instanceof Node && c.contains(n.relatedTarget) || de.value === i && E.send({ type: "HOVER_TARGET_COLUMN", columnId: null });
    }
    async function Ae(n, i) {
      n.preventDefault();
      const c = q.value?.full_name || Yt(n.dataTransfer);
      be(), !(!r.active || !c) && await se.moveRepoToList(c, i === "uncategorized" ? K.UNCAT : i);
    }
    function Se(n) {
      _t.open(n.full_name, void 0, n);
    }
    function fe(n) {
      window.open(n, "_blank", "noopener,noreferrer");
    }
    function it(n) {
      const i = se.getReposForList(n.name).length, c = Number(n?.totalCount || 0);
      return !oe.searchQuery.trim() && c > i ? `${i}/${c}` : String(i);
    }
    function Be(n) {
      const i = se.getReposForList(n.name).length, c = Number(n?.totalCount || 0);
      return !oe.searchQuery.trim() && c > i ? oe.loading ? `已加载 ${i} 个，本地共记录 ${c} 个（正在补全 Star 列表…）` : `已显示 ${i} 个，本地共记录 ${c} 个（其余可能尚未拉取或已在 GitHub 取消 Star）` : `共 ${i} 个仓库`;
    }
    function Fe(n) {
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
      _e(), E.send({ type: "RESET_IDLE" }), F(), window.removeEventListener("wheel", v), window.removeEventListener("pointerdown", g), window.removeEventListener("keydown", f);
    }), (n, i) => (t(), s("div", Po, [
      e("section", {
        class: X(["default-shelf-area", { "is-collapsed": p.value, "drop-active": de.value === "uncategorized" }]),
        "data-gh-list-drop": a(K).UNCAT,
        onDragover: i[5] || (i[5] = (c) => ge(c, "uncategorized")),
        onDragleave: i[6] || (i[6] = (c) => ye(c, "uncategorized")),
        onDrop: i[7] || (i[7] = (c) => Ae(c, "uncategorized"))
      }, [
        e("header", Fo, [
          e("div", jo, [
            i[24] || (i[24] = e("span", { class: "shelf-icon" }, "📁", -1)),
            i[25] || (i[25] = e("span", { class: "shelf-title" }, "未分类 Star 收藏", -1)),
            e("span", zo, o(a(se).filteredUncatRepos.length), 1),
            i[26] || (i[26] = e("span", { class: "shelf-sub-tip" }, "（拖入此处即可取消本地分组归属；单排 10 个一页）", -1))
          ]),
          e("div", Bo, [
            a(se).filteredUncatRepos.length > a(Ee).pageSize ? (t(), s("div", qo, [
              e("button", {
                type: "button",
                class: "pager-btn",
                disabled: a(se).uncatPage <= 1,
                title: "上一页",
                onClick: i[0] || (i[0] = //@ts-ignore
                (...c) => a(se).prevUncatPage && a(se).prevUncatPage(...c))
              }, "‹", 8, Wo),
              e("span", Yo, o(a(se).uncatPage) + " / " + o(a(se).uncatTotalPages) + " 页", 1),
              e("button", {
                type: "button",
                class: "pager-btn",
                disabled: a(se).uncatPage >= a(se).uncatTotalPages,
                title: "下一页",
                onClick: i[1] || (i[1] = //@ts-ignore
                (...c) => a(se).nextUncatPage && a(se).nextUncatPage(...c))
              }, "›", 8, Vo)
            ])) : k("", !0),
            a(se).filteredUncatRepos.length ? (t(), s("button", {
              key: 1,
              type: "button",
              class: "shelf-toggle-btn",
              title: p.value ? "展开托盘" : "收起托盘",
              onClick: h
            }, o(p.value ? "展开 ▼" : "收起 ▲"), 9, Ko)) : k("", !0)
          ])
        ]),
        M.value ? Me((t(), s("div", Xo, [
          (t(), s(B, null, te(6, (c) => e("div", {
            key: "skel-shelf-" + c,
            class: "repo gh-card shelf-card skel-card"
          }, [...i[27] || (i[27] = [
            e("div", { class: "skel-line skel-title" }, null, -1),
            e("div", { class: "skel-line skel-desc" }, null, -1),
            e("div", { class: "skel-line skel-meta" }, null, -1)
          ])])), 64))
        ], 512)), [
          [nt, !p.value]
        ]) : a(se).filteredUncatRepos.length ? Me((t(), s("div", {
          key: 1,
          ref_key: "shelfScrollRef",
          ref: u,
          class: "shelf-cards-scroll",
          onWheel: S
        }, [
          (t(!0), s(B, null, te(a(se).pagedUncatRepos, (c) => (t(), s("article", {
            key: c.full_name,
            class: X(["repo gh-card shelf-card", { "card-dragging": q.value?.full_name === c.full_name }]),
            draggable: "true",
            onClick: (_) => Se(c),
            onDragstart: (_) => we(_, c, null),
            onDragend: be,
            onContextmenu: (_) => Ce(_, c, null)
          }, [
            e("button", {
              class: "fo-card-more",
              type: "button",
              "aria-label": "更多操作",
              title: "更多操作",
              onClick: ne((_) => Ce(_, c, null), ["stop"])
            }, "⋮", 8, Jo),
            e("div", Zo, [
              e("img", {
                class: "gh-owner-avatar",
                src: c.owner?.avatar_url || "assets/github-star.svg",
                alt: "",
                loading: "lazy",
                referrerpolicy: "no-referrer",
                onError: i[2] || (i[2] = (_) => _.target.src = "assets/github-star.svg")
              }, null, 40, ea),
              e("a", {
                href: c.html_url,
                target: "_blank",
                rel: "noreferrer",
                class: "name",
                title: c.full_name,
                onClick: i[3] || (i[3] = ne(() => {
                }, ["stop"]))
              }, [
                e("span", sa, o(c.owner?.login || c.full_name.split("/")[0]) + "/", 1),
                Z(o(c.name), 1)
              ], 8, ta)
            ]),
            e("div", oa, [
              e("div", aa, [
                i[28] || (i[28] = e("span", { class: "gh-badge-folder uncat" }, "＋ 未分类", -1)),
                c.topics && c.topics.length ? (t(), s(B, { key: 0 }, [
                  (t(!0), s(B, null, te(c.topics.slice(0, 2), (_) => (t(), s("span", {
                    key: _,
                    class: "gh-badge-topic-chip",
                    title: "Topic: " + _
                  }, " #" + o(_), 9, na))), 128)),
                  c.topics.length > 2 ? (t(), s("span", {
                    key: 0,
                    class: "gh-badge-topic-chip more",
                    title: c.topics.slice(2).map((_) => "#" + _).join(" ")
                  }, " +" + o(c.topics.length - 2), 9, la)) : k("", !0)
                ], 64)) : k("", !0)
              ]),
              e("p", {
                class: "desc",
                title: c.description || ""
              }, o(c.description || "暂无描述"), 9, ra)
            ]),
            e("div", ia, [
              e("span", ua, "★ " + o(c.stargazers_count), 1),
              c.language ? (t(), s("span", ca, o(c.language), 1)) : k("", !0),
              e("span", da, "更新 " + o(Fe(c.updated_at)), 1)
            ])
          ], 42, Qo))), 128)),
          a(se).uncatPage < a(se).uncatTotalPages ? (t(), s("div", {
            key: 0,
            class: "repo gh-card shelf-card shelf-next-card",
            title: "点击翻到下一页",
            onClick: i[4] || (i[4] = //@ts-ignore
            (...c) => a(se).nextUncatPage && a(se).nextUncatPage(...c))
          }, [
            e("div", pa, [
              i[29] || (i[29] = e("span", { class: "shelf-next-icon" }, "➔", -1)),
              i[30] || (i[30] = e("span", { class: "shelf-next-title" }, "下一页", -1)),
              e("span", ha, o(a(se).uncatPage + 1) + " / " + o(a(se).uncatTotalPages) + " 页", 1)
            ])
          ])) : k("", !0)
        ], 544)), [
          [nt, !p.value]
        ]) : p.value ? k("", !0) : (t(), s("p", ga, o(a(oe).searchQuery ? "没有匹配的未分类仓库" : "暂无未分类 Star 仓库"), 1))
      ], 42, Oo),
      C.value ? (t(), s("div", ma, [
        e("button", {
          type: "button",
          class: "gh-drilldown-back-btn",
          title: "返回上一级分组 (Esc)",
          onClick: Q
        }, o(H(C.value) ? "‹ 返回上一级" : "‹ 返回全部"), 1),
        i[31] || (i[31] = e("span", { class: "gh-drilldown-sep" }, "/", -1)),
        e("span", fa, "📁 " + o(C.value), 1),
        e("span", va, " (含 " + o(D.value) + " 个子分组) ", 1),
        e("button", {
          type: "button",
          class: "gh-drilldown-exit-btn",
          title: "退出下钻视图",
          onClick: i[8] || (i[8] = (c) => C.value = null)
        }, " ✕ ")
      ])) : k("", !0),
      e("div", {
        ref_key: "boardViewportRef",
        ref: l,
        class: "board-viewport",
        onWheel: A,
        onDragover: G
      }, [
        $.value && !I.value.length ? (t(), s("div", ba, [
          (t(), s(B, null, te(4, (c) => e("div", {
            key: "skel-col-" + c,
            class: "board-column skel-column"
          }, [
            i[33] || (i[33] = e("div", { class: "column-header" }, [
              e("div", {
                class: "skel-line",
                style: { width: "120px", height: "16px" }
              })
            ], -1)),
            e("div", ya, [
              (t(), s(B, null, te(3, (_) => e("div", {
                key: "skel-col-card-" + _,
                class: "repo gh-card skel-card"
              }, [...i[32] || (i[32] = [
                e("div", { class: "skel-line skel-title" }, null, -1),
                e("div", { class: "skel-line skel-desc" }, null, -1),
                e("div", { class: "skel-line skel-meta" }, null, -1)
              ])])), 64))
            ])
          ])), 64))
        ])) : (t(), s("div", _a, [
          (t(!0), s(B, null, te(I.value, (c) => (t(), s("section", {
            key: c.id,
            class: X(["board-column list-column", {
              "drop-active": de.value === c.name,
              "col-dragging": re.value === c.id,
              "col-hover-target": ae.value === c.id
            }]),
            "data-gh-list-drop": c.name,
            onDragover: (_) => q.value ? ge(_, c.name) : Te(_, c.id),
            onDragleave: (_) => q.value ? ye(_, c.name) : z(_, c.id),
            onDrop: (_) => q.value ? Ae(_, c.name) : w(_, c.id)
          }, [
            e("header", {
              class: "column-header",
              title: y(c.name) && c.name !== C.value ? `📁 ${c.name}（包含 ${T(c.name).length} 个子分组，点击下钻进入）` : "拖动此列可调换位置；右侧更多可创建子分类、重命名、置顶或删除"
            }, [
              e("div", {
                class: X(["column-title-group", { "is-parent-folder": y(c.name) && c.name !== C.value }]),
                onClick: (_) => y(c.name) && c.name !== C.value && x(c.name)
              }, [
                i[34] || (i[34] = e("span", { class: "col-dot list-dot" }, null, -1)),
                e("h3", {
                  class: X(["column-title", { "title-clickable": y(c.name) && c.name !== C.value }]),
                  title: c.description || "本地分组: " + c.name
                }, " 📁 " + o(c.name), 11, Ca),
                c.pinned ? (t(), s("span", Sa, "📌")) : k("", !0),
                e("span", {
                  class: "badge-count",
                  title: Be(c)
                }, o(it(c)), 9, Ga),
                y(c.name) && c.name !== C.value ? (t(), s("span", {
                  key: 1,
                  class: "col-sub-badge",
                  title: `点击下钻查看 ${T(c.name).length} 个子分组（当前列仅显示直接归属「${c.name}」的仓库）`
                }, o(T(c.name).length) + "个子分组 › ", 9, Ra)) : k("", !0)
              ], 10, $a),
              e("div", Ma, [
                e("button", {
                  type: "button",
                  class: "col-more-btn col-drag-handle",
                  title: "按住拖动可调换分组位置；点击打开更多操作",
                  draggable: "true",
                  "aria-label": "分组操作与拖拽手柄",
                  onDragstart: (_) => De(_, c),
                  onDragend: He,
                  onClick: ne((_) => Le(_, c), ["stop"])
                }, "⋮", 40, Ta)
              ])
            ], 8, wa),
            e("div", Aa, [
              (t(!0), s(B, null, te(a(se).getReposForList(c.name), (_) => (t(), s("article", {
                key: _.full_name,
                class: X(["repo gh-card", { "card-dragging": q.value?.full_name === _.full_name }]),
                draggable: "true",
                onClick: (ee) => Se(_),
                onDragstart: (ee) => we(ee, _, c.name),
                onDragend: be,
                onContextmenu: (ee) => Ce(ee, _, c.name)
              }, [
                e("button", {
                  class: "fo-card-more",
                  type: "button",
                  "aria-label": "更多操作",
                  title: "更多操作",
                  onClick: ne((ee) => Ce(ee, _, c.name), ["stop"])
                }, "⋮", 8, Da),
                e("div", Ha, [
                  e("img", {
                    class: "gh-owner-avatar",
                    src: _.owner?.avatar_url || "assets/github-star.svg",
                    alt: "",
                    loading: "lazy",
                    referrerpolicy: "no-referrer",
                    onError: i[9] || (i[9] = (ee) => ee.target.src = "assets/github-star.svg")
                  }, null, 40, xa),
                  e("a", {
                    href: _.html_url,
                    target: "_blank",
                    rel: "noreferrer",
                    class: "name",
                    title: _.full_name,
                    onClick: i[10] || (i[10] = ne(() => {
                    }, ["stop"]))
                  }, [
                    e("span", Ia, o(_.owner?.login || _.full_name.split("/")[0]) + "/", 1),
                    Z(o(_.name), 1)
                  ], 8, Ea)
                ]),
                e("div", Ua, [
                  e("div", Na, [
                    e("span", {
                      class: "gh-badge-folder",
                      title: "属于列表: " + c.name
                    }, [
                      Z(" 📁 " + o(c.name) + " ", 1),
                      e("span", {
                        class: "btn-inline-remove",
                        title: "从该列表中移出",
                        role: "button",
                        tabindex: "0",
                        onClick: ne((ee) => a(se).removeRepoFromList(_.full_name, c.name), ["stop"])
                      }, "×", 8, Oa)
                    ], 8, Pa),
                    _.topics && _.topics.length ? (t(), s(B, { key: 0 }, [
                      (t(!0), s(B, null, te(_.topics.slice(0, 2), (ee) => (t(), s("span", {
                        key: ee,
                        class: "gh-badge-topic-chip",
                        title: "Topic: " + ee
                      }, " #" + o(ee), 9, Fa))), 128)),
                      _.topics.length > 2 ? (t(), s("span", {
                        key: 0,
                        class: "gh-badge-topic-chip more",
                        title: _.topics.slice(2).map((ee) => "#" + ee).join(" ")
                      }, " +" + o(_.topics.length - 2), 9, ja)) : k("", !0)
                    ], 64)) : k("", !0)
                  ]),
                  e("p", {
                    class: "desc",
                    title: _.description || ""
                  }, o(_.description || "暂无描述"), 9, za)
                ]),
                e("div", Ba, [
                  e("span", qa, "★ " + o(_.stargazers_count), 1),
                  _.language ? (t(), s("span", Wa, o(_.language), 1)) : k("", !0),
                  e("span", Ya, "更新 " + o(Fe(_.updated_at)), 1)
                ])
              ], 42, La))), 128)),
              a(se).getReposForList(c.name).length ? k("", !0) : (t(), s("div", Va, [...i[35] || (i[35] = [
                e("span", null, "暂无仓库，可从上方或其它列拖入", -1)
              ])]))
            ])
          ], 42, ka))), 128)),
          e("section", Ka, [
            e("button", {
              type: "button",
              class: "btn-trigger-add-col",
              title: C.value ? `在「${C.value}」下新建子分组` : "新建本地分组",
              onClick: O
            }, [
              i[36] || (i[36] = e("span", { class: "plus-icon" }, "＋", -1)),
              e("span", null, o(C.value ? `新建 ${C.value} 子分组` : "新建本地分组"), 1)
            ], 8, Xa)
          ])
        ]))
      ], 544),
      (t(), Re(Tt, { to: "body" }, [
        N.visible && N.repo ? (t(), s("div", {
          key: 0,
          class: "fo-cover-context-menu gh-repo-context-menu",
          style: lt({ left: `${N.x}px`, top: `${N.y}px` }),
          onClick: i[20] || (i[20] = ne(() => {
          }, ["stop"])),
          onContextmenu: i[21] || (i[21] = ne(() => {
          }, ["prevent"]))
        }, [
          e("div", {
            class: X(["gh-menu-has-sub", { "is-active": J.value === "folder" }]),
            onMouseenter: i[13] || (i[13] = (c) => J.value = "folder")
          }, [
            e("button", {
              class: "fo-cover-menu-item with-sub-arrow",
              type: "button",
              onClick: i[11] || (i[11] = ne((c) => J.value = J.value === "folder" ? null : "folder", ["stop"]))
            }, [...i[37] || (i[37] = [
              e("span", null, "移动/加入本地分组", -1),
              e("span", { class: "sub-arrow" }, "›", -1)
            ])]),
            e("div", {
              class: X(["gh-sub-flyout", { "flyout-left": ce.value }]),
              onClick: i[12] || (i[12] = ne(() => {
              }, ["stop"]))
            }, [
              e("button", {
                class: "fo-cover-menu-item",
                type: "button",
                onClick: ze
              }, " 设为未分类 "),
              (t(!0), s(B, null, te(a(se).lists, (c) => (t(), s("button", {
                key: c.id,
                class: X(["fo-cover-menu-item", { primary: a(vt)(N.repo.full_name).includes(c.name) }]),
                type: "button",
                onClick: (_) => Oe(c.name)
              }, o(a(vt)(N.repo.full_name).includes(c.name) ? "✓ " : "  ") + "📁 " + o(c.name), 11, Qa))), 128))
            ], 2)
          ], 34),
          e("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: i[14] || (i[14] = (c) => J.value = null),
            onClick: i[15] || (i[15] = (c) => Se(N.repo))
          }, " 查看仓库详情 ", 32),
          e("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: i[16] || (i[16] = (c) => J.value = null),
            onClick: Je
          }, " 复制仓库链接 ", 32),
          e("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: i[17] || (i[17] = (c) => J.value = null),
            onClick: We
          }, " 复制克隆命令 (git clone) ", 32),
          e("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: i[18] || (i[18] = (c) => J.value = null),
            onClick: Ze
          }, " 创建任务 ", 32),
          e("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: i[19] || (i[19] = (c) => J.value = null),
            onClick: m
          }, " 在 GitHub 打开 ", 32)
        ], 36)) : k("", !0),
        P.visible && P.list ? (t(), s("div", {
          key: 1,
          class: "fo-cover-context-menu gh-list-col-menu",
          style: lt({ left: `${P.x}px`, top: `${P.y}px` }),
          onClick: i[22] || (i[22] = ne(() => {
          }, ["stop"])),
          onContextmenu: i[23] || (i[23] = ne(() => {
          }, ["prevent"]))
        }, [
          e("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onClick: Ne
          }, " ➕ 创建子分类 "),
          e("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onClick: xe
          }, " ✏️ 重命名分组 "),
          e("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onClick: Pe
          }, [
            e("span", null, o(P.list?.pinned ? "📍 取消置顶" : "📌 置顶此分组"), 1)
          ]),
          e("button", {
            class: "fo-cover-menu-item danger",
            type: "button",
            onClick: je
          }, " 🗑️ 删除分组 ")
        ], 36)) : k("", !0)
      ]))
    ]));
  }
}), Za = /* @__PURE__ */ Ue(Ja, [["__scopeId", "data-v-78380bb9"]]), en = { class: "star-wrap" }, tn = ["disabled", "title", "aria-label"], sn = {
  key: 0,
  class: "star-error",
  role: "status"
}, on = /* @__PURE__ */ Ie({
  __name: "GitHubStarButton",
  props: {
    repo: {},
    alreadyStarred: { type: Boolean }
  },
  setup(b) {
    const r = b, l = R(!1), u = R(""), p = R(""), h = ie(() => !!(r.alreadyStarred || oe.ownerKey && u.value === oe.ownerKey || K.token && oe.repos.some(($) => $.full_name.toLowerCase() === r.repo.full_name.toLowerCase())));
    ve(() => [oe.ownerKey, r.repo.full_name], () => {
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
        const M = await K.starRepository(r.repo, !0);
        if ($ !== oe.ownerKey) return;
        M ? u.value = $ : p.value = bt.actionText || "Star 未完成，请稍后重试。";
      } catch {
        $ === oe.ownerKey && (p.value = "Star 结果未确认，请先刷新核对，勿重复提交。");
      } finally {
        l.value = !1;
      }
    }
    return ($, M) => (t(), s("span", en, [
      e("button", {
        type: "button",
        class: X(["star-action", { starred: h.value }]),
        disabled: l.value || h.value,
        title: h.value ? "已 Star" : "点击 Star，未点击时状态可能尚未核对",
        "aria-label": h.value ? "已 Star" : `Star ${b.repo.full_name}`,
        onClick: ne(S, ["stop"])
      }, o(l.value ? "…" : h.value ? "★" : "☆"), 11, tn),
      p.value ? (t(), s("span", sn, o(p.value), 1)) : k("", !0)
    ]));
  }
}), Bt = /* @__PURE__ */ Ue(on, [["__scopeId", "data-v-e3dd27c5"]]), an = { class: "gh-global-header" }, nn = {
  key: 1,
  class: "gh-global-message",
  role: "status"
}, ln = {
  key: 2,
  class: "gh-global-message",
  role: "alert"
}, rn = { class: "gh-global-summary" }, un = { key: 0 }, cn = {
  key: 0,
  class: "gh-global-message"
}, dn = {
  key: 1,
  class: "gh-global-grid"
}, pn = { class: "gh-global-card-head" }, hn = ["onClick"], gn = { class: "gh-global-meta" }, mn = { key: 0 }, fn = {
  key: 2,
  class: "gh-global-pager"
}, vn = ["disabled"], bn = ["disabled"], St = 20, yn = /* @__PURE__ */ Ie({
  __name: "GitHubGlobalSearch",
  props: {
    query: {},
    requestId: {},
    rule: {},
    embedded: { type: Boolean }
  },
  emits: ["back"],
  setup(b, { emit: r }) {
    const l = b, u = r, p = R(l.query), h = R(""), S = R(1), $ = R(0), M = R(!1), C = R([]), V = R(!1), H = R("");
    let T;
    function y(Q) {
      if (l.rule === "exact") return `"${Q.replace(/"/g, "")}" in:name,description`;
      if (l.rule === "topic") return `topic:${Q.replace(/\s+/g, "-")}`;
      if (l.rule === "smart") {
        const I = Vt[Q.toLowerCase()] || [];
        if (I.length) return `${Q} ${I.slice(0, 3).join(" OR ")}`;
      }
      return Q;
    }
    async function D(Q, I = 1) {
      const O = Q.trim();
      if (!O) return;
      T?.abort();
      const E = new AbortController();
      T = E, p.value = O, h.value = O, S.value = I, C.value = [], $.value = 0, M.value = !1, H.value = "", V.value = !0;
      try {
        const q = await Kt(E.signal), pe = new URLSearchParams({ q: y(O), sort: "stars", order: "desc", per_page: String(St), page: String(I) }), { data: de } = await ft(`/search/repositories?${pe}`, { headers: q, signal: E.signal, maxBytes: 2 * 1024 * 1024 });
        if (T !== E || E.signal.aborted) return;
        if (!Array.isArray(de?.items)) throw new Error("GitHub 搜索响应格式异常");
        C.value = de.items.filter((le) => typeof le?.full_name == "string" && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(le.full_name)), $.value = typeof de.total_count == "number" ? Math.max(0, de.total_count) : 0, M.value = de.incomplete_results === !0;
      } catch (q) {
        if (T !== E || E.signal.aborted) return;
        H.value = q instanceof Xt || q instanceof Error ? q.message : "请稍后重试";
      } finally {
        T === E && (V.value = !1);
      }
    }
    function x(Q) {
      _t.open(Q.full_name, void 0, Q);
    }
    return ve(() => l.requestId, () => {
      D(l.query);
    }, { immediate: !0 }), At(() => {
      T?.abort();
    }), (Q, I) => (t(), s("div", {
      class: X(["gh-global-search", { "is-embedded": b.embedded }])
    }, [
      e("header", an, [
        I[6] || (I[6] = e("div", null, [
          e("h3", null, "GitHub 仓库搜索"),
          e("p", null, "在插件内查看公开仓库和 README")
        ], -1)),
        e("button", {
          type: "button",
          class: "gh-global-back",
          onClick: I[0] || (I[0] = (O) => u("back"))
        }, o(b.embedded ? "返回首页" : "返回收藏"), 1)
      ]),
      b.embedded ? k("", !0) : (t(), s("form", {
        key: 0,
        class: "gh-global-form",
        role: "search",
        onSubmit: I[2] || (I[2] = ne((O) => D(p.value), ["prevent"]))
      }, [
        Me(e("input", {
          "onUpdate:modelValue": I[1] || (I[1] = (O) => p.value = O),
          type: "search",
          placeholder: "搜索 GitHub 仓库…",
          "aria-label": "搜索 GitHub 仓库"
        }, null, 512), [
          [Qe, p.value]
        ]),
        I[7] || (I[7] = e("button", { type: "submit" }, "搜索", -1))
      ], 32)),
      V.value ? (t(), s("p", nn, "正在搜索 GitHub 仓库…")) : H.value ? (t(), s("div", ln, [
        e("p", null, "搜索失败：" + o(H.value), 1),
        e("button", {
          type: "button",
          class: "gh-global-back",
          onClick: I[3] || (I[3] = (O) => D(h.value, S.value))
        }, "重试")
      ])) : (t(), s(B, { key: 3 }, [
        e("p", rn, [
          Z("“" + o(h.value) + "” · " + o($.value.toLocaleString()) + " 个结果", 1),
          M.value ? (t(), s("span", un, " · GitHub 标记为不完整结果")) : k("", !0)
        ]),
        C.value.length ? (t(), s("div", dn, [
          (t(!0), s(B, null, te(C.value, (O) => (t(), s("article", {
            key: O.full_name,
            class: "gh-global-card"
          }, [
            e("div", pn, [
              e("button", {
                type: "button",
                class: "gh-global-repo",
                onClick: (E) => x(O)
              }, o(O.full_name), 9, hn),
              ue(Bt, { repo: O }, null, 8, ["repo"])
            ]),
            e("p", null, o(O.description || "暂无描述"), 1),
            e("div", gn, [
              O.language ? (t(), s("span", mn, o(O.language), 1)) : k("", !0),
              e("span", null, "★ " + o((O.stargazers_count || 0).toLocaleString()), 1),
              e("span", null, "⑂ " + o((O.forks_count || 0).toLocaleString()), 1)
            ])
          ]))), 128))
        ])) : (t(), s("p", cn, "没有找到仓库，换个关键词试试。")),
        S.value > 1 || S.value * St < Math.min($.value, 1e3) ? (t(), s("div", fn, [
          e("button", {
            type: "button",
            disabled: S.value <= 1,
            onClick: I[4] || (I[4] = (O) => D(h.value, S.value - 1))
          }, "‹ 上一页", 8, vn),
          e("span", null, "第 " + o(S.value) + " 页", 1),
          e("button", {
            type: "button",
            disabled: S.value * St >= Math.min($.value, 1e3),
            onClick: I[5] || (I[5] = (O) => D(h.value, S.value + 1))
          }, "下一页 ›", 8, bn)
        ])) : k("", !0)
      ], 64))
    ], 2));
  }
}), Nt = /* @__PURE__ */ Ue(yn, [["__scopeId", "data-v-26667dd5"]]), _n = { class: "local-search" }, kn = {
  key: 0,
  class: "notice"
}, wn = {
  key: 1,
  class: "summary"
}, $n = {
  key: 2,
  class: "notice"
}, Cn = {
  key: 3,
  class: "grid"
}, Sn = { class: "repo-head" }, Gn = ["onClick"], Rn = { class: "meta" }, Mn = { key: 0 }, Tn = {
  key: 4,
  class: "pager"
}, An = ["disabled"], Ln = ["disabled"], Dn = /* @__PURE__ */ Ie({
  __name: "GitHubLocalSearch",
  emits: ["back"],
  setup(b, { emit: r }) {
    const l = r, u = R(1), p = ie(() => (oe.repos, oe.repoListNames, oe.searchQuery, oe.activeSection, oe.loading, K.getDashboardSearchResults())), h = ie(() => p.value.slice((u.value - 1) * 20, u.value * 20)), S = ie(() => Math.max(1, Math.ceil(p.value.length / 20)));
    return ve(() => oe.searchQuery, () => {
      u.value = 1;
    }), ve(S, ($) => {
      u.value > $ && (u.value = $);
    }), ($, M) => (t(), s("div", _n, [
      e("header", null, [
        e("div", null, [
          M[3] || (M[3] = e("h3", null, "当前分类搜索", -1)),
          e("p", null, o(a(K).active) + " · “" + o(a(oe).searchQuery) + "”", 1)
        ]),
        e("button", {
          type: "button",
          onClick: M[0] || (M[0] = (C) => l("back"))
        }, "返回首页")
      ]),
      a(bt).accountConfigured === !1 ? (t(), s("p", kn, "请先在账号设置中配置 GitHub 用户名，然后搜索已加载的 Star 仓库。")) : (t(), s("p", wn, o(a(oe).loading ? "正在读取 Star 仓库，结果可能尚未完整 · " : "") + o(p.value.length) + " 个结果", 1)),
      !p.value.length && a(bt).accountConfigured !== !1 ? (t(), s("p", $n, o(a(oe).loading ? "正在读取仓库…" : "当前分类没有匹配的仓库。"), 1)) : k("", !0),
      h.value.length ? (t(), s("div", Cn, [
        (t(!0), s(B, null, te(h.value, (C) => (t(), s("article", {
          key: C.full_name,
          class: "repo-card"
        }, [
          e("div", Sn, [
            e("button", {
              type: "button",
              class: "repo-name",
              onClick: (V) => a(_t).open(C.full_name, void 0, C)
            }, o(C.full_name), 9, Gn),
            ue(Bt, {
              repo: C,
              "already-starred": ""
            }, null, 8, ["repo"])
          ]),
          e("p", null, o(C.description || "暂无描述"), 1),
          e("div", Rn, [
            C.language ? (t(), s("span", Mn, o(C.language), 1)) : k("", !0),
            e("span", null, "★ " + o((C.stargazers_count || 0).toLocaleString()), 1),
            e("span", null, "⑂ " + o((C.forks_count || 0).toLocaleString()), 1)
          ])
        ]))), 128))
      ])) : k("", !0),
      S.value > 1 ? (t(), s("div", Tn, [
        e("button", {
          type: "button",
          disabled: u.value <= 1,
          onClick: M[1] || (M[1] = (C) => u.value--)
        }, "‹ 上一页", 8, An),
        e("span", null, o(u.value) + " / " + o(S.value), 1),
        e("button", {
          type: "button",
          disabled: u.value >= S.value,
          onClick: M[2] || (M[2] = (C) => u.value++)
        }, "下一页 ›", 8, Ln)
      ])) : k("", !0)
    ]));
  }
}), Hn = /* @__PURE__ */ Ue(Dn, [["__scopeId", "data-v-26ec6440"]]), xn = { class: "gh-dashboard" }, En = { class: "dashboard-layout" }, In = { class: "dashboard-main" }, Un = { class: "dashboard-search" }, Nn = { key: 0 }, Pn = { class: "dashboard-home-content" }, On = { class: "dashboard-heading" }, Fn = { class: "heading-copy" }, jn = { class: "eyebrow-row" }, zn = {
  key: 0,
  class: "user-pill"
}, Bn = ["disabled"], qn = { class: "dashboard-composer" }, Wn = {
  class: "composer-prompts",
  "aria-label": "快捷提问"
}, Yn = ["onClick"], Vn = { class: "composer-bottom" }, Kn = { class: "composer-left" }, Xn = { class: "repo-picker-anchor" }, Qn = ["aria-expanded"], Jn = {
  key: 0,
  class: "repo-picker"
}, Zn = { class: "repo-picker-head" }, el = ["disabled"], tl = {
  key: 0,
  class: "repo-picker-hint"
}, sl = {
  key: 1,
  class: "repo-picker-hint",
  role: "alert"
}, ol = {
  key: 2,
  class: "repo-picker-hint"
}, al = { class: "repo-picker-list" }, nl = ["onClick"], ll = {
  key: 0,
  class: "repo-picker-hint"
}, rl = { class: "model-picker-anchor" }, il = ["aria-expanded"], ul = {
  key: 0,
  class: "repo-picker model-picker"
}, cl = { class: "repo-picker-list" }, dl = ["onClick"], pl = ["disabled"], hl = { class: "dashboard-section" }, gl = { class: "dashboard-list" }, ml = {
  key: 0,
  class: "skeleton-list",
  "aria-hidden": "true"
}, fl = {
  key: 1,
  class: "empty"
}, vl = ["onClick"], bl = { class: "row-badge session" }, yl = { class: "row-copy" }, _l = {
  key: 2,
  class: "inline-error"
}, kl = { class: "dashboard-section" }, wl = { class: "section-heading" }, $l = ["href"], Cl = { class: "dashboard-list" }, Sl = {
  key: 0,
  class: "skeleton-list",
  "aria-hidden": "true"
}, Gl = {
  key: 1,
  class: "empty"
}, Rl = {
  key: 2,
  class: "inline-error"
}, Ml = {
  key: 3,
  class: "empty"
}, Tl = ["href"], Al = { class: "row-badge pull" }, Ll = { class: "row-copy" }, Dl = { class: "meta-pill" }, Hl = { class: "row-meta" }, xl = { class: "dashboard-side" }, El = { class: "side-card" }, Il = { class: "side-heading" }, Ul = {
  key: 0,
  class: "skeleton-list compact",
  "aria-hidden": "true"
}, Nl = {
  key: 1,
  class: "side-empty"
}, Pl = {
  key: 2,
  class: "inline-error"
}, Ol = {
  key: 3,
  class: "side-empty"
}, Fl = {
  key: 4,
  class: "repo-rows"
}, jl = ["onClick"], zl = ["title"], Bl = { class: "repo-info" }, ql = {
  key: 0,
  class: "repo-owner"
}, Wl = { class: "side-card quick-card" }, Yl = { class: "quick-links" }, Vl = { class: "quick-left" }, Kl = { class: "quick-icon star" }, Xl = { class: "quick-left" }, Ql = { class: "quick-icon trending" }, Jl = { class: "quick-left" }, Zl = { class: "quick-icon notify" }, er = { class: "quick-left" }, tr = { class: "quick-icon settings" }, Pt = "lw-gh-dashboard-cache-v1", sr = 300 * 1e3, or = /* @__PURE__ */ Ie({
  __name: "GitHubDashboard",
  props: {
    active: { type: Boolean },
    accountRevision: {},
    showResults: { type: Boolean }
  },
  emits: ["channel", "settings", "notifications"],
  setup(b, { emit: r }) {
    const l = b, u = r, p = R(""), h = R(""), S = R(!1), $ = R(!1), M = R(""), C = R(""), V = R([]), H = R(null), T = R(""), y = ie(() => {
      const v = T.value.trim().toLowerCase();
      return v ? V.value.filter((d) => d.fullName.toLowerCase().includes(v)) : V.value;
    });
    let D;
    async function x() {
      D?.abort();
      const v = new AbortController();
      D = v, $.value = !0, M.value = "", C.value = "";
      try {
        const d = await os(v.signal);
        if (D !== v || v.signal.aborted) return;
        V.value = d.repos, C.value = d.warning;
      } catch (d) {
        D === v && !v.signal.aborted && (M.value = d instanceof Error ? d.message : "仓库读取失败。");
      } finally {
        D === v && ($.value = !1);
      }
    }
    function Q() {
      S.value = !S.value, S.value && !V.value.length && !$.value && x();
    }
    function I(v) {
      H.value = v, S.value = !1, T.value = "";
    }
    ve(() => l.accountRevision, () => {
      D?.abort(), D = void 0, V.value = [], H.value = null, $.value = !1, S.value = !1;
    });
    const O = R([]), E = R([]), q = R([]), pe = R(!1), de = R(!1), le = R(""), he = R(""), me = R(""), F = R(""), P = R(null), N = R(!1);
    let J, ce = 0;
    const re = R(!1), ae = R([]), _e = R(""), ke = ie(
      () => ae.value.find((v) => v.key === _e.value) || ae.value[0] || null
    );
    async function Le() {
      const [v, d] = await Promise.allSettled([as(), ls()]), G = [];
      if (v.status === "fulfilled" && v.value.configured) {
        const ye = v.value, Ae = ye.models.length ? ye.models : ye.model ? [ye.model] : [];
        for (const Se of Ae)
          G.push({
            key: `deepseek:${Se}`,
            label: Se,
            provider: ye.label || "AI 模型",
            target: { service: "deepseek", model: Se }
          });
      }
      const we = d.status === "fulfilled" ? d.value : null, be = we?.selectedAgentId || "pi", ge = we?.piModel || "";
      G.push({
        key: `native:${be}:${ge}`,
        label: ge ? ge.includes("/") ? ge.split("/").slice(1).join("/") : ge : "本地 Agent",
        provider: be === "pi" ? "Pi 本地" : be,
        target: { service: "native", nativeAgentId: be, model: ge }
      }), ae.value = G, G.some((ye) => ye.key === _e.value) || (_e.value = G[0]?.key || "");
    }
    function Ne() {
      S.value = !1, re.value = !re.value, re.value && Le();
    }
    function xe(v) {
      _e.value = v.key, re.value = !1;
    }
    function Pe(v) {
      const d = v.target;
      d?.closest(".repo-picker-anchor") || (S.value = !1), d?.closest(".model-picker-anchor") || (re.value = !1);
    }
    gt(() => {
      document.addEventListener("pointerdown", Pe), Le();
    });
    const je = ie(() => {
      const v = (/* @__PURE__ */ new Date()).getHours();
      return v < 6 ? "夜深了" : v < 11 ? "早上好" : v < 14 ? "中午好" : v < 18 ? "下午好" : "晚上好";
    });
    function De(v) {
      if (!v) return "";
      const d = new Date(v).getTime();
      if (!Number.isFinite(d)) return "";
      const G = Math.max(0, Math.floor((Date.now() - d) / 6e4));
      return G < 60 ? G < 1 ? "刚刚" : `${G} 分钟前` : G < 1440 ? `${Math.floor(G / 60)} 小时前` : G < 43200 ? `${Math.floor(G / 1440)} 天前` : new Date(d).toLocaleDateString();
    }
    const He = (v) => v instanceof Error ? v.message : "读取失败，请稍后重试。";
    function Te(v) {
      return typeof v?.full_name == "string" && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(v.full_name);
    }
    function z(v) {
      try {
        const d = new URL(String(v));
        return d.protocol === "https:" && d.hostname === "github.com" && /^\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/pull\/\d+\/?$/.test(d.pathname) ? d.href : "";
      } catch {
        return "";
      }
    }
    function w() {
      try {
        const v = localStorage.getItem(Pt);
        if (!v) return null;
        const d = JSON.parse(v);
        return !d || typeof d.username != "string" || !Array.isArray(d.repos) || !Array.isArray(d.pulls) ? null : {
          username: d.username,
          repos: d.repos.filter(Te).slice(0, 6),
          pulls: d.pulls.filter((G) => G && typeof G.title == "string" && z(G.html_url)).slice(0, 5),
          cachedAt: Number(d.cachedAt) || 0
        };
      } catch {
        return null;
      }
    }
    function W(v) {
      try {
        localStorage.setItem(Pt, JSON.stringify(v));
      } catch {
      }
    }
    async function Ce(v = !1) {
      if (!v && P.value === l.accountRevision) return;
      J?.abort();
      const d = new AbortController();
      J = d;
      const G = ++ce, we = l.accountRevision, be = () => l.active && G === ce && !d.signal.aborted;
      N.value = !0;
      const ge = w(), ye = !!(ge && ge.username);
      if (ye && ge && !v ? (p.value = ge.username, O.value = ge.repos, E.value = ge.pulls, le.value = "", he.value = "", me.value = "") : (v || P.value === null || P.value !== we) && (p.value = "", O.value = [], E.value = [], q.value = [], le.value = "", he.value = "", me.value = "", F.value = ""), pe.value = !ye || v, de.value = !q.value.length, Le(), (async () => {
        try {
          const Ae = await ns();
          if (!be()) return;
          const Se = Ae.map((fe) => ({
            kind: "deepseek",
            id: fe.id,
            title: fe.title || "未命名对话",
            updated: Number(fe.updatedAt) || 0,
            model: fe.model
          }));
          q.value = Se.sort((fe, it) => it.updated - fe.updated).slice(0, 4);
        } catch {
          be() && (F.value = "DeepSeek 本机会话读取失败");
        } finally {
          be() && (de.value = !1);
        }
      })(), !v && ye && ge && Date.now() - ge.cachedAt < sr) {
        P.value = we, N.value = !1, pe.value = !1;
        return;
      }
      try {
        const Ae = await Lt();
        if (!be()) return;
        const Se = rt(Ae.ghToken);
        let fe = Ae.ghUser.trim();
        if (!fe && Ae.ghToken) {
          const n = await ft("/user", { headers: Se, signal: d.signal, maxBytes: 131072 });
          fe = typeof n.data?.login == "string" ? n.data.login : "";
        }
        if (!be()) return;
        if (!fe) {
          le.value = "配置 GitHub 用户名后即可查看仓库和 Pull Request。", P.value = we;
          return;
        }
        if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(fe)) throw new Error("GitHub 用户名格式无效，请检查设置。");
        p.value = fe;
        const it = new URLSearchParams({ q: `is:pr is:open author:${fe}`, sort: "updated", order: "desc", per_page: "5" }), [Be, Fe] = await Promise.allSettled([
          ft(`/users/${encodeURIComponent(fe)}/repos?type=owner&sort=updated&per_page=6`, { headers: Se, signal: d.signal, maxBytes: 1024 * 1024 }),
          ft(`/search/issues?${it}`, { headers: Se, signal: d.signal, maxBytes: 1024 * 1024 })
        ]);
        if (!be()) return;
        Be.status === "fulfilled" && Array.isArray(Be.value.data) ? O.value = Be.value.data.filter(Te).slice(0, 6) : ye || (he.value = Be.status === "rejected" ? He(Be.reason) : "仓库响应格式异常。"), Fe.status === "fulfilled" && Array.isArray(Fe.value.data?.items) ? E.value = Fe.value.data.items.filter((n) => n && typeof n.title == "string" && z(n.html_url)).slice(0, 5) : ye || (me.value = Fe.status === "rejected" ? He(Fe.reason) : "Pull Request 响应格式异常。"), (Be.status === "fulfilled" || Fe.status === "fulfilled") && W({
          username: fe,
          repos: O.value,
          pulls: E.value,
          cachedAt: Date.now()
        }), P.value = we;
      } catch (Ae) {
        be() && (le.value = He(Ae));
      } finally {
        G === ce && (N.value = !1, pe.value = !1, de.value = !1);
      }
    }
    ve(() => [l.active, l.accountRevision], ([v, d]) => {
      v ? P.value !== d && Ce() : N.value && (++ce, J?.abort(), N.value = !1);
    }, { immediate: !0 }), At(() => {
      document.removeEventListener("pointerdown", Pe), ++ce, J?.abort(), D?.abort();
    });
    function ze() {
      if (!h.value.trim()) return;
      const v = H.value, d = v ? { kind: "github", id: v.fullName, title: v.fullName, url: `https://github.com/${v.fullName}`, description: v.description, language: v.language, visibility: v.isPrivate ? "private" : "public" } : void 0;
      rs(h.value.trim(), d, ke.value?.target), Ct("multica");
    }
    function Oe(v) {
      is("deepseek", v.id), Ct("multica");
    }
    function Je() {
      Ct("multica");
    }
    function We(v) {
      const d = z(v.html_url);
      return d ? new URL(d).pathname.split("/").slice(1, 3).join("/") : "";
    }
    const Ze = [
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
    function A(v) {
      return v && f[v] || "#94a3b8";
    }
    return (v, d) => (t(), s("div", xn, [
      e("div", En, [
        e("main", In, [
          e("div", Un, [
            Ht(v.$slots, "search", {}, void 0, !0)
          ]),
          b.showResults ? (t(), s("div", Nn, [
            Ht(v.$slots, "results", {}, void 0, !0)
          ])) : k("", !0),
          Me(e("div", Pn, [
            e("div", On, [
              e("div", Fn, [
                e("div", jn, [
                  d[10] || (d[10] = e("span", { class: "eyebrow" }, "GITHUB WORKSPACE", -1)),
                  p.value ? (t(), s("span", zn, [
                    d[9] || (d[9] = e("i", {
                      class: "user-pill-dot",
                      "aria-hidden": "true"
                    }, null, -1)),
                    Z(" @" + o(p.value), 1)
                  ])) : k("", !0)
                ]),
                e("h2", null, [
                  Z(o(je.value), 1),
                  p.value ? (t(), s(B, { key: 0 }, [
                    Z("，" + o(p.value), 1)
                  ], 64)) : k("", !0),
                  d[11] || (d[11] = Z("。", -1))
                ])
              ]),
              e("button", {
                type: "button",
                class: "refresh-btn",
                disabled: pe.value,
                title: "刷新 GitHub 数据",
                onClick: d[0] || (d[0] = (G) => Ce(!0))
              }, " ↻ " + o(pe.value ? "刷新中" : "刷新"), 9, Bn)
            ]),
            e("div", qn, [
              Me(e("textarea", {
                "onUpdate:modelValue": d[1] || (d[1] = (G) => h.value = G),
                placeholder: "有什么想法？输入问题或选择仓库，在 AI 工作区继续探索…",
                "aria-label": "发送到 AI 工作区的草稿",
                maxlength: "100000"
              }, null, 512), [
                [Qe, h.value]
              ]),
              e("div", Wn, [
                (t(), s(B, null, te(Ze, (G) => e("button", {
                  key: G,
                  type: "button",
                  class: "prompt-chip",
                  onClick: (we) => m(G)
                }, " + " + o(G), 9, Yn)), 64))
              ]),
              e("div", Vn, [
                e("div", Kn, [
                  e("div", Xn, [
                    e("button", {
                      type: "button",
                      class: X(["repo-picker-toggle", { selected: !!H.value }]),
                      "aria-expanded": S.value,
                      onClick: Q
                    }, [
                      ue($e, {
                        name: "book",
                        size: 14
                      }),
                      e("span", null, o(H.value ? H.value.fullName : "选择仓库"), 1),
                      d[12] || (d[12] = e("span", { class: "caret" }, "▾", -1))
                    ], 10, Qn),
                    S.value ? (t(), s("div", Jn, [
                      e("div", Zn, [
                        d[13] || (d[13] = e("strong", null, "选择我的仓库", -1)),
                        e("button", {
                          type: "button",
                          title: "刷新仓库",
                          disabled: $.value,
                          onClick: x
                        }, "↻", 8, el)
                      ]),
                      Me(e("input", {
                        "onUpdate:modelValue": d[2] || (d[2] = (G) => T.value = G),
                        placeholder: "搜索仓库名称…",
                        "aria-label": "搜索我的仓库"
                      }, null, 512), [
                        [Qe, T.value]
                      ]),
                      $.value ? (t(), s("p", tl, "正在读取仓库…")) : M.value ? (t(), s("p", sl, [
                        Z(o(M.value) + " ", 1),
                        e("button", {
                          type: "button",
                          onClick: x
                        }, "重试")
                      ])) : k("", !0),
                      C.value ? (t(), s("p", ol, o(C.value), 1)) : k("", !0),
                      e("div", al, [
                        (t(!0), s(B, null, te(y.value, (G) => (t(), s("button", {
                          key: G.fullName,
                          type: "button",
                          onClick: (we) => I(G)
                        }, [
                          e("span", null, o(G.fullName), 1),
                          e("small", null, o(G.isPrivate ? "私有" : "公开"), 1)
                        ], 8, nl))), 128)),
                        !$.value && !M.value && !y.value.length ? (t(), s("p", ll, "没有找到仓库。")) : k("", !0)
                      ]),
                      H.value ? (t(), s("button", {
                        key: 3,
                        type: "button",
                        class: "repo-picker-clear",
                        onClick: d[3] || (d[3] = (G) => {
                          H.value = null, S.value = !1;
                        })
                      }, "不选择仓库")) : k("", !0),
                      d[14] || (d[14] = e("p", { class: "repo-picker-hint" }, "仅附带仓库链接与简介；发送时会共享所选信息，README 需手动读取。", -1))
                    ])) : k("", !0)
                  ]),
                  e("div", rl, [
                    e("button", {
                      type: "button",
                      class: "repo-picker-toggle model-toggle",
                      "aria-expanded": re.value,
                      onClick: Ne
                    }, [
                      ue($e, {
                        name: "sparkles",
                        size: 14
                      }),
                      e("span", null, o(ke.value ? ke.value.label : "选择模型"), 1),
                      d[15] || (d[15] = e("span", { class: "caret" }, "▾", -1))
                    ], 8, il),
                    re.value ? (t(), s("div", ul, [
                      e("div", { class: "repo-picker-head" }, [
                        d[16] || (d[16] = e("strong", null, "选择 AI 模型（同步 Agent / AI 设置）", -1)),
                        e("button", {
                          type: "button",
                          title: "刷新模型列表",
                          onClick: Le
                        }, "↻")
                      ]),
                      e("div", cl, [
                        (t(!0), s(B, null, te(ae.value, (G) => (t(), s("button", {
                          key: G.key,
                          type: "button",
                          class: X({ chosen: ke.value?.key === G.key }),
                          onClick: (we) => xe(G)
                        }, [
                          e("span", null, o(G.label), 1),
                          e("small", null, o(G.provider), 1)
                        ], 10, dl))), 128))
                      ]),
                      d[17] || (d[17] = e("p", { class: "repo-picker-hint" }, "模型列表读取自 AI 工作区 / 数字员工同一套配置，跳转后不会自动发送。", -1))
                    ])) : k("", !0)
                  ]),
                  d[18] || (d[18] = e("span", { class: "ai-safe-tag" }, [
                    e("small", null, "· 不会自动发送")
                  ], -1))
                ]),
                e("button", {
                  type: "button",
                  class: "composer-submit",
                  disabled: !h.value.trim(),
                  onClick: ze
                }, [...d[19] || (d[19] = [
                  Z(" 继续到 AI 工作区 ", -1),
                  e("span", null, "↗", -1)
                ])], 8, pl)
              ])
            ]),
            e("section", hl, [
              e("div", { class: "section-heading" }, [
                d[21] || (d[21] = e("div", null, [
                  e("h3", null, "最近会话"),
                  e("small", null, "DeepSeek 本机记录")
                ], -1)),
                e("button", {
                  type: "button",
                  onClick: Je
                }, [...d[20] || (d[20] = [
                  Z("查看全部 ", -1),
                  e("span", null, "→", -1)
                ])])
              ]),
              e("div", gl, [
                de.value ? (t(), s("div", ml, [...d[22] || (d[22] = [
                  kt('<div class="skeleton-row" data-v-987f1b95><i class="sk-dot" data-v-987f1b95></i><div class="sk-lines" data-v-987f1b95><span class="sk-line w-60" data-v-987f1b95></span><span class="sk-line w-35" data-v-987f1b95></span></div></div><div class="skeleton-row" data-v-987f1b95><i class="sk-dot" data-v-987f1b95></i><div class="sk-lines" data-v-987f1b95><span class="sk-line w-48" data-v-987f1b95></span><span class="sk-line w-30" data-v-987f1b95></span></div></div>', 2)
                ])])) : q.value.length ? k("", !0) : (t(), s("p", fl, "暂无可显示的会话，打开 AI 工作区开始对话。")),
                (t(!0), s(B, null, te(q.value, (G) => (t(), s("button", {
                  key: `${G.kind}:${G.id}`,
                  type: "button",
                  class: "list-row",
                  onClick: (we) => Oe(G)
                }, [
                  e("span", bl, [
                    ue($e, {
                      name: "message-square",
                      size: 14
                    })
                  ]),
                  e("span", yl, [
                    e("strong", null, o(G.title), 1),
                    e("small", null, [
                      d[23] || (d[23] = e("span", { class: "meta-pill" }, "DeepSeek", -1)),
                      e("span", null, o(G.model), 1),
                      G.updated ? (t(), s(B, { key: 0 }, [
                        Z(" · " + o(De(G.updated)), 1)
                      ], 64)) : k("", !0)
                    ])
                  ]),
                  d[24] || (d[24] = e("span", { class: "row-arrow" }, "↗", -1))
                ], 8, vl))), 128)),
                F.value ? (t(), s("p", _l, o(F.value), 1)) : k("", !0)
              ])
            ]),
            e("section", kl, [
              e("div", wl, [
                d[25] || (d[25] = e("div", null, [
                  e("h3", null, "Pull requests"),
                  e("small", null, "由你创建、尚未关闭")
                ], -1)),
                p.value ? (t(), s("a", {
                  key: 0,
                  href: `https://github.com/pulls?q=${encodeURIComponent(`is:pr is:open author:${p.value}`)}`,
                  target: "_blank",
                  rel: "noopener noreferrer"
                }, "查看全部 ↗", 8, $l)) : k("", !0)
              ]),
              e("div", Cl, [
                pe.value ? (t(), s("div", Sl, [...d[26] || (d[26] = [
                  kt('<div class="skeleton-row" data-v-987f1b95><i class="sk-dot" data-v-987f1b95></i><div class="sk-lines" data-v-987f1b95><span class="sk-line w-65" data-v-987f1b95></span><span class="sk-line w-40" data-v-987f1b95></span></div></div><div class="skeleton-row" data-v-987f1b95><i class="sk-dot" data-v-987f1b95></i><div class="sk-lines" data-v-987f1b95><span class="sk-line w-52" data-v-987f1b95></span><span class="sk-line w-32" data-v-987f1b95></span></div></div>', 2)
                ])])) : le.value ? (t(), s("p", Gl, o(le.value), 1)) : me.value ? (t(), s("p", Rl, o(me.value), 1)) : E.value.length ? k("", !0) : (t(), s("p", Ml, "没有找到未关闭的 Pull Request。")),
                (t(!0), s(B, null, te(E.value, (G) => (t(), s("a", {
                  key: G.html_url,
                  class: "list-row",
                  href: z(G.html_url),
                  target: "_blank",
                  rel: "noopener noreferrer"
                }, [
                  e("span", Al, [
                    ue($e, {
                      name: "git-pull-request",
                      size: 14
                    })
                  ]),
                  e("span", Ll, [
                    e("strong", null, o(G.title), 1),
                    e("small", null, [
                      e("span", Dl, o(We(G)), 1),
                      e("span", null, "#" + o(G.number), 1),
                      G.updated_at ? (t(), s(B, { key: 0 }, [
                        Z(" · 更新于 " + o(De(G.updated_at)), 1)
                      ], 64)) : k("", !0)
                    ])
                  ]),
                  e("span", Hl, o(G.comments || 0) + " 条评论 ↗", 1)
                ], 8, Tl))), 128))
              ])
            ])
          ], 512), [
            [nt, !b.showResults]
          ])
        ]),
        e("aside", xl, [
          e("section", El, [
            e("div", Il, [
              d[27] || (d[27] = e("div", null, [
                e("h3", null, "最近更新的仓库"),
                e("small", null, "GitHub 公开仓库")
              ], -1)),
              e("button", {
                type: "button",
                onClick: d[4] || (d[4] = (G) => u("channel", "repos"))
              }, "全部 →")
            ]),
            pe.value ? (t(), s("div", Ul, [...d[28] || (d[28] = [
              kt('<div class="skeleton-row" data-v-987f1b95><i class="sk-dot sm" data-v-987f1b95></i><div class="sk-lines" data-v-987f1b95><span class="sk-line w-70" data-v-987f1b95></span><span class="sk-line w-45" data-v-987f1b95></span></div></div><div class="skeleton-row" data-v-987f1b95><i class="sk-dot sm" data-v-987f1b95></i><div class="sk-lines" data-v-987f1b95><span class="sk-line w-60" data-v-987f1b95></span><span class="sk-line w-40" data-v-987f1b95></span></div></div><div class="skeleton-row" data-v-987f1b95><i class="sk-dot sm" data-v-987f1b95></i><div class="sk-lines" data-v-987f1b95><span class="sk-line w-65" data-v-987f1b95></span><span class="sk-line w-35" data-v-987f1b95></span></div></div>', 3)
            ])])) : le.value ? (t(), s("p", Nl, o(le.value), 1)) : he.value ? (t(), s("p", Pl, o(he.value), 1)) : O.value.length ? (t(), s("div", Fl, [
              (t(!0), s(B, null, te(O.value, (G) => (t(), s("button", {
                key: G.full_name,
                type: "button",
                class: "repo-row",
                onClick: (we) => a(_t).open(G.full_name, void 0, G)
              }, [
                e("span", {
                  class: "repo-lang-dot",
                  style: lt({ background: A(G.language) }),
                  title: G.language || "仓库"
                }, null, 12, zl),
                e("span", Bl, [
                  e("strong", null, [
                    g(G.full_name).owner ? (t(), s("span", ql, o(g(G.full_name).owner) + "/", 1)) : k("", !0),
                    Z(o(g(G.full_name).name), 1)
                  ]),
                  e("small", null, [
                    Z(o(G.language || "仓库") + " ", 1),
                    G.stargazers_count ? (t(), s(B, { key: 0 }, [
                      Z(" · ★ " + o(G.stargazers_count), 1)
                    ], 64)) : k("", !0),
                    G.updated_at ? (t(), s(B, { key: 1 }, [
                      Z(" · " + o(De(G.updated_at)), 1)
                    ], 64)) : k("", !0)
                  ])
                ])
              ], 8, jl))), 128))
            ])) : (t(), s("p", Ol, "暂无公开仓库。"))
          ]),
          e("section", Wl, [
            d[37] || (d[37] = e("div", { class: "side-heading" }, [
              e("div", null, [
                e("h3", null, "快捷入口"),
                e("small", null, "你的 GitHub 工作台")
              ])
            ], -1)),
            e("div", Yl, [
              e("button", {
                type: "button",
                onClick: d[5] || (d[5] = (G) => u("channel", "stars"))
              }, [
                e("span", Vl, [
                  e("i", Kl, [
                    ue($e, {
                      name: "star",
                      size: 14
                    })
                  ]),
                  d[29] || (d[29] = Z(" Star 收藏 ", -1))
                ]),
                d[30] || (d[30] = e("span", { class: "quick-arrow" }, "→", -1))
              ]),
              e("button", {
                type: "button",
                onClick: d[6] || (d[6] = (G) => u("channel", "trending"))
              }, [
                e("span", Xl, [
                  e("i", Ql, [
                    ue($e, {
                      name: "flame",
                      size: 14
                    })
                  ]),
                  d[31] || (d[31] = Z(" 开源发现 ", -1))
                ]),
                d[32] || (d[32] = e("span", { class: "quick-arrow" }, "→", -1))
              ]),
              e("button", {
                type: "button",
                onClick: d[7] || (d[7] = (G) => u("notifications"))
              }, [
                e("span", Jl, [
                  e("i", Zl, [
                    ue($e, {
                      name: "bell",
                      size: 14
                    })
                  ]),
                  d[33] || (d[33] = Z(" GitHub 通知 ", -1))
                ]),
                d[34] || (d[34] = e("span", { class: "quick-arrow" }, "→", -1))
              ]),
              e("button", {
                type: "button",
                onClick: d[8] || (d[8] = (G) => u("settings", G.currentTarget))
              }, [
                e("span", er, [
                  e("i", tr, [
                    ue($e, {
                      name: "settings",
                      size: 14
                    })
                  ]),
                  d[35] || (d[35] = Z(" 账号设置 ", -1))
                ]),
                d[36] || (d[36] = e("span", { class: "quick-arrow" }, "→", -1))
              ])
            ])
          ])
        ])
      ])
    ]));
  }
}), ar = /* @__PURE__ */ Ue(or, [["__scopeId", "data-v-987f1b95"]]);
function nr(b) {
  const r = b.subject?.url, l = b.repository?.html_url || "https://github.com";
  if (!r) return l;
  const u = b.subject?.type;
  return u === "Issue" ? r.replace("https://api.github.com/repos/", "https://github.com/") : u === "PullRequest" ? r.replace("https://api.github.com/repos/", "https://github.com/").replace("/pulls/", "/pull/") : u === "Release" ? r.replace("https://api.github.com/repos/", "https://github.com/").replace("/releases/", "/releases/tag/") : r.replace("https://api.github.com/repos/", "https://github.com/");
}
function lr(b) {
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
const Y = Xe({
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
        formattedTime: lr(h.updated_at),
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
        htmlUrl: nr(h)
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
}, L = Xe({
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
function rr(b) {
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
function Gt(b) {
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
function Ot(b) {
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
async function ir(b, r) {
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
async function ur(b, r, l, u) {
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
    let M = 0;
    const C = ($.comments?.nodes || []).map((T) => {
      const y = T.replies?.nodes || [];
      M += y.length;
      const D = y.map((x) => ({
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
        reactions: Gt(x.reactionGroups)
      }));
      return {
        id: T.id,
        author: {
          login: T.author?.login || "匿名",
          avatarUrl: T.author?.avatarUrl || "",
          association: ht(T.authorAssociation)
        },
        createdAt: T.createdAt,
        formattedTime: pt(T.createdAt),
        body: T.body || "",
        bodyHtml: T.bodyHTML || (T.body ? qe.renderMarkdown(T.body) : "<p>（评论内容为空）</p>"),
        reactions: Gt(T.reactionGroups),
        replies: D
      };
    }), V = $.body || "", H = $.bodyHTML && $.bodyHTML.trim().length > 10 ? $.bodyHTML : V ? qe.renderMarkdown(V) : "<p>（主贴内容为空）</p>";
    return {
      title: $.title,
      number: l,
      state: "discussion",
      category: $.category ? {
        name: $.category.name,
        emoji: rr($.category.emoji)
      } : void 0,
      author: {
        login: $.author?.login || "未知",
        avatarUrl: $.author?.avatarUrl || "",
        association: ht($.authorAssociation)
      },
      createdAt: $.createdAt,
      formattedTime: pt($.createdAt),
      body: V,
      bodyHtml: H,
      htmlUrl: $.url,
      commentsCount: $.comments?.totalCount || C.length,
      totalRepliesCount: M,
      comments: C,
      reactions: Gt($.reactionGroups)
    };
  } catch {
    return null;
  }
}
let Ft = 0;
function jt(b) {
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
const Mt = {
  async open(b) {
    const r = ++Ft, l = () => r !== Ft || !L.isOpen;
    L.isOpen = !0, L.loading = !0, L.error = "", L.data = null, L.notificationItem = b;
    const u = K.token?.trim() || "", p = {
      ...rt(u),
      Accept: "application/vnd.github.html+json",
      "X-GitHub-Api-Version": "2022-11-28"
    };
    try {
      const h = b.subject?.url, S = b.subject?.type, $ = b.repository?.fullName || "", [M, C] = $.split("/"), V = h?.match(/\/(\d+)$/), H = V ? Number(V[1]) : void 0;
      if (S === "Discussion" && M && C && H) {
        const T = await ur(M, C, H, u);
        if (l()) return;
        if (T) {
          const y = (T.comments || []).map((D) => ({
            ...D,
            bodyHtml: dt(D.bodyHtml || ""),
            replies: D.replies?.map((x) => ({ ...x, bodyHtml: dt(x.bodyHtml || "") }))
          }));
          L.data = {
            notificationId: b.id,
            title: T.title || b.subject.title,
            number: H,
            state: "discussion",
            category: T.category,
            author: T.author || { login: b.repository.owner.login, avatarUrl: b.repository.owner.avatarUrl || "" },
            createdAt: T.createdAt || b.updatedAt,
            formattedTime: T.formattedTime || b.formattedTime,
            body: T.body || "",
            bodyHtml: dt(T.bodyHtml || (T.body ? qe.renderMarkdown(T.body) : "")),
            htmlUrl: T.htmlUrl || b.htmlUrl,
            commentsCount: T.commentsCount || 0,
            totalRepliesCount: T.totalRepliesCount || 0,
            comments: y,
            reactions: T.reactions || [],
            repositoryFullName: $,
            type: "Discussion"
          };
          return;
        }
      }
      if (jt(h)) {
        const T = await fetch(h, { headers: p, cache: "no-store" });
        if (l()) return;
        if (T.ok) {
          const y = await T.json();
          if (l()) return;
          let D = [];
          if (jt(y.comments_url) && y.comments > 0)
            try {
              const I = await fetch(`${y.comments_url}?per_page=50`, { headers: p, cache: "no-store" });
              if (l()) return;
              if (I.ok) {
                const O = await I.json();
                if (l()) return;
                Array.isArray(O) && (D = O.map((E) => {
                  const q = E.body_html || (E.body ? qe.renderMarkdown(E.body) : "");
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
                    bodyHtml: dt(q),
                    reactions: Ot(E.reactions)
                  };
                }));
              }
            } catch (I) {
              console.warn("[GitHubNotificationDetail] 拉取评论失败:", I);
            }
          if (l()) return;
          const x = y.body || "";
          let Q = y.body_html || "";
          if (!Q && x && (Q = await ir(x, u)), !Q && x && (Q = qe.renderMarkdown(x)), l()) return;
          L.data = {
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
            bodyHtml: dt(Q) || "<p style='color: var(--dim);'>（正文内容为空）</p>",
            htmlUrl: y.html_url || b.htmlUrl,
            commentsCount: typeof y.comments == "number" ? y.comments : D.length,
            comments: D,
            reactions: Ot(y.reactions),
            repositoryFullName: $,
            type: S || "Issue"
          };
          return;
        }
      }
      L.data = {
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
      console.warn("[GitHubNotificationDetail] 读取异常:", h), L.error = h?.message || "网络请求异常";
    } finally {
      L.loading = !1;
    }
  },
  close() {
    L.isOpen = !1, L.data = null, L.error = "";
  }
}, cr = { class: "vue-gh-notification-panel-wrapper" }, dr = { class: "gh-msg-header" }, pr = { class: "gh-msg-account" }, hr = { class: "gh-msg-octo-avatar" }, gr = { class: "gh-msg-subtitle" }, mr = {
  class: "gh-msg-tabs",
  role: "tablist"
}, fr = ["onClick"], vr = { class: "gh-msg-list" }, br = {
  key: 0,
  class: "gh-msg-loading"
}, yr = {
  key: 1,
  class: "gh-msg-error"
}, _r = {
  key: 2,
  class: "gh-msg-empty"
}, kr = ["onClick"], wr = { class: "gh-card-indicator-col" }, $r = {
  key: 0,
  class: "gh-unread-dot",
  title: "未读通知"
}, Cr = {
  key: 1,
  class: "gh-read-dot-placeholder"
}, Sr = { class: "gh-card-type-col" }, Gr = ["title"], Rr = { class: "gh-card-main-col" }, Mr = { class: "gh-card-repo-row" }, Tr = ["title"], Ar = { class: "gh-card-reason-tag" }, Lr = { class: "gh-card-time" }, Dr = ["title"], Hr = { class: "gh-card-footer-row" }, xr = { class: "gh-card-type-label" }, Er = ["onClick"], Ir = /* @__PURE__ */ Ie({
  __name: "GitHubNotificationPanel",
  setup(b) {
    const r = R(null), l = ie(() => [
      { kind: "all", label: "所有", count: Y.items.length },
      { kind: "unread", label: "未读", count: Y.items.filter((y) => y.unread).length },
      { kind: "mention", label: "提及", count: Y.items.filter((y) => y.reason === "mention").length },
      { kind: "author", label: "作者", count: Y.items.filter((y) => y.reason === "author").length },
      { kind: "ci", label: "CI 活动", count: Y.items.filter((y) => y.reason === "ci_activity" || y.subject.type === "CheckSuite").length }
    ]), u = ie(() => {
      const y = Y.items;
      switch (Y.activeKind) {
        case "unread":
          return y.filter((D) => D.unread);
        case "mention":
          return y.filter((D) => D.reason === "mention");
        case "author":
          return y.filter((D) => D.reason === "author");
        case "ci":
          return y.filter((D) => D.reason === "ci_activity" || D.subject.type === "CheckSuite");
        default:
          return y;
      }
    });
    function p(y, D) {
      if (D === "ci_activity" || y === "CheckSuite")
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
    function M() {
      Ke.close();
    }
    function C(y) {
      Mt.open(y);
    }
    function V(y) {
      Ke.openTarget(y);
    }
    function H(y) {
      if (!Y.isOpen) return;
      const D = y.target;
      !r.value?.contains(D) && !D?.closest("#gh-header-msg-center-btn") && Ke.close();
    }
    function T(y) {
      y.key === "Escape" && Y.isOpen && Ke.close();
    }
    return gt(() => {
      typeof window < "u" && (window.addEventListener("pointerdown", H), window.addEventListener("keydown", T));
    }), yt(() => {
      typeof window < "u" && (window.removeEventListener("pointerdown", H), window.removeEventListener("keydown", T));
    }), (y, D) => (t(), s("div", cr, [
      a(Y).isOpen ? (t(), s("section", {
        key: 0,
        ref_key: "panelRef",
        ref: r,
        class: "gh-notification-panel",
        role: "dialog",
        "aria-label": "GitHub 消息通知中心",
        onClick: D[0] || (D[0] = ne(() => {
        }, ["stop"]))
      }, [
        e("header", dr, [
          e("div", pr, [
            e("div", hr, [
              ue($e, {
                name: "github",
                size: 18
              })
            ]),
            e("div", null, [
              D[1] || (D[1] = e("h2", { class: "gh-msg-title" }, "GitHub 消息通知", -1)),
              e("p", gr, " 共 " + o(a(Y).items.length) + " 条通知 · " + o(a(Y).unreadCount) + " 条未读（完整保留不标记） ", 1)
            ])
          ]),
          D[2] || (D[2] = e("span", { class: "grow" }, null, -1)),
          e("button", {
            type: "button",
            class: "gh-panel-btn",
            title: "在 GitHub 网页版查看通知列表",
            onClick: S
          }, [
            ue($e, {
              name: "external-link",
              size: 14
            })
          ]),
          e("button", {
            type: "button",
            class: "gh-panel-btn",
            title: "重新拉取最新 GitHub 消息通知",
            onClick: $
          }, [
            ue($e, {
              name: "refresh",
              size: 14,
              spin: a(Y).loading
            }, null, 8, ["spin"])
          ]),
          e("button", {
            type: "button",
            class: "gh-panel-btn close-btn",
            title: "关闭通知中心",
            onClick: M
          }, [
            ue($e, {
              name: "close",
              size: 14
            })
          ])
        ]),
        e("nav", mr, [
          (t(!0), s(B, null, te(l.value, (x) => (t(), s("button", {
            key: x.kind,
            type: "button",
            class: X(["gh-msg-tab", { active: a(Y).activeKind === x.kind }]),
            onClick: (Q) => a(Y).activeKind = x.kind
          }, [
            Z(o(x.label) + " ", 1),
            x.count > 0 ? (t(), s("span", {
              key: 0,
              class: X(["gh-tab-pill", { "is-unread-pill": x.kind === "unread" }])
            }, o(x.count), 3)) : k("", !0)
          ], 10, fr))), 128))
        ]),
        e("div", vr, [
          a(Y).loading && !a(Y).items.length ? (t(), s("div", br, [...D[3] || (D[3] = [
            e("div", { class: "gh-msg-spinner" }, null, -1),
            e("span", null, "正在拉取 GitHub 全量消息通知…", -1)
          ])])) : a(Y).error ? (t(), s("div", yr, [
            D[4] || (D[4] = e("span", { class: "error-icon" }, "⚠️", -1)),
            e("p", null, o(a(Y).error), 1),
            e("button", {
              type: "button",
              class: "gh-retry-btn",
              onClick: $
            }, "重试")
          ])) : u.value.length === 0 ? (t(), s("div", _r, [...D[5] || (D[5] = [
            e("span", { class: "empty-emoji" }, "☕", -1),
            e("strong", null, "当前分类下暂无相关通知", -1),
            e("small", null, "你参与或关注的项目在 GitHub 上产生动态时会汇聚在此", -1)
          ])])) : (t(!0), s(B, { key: 3 }, te(u.value, (x) => (t(), s("article", {
            key: x.id,
            class: X(["gh-notification-card", { "is-unread": x.unread }]),
            title: "点击打开通知详情预览抽屉",
            onClick: (Q) => C(x)
          }, [
            e("div", wr, [
              x.unread ? (t(), s("span", $r)) : (t(), s("span", Cr))
            ]),
            e("div", Sr, [
              e("span", {
                class: "gh-type-badge",
                title: x.subject.type
              }, o(p(x.subject.type, x.reason)), 9, Gr)
            ]),
            e("div", Rr, [
              e("div", Mr, [
                e("span", {
                  class: "gh-card-repo-name",
                  title: x.repository.fullName
                }, o(x.repository.fullName), 9, Tr),
                e("span", Ar, o(h(x.reason)), 1),
                e("time", Lr, o(x.formattedTime), 1)
              ]),
              e("h4", {
                class: "gh-card-subject-title",
                title: x.subject.title
              }, o(x.subject.title), 9, Dr),
              e("div", Hr, [
                e("span", xr, o(x.subject.type), 1),
                e("span", {
                  class: "gh-card-jump-hint",
                  title: "直接在 GitHub 网页打开",
                  onClick: ne((Q) => V(x), ["stop"])
                }, "在网页打开 ↗", 8, Er)
              ])
            ])
          ], 10, kr))), 128))
        ])
      ], 512)) : k("", !0)
    ]));
  }
}), Ur = /* @__PURE__ */ Ue(Ir, [["__scopeId", "data-v-07beb603"]]), Nr = {
  key: 0,
  class: "gh-nonmodal-backdrop"
}, Pr = ["aria-label"], Or = { class: "gh-modal-title-wrap" }, Fr = { class: "gh-modal-octo-icon" }, jr = ["href"], zr = { class: "gh-owner" }, Br = { class: "gh-name" }, qr = {
  key: 1,
  class: "gh-modal-repo-name"
}, Wr = { class: "gh-name" }, Yr = { class: "gh-modal-actions" }, Vr = { class: "gh-modal-content" }, Kr = {
  key: 0,
  class: "gh-content-loading"
}, Xr = {
  key: 1,
  class: "gh-content-error"
}, Qr = { class: "error-icon" }, Jr = { class: "gh-discussion-title-header" }, Zr = { class: "gh-discussion-h1" }, ei = {
  key: 0,
  class: "gh-discussion-num"
}, ti = { class: "gh-discussion-sub-meta" }, si = {
  key: 0,
  class: "gh-category-pill"
}, oi = {
  key: 0,
  class: "cat-emoji"
}, ai = {
  key: 1,
  class: "gh-category-pill"
}, ni = { class: "gh-sub-author" }, li = { class: "gh-sub-verb" }, ri = {
  key: 2,
  class: "gh-sub-comments-count"
}, ii = { class: "gh-op-post-card" }, ui = { class: "gh-op-post-head" }, ci = { class: "gh-op-author-left" }, di = ["src"], pi = { class: "gh-op-meta" }, hi = { class: "gh-op-name-row" }, gi = { class: "gh-op-name" }, mi = {
  key: 0,
  class: "gh-role-pill"
}, fi = { class: "gh-op-time" }, vi = ["innerHTML"], bi = {
  key: 0,
  class: "gh-reactions-bar"
}, yi = { class: "rx-emoji" }, _i = { class: "rx-count" }, ki = {
  key: 0,
  class: "gh-comments-block"
}, wi = { class: "gh-comments-header" }, $i = { class: "gh-comments-count-pill" }, Ci = { class: "gh-comments-feed" }, Si = { class: "gh-comment-head" }, Gi = ["src"], Ri = { class: "gh-comment-meta" }, Mi = { class: "gh-comment-author" }, Ti = {
  key: 0,
  class: "gh-role-pill small"
}, Ai = { class: "gh-comment-time" }, Li = ["innerHTML"], Di = {
  key: 0,
  class: "gh-reactions-bar comment-rx"
}, Hi = { class: "rx-emoji" }, xi = { class: "rx-count" }, Ei = {
  key: 1,
  class: "gh-comment-replies-thread"
}, Ii = { class: "gh-replies-thread-title" }, Ui = { class: "gh-reply-head" }, Ni = ["src"], Pi = { class: "gh-reply-meta" }, Oi = { class: "gh-reply-author" }, Fi = {
  key: 0,
  class: "gh-role-pill tiny"
}, ji = { class: "gh-reply-time" }, zi = ["innerHTML"], Bi = {
  key: 0,
  class: "gh-reactions-bar reply-rx"
}, qi = { class: "rx-emoji" }, Wi = { class: "rx-count" }, Yi = {
  key: 1,
  class: "gh-no-comments"
}, Vi = /* @__PURE__ */ Ie({
  __name: "GitHubNotificationDetailDrawer",
  setup(b) {
    const r = ps({ role: "modal", active: !0, radius: 12 }), l = R(null), u = R(null);
    let p = null;
    const h = R(null);
    let S = !1, $ = 0, M = 0, C = 0, V = 0, H = () => {
    };
    const T = ie(() => (L.data?.repositoryFullName || L.notificationItem?.repository.fullName || "").split("/")[0] || ""), y = ie(() => {
      const F = L.data?.repositoryFullName || L.notificationItem?.repository.fullName || "";
      return F.split("/")[1] || F;
    }), D = ie(() => {
      if (!L.data) return "";
      const F = L.data.bodyHtml?.trim() || "";
      if (F.length > 20) return F;
      const P = L.data.body?.trim() || "";
      return P.length > 0 ? qe.renderMarkdown(P) : "<p style='color: var(--muted);'>（主贴正文内容为空）</p>";
    }), x = ie(() => h.value ? {
      position: "fixed",
      left: `${h.value.x}px`,
      top: `${h.value.y}px`,
      transform: "none"
    } : {});
    ve(
      () => L.isOpen,
      (F) => {
        F && (h.value = null, wt(() => {
          u.value && (u.value.scrollTop = 0);
        }));
      }
    ), ve(
      () => L.data,
      (F) => {
        F && wt(() => {
          u.value && (u.value.scrollTop = 0);
        });
      }
    );
    function Q(F) {
      if (F.target.closest("button, a, input")) return;
      H();
      const P = l.value;
      if (!P || !L.isOpen) return;
      S = !0;
      const N = P.getBoundingClientRect();
      C = N.left, V = N.top, $ = F.clientX, M = F.clientY, h.value = { x: C, y: V };
      const J = (re) => {
        if (!S) return;
        const ae = re.clientX - $, _e = re.clientY - M;
        h.value = {
          x: Math.max(10, Math.min(window.innerWidth - 100, C + ae)),
          y: Math.max(10, Math.min(window.innerHeight - 80, V + _e))
        };
      }, ce = () => {
        S = !1, window.removeEventListener("mousemove", J), window.removeEventListener("mouseup", ce);
      };
      H = ce, window.addEventListener("mousemove", J), window.addEventListener("mouseup", ce);
    }
    function I() {
      Mt.close();
    }
    function O(F) {
      try {
        const P = new URL(F);
        return P.protocol === "https:" || P.protocol === "http:";
      } catch {
        return !1;
      }
    }
    function E() {
      const F = L.data?.htmlUrl || L.notificationItem?.htmlUrl;
      F && O(F) && typeof window < "u" && window.open(F, "_blank", "noopener,noreferrer");
    }
    function q(F) {
      const N = F.target?.closest("a");
      N && N.href && O(N.href) && (F.preventDefault(), F.stopPropagation(), window.open(N.href, "_blank", "noopener,noreferrer"));
    }
    function pe() {
      L.notificationItem && Mt.open(L.notificationItem);
    }
    function de(F) {
      switch (F) {
        case "Discussion":
          return "message-square";
        case "Issue":
          return "alert-triangle";
        case "PullRequest":
          return "git-pull-request";
        case "Release":
          return "tag";
        case "CheckSuite":
          return "zap";
        default:
          return "github";
      }
    }
    function le(F) {
      switch (F) {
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
          return F || "通知详情";
      }
    }
    function he(F) {
      switch (F) {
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
          return F || "";
      }
    }
    function me(F) {
      F.key === "Escape" && L.isOpen && I();
    }
    return gt(() => {
      Qt(), window.addEventListener("keydown", me);
    }), ve(
      () => [L.isOpen, L.data],
      async ([F]) => {
        p?.(), p = null, F && (await wt(), u.value && (p = hs(u.value)));
      },
      { immediate: !0 }
    ), yt(() => {
      p?.(), p = null, window.removeEventListener("keydown", me), H();
    }), (F, P) => (t(), Re(Tt, { to: "body" }, [
      a(L).isOpen ? (t(), s("div", Nr, [
        e("div", {
          ref_key: "windowRef",
          ref: l,
          class: X(["gh-nonmodal-window", a(r).class]),
          style: lt([a(r).style, x.value]),
          role: "dialog",
          "aria-modal": "false",
          "aria-label": a(L).data?.title || "GitHub 详情"
        }, [
          e("header", {
            class: "gh-modal-header",
            onMousedown: Q
          }, [
            e("div", Or, [
              e("span", Fr, [
                ue($e, {
                  name: de(a(L).data?.type || a(L).notificationItem?.subject.type),
                  size: 17
                }, null, 8, ["name"])
              ]),
              a(L).data?.htmlUrl || a(L).notificationItem?.htmlUrl ? (t(), s("a", {
                key: 0,
                href: a(L).data?.htmlUrl || a(L).notificationItem?.htmlUrl,
                target: "_blank",
                rel: "noreferrer",
                class: "gh-modal-repo-name",
                title: "在 GitHub 新标签页打开原帖"
              }, [
                e("span", zr, o(T.value), 1),
                P[0] || (P[0] = e("span", { class: "gh-sep" }, "/", -1)),
                e("strong", Br, o(y.value), 1),
                P[1] || (P[1] = e("span", { class: "gh-external-arrow" }, "↗", -1))
              ], 8, jr)) : (t(), s("span", qr, [
                e("strong", Wr, o(a(L).data?.repositoryFullName || "GitHub 详情"), 1)
              ]))
            ]),
            e("div", Yr, [
              a(L).data?.state ? (t(), s("span", {
                key: 0,
                class: X(["gh-detail-state-pill", a(L).data.state])
              }, o(he(a(L).data.state)), 3)) : k("", !0),
              a(L).data?.htmlUrl || a(L).notificationItem?.htmlUrl ? (t(), s("button", {
                key: 1,
                type: "button",
                class: "gh-btn gh-btn-action",
                title: "在 GitHub 网页中打开原帖",
                onClick: E
              }, " 在网页打开 ↗ ")) : k("", !0),
              e("button", {
                type: "button",
                class: "gh-btn gh-btn-close",
                title: "关闭视窗 (Esc)",
                "aria-label": "关闭视窗",
                onClick: I
              }, [
                ue($e, {
                  name: "close",
                  size: 14
                })
              ])
            ])
          ], 32),
          e("div", Vr, [
            a(L).loading ? (t(), s("div", Kr, [
              P[2] || (P[2] = e("div", { class: "gh-loading-spinner" }, null, -1)),
              e("span", null, "正在获取并排版 " + o(a(L).notificationItem?.repository.fullName) + " 的贴子详情与对话流 …", 1)
            ])) : a(L).error ? (t(), s("div", Xr, [
              e("span", Qr, [
                ue($e, {
                  name: "alert-triangle",
                  size: 24
                })
              ]),
              e("p", null, o(a(L).error), 1),
              e("div", { class: "error-actions" }, [
                e("button", {
                  type: "button",
                  class: "gh-btn",
                  onClick: pe
                }, "重试"),
                e("button", {
                  type: "button",
                  class: "gh-btn gh-btn-action",
                  onClick: E
                }, "在 GitHub 打开 ↗")
              ])
            ])) : a(L).data ? (t(), s("div", {
              key: 2,
              ref_key: "scrollContainerRef",
              ref: u,
              class: "gh-detail-scrollable",
              onClick: q
            }, [
              e("div", Jr, [
                e("h1", Zr, [
                  Z(o(a(L).data.title) + " ", 1),
                  a(L).data.number ? (t(), s("span", ei, "#" + o(a(L).data.number), 1)) : k("", !0)
                ]),
                e("div", ti, [
                  a(L).data.category ? (t(), s("span", si, [
                    a(L).data.category.emoji ? (t(), s("span", oi, o(a(L).data.category.emoji), 1)) : k("", !0),
                    e("span", null, o(a(L).data.category.name), 1)
                  ])) : (t(), s("span", ai, o(le(a(L).data.type)), 1)),
                  e("span", ni, o(a(L).data.author.login), 1),
                  e("span", li, "发布于 " + o(a(L).data.formattedTime), 1),
                  a(L).data.commentsCount ? (t(), s("span", ri, [
                    Z(" · " + o(a(L).data.commentsCount) + " 条讨论主题 ", 1),
                    a(L).data.totalRepliesCount ? (t(), s(B, { key: 0 }, [
                      Z(" （含 " + o(a(L).data.totalRepliesCount) + " 条互动对话） ", 1)
                    ], 64)) : k("", !0)
                  ])) : k("", !0)
                ])
              ]),
              e("article", ii, [
                e("div", ui, [
                  e("div", ci, [
                    e("img", {
                      class: "gh-op-avatar",
                      src: a(L).data.author.avatarUrl || "assets/icon-48.png",
                      alt: "",
                      loading: "lazy"
                    }, null, 8, di),
                    e("div", pi, [
                      e("div", hi, [
                        e("strong", gi, o(a(L).data.author.login), 1),
                        a(L).data.author.association ? (t(), s("span", mi, o(a(L).data.author.association), 1)) : k("", !0)
                      ]),
                      e("time", fi, o(a(L).data.formattedTime), 1)
                    ])
                  ]),
                  P[3] || (P[3] = e("span", { class: "gh-op-badge" }, "楼主", -1))
                ]),
                P[4] || (P[4] = e("div", { class: "gh-op-divider" }, null, -1)),
                e("div", {
                  class: "gh-post-markdown markdown-rendered",
                  innerHTML: D.value
                }, null, 8, vi),
                a(L).data.reactions?.length ? (t(), s("div", bi, [
                  (t(!0), s(B, null, te(a(L).data.reactions, (N) => (t(), s("span", {
                    key: N.emoji,
                    class: "gh-reaction-pill"
                  }, [
                    e("span", yi, o(N.emoji), 1),
                    e("span", _i, o(N.count), 1)
                  ]))), 128))
                ])) : k("", !0)
              ]),
              a(L).data.comments.length ? (t(), s("div", ki, [
                e("div", wi, [
                  P[5] || (P[5] = e("strong", null, "💬 讨论回复与对话流", -1)),
                  e("span", $i, [
                    Z(o(a(L).data.commentsCount) + " 条主题 ", 1),
                    a(L).data.totalRepliesCount ? (t(), s(B, { key: 0 }, [
                      Z(" · " + o(a(L).data.totalRepliesCount) + " 条楼内对话 ", 1)
                    ], 64)) : k("", !0)
                  ])
                ]),
                e("div", Ci, [
                  (t(!0), s(B, null, te(a(L).data.comments, (N) => (t(), s("div", {
                    key: N.id,
                    class: "gh-comment-item-card"
                  }, [
                    e("div", Si, [
                      e("img", {
                        class: "gh-comment-avatar",
                        src: N.author.avatarUrl || "assets/icon-48.png",
                        alt: "",
                        loading: "lazy"
                      }, null, 8, Gi),
                      e("div", Ri, [
                        e("span", Mi, o(N.author.login), 1),
                        N.author.association ? (t(), s("span", Ti, o(N.author.association), 1)) : k("", !0),
                        e("time", Ai, o(N.formattedTime), 1)
                      ])
                    ]),
                    P[6] || (P[6] = e("div", { class: "gh-op-divider" }, null, -1)),
                    e("div", {
                      class: "gh-post-markdown markdown-rendered",
                      innerHTML: N.bodyHtml
                    }, null, 8, Li),
                    N.reactions?.length ? (t(), s("div", Di, [
                      (t(!0), s(B, null, te(N.reactions, (J) => (t(), s("span", {
                        key: J.emoji,
                        class: "gh-reaction-pill"
                      }, [
                        e("span", Hi, o(J.emoji), 1),
                        e("span", xi, o(J.count), 1)
                      ]))), 128))
                    ])) : k("", !0),
                    N.replies?.length ? (t(), s("div", Ei, [
                      e("div", Ii, [
                        e("span", null, "💬 " + o(N.replies.length) + " 条回复对话", 1)
                      ]),
                      (t(!0), s(B, null, te(N.replies, (J) => (t(), s("div", {
                        key: J.id,
                        class: "gh-reply-item-card"
                      }, [
                        e("div", Ui, [
                          e("img", {
                            class: "gh-reply-avatar",
                            src: J.author.avatarUrl || "assets/icon-48.png",
                            alt: "",
                            loading: "lazy"
                          }, null, 8, Ni),
                          e("div", Pi, [
                            e("strong", Oi, o(J.author.login), 1),
                            J.author.association ? (t(), s("span", Fi, o(J.author.association), 1)) : k("", !0),
                            e("time", ji, o(J.formattedTime), 1)
                          ])
                        ]),
                        e("div", {
                          class: "gh-post-markdown gh-reply-markdown markdown-rendered",
                          innerHTML: J.bodyHtml
                        }, null, 8, zi),
                        J.reactions?.length ? (t(), s("div", Bi, [
                          (t(!0), s(B, null, te(J.reactions, (ce) => (t(), s("span", {
                            key: ce.emoji,
                            class: "gh-reaction-pill"
                          }, [
                            e("span", qi, o(ce.emoji), 1),
                            e("span", Wi, o(ce.count), 1)
                          ]))), 128))
                        ])) : k("", !0)
                      ]))), 128))
                    ])) : k("", !0)
                  ]))), 128))
                ])
              ])) : (t(), s("div", Yi, [...P[7] || (P[7] = [
                e("span", null, "暂无后续讨论回复 · 可点击右上角直达 GitHub 原帖留言", -1)
              ])]))
            ], 512)) : k("", !0)
          ])
        ], 14, Pr)
      ])) : k("", !0)
    ]));
  }
}), Ki = /* @__PURE__ */ Ue(Vi, [["__scopeId", "data-v-12dc9abb"]]), Xi = [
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
], Qi = ["inert"], Ji = {
  key: 0,
  class: "muted small",
  role: "status"
}, Zi = {
  class: "gh-main-pane",
  id: "gh-pane-main"
}, eu = {
  class: "gh-bili-sidebar fo-bili-sidebar",
  id: "gh-bili-sidebar"
}, tu = ["title"], su = { class: "fo-sidebar-toggle-title" }, ou = {
  key: 0,
  class: "fo-sidebar-toggle-pill"
}, au = ["aria-expanded", "title"], nu = { class: "fo-sidebar-toggle-chevron" }, lu = {
  key: 0,
  class: "fo-sidebar-features-wrap"
}, ru = { class: "fo-sidebar-sub-wrap" }, iu = { class: "fo-sidebar-sub-wrap" }, uu = ["title"], cu = { class: "fo-sidebar-sub-main" }, du = { class: "fo-sidebar-sub-text" }, pu = { class: "fo-sidebar-sub-wrap fo-sidebar-following-wrap" }, hu = ["title"], gu = { class: "fo-sidebar-sub-main" }, mu = { class: "fo-sidebar-sub-text" }, fu = { class: "fo-sidebar-sub-wrap fo-sidebar-cache-wrap" }, vu = ["title"], bu = { class: "fo-sidebar-sub-main" }, yu = { class: "fo-sidebar-sub-text" }, _u = { class: "fo-sidebar-sub-wrap fo-sidebar-repos-wrap" }, ku = ["title"], wu = { class: "fo-sidebar-sub-main" }, $u = { class: "fo-sidebar-sub-text" }, Cu = { class: "gh-bili-sidebar-head" }, Su = { style: { "font-size": "13px", display: "flex", "align-items": "center", gap: "6px" } }, Gu = { style: { color: "var(--dim)", "font-size": "9.5px" } }, Ru = ["title", "aria-label"], Mu = {
  class: "gh-bili-folder-list",
  id: "gh-folder-list"
}, Tu = {
  class: "gh-bili-main",
  id: "gh-bili-main"
}, Au = { class: "card-fullscreen-gh-search" }, Lu = ["title"], Du = { class: "gh-mode-icon" }, Hu = { class: "gh-mode-text" }, xu = ["placeholder"], Eu = ["title"], Iu = { class: "gh-search-rule-icon" }, Uu = { class: "gh-search-rule-text" }, Nu = ["title"], Pu = {
  class: "gh-bili-hero",
  id: "gh-hero"
}, Ou = {
  class: "card-fullscreen-gh-search gh-hero-search-box-wrap",
  id: "gh-head-search-wrap"
}, Fu = ["title"], ju = {
  id: "gh-mode-icon",
  class: "gh-mode-icon"
}, zu = {
  id: "gh-mode-text",
  class: "gh-mode-text"
}, Bu = ["placeholder"], qu = ["title"], Wu = { class: "gh-search-rule-icon" }, Yu = { class: "gh-search-rule-text" }, Vu = ["title"], Ku = ["title"], Xu = { class: "gh-header-msg-label" }, Qu = {
  key: 0,
  class: "gh-header-msg-badge"
}, Ju = { class: "gh-settings-anchor" }, Zu = ["aria-expanded", "aria-label", "title"], ec = {
  id: "vue-github-repositories-root",
  style: { flex: "1", "min-height": "0", display: "flex", "flex-direction": "column" }
}, Rt = "lw-github-active-channel", tc = /* @__PURE__ */ Ie({
  __name: "GitHubWorkspaceCard",
  setup(b) {
    const r = xt(() => import("./GitHubSettingsModal-CNZjNnfA.js")), l = xt(() => import("./LauncherBookGuideDialog-CzommsHA.js")), { style: u, media: p } = gs("github"), { active: h } = Wt("card-github", "/github.html");
    let S = 0, $ = !1, M;
    const C = R("");
    function V() {
      try {
        const z = sessionStorage.getItem(Rt);
        if (z === "dashboard" || z === "stars" || z === "trending" || z === "awesome" || z === "repos")
          return z;
      } catch {
      }
      return "dashboard";
    }
    const H = R(V());
    H.value === "trending" && $t.switchTab("trending"), ve(() => h.value && H.value === "stars", (z) => K.setAiViewActive(z), { immediate: !0, flush: "sync" });
    const T = R(!1), y = R("local"), D = R(""), x = R(""), Q = R(0), I = R("fuzzy"), O = R(null), E = R(!1), q = R(!1);
    ve(h, (z) => {
      z || (q.value = !1);
    });
    const pe = R(0);
    function de() {
      h.value && (E.value = !0, ++pe.value);
    }
    const le = R(!1);
    ve(E, (z) => {
      z && (le.value = !0);
    });
    const he = R(null), me = R(0);
    function F(z) {
      he.value = z || document.getElementById("gh-sidebar-stars-btn"), E.value = !0;
    }
    let P = 0;
    function N(z) {
      if (z === "dashboard" && (O.value = null), H.value = z, z !== "search")
        try {
          sessionStorage.setItem(Rt, z);
        } catch {
        }
      z === "trending" ? $t.switchTab("trending") : $t.switchTab("stars");
    }
    function J() {
      H.value = "stars";
      try {
        sessionStorage.setItem(Rt, "stars");
      } catch {
      }
    }
    const ce = ie(() => [
      { id: "exact", icon: "🎯", name: U("search.rule.exact"), desc: U("search.rule.exactDesc") },
      { id: "fuzzy", icon: "🔍", name: U("search.rule.fuzzy"), desc: U("search.rule.fuzzyDesc") },
      { id: "topic", icon: "🏷️", name: U("search.rule.topic"), desc: U("search.rule.topicDesc") },
      { id: "smart", icon: "✨", name: U("search.rule.smart"), desc: U("search.rule.smartDesc") }
    ]), re = R(K.searchRule || "exact"), ae = ie(() => ce.value.find((z) => z.id === re.value) || ce.value[0]);
    function _e() {
      const z = K.cycleSearchRule();
      re.value = z;
    }
    const ke = ie(() => y.value === "global" ? U("github.searchGlobalPlaceholder") : U("github.searchLocalPlaceholder", { rule: ae.value.name }));
    function Le() {
      clearTimeout(P), !(!h.value || y.value !== "local") && (P = window.setTimeout(() => K.setSearchQuery(D.value.trim().toLowerCase()), 180));
    }
    function Ne() {
      y.value = y.value === "local" ? "global" : "local", y.value === "local" && Le();
    }
    function xe() {
      O.value = null, D.value = "", clearTimeout(P), K.resetLocalSearch();
    }
    function Pe(z, w) {
      const W = z.trim();
      W && (clearTimeout(P), x.value = W, I.value = w, Q.value++, y.value = "global", D.value = W, N("dashboard"), O.value = "global");
    }
    function je() {
      const z = D.value.trim();
      y.value === "local" ? (clearTimeout(P), K.setSearchQuery(z.toLowerCase())) : z && Pe(z, "fuzzy");
    }
    ve(() => [h.value, cs.github?.id], ([z, w]) => {
      if (!z || !w) return;
      const W = us("github");
      W && Pe(W.keyword, K.searchRule || "exact");
    }, { immediate: !0 });
    function De() {
      D.value.trim() && (y.value === "local" ? (clearTimeout(P), K.setSearchQuery(D.value.trim().toLowerCase()), O.value = "local") : je());
    }
    function He() {
      ++me.value, ++S, $ = !0, C.value = "";
    }
    ve(h, async (z) => {
      if (clearTimeout(P), !z) return;
      const w = ++S;
      if ((!M || M.signal.aborted) && (M = new AbortController(), K.setRepositoryViewSignal(M.signal)), $) {
        await K.resumeRepositoryReads();
        return;
      }
      if (K.repos.length || K.loadingAllStars || K.loadingPage) {
        $ = !0;
        return;
      }
      try {
        const W = await Lt();
        if (w !== S || M.signal.aborted) return;
        $ = !0, await K.loadGitHub(W.ghUser, W.ghToken);
      } catch {
        if (w !== S || M?.signal.aborted) return;
        $ = !1, C.value = U("github.initError");
      }
    }, { immediate: !0, flush: "sync" });
    let Te = "";
    return ve(
      () => [h.value, H.value, oe.loading, oe.ownerKey, me.value],
      ([z, w, W, Ce, ze]) => {
        if (!z || w !== "stars" || W || !Ce || K.allStarsLoaded || K.loadingAllStars || !K.baseUrl || !K.total) return;
        const Oe = `${Ce}:${ze}`;
        Te !== Oe && (Te = Oe, K.ensureAllStarsLoaded());
      },
      { immediate: !0 }
    ), At(() => {
      K.setAiViewActive(!1), ++S, M?.abort(), clearTimeout(P);
    }), (z, w) => (t(), s("section", {
      class: X(["card wide", { "card-fullscreen": a(ds).activeId === "card-github" }]),
      id: "card-github",
      inert: !a(h)
    }, [
      w[35] || (w[35] = e("header", { class: "card-head" }, [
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
      C.value ? (t(), s("p", Ji, o(C.value), 1)) : k("", !0),
      e("div", Zi, [
        e("div", {
          class: X(["gh-bili-layout", { "has-workspace-wallpaper": !!a(u) }]),
          style: lt(a(u))
        }, [
          ue(ms, { media: a(p) }, null, 8, ["media"]),
          e("aside", eu, [
            e("div", {
              class: X(["fo-sidebar-toggle-bar", { "is-collapsed": T.value }]),
              title: T.value ? a(U)("github.channel.toggleExpand") : a(U)("github.channel.toggleCollapse"),
              onClick: w[0] || (w[0] = (W) => T.value = !T.value)
            }, [
              e("div", su, [
                w[17] || (w[17] = e("span", { class: "fo-sidebar-toggle-icon" }, "⚡", -1)),
                e("span", null, o(a(U)("github.channel.channels")), 1),
                T.value ? (t(), s("span", ou, "5")) : k("", !0)
              ]),
              e("button", {
                type: "button",
                class: "fo-sidebar-toggle-action",
                "aria-expanded": !T.value,
                title: T.value ? a(U)("github.expand") : a(U)("github.collapse")
              }, [
                e("span", null, o(T.value ? a(U)("github.expand") : a(U)("github.collapse")), 1),
                e("span", nu, o(T.value ? "▾" : "▴"), 1)
              ], 8, au)
            ], 10, tu),
            T.value ? k("", !0) : (t(), s("div", lu, [
              e("div", ru, [
                e("button", {
                  id: "gh-sidebar-dashboard-btn",
                  type: "button",
                  class: X(["fo-sidebar-sub-btn", { on: H.value === "dashboard" }]),
                  title: "GitHub 首页",
                  onClick: w[1] || (w[1] = (W) => N("dashboard"))
                }, [...w[18] || (w[18] = [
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
              e("div", iu, [
                e("button", {
                  id: "gh-sidebar-stars-btn",
                  type: "button",
                  class: X(["fo-sidebar-sub-btn", { on: H.value === "stars" }]),
                  title: a(U)("github.channel.starsTitle"),
                  onClick: w[2] || (w[2] = (W) => N("stars"))
                }, [
                  e("div", cu, [
                    w[19] || (w[19] = e("span", { class: "fo-sidebar-sub-icon" }, "⭐", -1)),
                    e("div", du, [
                      e("strong", null, o(a(U)("github.channel.stars")), 1),
                      e("small", null, o(a(U)("github.channel.starsSub")), 1)
                    ])
                  ]),
                  w[20] || (w[20] = e("span", {
                    class: "fo-sidebar-sub-badge",
                    style: { background: "linear-gradient(135deg, #f59e0b, #d97706)" }
                  }, "STAR", -1))
                ], 10, uu)
              ]),
              e("div", pu, [
                e("button", {
                  id: "gh-sidebar-trending-btn",
                  type: "button",
                  class: X(["fo-sidebar-sub-btn", { on: H.value === "trending" }]),
                  title: a(U)("github.channel.trendingTitle"),
                  onClick: w[3] || (w[3] = (W) => N("trending"))
                }, [
                  e("div", gu, [
                    w[21] || (w[21] = e("span", { class: "fo-sidebar-sub-icon" }, "🔥", -1)),
                    e("div", mu, [
                      e("strong", null, o(a(U)("github.channel.trending")), 1),
                      e("small", null, o(a(U)("github.channel.trendingSub")), 1)
                    ])
                  ]),
                  w[22] || (w[22] = e("span", {
                    class: "fo-sidebar-sub-badge",
                    style: { background: "linear-gradient(135deg, #ef4444, #f97316)" }
                  }, "HOT", -1))
                ], 10, hu)
              ]),
              e("div", fu, [
                e("button", {
                  id: "gh-sidebar-awesome-btn",
                  type: "button",
                  class: X(["fo-sidebar-sub-btn", { on: H.value === "awesome" }]),
                  title: a(U)("github.channel.awesomeTitle"),
                  onClick: w[4] || (w[4] = (W) => N("awesome"))
                }, [
                  e("div", bu, [
                    w[23] || (w[23] = e("span", { class: "fo-sidebar-sub-icon" }, "🌟", -1)),
                    e("div", yu, [
                      e("strong", null, o(a(U)("github.channel.awesome")), 1),
                      e("small", null, o(a(U)("github.channel.awesomeSub")), 1)
                    ])
                  ]),
                  w[24] || (w[24] = e("span", {
                    class: "fo-sidebar-sub-badge",
                    style: { background: "linear-gradient(135deg, #6366f1, #a855f7)" }
                  }, "AWESOME", -1))
                ], 10, vu)
              ]),
              e("div", _u, [
                e("button", {
                  id: "gh-sidebar-repos-btn",
                  type: "button",
                  class: X(["fo-sidebar-sub-btn", { on: H.value === "repos" }]),
                  title: a(U)("github.channel.reposTitle"),
                  onClick: w[5] || (w[5] = (W) => N("repos"))
                }, [
                  e("div", wu, [
                    w[25] || (w[25] = e("span", { class: "fo-sidebar-sub-icon" }, "📦", -1)),
                    e("div", $u, [
                      e("strong", null, o(a(U)("github.channel.repos")), 1),
                      e("small", null, o(a(U)("github.channel.reposSub")), 1)
                    ])
                  ]),
                  w[26] || (w[26] = e("span", {
                    class: "fo-sidebar-sub-badge",
                    style: { background: "linear-gradient(135deg, #0284c7, #0ea5e9)" }
                  }, "REPOS", -1))
                ], 10, ku)
              ])
            ])),
            e("header", Cu, [
              e("div", null, [
                e("b", Su, [
                  w[27] || (w[27] = e("i", { class: "fo-folder-icon" }, null, -1)),
                  Z(" " + o(a(U)("github.lists.title")), 1)
                ]),
                e("small", Gu, o(a(U)("github.lists.sub")), 1)
              ]),
              e("button", {
                class: "fo-sidebar-add",
                id: "gh-folder-add-btn",
                type: "button",
                title: a(U)("github.lists.new"),
                "aria-label": a(U)("github.lists.new"),
                onClick: w[6] || (w[6] = (W) => a(K).promptCreateFolder())
              }, "＋", 8, Ru)
            ]),
            e("nav", Mu, [
              ue(Zt, {
                active: a(h),
                onSelect: J
              }, null, 8, ["active"])
            ])
          ]),
          e("section", Tu, [
            H.value === "dashboard" ? (t(), Re(ar, {
              key: 0,
              active: a(h),
              "account-revision": me.value,
              "show-results": !!O.value,
              onChannel: N,
              onSettings: F,
              onNotifications: w[8] || (w[8] = (W) => a(Ke).open())
            }, {
              search: mt(() => [
                e("div", Au, [
                  e("form", {
                    class: "gh-search-box",
                    role: "search",
                    onSubmit: ne(De, ["prevent"])
                  }, [
                    e("button", {
                      type: "button",
                      class: "gh-search-mode-toggle",
                      title: y.value === "local" ? a(U)("github.searchScope.toGlobal") : a(U)("github.searchScope.toLocal"),
                      onClick: Ne
                    }, [
                      e("span", Du, o(y.value === "local" ? "⭐" : "🌐"), 1),
                      e("span", Hu, o(y.value === "local" ? a(U)("github.searchScope.local") : a(U)("github.searchScope.global")), 1),
                      w[28] || (w[28] = e("span", { class: "gh-mode-arrow" }, "▾", -1))
                    ], 8, Lu),
                    Me(e("input", {
                      "onUpdate:modelValue": w[7] || (w[7] = (W) => D.value = W),
                      placeholder: ke.value,
                      "aria-label": "搜索 GitHub 仓库",
                      autocomplete: "off"
                    }, null, 8, xu), [
                      [Qe, D.value]
                    ]),
                    y.value === "local" ? (t(), s("button", {
                      key: 0,
                      type: "button",
                      class: X(["gh-search-rule-btn", `rule-${ae.value.id}`]),
                      title: a(U)("github.ruleHint", { rule: ae.value.name, desc: ae.value.desc }),
                      onClick: ne(_e, ["stop"])
                    }, [
                      e("span", Iu, o(ae.value.icon), 1),
                      e("span", Uu, o(ae.value.name), 1)
                    ], 10, Eu)) : k("", !0),
                    Me(e("button", {
                      type: "button",
                      class: "gh-search-clear-btn",
                      title: a(U)("github.clearSearch"),
                      onClick: xe
                    }, "✕", 8, Nu), [
                      [nt, D.value]
                    ]),
                    w[29] || (w[29] = e("button", {
                      type: "submit",
                      title: "搜索",
                      "aria-label": "搜索"
                    }, "⌕", -1))
                  ], 32)
                ])
              ]),
              results: mt(() => [
                O.value === "global" ? (t(), Re(Nt, {
                  key: 0,
                  embedded: "",
                  query: x.value,
                  "request-id": Q.value,
                  rule: I.value,
                  onBack: xe
                }, null, 8, ["query", "request-id", "rule"])) : O.value === "local" ? (t(), Re(Hn, {
                  key: 1,
                  onBack: xe
                })) : k("", !0)
              ]),
              _: 1
            }, 8, ["active", "account-revision", "show-results"])) : H.value === "search" ? (t(), Re(Nt, {
              key: 1,
              query: x.value,
              "request-id": Q.value,
              rule: I.value,
              onBack: w[9] || (w[9] = (W) => N("stars"))
            }, null, 8, ["query", "request-id", "rule"])) : H.value === "stars" && a(bt).accountConfigured === !1 ? (t(), Re(Jt, {
              key: 2,
              icon: "⭐",
              title: "尚未配置 GitHub 账号",
              description: "填写 GitHub 用户名即可查看 Star 收藏；Token 可选，用于提高访问额度及管理 Star。",
              onConfigure: w[10] || (w[10] = (W) => F())
            })) : H.value === "stars" ? (t(), s(B, { key: 3 }, [
              e("header", Pu, [
                ue(es, {
                  onOpenAiSettings: de,
                  onOpenGuide: w[14] || (w[14] = (W) => q.value = !0)
                }, {
                  search: mt(() => [
                    e("div", Ou, [
                      e("form", {
                        id: "gh-search-form",
                        class: "gh-search-box",
                        onSubmit: ne(je, ["prevent"])
                      }, [
                        e("button", {
                          type: "button",
                          id: "gh-search-mode-toggle",
                          class: "gh-search-mode-toggle",
                          title: y.value === "local" ? a(U)("github.searchScope.toGlobal") : a(U)("github.searchScope.toLocal"),
                          onClick: Ne
                        }, [
                          e("span", ju, o(y.value === "local" ? "⭐" : "🌐"), 1),
                          e("span", zu, o(y.value === "local" ? a(U)("github.searchScope.local") : a(U)("github.searchScope.global")), 1),
                          w[30] || (w[30] = e("span", { class: "gh-mode-arrow" }, "▾", -1))
                        ], 8, Fu),
                        Me(e("input", {
                          id: "gh-search-input",
                          "onUpdate:modelValue": w[11] || (w[11] = (W) => D.value = W),
                          placeholder: ke.value,
                          autocomplete: "off",
                          onInput: Le
                        }, null, 40, Bu), [
                          [Qe, D.value]
                        ]),
                        y.value === "local" ? (t(), s("button", {
                          key: 0,
                          type: "button",
                          class: X(["gh-search-rule-btn", `rule-${ae.value.id}`]),
                          title: a(U)("github.ruleHint", { rule: ae.value.name, desc: ae.value.desc }),
                          onClick: ne(_e, ["stop"])
                        }, [
                          e("span", Wu, o(ae.value.icon), 1),
                          e("span", Yu, o(ae.value.name), 1)
                        ], 10, qu)) : k("", !0),
                        Me(e("button", {
                          type: "button",
                          id: "gh-search-clear-btn",
                          class: "gh-search-clear-btn",
                          title: a(U)("github.clearSearch"),
                          onClick: xe
                        }, "✕", 8, Vu), [
                          [nt, D.value]
                        ]),
                        w[31] || (w[31] = e("button", {
                          type: "submit",
                          id: "gh-search-submit-btn",
                          title: "搜索"
                        }, "⌕", -1))
                      ], 32),
                      w[32] || (w[32] = e("div", {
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
                          Z("精确")
                        ]),
                        e("label", { title: "宽松匹配：把关键词拆开搜索，并按名称/描述/语言/主题的相似度本地重排" }, [
                          e("input", {
                            type: "checkbox",
                            value: "loose"
                          }),
                          Z("宽松匹配")
                        ]),
                        e("label", { title: "近义词：自动扩展相关英文词，例如 ai → llm / machine learning" }, [
                          e("input", {
                            type: "checkbox",
                            value: "related"
                          }),
                          Z("近义词")
                        ]),
                        e("label", { title: "主题标签：搜索 GitHub Topics 标签，例如 topic:llm" }, [
                          e("input", {
                            type: "checkbox",
                            value: "topic"
                          }),
                          Z("主题标签")
                        ]),
                        e("label", { title: "说明文档：搜索仓库 README 内容" }, [
                          e("input", {
                            type: "checkbox",
                            value: "readme"
                          }),
                          Z("说明文档")
                        ])
                      ], -1)),
                      w[33] || (w[33] = e("div", {
                        id: "gh-search-suggest",
                        class: "gh-search-suggest",
                        hidden: ""
                      }, null, -1))
                    ])
                  ]),
                  "actions-prefix": mt(() => [
                    e("button", {
                      id: "gh-header-msg-center-btn",
                      class: X(["gh-header-msg-btn", { "has-unread": a(Y).unreadCount > 0, "is-active": a(Y).isOpen }]),
                      type: "button",
                      title: a(Y).unreadCount > 0 ? a(U)("github.header.msgUnread", { count: a(Y).unreadCount }) : a(U)("github.header.msgCenter"),
                      onClick: w[12] || (w[12] = (W) => a(Ke).toggle())
                    }, [
                      w[34] || (w[34] = e("span", { class: "gh-header-msg-icon" }, "🔔", -1)),
                      e("span", Xu, o(a(U)("github.header.msg")), 1),
                      a(Y).unreadCount > 0 ? (t(), s("span", Qu, o(a(Y).unreadCount > 99 ? "99+" : a(Y).unreadCount), 1)) : k("", !0)
                    ], 10, Ku),
                    e("div", Ju, [
                      e("button", {
                        type: "button",
                        ref_key: "settingsButton",
                        ref: he,
                        "aria-expanded": E.value,
                        "aria-label": a(U)("github.settings"),
                        class: "gh-head-settings-btn",
                        title: a(U)("github.header.settings"),
                        onClick: w[13] || (w[13] = (W) => E.value = !E.value)
                      }, " ⚙️ ", 8, Zu)
                    ])
                  ]),
                  _: 1
                })
              ]),
              e("div", ec, [
                ue(Za, {
                  active: a(h) && H.value === "stars"
                }, null, 8, ["active"])
              ])
            ], 64)) : H.value === "trending" ? (t(), Re(ts, { key: 4 })) : H.value === "awesome" ? (t(), Re(Hs, { key: 5 })) : H.value === "repos" ? (t(), Re(Uo, {
              key: 6,
              active: a(h) && H.value === "repos"
            }, null, 8, ["active"])) : k("", !0)
          ])
        ], 6)
      ]),
      le.value ? (t(), Re(a(r), {
        key: 1,
        visible: a(h) && E.value,
        anchor: he.value,
        "ai-request": pe.value,
        onAccountReload: He,
        onClose: w[15] || (w[15] = (W) => E.value = !1)
      }, null, 8, ["visible", "anchor", "ai-request"])) : k("", !0),
      q.value ? (t(), Re(a(l), {
        key: 2,
        open: q.value,
        title: "GitHub 使用手册",
        spreads: a(Xi),
        "help-selector": ".gh-github-help-btn",
        onClose: w[16] || (w[16] = (W) => q.value = !1)
      }, null, 8, ["open", "spreads"])) : k("", !0),
      ue(Ur),
      ue(Ki)
    ], 10, Qi));
  }
}), Cc = /* @__PURE__ */ Ue(tc, [["__scopeId", "data-v-c24613c8"]]);
export {
  Cc as default
};
