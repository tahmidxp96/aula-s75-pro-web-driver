import { describe, expect, it } from 'vitest';
import { detectContent, placeImage, rotatedBox } from '../src/media/geometry';
import { dedupe, fitDelays, normalizeDelay, resample, duration } from '../src/media/timeline';
import { ditherRgb565 } from '../src/media/dither';
import { encodeGif, lzw, toIndices } from '../src/media/gif';
import { sniffType, unreadableMessage } from '../src/media/prepare';

const px = (n: number, v: number) => new Uint8ClampedArray(n * 4).fill(v);
const frame = (v: number, delayMs: number) => ({ rgba: px(64, v), delayMs });

describe('geometry', () => {
  it('cover fills and crops around the focus', () => {
    const r = placeImage(400, 200, 135, 240, { fit: 'cover', zoom: 1, focusX: 0, focusY: 0.5 });
    expect(r.h).toBeCloseTo(240); expect(r.w).toBeCloseTo(480);
    expect(r.x).toBe(0);                       // focus left edge
    const c = placeImage(400, 200, 135, 240, { fit: 'cover', zoom: 1, focusX: 0.5, focusY: 0.5 });
    expect(c.x).toBeCloseTo((135 - 480) / 2);  // centred
  });
  it('contain letterboxes and centres', () => {
    const r = placeImage(400, 200, 135, 240, { fit: 'contain', zoom: 1, focusX: 0, focusY: 0 });
    expect(r.w).toBeCloseTo(135); expect(r.y).toBeCloseTo((240 - 67.5) / 2);
  });
  it('rotated box swaps for 90/270', () => {
    expect(rotatedBox(135, 240, 90)).toEqual([240, 135]);
    expect(rotatedBox(135, 240, 180)).toEqual([135, 240]);
  });
  it('detects solid borders', () => {
    const w = 10, h = 8, d = new Uint8ClampedArray(w * h * 4);
    for (let y = 2; y < 6; y++) for (let x = 3; x < 8; x++) d.set([255, 255, 255, 255], (y * w + x) * 4);
    expect(detectContent(d, w, h)).toEqual({ x: 3, y: 2, w: 5, h: 4 });
    expect(detectContent(new Uint8ClampedArray(w * h * 4), w, h)).toEqual({ x: 0, y: 0, w, h });
  });
});

describe('timeline', () => {
  it('normalises tiny delays like browsers', () => {
    expect(normalizeDelay(0)).toBe(100); expect(normalizeDelay(10)).toBe(100); expect(normalizeDelay(20)).toBe(20);
  });
  it('merges near-identical frames, keeping time', () => {
    const r = dedupe([frame(10, 50), frame(11, 50), frame(200, 50)], 2);
    expect(r.frames.map((f) => f.delayMs)).toEqual([100, 50]);
    expect(r.merged).toBe(1);
  });
  it('resamples to a budget with the same duration', () => {
    const fr = Array.from({ length: 300 }, (_, i) => frame(i % 255, 20));
    const r = resample(fr, 100);
    expect(r.length).toBeLessThanOrEqual(100);
    expect(duration(r)).toBeCloseTo(6000);
  });
  it('splits long frames within budget, else clamps', () => {
    const s = fitDelays([frame(1, 1200), frame(2, 100)], 10, 'split');
    expect(s.frames.map((f) => f.delayMs)).toEqual([400, 400, 400, 100]);
    expect(s.split).toBe(1);
    const c = fitDelays([frame(1, 1200), frame(2, 100)], 2, 'split'); // no budget
    expect(c.frames.map((f) => f.delayMs)).toEqual([510, 100]);
    expect(c.clamped).toBe(1);
    expect(fitDelays([frame(1, 1)], 5, 'clamp').frames[0].delayMs).toBe(2);
  });
});

describe('dither', () => {
  it('stays within one quantisation step', () => {
    const d = px(16, 100);
    ditherRgb565(d, 4, 4);
    for (let i = 0; i < d.length; i += 4) { expect(d[i] - 100).toBeLessThanOrEqual(8); expect(d[i + 1] - 100).toBeLessThanOrEqual(4); }
  });
});

/** Reference GIF LZW decoder for round-trip checks. */
function unlzw(data: Uint8Array, minCode = 8): number[] {
  const clear = 1 << minCode, eoi = clear + 1;
  let size = minCode + 1, pos = 0, dict: number[][] = [], prev: number[] | null = null;
  const reset = () => { dict = Array.from({ length: clear }, (_, i) => [i]); dict.push([], []); size = minCode + 1; prev = null; };
  const read = () => { let v = 0; for (let i = 0; i < size; i++, pos++) v |= ((data[pos >> 3] >> (pos & 7)) & 1) << i; return v; };
  const out: number[] = [];
  reset();
  for (;;) {
    const code = read();
    if (code === clear) { reset(); continue; }
    if (code === eoi) break;
    const entry: number[] = code < dict.length ? dict[code] : [...prev!, prev![0]];
    if (prev) { dict.push([...prev, entry[0]]); }
    out.push(...entry);
    prev = entry;
    if (dict.length === 1 << size && size < 12) size++;
  }
  return out;
}

describe('gif encoder', () => {
  it('LZW round-trips, including dictionary resets', () => {
    const noisy = Uint8Array.from({ length: 40000 }, (_, i) => (i * 7919) % 251);
    expect(unlzw(lzw(noisy))).toEqual(Array.from(noisy));
    const flat = new Uint8Array(5000).fill(3);
    expect(unlzw(lzw(flat))).toEqual(Array.from(flat));
  });
  it('writes a valid GIF89a container', () => {
    const g = encodeGif([{ rgba: px(4, 255), delayMs: 100 }, { rgba: px(4, 0), delayMs: 50 }], 2, 2);
    expect(String.fromCharCode(...g.subarray(0, 6))).toBe('GIF89a');
    expect(g[g.length - 1]).toBe(0x3b);
    expect(toIndices([255, 255, 255, 255])[0]).toBe(251); // white = last cube colour
  });
});

import { reduceFrames } from '../src/media/timeline';
describe('reduceFrames', () => {
  const solid = (v: number) => new Uint8ClampedArray(64 * 4).fill(v);
  it('drops near-duplicates before real changes and keeps duration', () => {
    // 0,0,0 (static) then 0→255 jump then 255,255
    const fr = [0, 1, 2, 255, 254].map((v) => ({ rgba: solid(v), delayMs: 40 }));
    const r = reduceFrames(fr, 2);
    expect(r.frames.map((f) => f.rgba[0])).toEqual([0, 255]);
    expect(r.frames.reduce((s, f) => s + f.delayMs, 0)).toBe(200);
  });
  it('is a no-op under the limit', () => {
    const fr = [{ rgba: solid(1), delayMs: 40 }];
    expect(reduceFrames(fr, 5).frames).toBe(fr);
  });
});

describe('sniffType (issue #10: pictures with an empty or wrong file type)', () => {
  const bytes = (...p: (number | string)[]) => new Uint8Array(p.flatMap((x) => typeof x === 'string' ? [...x].map((c) => c.charCodeAt(0)) : [x]));
  it('reads the real type from the first bytes', () => {
    expect(sniffType(bytes('GIF89a'))).toBe('image/gif');
    expect(sniffType(bytes(0x89, 'PNG', 13, 10))).toBe('image/png');
    expect(sniffType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe('image/jpeg');
    expect(sniffType(bytes('RIFF', 0, 0, 0, 0, 'WEBP'))).toBe('image/webp');
    expect(sniffType(bytes(0, 0, 0, 24, 'ftypavif'))).toBe('image/avif');
    expect(sniffType(bytes(0, 0, 0, 24, 'ftypheic'))).toBe('image/heic');
    expect(sniffType(bytes(0, 0, 0, 24, 'ftypmif1'))).toBe('image/heic');
    expect(sniffType(bytes('hello'))).toBe('');
  });
  it('explains HEIC photos', () => {
    expect(unreadableMessage('image/heic')).toMatch(/HEIC.*JPEG/);
    expect(unreadableMessage('')).toMatch(/JPEG, PNG, GIF or WebP/);
  });
});
