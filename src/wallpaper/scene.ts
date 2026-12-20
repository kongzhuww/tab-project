export function isScene(type: unknown, entry: unknown): boolean {
  return String(type).trim().toLowerCase() === "scene" || /(?:\.pkg|(?:^|[\\/])scene\.json)$/i.test(String(entry));
}

type Asset = { path: string; file: File; packed?: boolean };
const MiB = 1024 * 1024;
const maxPixels = 17 * MiB;

function check(ok: unknown): asserts ok {
  if (!ok) throw Error("Invalid scene data");
}

class Reader {
  pos = 0;
  constructor(readonly bytes: Uint8Array) {}
  int() {
    const value = new DataView(this.bytes.buffer, this.bytes.byteOffset + this.pos, 4).getUint32(0, true);
    this.pos += 4;
    return value;
  }
  string(n: number) {
    check(n <= 1024 && this.pos + n <= this.bytes.length);
    const value = new TextDecoder().decode(this.bytes.subarray(this.pos, this.pos + n));
    this.pos += n;
    return value.replace(/\0$/, "");
  }
}

// Offsets are relative to the end of the directory. Slice lazily even for multi-GB archives.
export async function packageAssets(file: Blob): Promise<Asset[]> {
  const r = new Reader(new Uint8Array(await file.slice(0, 4 * MiB).arrayBuffer()));
  check(/^PKGV000[12]$/.test(r.string(r.int())));
  const count = r.int();
  check(count <= 16384);
  const entries = Array.from({ length: count }, () => ({
    path: r.string(r.int()).replaceAll("\\", "/"), offset: r.int(), length: r.int(),
  }));
  const assets: Asset[] = [];
  for (const { path, offset, length } of entries) {
    const start = r.pos + offset;
    if (!length || length > 80 * MiB || start + length > file.size || !/\.(json|tex|png|webp|jpe?g)$/i.test(path)) continue;
    assets.push({ path, packed: true, file: new File([file.slice(start, start + length)], path.split("/").pop()!) });
  }
  return assets;
}

export function unpackLz4(input: Uint8Array, size: number) {
  check(size > 0 && size <= maxPixels * 4);
  const out = new Uint8Array(size);
  let i = 0, j = 0;
  function length(n: number) {
    if (n === 15) {
      let extra;
      do { check(i < input.length); extra = input[i++]; n += extra; } while (extra === 255);
    }
    return n;
  }
  while (i < input.length) {
    const token = input[i++];
    const literals = length(token >> 4);
    check(i + literals <= input.length && j + literals <= size);
    out.set(input.subarray(i, i + literals), j);
    i += literals;
    j += literals;
    if (i === input.length) break;
    check(i + 2 <= input.length);
    const offset = input[i++] | (input[i++] << 8);
    const count = length(token & 15) + 4;
    check(offset && offset <= j && j + count <= size);
    for (let k = 0; k < count; k++, j++) out[j] = out[j - offset];
  }
  check(j === size);
  return out;
}

function mime(data: Uint8Array) {
  if (data[0] === 255 && data[1] === 216 && data[2] === 255) return "image/jpeg";
  const head = String.fromCharCode(...data.subarray(0, 12));
  if (head.startsWith("\x89PNG")) return "image/png";
  if (head.startsWith("RIFF") && head.endsWith("WEBP")) return "image/webp";
  return "";
}

export async function texture(file: File) {
  check(file.size <= 80 * MiB);
  const r = new Reader(new Uint8Array(await file.arrayBuffer()));
  check(r.string(9) === "TEXV0005" && /^TEXI\d{4}$/.test(r.string(9)));
  const format = r.int();
  r.pos += 12;
  const w = r.int(), h = r.int();
  r.pos += 4;
  const magic = r.string(9);
  check(/^TEXB000[1-4]$/.test(magic) && r.int());
  const version = Number(magic.slice(-1));
  if (version >= 3) r.int();
  if (version === 4) check(!r.int());
  check(r.int()); // mipmap count, largest first
  const width = r.int(), height = r.int();
  check(width && height && width <= 16384 && height <= 16384 && width * height <= maxPixels);
  const compressed = version >= 2 && r.int();
  const size = version >= 2 ? r.int() : 0;
  const length = r.int();
  check(length && r.pos + length <= file.size);
  const block = r.bytes.subarray(r.pos, r.pos + length);
  const bytes = compressed ? unpackLz4(block, size) : block;
  const type = mime(bytes);
  if (type) return new File([new Uint8Array(bytes)], file.name + "." + type.slice(6), { type });
  check(format === 0 && bytes.length === width * height * 4);
  const canvas = new OffscreenCanvas(Math.min(w || width, width), Math.min(h || height, height));
  const ctx = canvas.getContext("2d");
  check(ctx);
  ctx.putImageData(new ImageData(new Uint8ClampedArray(bytes), width, height), 0, 0);
  return new File([await canvas.convertToBlob()], file.name + ".png", { type: "image/png" });
}

async function backgroundNames(assets: Asset[]) {
  const names = new Set<string>();
  const scene = assets.find(a => /(^|\/)scene\.json$/i.test(a.path));
  if (!scene || scene.file.size > 2 * MiB) return names;
  try {
    const json = JSON.parse(await scene.file.text());
    const objects = Array.isArray(json.objects) ? json.objects.slice(0, 1024) : [];
    const layer = objects.find((o: any) => /background|wallpaper|canvas|背景|^bg$/i.test(o?.name) && o.visible !== false)
      || objects.find((o: any) => o?.image && o.visible !== false);
    const queue = [json.background, layer?.image, layer?.texture, layer?.material];
    for (let i = 0; i < Math.min(queue.length, 16); i++) {
      const path = queue[i];
      if (typeof path !== "string") continue;
      names.add(stem(path));
      const ref = assets.find(a => a.path.toLowerCase() === path.toLowerCase());
      if (ref && /\.json$/i.test(path) && ref.file.size < 256 * 1024) {
        const model = JSON.parse(await ref.file.text());
        queue.push(model.material, model.passes?.[0]?.textures?.[0]);
      }
    }
  } catch { /* Fall back to dimensions for incomplete scene graphs. */ }
  return names;
}

function stem(path: string) {
  return path.toLowerCase().split(/[\\/]/).pop()!.replace(/\.[^.]+$/, "");
}

export async function sceneImage(files: Asset[], preview?: string) {
  const assets = files.slice(0, 16384);
  for (const a of files.filter(a => /\.pkg$/i.test(a.path)).slice(0, 4)) {
    try { assets.push(...await packageAssets(a.file)); } catch { /* Keep loose candidates. */ }
  }
  const names = await backgroundNames(assets);
  let best: (File & { scene: { width: number; height: number; source: string } }) | undefined;
  let score = 0, budget = 512 * MiB;
  const rank = (path: string) => path.toLowerCase() === preview?.toLowerCase() || /^(preview|thumb(nail)?)([-_ .]|$)/.test(stem(path))
    ? 0 : names.has(stem(path)) ? 3 : /background|wallpaper|^bg$/.test(stem(path)) ? 2 : 1;
  const candidates = assets.filter(a => /\.(tex|png|jpe?g|gif|webp|avif)$/i.test(a.path) && a.file.size && a.file.size <= 80 * MiB &&
    !/(mask|particles?|normalmap|roughness|opacity)/i.test(a.path));
  // Validate the fallback before spending the decode budget on large textures.
  const priority = (a: Asset) => rank(a.path) || 4;
  candidates.sort((a,b) => priority(b) - priority(a) || b.file.size - a.file.size);
  for (const a of candidates.slice(0, 96)) {
    if (a.file.size > budget) continue;
    budget -= a.file.size;
    try {
      let file = /\.tex$/i.test(a.path) ? await texture(a.file) : a.file;
      if (!file.type && file.slice) {
        const type = mime(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
        if (type) file = new File([file], file.name, { type });
      }
      let width = 0, height = 0;
      if (typeof Image !== "undefined") {
        const image = new Image();
        const url = URL.createObjectURL(file);
        try {
          await new Promise<void>((resolve, reject) => {
            image.onload = () => resolve();
            image.onerror = reject;
            image.src = url;
          });
          width = image.naturalWidth;
          height = image.naturalHeight;
        } finally { URL.revokeObjectURL(url); }
      }
      if (width * height > maxPixels || width > 16384 || height > 16384) continue;
      const bitmap = await createImageBitmap(file, { resizeWidth: 32, resizeHeight: 32 });
      try {
        const ctx = new OffscreenCanvas(32, 32).getContext("2d");
        if (!ctx) continue;
        ctx.drawImage(bitmap, 0, 0, 32, 32);
        const pixels = ctx.getImageData(0, 0, 32, 32).data;
        let opaque = 0, colored = false;
        for (let i = 3; i < pixels.length; i += 4) {
          if (pixels[i] >= 240) opaque++;
          if (pixels[i] && Math.min(pixels[i-3], pixels[i-2], pixels[i-1]) < 255) colored = true;
        }
        if (!colored || opaque < pixels.length * .2) continue;
        if (!width) ({ width, height } = bitmap);
        const area = width * height, level = rank(a.path);
        if (area > maxPixels) continue;
        const value = area + (level && Math.max(width,height) >= 1024 ? maxPixels * (level === 3 ? 2 : 1) : 0);
        if (value <= score) continue;
        score = value;
        best = Object.assign(file, { scene: { width, height, source: level ? a.packed ? "scene-pkg" : "scene-image" : "preview" } });
      } finally { bitmap.close(); }
    } catch { /* Skip corrupt and unsupported textures independently. */ }
  }
  if (!best) throw new Error("UNSUPPORTED_WE_SCENE");
  return best;
}
