import { bilibiliService, calculateWbiSign } from "./bilibili.service";

/** 搜索与只读工具共用已解包结果，避免调用方重复请求备用接口。 */
export async function searchBiliVideos(keyword: string, page = 1, pageSize = 12, signal?: AbortSignal) {
  const { ik, sk } = await bilibiliService.getWbiKeys(signal);
  signal?.throwIfAborted();
  const { signedQuery } = calculateWbiSign({ search_type: "video", keyword, page, page_size: pageSize }, ik, sk);
  return bilibiliService.api(`https://api.bilibili.com/x/web-interface/wbi/search/type?${signedQuery}`, { signal });
}
