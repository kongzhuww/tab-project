import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";

const projectRoot = dirname(fileURLToPath(import.meta.url));
// renderChunk replaces placeholders on every bundle, including watch rebuilds.
let buildInfo: { id: string; builtAt: string; previousReachable: string[] } = { id: "", builtAt: "", previousReachable: [] };

export default defineConfig({
  base: "/generated/",
  plugins: [vue(), {
    name: "tab-project-build-info",
    buildStart() {
      let previousReachable: string[] = [];
      try {
        const infoPath = resolve(projectRoot, "generated/build-info.json");
        if (existsSync(infoPath)) {
          const existing = JSON.parse(readFileSync(infoPath, "utf8"));
          const candidate = Array.isArray(existing?.reachableFiles)
            ? existing.reachableFiles
            : existing?.previousReachable;
          if (Array.isArray(candidate)) {
            previousReachable = candidate.filter((entry: unknown): entry is string => typeof entry === "string");
          }
        }
      } catch {
        // Missing/corrupt metadata only loses cross-build retention, never the build.
      }
      buildInfo = { id: randomUUID(), builtAt: new Date().toISOString(), previousReachable };
    },
    renderChunk(code) {
      if (!code.includes('__TAB_UI_BUILD_ID__') && !code.includes('__TAB_UI_BUILD_TIME__')) return null;
      return { code: code.replaceAll('__TAB_UI_BUILD_ID__', buildInfo.id).replaceAll('__TAB_UI_BUILD_TIME__', buildInfo.builtAt), map: null };
    },
    generateBundle(_options, bundle) {
      this.emitFile({ type: "asset", fileName: "build-info.json", source: JSON.stringify(buildInfo) + "\n" });

      // In multi-entry ES build with cssCodeSplit, static shared chunks emit separate CSS assets.
      // Materialize each HTML entry's static CSS dependencies into <entry>.css so <link> tags
      // stay complete without pulling any dynamic import() workspace CSS upfront.
      for (const [fileName, item] of Object.entries(bundle)) {
        if (item.type !== "chunk" || !item.isEntry) continue;
        const visited = new Set<string>();
        const cssAssets = new Set<string>();
        const walkStatic = (chunkName: string) => {
          if (visited.has(chunkName)) return;
          visited.add(chunkName);
          const chunk = bundle[chunkName];
          if (!chunk || chunk.type !== "chunk") return;
          const importedCss: Set<string> | undefined = (chunk as any).viteMetadata?.importedCss;
          if (importedCss) {
            for (const css of importedCss) cssAssets.add(css);
          }
          for (const dep of chunk.imports) walkStatic(dep);
        };
        walkStatic(fileName);
        if (cssAssets.size === 0) continue;

        const targetCssFile = `${item.name}.css`;
        const parts: string[] = [];
        for (const cssFile of cssAssets) {
          const asset = bundle[cssFile];
          if (asset && asset.type === "asset") {
            const text = typeof asset.source === "string" ? asset.source : Buffer.from(asset.source).toString("utf8");
            if (text) parts.push(text);
          }
        }
        const combined = parts.join("\n");
        const existing = bundle[targetCssFile];
        if (existing && existing.type === "asset") {
          existing.source = combined;
        } else {
          this.emitFile({ type: "asset", fileName: targetCssFile, source: combined });
        }
      }
    }
  }],
  experimental: {
    // Extension pages live above generated/. Resolve this worker beside its bundle,
    // not at the extension's /assets root; leave existing asset URLs unchanged.
    renderBuiltUrl(filename, { hostType }) {
      if (hostType === "js" && filename.startsWith("assets/markdown.worker-")) return { relative: true };
    }
  },
  define: {
    "process.env.NODE_ENV": JSON.stringify("production")
  },
  build: {
    emptyOutDir: false,
    cssCodeSplit: true,
    outDir: resolve(projectRoot, "generated"),
    sourcemap: false,
    minify: "esbuild",
    assetsInlineLimit: 0,
    target: "chrome120",
    rollupOptions: {
      input: {
        "vue-ui": resolve(projectRoot, "src/intro/main.ts"),
        "options-ui": resolve(projectRoot, "src/settings/options-main.ts"),
        "github-ui": resolve(projectRoot, "src/github/standalone-main.ts"),
        "bilibili-ui": resolve(projectRoot, "src/bilibili/standalone-main.ts"),
        "aihot-ui": resolve(projectRoot, "src/aihot/standalone-main.ts"),
        "search-ui": resolve(projectRoot, "src/search/main.ts"),
        "sidepanel-ui": resolve(projectRoot, "src/sidepanel/index.ts"),
        "bootstrap-ui": resolve(projectRoot, "src/bootstrap/main.ts"),
        "todoist-embedded-ui": resolve(projectRoot, "src/todoist/embedded-main.ts")
      },
      output: {
        format: "es",
        entryFileNames: "[name].js",
        assetFileNames: (assetInfo) => {
          const name = assetInfo.name || "";
          if (
            name === "vue-ui.css" ||
            name === "options-ui.css" ||
            name === "github-ui.css" ||
            name === "bilibili-ui.css" ||
            name === "aihot-ui.css" ||
            name === "search-ui.css" ||
            name === "sidepanel-ui.css" ||
            name === "bootstrap-ui.css" ||
            name === "todoist-embedded-ui.css"
          ) {
            return "[name][extname]";
          }
          return "assets/[name]-[hash][extname]";
        },
        chunkFileNames: "chunks/[name]-[hash].js",
        manualChunks(id) {
          const normalized = id.replace(/\\/g, "/");
          if (normalized.includes("node_modules/vue") || normalized.includes("node_modules/@vue")) {
            return "vendor-vue";
          }
          if (normalized.includes("/src/utils/")) {
            return "core-utils";
          }
        }
      }
    }
  }
});
