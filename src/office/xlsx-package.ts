import { Inflate } from 'fflate';

export const MAX_PACKAGE = 8 * 1024 * 1024;
const MAX_EXPANDED = 24 * 1024 * 1024;
const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i++) n = (n >>> 1) ^ ((n & 1) ? 0xedb88320 : 0);
  return n;
});
function invalid(): never { throw new Error('XLSX 压缩包损坏、加密、含宏或超出安全限制'); }

// Only classic, single-disk ZIP. Check the directory BEFORE allocating; enforce
// actual output limits during inflation too, including for forged size fields.
export function openPackage(bytes: Uint8Array) {
  if (bytes.length > MAX_PACKAGE || bytes.length < 22) invalid();
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  const u16 = (i: number) => view.getUint16(i, true);
  const u32 = (i: number) => view.getUint32(i, true);
  let end = bytes.length - 22;
  while (end >= 0 && u32(end) !== 0x06054b50) end--;
  if (end < 0 || end + 22 + u16(end + 20) !== bytes.length || u32(end + 4) !== 0) invalid();
  const count = u16(end + 10);
  let pos = u32(end + 16), total = 0;
  if (!count || count > 512 || count !== u16(end + 8) || pos + u32(end + 12) !== end) invalid();
  const directory = pos;
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const parts = new Map<string, Uint8Array>();
  for (let i = 0; i < count; i++) {
    if (pos + 46 > end || u32(pos) !== 0x02014b50) invalid();
    const method = u16(pos + 10), length = u32(pos + 20), size = u32(pos + 24), local = u32(pos + 42);
    const name = decoder.decode(bytes.subarray(pos + 46, pos + 46 + u16(pos + 28)));
    if (!name || /(?:^|\/)\.\.?\/|[\\:\0]|^\/|vbaProject|macrosheets/i.test(name) || parts.has(name) ||
      (total += size) > MAX_EXPANDED || (method !== 0 && method !== 8) || (u16(pos + 8) & 1) ||
      local + 30 > directory || u32(local) !== 0x04034b50 || u16(local + 8) !== method || u16(local + 6) !== u16(pos + 8)) invalid();
    const start = local + 30 + u16(local + 26) + u16(local + 28);
    if (start + length > directory || decoder.decode(bytes.subarray(local + 30, local + 30 + u16(local + 26))) !== name) invalid();
    const out = new Uint8Array(size);
    let offset = 0, crc = -1;
    function append(chunk: Uint8Array) {
      if (offset + chunk.length > size) invalid();
      out.set(chunk, offset); offset += chunk.length;
      for (const value of chunk) crc = (crc >>> 8) ^ crcTable[(crc ^ value) & 255];
    }
    if (!method) append(bytes.subarray(start, start + length));
    else {
      const stream = new Inflate(append);
      for (let j = 0; j < length; j += 4096) stream.push(bytes.subarray(start + j, start + Math.min(j + 4096, length)), j + 4096 >= length);
    }
    if (offset !== size || (~crc >>> 0) !== u32(pos + 16)) invalid();
    parts.set(name, out);
    pos += 46 + u16(pos + 28) + u16(pos + 30) + u16(pos + 32);
  }
  if (pos !== end) invalid();
  return (name: string, optional = false) => {
    const data = parts.get(name);
    if (!data && !optional) throw new Error(`XLSX 缺少部件：${name}`);
    return data ? decoder.decode(data) : '';
  };
}
