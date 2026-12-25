import { SaxesParser } from "saxes";
import { ResourceReadError, object, text, digest, safeResourceUrl, cleanText, checkedArray, createResourceBoundary, pageArgs, checkRevision, type ResourceReadDeps } from "./resource-common";

type Article = {title:string; url?:string; summary:string; published:string};
/** Service Worker 无 DOMParser；使用已有 SAX 依赖，不创建页面/Offscreen，不解析外部实体。 */
export function parseReadOnlyRss(xml: string, feedUrl: string): Article[] {
  if (new TextEncoder().encode(xml).length > 1024*1024) throw new ResourceReadError("READ_LIMIT", "RSS 超过 1 MiB 上限");
  const parser = new SaxesParser({xmlns:true});
  const stack: string[] = [], result: Article[] = [];
  let hasChannel = false, root = "", entryDepth=0, item:Article|undefined, field="", textBuffer="", count=0;
  const link = (value:string) => { try { const u = new URL(value.trim(),feedUrl); return safeResourceUrl(u.href); } catch {return undefined;} };
  parser.on("doctype",()=>{throw new ResourceReadError("SOURCE_INVALID", "RSS 不允许 DTD 或外部实体");});
  parser.on("error",()=>{throw new ResourceReadError("SOURCE_INVALID", "RSS / Atom XML 格式无效");});
  parser.on("opentag",tag=>{
    const name=tag.local.toLowerCase(); stack.push(name);
    if (++count>30000 || stack.length>64) throw new ResourceReadError("READ_LIMIT", "RSS XML 结构超过上限");
    if(stack.length===1){root=name;if(!["rss","feed","rdf"].includes(root))throw new ResourceReadError("SOURCE_INVALID","不是 RSS / Atom 订阅");}
    if (root === "rss" && stack.length === 2 && name === "channel") hasChannel = true;
    const isEntry=(root==="rss"&&stack.length===3&&stack[1]==="channel"&&name==="item") || (root==="feed"&&stack.length===2&&name==="entry") || (root==="rdf"&&stack.length===2&&name==="item");
    if(isEntry){item={title:"",summary:"",published:""};entryDepth=stack.length;}
    if(item&&stack.length===entryDepth+1){
      field=name;textBuffer="";
      if(name==="link"){
        const attrs=Object.values(tag.attributes);
        const href=attrs.find(a=>a.local==="href")?.value,rel=attrs.find(a=>a.local==="rel")?.value;
        if(href&&(!rel||rel==="alternate")&&!item.url)item.url=link(href);
      }
    }
  });
  const collect=(value:string)=>{if(item&&field)textBuffer+=value;};
  parser.on("text",collect);parser.on("cdata",collect);
  parser.on("closetag",()=>{
    if(item&&stack.length===entryDepth+1){
      const value=cleanText(textBuffer).replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();
      if(field==="title")item.title=value;
      else if(["summary","description"].includes(field)&&!item.summary)item.summary=value;
      else if(["published","updated","pubdate"].includes(field)&&!item.published)item.published=value;
      else if(field==="link"&&!item.url)item.url=link(textBuffer);
      field="";textBuffer="";
    }
    if(item&&stack.length===entryDepth){
      if(result.length>=2000)throw new ResourceReadError("READ_LIMIT","RSS 条目超过 2000 条上限");
      if (!item.title) throw new ResourceReadError("SOURCE_INVALID", "RSS 条目缺少标题，未将异常条目伪装成空结果");
      result.push(item); item=undefined;entryDepth=0;
    }
    stack.pop();
  });
  parser.write(xml).close();
  if (root === "rss" && !hasChannel) throw new ResourceReadError("SOURCE_INVALID", "RSS 缺少 channel");
  return result;
}
const success=(value:object)=>({ok:true,personalData:true,untrustedContent:true,...value});
export function createRssReadOnlyApi(deps:ResourceReadDeps){
 const bounded=createResourceBoundary(deps);
 async function channels(signal:AbortSignal){
   signal.throwIfAborted();const raw=checkedArray(await deps.read("lw-rss-channels-v1"),200);signal.throwIfAborted();
   const result:{id:string;name:string;url:string}[]=[],seen=new Set<string>();
   for(const item of raw){
     if(!object(item)||typeof item.name!=="string"||typeof item.url!=="string")throw new ResourceReadError("SOURCE_INVALID","订阅目录格式无效");
     let url:URL;try{url=new URL(item.url);}catch{throw new ResourceReadError("SOURCE_INVALID","保存的 RSS 地址无效");}
     if(!["http:","https:"].includes(url.protocol)||url.username||url.password)throw new ResourceReadError("SOURCE_INVALID","保存的 RSS 地址不符合只读约束");
     const id=await digest(["rss",url.href]);
     if(seen.has(id))throw new ResourceReadError("SOURCE_INVALID","订阅目录存在重复地址，未猜选");seen.add(id);
     result.push({id,name:cleanText(item.name),url:url.href});
   }
   return result;
 }
 return Object.freeze({
   listChannels:(input:unknown,signal?:AbortSignal)=>bounded(input,["limit","offset","revision"],signal,async(args,local)=>{
     const {limit,offset}=pageArgs(args),auth=await deps.authorize(false,["rss"]);local.throwIfAborted();
     const all=await channels(local),revision=await digest([auth.revision,limit,all]);checkRevision(args.revision,revision);
     if(offset>all.length)throw new ResourceReadError("BAD_INPUT","offset 超出订阅范围");
     await deps.authorize(false,["rss"],auth.revision);local.throwIfAborted();
     const hasMore=offset+limit<all.length;
     return success({scope:"saved-subscriptions-no-network",channels:all.slice(offset,offset+limit).map(ch=>({id:ch.id,name:ch.name.slice(0,300),nameComplete:ch.name.length<=300,...(safeResourceUrl(ch.url)?{url:safeResourceUrl(ch.url),linkTarget:"feed"}:{linkOmitted:true})})),limit,revision,authRevision:auth.revision,hasMore,complete:!hasMore,nextOffset:hasMore?offset+limit:null,...(hasMore?{continuation:{limit,offset:offset+limit,revision}}:{})});
   }),
   getArticles:(input:unknown,signal?:AbortSignal)=>bounded(input,["channelId","limit","offset","revision"],signal,async(args,local)=>{
     const channelId=text(args.channelId,"channelId",64);
     if(!/^[a-f0-9]{64}$/.test(channelId))throw new ResourceReadError("BAD_INPUT","channelId 必须来自已保存订阅目录，不接受 URL");
     const {limit,offset}=pageArgs(args),auth=await deps.authorize(false,["rss"]);local.throwIfAborted();
     if(!auth.snippet)throw new ResourceReadError("AI_SCOPE_REQUIRED","未授权摘要输出，未联网读取 RSS",{reason:"SNIPPET_SCOPE_REQUIRED",requiredScopes:["snippet"]});
     const all=await channels(local),channel=all.find(ch=>ch.id===channelId);
     if(!channel)throw new ResourceReadError("NOT_FOUND","指定的已保存频道不存在，未读取其他频道");
     const catalogRevision=await digest(all);
     await deps.authorize(false,["rss"],auth.revision);local.throwIfAborted();
     const xml=await deps.fetchFeed(channel.url,local);local.throwIfAborted();
     const items=parseReadOnlyRss(xml,channel.url),revision=await digest([auth.revision,channelId,limit,xml]);checkRevision(args.revision,revision);
     if(offset>items.length)throw new ResourceReadError("BAD_INPUT","offset 超出当前 RSS 快照");
     if(catalogRevision!==await digest(await channels(local)))throw new ResourceReadError("STALE_READ","读取期间订阅目录发生变化，未发送旧结果");
     const articles=await Promise.all(items.slice(offset,offset+limit).map(async(item,index)=>({id:await digest([channelId,offset+index,item]),title:item.title.slice(0,300),titleComplete:item.title.length<=300,summary:item.summary.slice(0,800),summaryComplete:item.summary.length<=800,...(item.url?{url:item.url,linkTarget:"original"}:{linkOmitted:true}),published:item.published.slice(0,100)})));
     await deps.authorize(false,["rss"],auth.revision);local.throwIfAborted();
     const hasMore=offset+limit<items.length;
     return success({scope:"one-explicit-saved-feed",channelId,articles,limit,requestsUsed:1,revision,authRevision:auth.revision,hasMore,complete:!hasMore,nextOffset:hasMore?offset+limit:null,...(hasMore?{continuation:{channelId,limit,offset:offset+limit,revision}}:{})});
   })
 });
}
