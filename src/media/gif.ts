// Minimal animated GIF encoder (GIF89a). One global palette per file, built by
// median cut over a 15-bit colour histogram of all frames, so gradients and small
// details both survive. Output loops forever. toIndices() keeps the fixed 6×7×6
// cube as a fast fallback.

const R = 6, G = 7, B = 6;


const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + .5) / 16 - .5);
const q = (v: number, levels: number, d: number) => Math.min(levels - 1, Math.max(0, Math.round((v * (levels - 1)) / 255 + d)));

/** Maps RGBA to the fixed colour cube. With `width`, applies 4×4 ordered dithering so gradients don't band. */
export function toIndices(rgba: ArrayLike<number>, width = 0): Uint8Array {
  const n = rgba.length / 4, out = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const d = width ? BAYER[((Math.floor(i / width) & 3) << 2) | (i % width & 3)] : 0;
    const r = q(rgba[i * 4], R, d);
    const g = q(rgba[i * 4 + 1], G, d);
    const b = q(rgba[i * 4 + 2], B, d);
    out[i] = r * G * B + g * B + b;
  }
  return out;
}

class Bytes {
  buf = new Uint8Array(1 << 16); len = 0;
  push(...v: number[]) { for (const x of v) this.byte(x); }
  byte(x: number) {
    if (this.len === this.buf.length) { const n = new Uint8Array(this.buf.length * 2); n.set(this.buf); this.buf = n; }
    this.buf[this.len++] = x & 0xff;
  }
  u16(x: number) { this.byte(x); this.byte(x >> 8); }
  str(s: string) { for (const c of s) this.byte(c.charCodeAt(0)); }
  bytes(b: Uint8Array) { for (const x of b) this.byte(x); }
  out() { return this.buf.slice(0, this.len); }
}

/** GIF LZW: variable-width codes, LSB-first bit packing. Exported for tests. */
export function lzw(indices: Uint8Array, minCode = 8): Uint8Array {
  const clear = 1 << minCode, eoi = clear + 1;
  const out: number[] = [];
  let acc = 0, bits = 0, size = minCode + 1, next = eoi + 1;
  const dict = new Map<number, number>();
  const emit = (code: number) => {
    acc |= code << bits; bits += size;
    while (bits >= 8) { out.push(acc & 0xff); acc >>>= 8; bits -= 8; }
  };
  emit(clear);
  let prefix = indices[0];
  for (let i = 1; i < indices.length; i++) {
    const k = indices[i], key = (prefix << 8) | k;
    const hit = dict.get(key);
    if (hit !== undefined) { prefix = hit; continue; }
    emit(prefix);
    if (next < 4096) {
      dict.set(key, next++);
      if (next > 1 << size && size < 12) size++;
    } else {
      emit(clear);
      dict.clear(); next = eoi + 1; size = minCode + 1;
    }
    prefix = k;
  }
  emit(prefix);
  emit(eoi);
  if (bits > 0) out.push(acc & 0xff);
  return Uint8Array.from(out);
}

const key = (r: number, g: number, b: number) => ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);

/** Median-cut palette (≤256 colours) and a 15-bit lookup table into it. */
export function adaptivePalette(frames: { rgba: ArrayLike<number> }[]): { pal: Uint8Array; lut: Uint8Array } {
  const hist = new Uint32Array(32768);
  for (const f of frames) for (let i = 0; i < f.rgba.length; i += 4) hist[key(f.rgba[i], f.rgba[i + 1], f.rgba[i + 2])]++;
  const used: number[] = [];
  for (let k = 0; k < 32768; k++) if (hist[k]) used.push(k);
  const ch = (k: number, c: number) => (k >> (10 - c * 5)) & 31;
  let boxes: number[][] = [used];
  while (boxes.length < 256) {
    // Split the box with the widest channel range (weighted by population).
    let best = -1, bestScore = 0, bestCh = 0;
    boxes.forEach((b, i) => {
      if (b.length < 2) return;
      let pop = 0;
      for (let c = 0; c < 3; c++) {
        let lo = 31, hi = 0;
        for (const k of b) { const v = ch(k, c); if (v < lo) lo = v; if (v > hi) hi = v; }
        if (c === 0) for (const k of b) pop += hist[k];
        const score = (hi - lo) * Math.sqrt(pop);
        if (score > bestScore) { bestScore = score; best = i; bestCh = c; }
      }
    });
    if (best < 0) break;
    const b = boxes[best].sort((x, y) => ch(x, bestCh) - ch(y, bestCh));
    let total = 0; for (const k of b) total += hist[k];
    let acc = 0, cut = 1;
    for (; cut < b.length - 1; cut++) { acc += hist[b[cut - 1]]; if (acc >= total / 2) break; }
    boxes.splice(best, 1, b.slice(0, cut), b.slice(cut));
  }
  boxes = boxes.filter((b) => b.length);
  const pal = new Uint8Array(256 * 3), lut = new Uint8Array(32768);
  boxes.forEach((b, i) => {
    let n = 0, r = 0, g = 0, bl = 0;
    for (const k of b) { const w = hist[k]; n += w; r += ch(k, 0) * w; g += ch(k, 1) * w; bl += ch(k, 2) * w; }
    pal[i * 3] = Math.round((r / n) * 255 / 31); pal[i * 3 + 1] = Math.round((g / n) * 255 / 31); pal[i * 3 + 2] = Math.round((bl / n) * 255 / 31);
  });
  for (const k of used) {
    const r = ch(k, 0) * 255 / 31, g = ch(k, 1) * 255 / 31, b = ch(k, 2) * 255 / 31;
    let bi = 0, bd = Infinity;
    for (let i = 0; i < boxes.length; i++) {
      const dr = pal[i * 3] - r, dg = pal[i * 3 + 1] - g, db = pal[i * 3 + 2] - b, d = 2 * dr * dr + 4 * dg * dg + 3 * db * db;
      if (d < bd) { bd = d; bi = i; }
    }
    lut[k] = bi;
  }
  return { pal, lut };
}

export function encodeGif(frames: { rgba: ArrayLike<number>; delayMs: number }[], w: number, h: number): Uint8Array {
  const o = new Bytes();
  o.str('GIF89a'); o.u16(w); o.u16(h);
  o.push(0xf7, 0, 0);            // global colour table, 256 entries
  const { pal, lut } = adaptivePalette(frames);
  o.bytes(pal);
  o.push(0x21, 0xff, 11); o.str('NETSCAPE2.0'); o.push(3, 1, 0, 0, 0); // loop forever
  for (const f of frames) {
    o.push(0x21, 0xf9, 4, 0x04);  // graphic control: disposal "do not dispose"
    o.u16(Math.max(2, Math.round(f.delayMs / 10))); o.push(0, 0);
    o.push(0x2c); o.u16(0); o.u16(0); o.u16(w); o.u16(h); o.push(0);
    o.push(8);
    const px = new Uint8Array(w * h);
    for (let i = 0; i < px.length; i++) px[i] = lut[key(f.rgba[i * 4], f.rgba[i * 4 + 1], f.rgba[i * 4 + 2])];
    const data = lzw(px);
    for (let i = 0; i < data.length; i += 255) {
      const n = Math.min(255, data.length - i);
      o.byte(n); o.bytes(data.subarray(i, i + n));
    }
    o.push(0);
  }
  o.push(0x3b);
  return o.out();
}
