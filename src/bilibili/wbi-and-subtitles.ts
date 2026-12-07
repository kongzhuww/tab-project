/**
 * Pure WBI signing, subtitle text extraction, and quality label helpers for Bilibili.
 */

export function biliMd5(inputStr: string): string {
  function L(x: number, c: number) { return (x << c) | (x >>> (32 - c)); }
  const S = [7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21];
  const K = new Array(64).fill(0).map((_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32));
  const bytes = new TextEncoder().encode(inputStr);
  const bitLen = bytes.length * 8;
  const padded = new Uint8Array((Math.floor((bytes.length + 8) / 64) + 1) * 64);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const dv = new DataView(padded.buffer);
  dv.setUint32(padded.length - 8, bitLen >>> 0, true);
  dv.setUint32(padded.length - 4, Math.floor(bitLen / 0x100000000), true);
  let a = 0x67452301, b = 0xefcdab89, c = 0x98badcfe, d = 0x10325476;
  for (let i = 0; i < padded.length; i += 64) {
    const M = new Array(16);
    for (let j = 0; j < 16; j++) M[j] = dv.getUint32(i + j * 4, true);
    let A = a, B = b, C = c, D = d;
    for (let j = 0; j < 64; j++) {
      let F: number, g: number;
      if (j < 16) { F = (B & C) | (~B & D); g = j; }
      else if (j < 32) { F = (D & B) | (~D & C); g = (5 * j + 1) % 16; }
      else if (j < 48) { F = B ^ C ^ D; g = (3 * j + 5) % 16; }
      else { F = C ^ (B | ~D); g = (7 * j) % 16; }
      const tmp = (F + A + K[j] + M[g]) >>> 0;
      A = D; D = C; C = B;
      B = (B + L(tmp, S[j])) >>> 0;
    }
    a = (a + A) >>> 0; b = (b + B) >>> 0; c = (c + C) >>> 0; d = (d + D) >>> 0;
  }
  function le(x: number) {
    let s = "";
    for (let i = 0; i < 4; i++) s += ((x >>> (i * 8)) & 0xff).toString(16).padStart(2, "0");
    return s;
  }
  return le(a) + le(b) + le(c) + le(d);
}

export const WBI_MIXIN_TAB = [
  46, 47, 18, 2, 53, 8, 23, 32, 15, 50, 10, 31, 58, 3, 45, 35, 27, 43, 5, 49,
  33, 9, 42, 19, 29, 28, 14, 39, 12, 38, 41, 13, 37, 48, 7, 16, 24, 55, 40, 61,
  26, 17, 0, 1, 60, 51, 30, 4, 22, 25, 54, 21, 56, 59, 6, 63, 57, 62, 11, 36,
  20, 34, 44, 52
];

export function calculateWbiSign(params: Record<string, any>, ik: string, sk: string): { signedQuery: string; w_rid: string; wts: number } {
  const mk = WBI_MIXIN_TAB.map((i) => (ik + sk)[i]).join("").slice(0, 32);
  const wts = Math.round(Date.now() / 1000);
  const p: Record<string, any> = { ...params, wts };
  const sortedKeys = Object.keys(p).sort();
  const q = sortedKeys
    .map((k) => encodeURIComponent(k) + "=" + encodeURIComponent(String(p[k]).replace(/[!'()*]/g, "")))
    .join("&");
  const w_rid = biliMd5(q + mk);
  return {
    signedQuery: `${q}&w_rid=${w_rid}`,
    w_rid,
    wts
  };
}

export function parseSrtToPlainText(srt: string): string {
  const lines = srt.replace(/^\uFEFF/, "").split(/\r?\n/);
  const out: string[] = [];
  let buf: string[] = [];
  const flush = () => {
    const text = buf
      .filter((l) => !/^\d+$/.test(l) && !l.includes("-->") && !/^(WEBVTT|Kind:|Language:)/i.test(l))
      .join("\r\n")
      .trim();
    if (text) out.push(text);
    buf = [];
  };
  for (const raw of lines) {
    const line = raw.trim();
    if (line === "") flush();
    else buf.push(line);
  }
  flush();
  return out.join("\r\n");
}

export function extractSubtitlesFromText(text: string, filename = ""): string {
  const ext = (filename || "").split(".").pop()?.toLowerCase();
  if (ext === "json" || /^\s*[\[{]/.test(text)) {
    try {
      const j = JSON.parse(text);
      const body = j?.body || j?.data?.body || (Array.isArray(j) ? j : null);
      if (Array.isArray(body) && body.length) {
        const lines = body.map((b: any) => (b && typeof b === "object" ? b.content : String(b))).filter((s: any) => s && String(s).trim());
        if (lines.length) return lines.join("\r\n");
      }
    } catch {}
  }
  if (text.includes("[Events]")) {
    const dialogues = text.split(/\r?\n/).filter((l) => /^Dialogue:/i.test(l));
    if (dialogues.length) {
      const lines = dialogues.map((l) => {
        const content = l.split(",").slice(9).join(",").replace(/\{[^}]*\}/g, "").replace(/\\N/g, "\r\n").trim();
        return content;
      }).filter(Boolean);
      if (lines.length) return lines.join("\r\n");
    }
  }
  return parseSrtToPlainText(text);
}

export function getBiliQualityShortLabel(qn: number | string): string {
  const num = Number(qn);
  if (num >= 120) return "4K";
  if (num === 116) return "1080P60";
  if (num === 112) return "1080P+";
  if (num === 80) return "1080P";
  if (num === 74) return "720P60";
  if (num === 64) return "720P";
  if (num === 32) return "480P";
  if (num === 16) return "360P";
  return num > 0 ? `${num}P` : "清晰度";
}

export function getBiliQualityFullLabel(qn: number | string, desc = ""): string {
  if (desc && typeof desc === "string" && desc.trim()) return desc.trim();
  const num = Number(qn);
  if (num >= 120) return "超清 4K";
  if (num === 116) return "高清 1080P 60帧";
  if (num === 112) return "高清 1080P+ 高码率";
  if (num === 80) return "高清 1080P";
  if (num === 74) return "高码率 720P 60帧";
  if (num === 64) return "高清 720P";
  if (num === 32) return "清晰 480P";
  if (num === 16) return "流畅 360P";
  return `${num}P`;
}
