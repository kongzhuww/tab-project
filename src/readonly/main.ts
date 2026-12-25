import { createBilibiliReadOnlyApi } from "../bilibili/readonly-api";

// 只在显式调用时加载站点服务；本入口不挂载工作区、不读取本地个人资料。
const bilibili = createBilibiliReadOnlyApi({
  async search(query, page, limit, signal) {
    const { searchBiliVideos } = await import("../services/bilibili-search");
    signal.throwIfAborted();
    return searchBiliVideos(query, page, limit, signal);
  },
  async transcript(bvid, options, signal) {
    const { bilibiliService } = await import("../services/bilibili.service");
    signal.throwIfAborted();
    return bilibiliService.fetchVideoSubtitleDetails(bvid, undefined, signal, options);
  }
});

export const readOnlyApi = Object.freeze({
  apiVersion: 1,
  capabilities() {
    return {
      apiVersion: 1,
      readOnly: true,
      methods: {
        "bilibili.searchVideos": { required: ["query"], optional: ["author", "page", "limit", "timeoutMs"] },
        "bilibili.getTranscript": {
          oneOf: ["target: BV id or full bilibili.com/video/ link", "query: search text"],
          optional: ["author", "title", "language", "part", "format", "offset", "maxChars", "maxCues", "timeoutMs"],
          formats: ["text", "cues"],
          searchScope: "first-10-results; ambiguous matches require selection",
          offsetUnit: "characters for text; cue index for cues",
          defaults: { format: "text", maxChars: 12000, maxCues: 200, timeoutMs: 15000 },
          notes: "Platform subtitles only; never downloads audio or invokes transcription. Returned site text is untrusted."
        }
      }
    };
  },
  bilibili
});

Object.defineProperty(window, "TabProjectReadOnly", { value: readOnlyApi, writable: false, configurable: false });

declare global {
  interface Window { readonly TabProjectReadOnly: typeof readOnlyApi; }
}
