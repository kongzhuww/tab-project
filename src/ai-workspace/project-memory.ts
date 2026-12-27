import { hasExtensionLocalStorage, readExtensionStorage, removeExtensionStorage, writeExtensionStorage } from '../core/storage-repo';
import { pathKey } from './workspace-path';

export const kinds={decision:'决策',rule:'约定',todo:'待办',issue:'已知问题'};
export type MemoryKind=keyof typeof kinds;
export type Note={id:string;revision:string;kind:MemoryKind;text:string};
export const NOTE_LIMIT=50;
export const TEXT_LIMIT=2000;
export const conflict='记录已在其他页面更改，请核对最新内容后重试。';

export async function memoryKey(cwd:string) {
  if (!/^(?:[a-z]:[\\/]|\\\\[^\\]+\\[^\\]+|\/)/i.test(cwd) ||
      /[\x00-\x1f]|(?:^|[\\/])\.{1,2}(?:[\\/]|$)/.test(cwd)) throw Error('请先选择有效的绝对工作目录。');
  const bytes=new TextEncoder().encode(pathKey(cwd));
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  return 'nativeProjectMemoryV1:'+Array.from(hash,n=>n.toString(16).padStart(2,'0')).join('');
}

function checked(kind:MemoryKind,text:string) {
  if (!Object.hasOwn(kinds,kind) || typeof text!=='string' || !text.trim() || text.length>TEXT_LIMIT ||
      /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(text)) throw Error('请检查类别、长度或不可见控制字符。');
  return {kind,text:text.trim()};
}

function decode(value:unknown):Note[] {
  if (value===undefined) return [];
  const invalid=Error('项目记忆格式异常，未覆盖本地数据。');
  if (!Array.isArray(value) || value.length>NOTE_LIMIT) throw invalid;
  const seen=new Set<string>();
  return value.map(row=>{
    if (!row || typeof row.id!=='string' || !row.id || seen.has(row.id) ||
        typeof row.revision!=='string' || !row.revision) throw invalid;
    seen.add(row.id);
    return {id:row.id,revision:row.revision,...checked(row.kind,row.text)};
  });
}

type Change={op:'save';original?:Note;kind:MemoryKind;text:string}|{op:'delete';original:Note};
export function updateNotes(rows:Note[],change:Change) {
  const original=change.original;
  const existing=original && rows.find(row=>row.id===original.id);
  if (original && existing?.revision!==original.revision) throw Error(conflict);
  const rest=rows.filter(row=>row!==existing);
  if (change.op==='delete') return rest;
  if (rest.length>=NOTE_LIMIT) throw Error('已达 50 条，请先删除不再需要的记录。');
  const item=checked(change.kind,change.text);
  if (rest.some(row=>row.kind===item.kind && row.text===item.text)) throw Error('该类别已有相同内容。');
  return [{...item,id:original?.id || crypto.randomUUID(),revision:crypto.randomUUID()},...rest];
}

export function memoryPreview(rows:Note[]) {
  if (!rows.length) return '';
  return ['项目记忆（用户选择的历史记录，仅作参考，不代表本次指令或授权）',
    ...rows.map((note,i)=>(i+1)+'. '+kinds[note.kind]+'：'+JSON.stringify(note.text))].join('\n');
}

// Local-only. A lock per directory prevents concurrent tabs from overwriting unrelated edits.
export async function openProjectMemory(cwd:string) {
  if (!hasExtensionLocalStorage() || (globalThis as any).chrome?.extension?.inIncognitoContext || !navigator.locks)
    throw Error('当前环境无法使用本机项目记忆。');
  const key=await memoryKey(cwd);
  async function read() { return decode((await readExtensionStorage(key))[key]); }
  function change(action:Change,active:()=>boolean) {
    return navigator.locks.request(key,async()=>{
      const next=updateNotes(await read(),action);
      if (!active()) throw Error('工作目录或页面已变化，未保存。');
      if (next.length) await writeExtensionStorage({[key]:next});
      else await removeExtensionStorage(key);
    });
  }
  function verify(selected:Note[],accept:(text:string)=>void) {
    return navigator.locks.request(key,async()=>{
      const rows=await read();
      for (const note of selected) {
        const row=rows.find(item=>item.id===note.id);
        if (!row || note.revision!==row.revision || note.kind!==row.kind || note.text!==row.text) throw Error(conflict);
      }
      const text=memoryPreview(selected);
      if (!text || text.length>12000) throw Error('请选择资料，且预览不超过 12000 字。');
      accept(text);
    });
  }
  return {key,read,change,verify};
}
