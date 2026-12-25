import { ARTICLES_STORAGE_KEY } from "../backpack/storage-keys";
import { readExtensionStorage } from "../core/storage-repo";
import { validateResourceAccess } from "../services/ai-retrieval/access-guard";
import { registerActiveRetrievalController, unregisterActiveRetrievalController } from "../services/ai-retrieval/policy";
import { ResourceReadError, publicFeedHost, type ResourceReadDeps } from "./resource-common";

declare const chrome: any;
const SOURCE_KEYS = new Set([ARTICLES_STORAGE_KEY, "bookmarkBooksV1", "bookmarkRemarks", "lw-rss-channels-v1"]);
const MAX_STORAGE_BYTES = 16*1024*1024;

export function createLocalResourceReadDeps(): ResourceReadDeps {
  return {
    activate:registerActiveRetrievalController,
    deactivate:unregisterActiveRetrievalController,
    async authorize(body,sources,expectedRevision) {
      // 书签只认本机 Native IPC 配对与浏览器 bookmarks 权限，不再绑定 AI/MCP 跨模块资料检索开关。
      if(sources.length===1&&sources[0]==="bookmarks"){
        if(expectedRevision!==undefined&&expectedRevision!==0)throw new ResourceReadError("STALE_READ","书签授权状态已变更，请从第一页重新读取",{reason:"AUTH_CHANGED"});
        return {revision:0,snippet:false};
      }
      let enabled = true;
      if(sources.includes("articles")){
        const saved=(await readExtensionStorage("logicweaver_installed_dock_modules")).logicweaver_installed_dock_modules;
        if(saved!==undefined&&(!Array.isArray(saved)||saved.some((id:unknown)=>typeof id!=="string")))throw new ResourceReadError("SOURCE_UNAVAILABLE","无法核实资料组件启用状态");
        enabled=!saved?.includes("disabled:backpack");
      }
      const gate=await validateResourceAccess({destination:"unknown",operation:"send",...(sources.includes("articles")?{module:"article" as const}:{}),expectedAuthRevision:expectedRevision,isModuleEnabled:()=>enabled});
      if(!gate.allowed)throw new ResourceReadError("AI_AUTH_REQUIRED",gate.reason||"本地资料未授权发送给 AI",{reason:gate.reasonCode||"RETRIEVAL_DISABLED",...(gate.reasonCode==="REMOTE_SEND_DISABLED"?{requiredScopes:["sendToRemoteProvider"]}:{})});
      if(!gate.policy.scopes.title)throw new ResourceReadError("AI_SCOPE_REQUIRED","尚未允许标题读取；未读取来源",{reason:"TITLE_SCOPE_REQUIRED",requiredScopes:["title"]});
      if(body&&!gate.policy.scopes.body)throw new ResourceReadError("AI_SCOPE_REQUIRED","尚未允许正文读取；未读取来源",{reason:"BODY_SCOPE_REQUIRED",requiredScopes:["body"]});
      return {revision:gate.authRevision,snippet:gate.policy.scopes.snippet};
    },
    async read(key){
      if(!SOURCE_KEYS.has(key))throw new ResourceReadError("FORBIDDEN","不在本地资料键白名单中");
      if(typeof chrome.storage.local.getBytesInUse!=="function")throw new ResourceReadError("READ_LIMIT","无法预检存储大小，未读取资料");
      const bytes=await chrome.storage.local.getBytesInUse(key);
      if(!Number.isFinite(bytes)||bytes>MAX_STORAGE_BYTES)throw new ResourceReadError("READ_LIMIT","来源存储超过 16 MiB；未读取或截断该存储。备注与图片共键时也适用此限制");
      const value=(await readExtensionStorage(key))[key];
      if(new TextEncoder().encode(JSON.stringify(value) || "").length>MAX_STORAGE_BYTES)throw new ResourceReadError("READ_LIMIT","读取期间来源大小超过预算，未发送内容");
      return value;
    },
    async bookmarks(action,value){
      if(!await chrome.permissions.contains({permissions:["bookmarks"]}))throw new ResourceReadError("NEED_PERMISSION","请由用户在插件中授予书签读取权限；未自动申请",{reason:"BOOKMARK_PERMISSION_REQUIRED"});
      if(!["search","get","getChildren"].includes(action))throw new ResourceReadError("FORBIDDEN","只允许书签只读操作");
      const result=await chrome.bookmarks[action](value);
      if(!await chrome.permissions.contains({permissions:["bookmarks"]}))throw new ResourceReadError("NEED_PERMISSION","读取期间书签权限已撤销",{reason:"BOOKMARK_PERMISSION_REQUIRED"});
      if(new TextEncoder().encode(JSON.stringify(result)).length>2*1024*1024)throw new ResourceReadError("READ_LIMIT","书签结果超过 2 MiB；请指定文件夹缩小范围");
      return result;
    },
    async fetchFeed(address,signal){
      const url=new URL(address);
      if(!["https:","http:"].includes(url.protocol)||url.username||url.password||url.port||!publicFeedHost(url.hostname))throw new ResourceReadError("FORBIDDEN","仅读取已保存的公共 HTTP(S) RSS 地址，不连接本机、IP地址或自定义端口");
      const origin=url.origin+"/*";
      if(!await chrome.permissions.contains({origins:[origin]}))throw new ResourceReadError("NEED_PERMISSION","缺少该已保存 RSS 站点权限；请由用户在原订阅设置授权，未联网请求",{reason:"RSS_PERMISSION_REQUIRED"});
      signal.throwIfAborted();
      const response=await fetch(url.href,{method:"GET",credentials:"omit",redirect:"error",cache:"no-store",referrerPolicy:"no-referrer",headers:{Accept:"application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, text/plain;q=0.5"},signal});
      if(!response.ok){await response.body?.cancel();throw new ResourceReadError(response.status===429?"RATE_LIMITED":"UPSTREAM_ERROR","RSS 站点未成功返回订阅；没有重试或改读其他频道");}
      const type=response.headers.get("content-type")||"";
      if(!/(?:xml|text\/plain)/i.test(type)||Number(response.headers.get("content-length")||0)>1024*1024||!response.body){await response.body?.cancel();throw new ResourceReadError("READ_LIMIT","RSS 类型无效、响应超限或无可限流正文");}
      const reader=response.body.getReader(),decoder=new TextDecoder("utf-8",{fatal:true});let bytes=0,xml="";
      try{
        while(true){signal.throwIfAborted();const part=await reader.read();if(part.done)break;bytes+=part.value.byteLength;if(bytes>1024*1024)throw new ResourceReadError("READ_LIMIT","RSS 超过 1 MiB 流式上限");xml+=decoder.decode(part.value,{stream:true});}
        xml+=decoder.decode();
      } finally {await reader.cancel().catch(()=>{});}
      if(!await chrome.permissions.contains({origins:[origin]}))throw new ResourceReadError("NEED_PERMISSION","读取期间 RSS 站点权限已撤销，未返回内容",{reason:"RSS_PERMISSION_REQUIRED"});
      signal.throwIfAborted();return xml;
    }
  };
}
