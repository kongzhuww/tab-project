import { createConnection } from 'node:net';
import { readFile, lstat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

export const defaultConfigPath = () => process.platform === 'win32'
  ? path.join(process.env.LOCALAPPDATA || path.join(os.homedir(),'AppData','Local'), 'tab-project-native-host','readonly','connection.json')
  : path.join(os.homedir(),'.tab-project-native-host','readonly','connection.json');
const localActions = {
 NEED_SETUP: ['install_host','在只读连接设置页安装绑定当前扩展 ID 的 Host；不要提供平台凭据。'],
 CONFIG_INVALID: ['check_config','检查当前用户的 Host 安装，不输出配置密钥或放宽权限。'],
 LOCAL_ACCESS_DENIED: ['check_permissions','确认当前系统用户与安装归属，不放宽为所有用户可读。'],
 NOT_CONNECTED: ['connect_host','查看只读设置页版本状态并手动重连；不自动重放平台查询。'],
 FORBIDDEN: ['check_binding','检查 Host 与扩展 ID 的绑定及本机 IPC 配置；不是平台账号错误。'],
 CANCELLED: ['none','已取消，不自动重放。'],
 TIMEOUT: ['retry_manually','缩小范围后手动重读；不把超时当作空结果。']
};
const failure = (code,message) => ({ok:false,error:{code,message},...(localActions[code]?{nextAction:{action:localActions[code][0],instruction:localActions[code][1]}}:{})});

/** No processes, shell, browser automation, HTTP or credential export. */
export function createNativeReadClient({configPath=defaultConfigPath(), timeoutMs=40000, clientVersion='native-read-client-compact-v1'}={}) {
  if(typeof clientVersion!=='string'||!/^[A-Za-z0-9._-]{1,80}$/.test(clientVersion))throw new Error('Invalid client version');
  let socket, connectingSocket, connecting, configKey, buffer=Buffer.alloc(0);
  const pending=new Map();
  const finishAll=result=>{for(const p of [...pending.values()])p.finish(result);};
  async function load(signal) {
    const file=await lstat(configPath);
    const dir=await lstat(path.dirname(configPath));
    if(!file.isFile()||file.isSymbolicLink()||!dir.isDirectory()||dir.isSymbolicLink())throw new Error('config');
    if(process.platform!=='win32'&&(file.uid!==process.getuid()||dir.uid!==process.getuid()||(file.mode&0o077)||(dir.mode&0o077)))throw new Error('permissions');
    const config=JSON.parse((await readFile(configPath,{encoding:'utf8',signal})).replace(/^\uFEFF/,''));
    if(config.protocol!==1||!/^[a-p]{32}$/.test(config.extensionId||'')||!/^[a-f0-9]{64}$/.test(config.secret||'')||typeof config.endpoint!=='string')throw new Error('config');
    if(process.platform==='win32') {
      if(!config.endpoint.startsWith('\\\\.\\pipe\\tab-project-readonly-')||!config.endpoint.endsWith('-'+config.extensionId)||/[\r\n]/.test(config.endpoint))throw new Error('endpoint');
    } else if(config.endpoint!==path.join(path.dirname(configPath),'read.sock'))throw new Error('endpoint');
    return config;
  }
  async function connection(config) {
    const key=config.endpoint+config.secret;
    if(socket&&!socket.destroyed&&configKey===key)return socket;
    if(connecting&&configKey===key)return connecting;
    if(socket&&!socket.destroyed)socket.destroy();
    configKey=key; buffer=Buffer.alloc(0);
    connecting=new Promise((resolve,reject)=>{
      const candidate=createConnection(config.endpoint);
      connectingSocket=candidate;
      const timer=setTimeout(()=>{candidate.destroy();reject(new Error('connect'));},2000);
      candidate.on('connect',()=>{clearTimeout(timer);socket=candidate;resolve(candidate);});
      candidate.on('error',()=>{clearTimeout(timer);reject(new Error('connect'));if(socket===candidate)finishAll(failure('NOT_CONNECTED','本机只读连接失败；请检查 Host 并在扩展只读设置页重连，未自动重试'));});
      candidate.on('close',()=>{clearTimeout(timer);reject(new Error('connect'));if(socket===candidate){socket=undefined;finishAll(failure('NOT_CONNECTED','本机只读连接已断开，未自动重试'));}});
      candidate.on('data',chunk=>{
        if(socket!==candidate)return;
        buffer=Buffer.concat([buffer,chunk]);
        let at;
        while((at=buffer.indexOf(10))>=0){
          const line=buffer.subarray(0,at);buffer=buffer.subarray(at+1);
          if(line.length>1024*1024){candidate.destroy();return;}
          try{
            const response=JSON.parse(line.toString('utf8'));
            if(response.id===null&&response.result?.error){finishAll(failure('FORBIDDEN','本机 IPC 认证失败；请重连或重新安装只读 Host'));candidate.destroy();return;}
            pending.get(response.id)?.finish(response.result);
          }catch{finishAll(failure('PROTOCOL_ERROR','本机只读响应格式异常'));candidate.destroy();return;}
        }
        if(buffer.length>1024*1024)candidate.destroy();
      });
    });
    try{return await connecting;}finally{connecting=undefined;}
  }
  return {
    async request(request,signal){
      if(signal?.aborted)return failure('CANCELLED','读取已取消');
      let config,wire;
      try{wire=JSON.stringify(request);if(Buffer.byteLength(wire)>48*1024)return failure('BAD_INPUT','请求过大');}
      catch{return failure('BAD_INPUT','请求必须是有界 JSON');}
      try{config=await load(signal);}catch(error){
        if(signal?.aborted)return failure('CANCELLED','读取已取消');
        if(error?.code==='ENOENT')return failure('NEED_SETUP','未找到本机只读配置，请安装并启用绑定当前扩展的 Host');
        if(['EACCES','EPERM'].includes(error?.code))return failure('LOCAL_ACCESS_DENIED','无权读取本机只读配置；请检查当前系统用户与安装权限，不要放宽为所有用户可读');
        return failure('CONFIG_INVALID','本机只读配置或权限异常；请核对安装，未启动浏览器或发送平台请求');
      }
      let stream;
      try{stream=await connection(config);}catch{return failure('NOT_CONNECTED','浏览器只读 Host 未连接；请在已授权的扩展中启用连接，未启动浏览器或自动重试');}
      if(signal?.aborted)return failure('CANCELLED','读取已取消');
      if(pending.size>=8)return failure('BUSY','本机只读并发已达上限');
      return new Promise(resolve=>{
        const id=randomUUID();
        const cancel=()=>{if(!stream.destroyed)stream.write(JSON.stringify({id,token:config.secret,cancel:true})+'\n');};
        const abort=()=>{cancel();pending.get(id)?.finish(failure('CANCELLED','读取已取消；未启动批次中尚未执行的项目'));};
        const timer=setTimeout(()=>{cancel();pending.get(id)?.finish(failure('TIMEOUT','本机只读请求超时，未自动重试'));},timeoutMs);
        const finish=result=>{clearTimeout(timer);signal?.removeEventListener('abort',abort);pending.delete(id);
          if(result?.ok===false&&result.error?.code&&!result.nextAction&&localActions[result.error.code])result={...result,nextAction:failure(result.error.code,result.error.message).nextAction};
          resolve(result&&typeof result==='object'?result:failure('PROTOCOL_ERROR','本机只读响应异常'));};
        pending.set(id,{finish});
        signal?.addEventListener('abort',abort,{once:true});
        stream.write(JSON.stringify({id,token:config.secret,request,clientVersion})+'\n');
      });
    },
    close(){finishAll(failure('CANCELLED','只读会话已关闭'));connectingSocket?.destroy();socket?.destroy();socket=undefined;}
  };
}
