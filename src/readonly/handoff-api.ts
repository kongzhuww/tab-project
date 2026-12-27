export const RETURN_FORMAT = 'tab-handoff-result/v1';
export const RETURN_EXAMPLE = { format:RETURN_FORMAT, summary:'已完成的工作', checks:'验证结果与未验证项', next:'建议的下一步' };
export interface PublishedPacket { code:string; revision:string; text:string; expires:number }

// No reader is installed for the public browser facade. Only the paired Native port supplies it.
export function createHandoffReadOnlyApi(lookup?:()=>Promise<PublishedPacket | undefined>) {
  return Object.freeze({
    async get(input:unknown, signal?:AbortSignal) {
      const args = input as Record<string,unknown>;
      const denied = {ok:false,error:{code:'HANDOFF_UNAVAILABLE',message:'交接码无效、已失效或当前并非已授权的本机连接。'}};
      if (!lookup || signal?.aborted || !args || Object.keys(args).length !== 1 || typeof args.code !== 'string' || !/^[a-f0-9]{32}$/.test(args.code)) return denied;
      const packet = await lookup();
      if (!packet || packet.code !== args.code || !(packet.expires > Date.now()) || signal?.aborted) return denied;
      return {ok:true,untrustedContent:true,personalData:true,complete:true,text:packet.text,expiresAt:packet.expires,
        manualReturn:{instructions:'请将阶段成果作为单个 JSON 对象交给用户粘贴回工作区，不包含交接码或凭据。',example:RETURN_EXAMPLE}};
    },
  });
}
