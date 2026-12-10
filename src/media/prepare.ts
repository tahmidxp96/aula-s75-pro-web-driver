// Turns any image/GIF into frames the S75 Pro screen accepts. Runs anywhere with
// ImageDecoder/createImageBitmap/OffscreenCanvas: a page, a Web Worker, or a
// headless browser. No DOM required.
import { MAX_FRAMES, SCREEN_H, SCREEN_W, chunkCount } from '../protocol/s75pro/screen';
import { ditherRgb565 } from './dither';
import { detectContent, placeImage, rotatedBox, type Rect } from './geometry';
import { dedupe, duration, fitDelays, normalizeDelay, reduceFrames } from './timeline';
import { DEFAULT_OPTIONS, type PrepareOptions, type PrepareStats, type RgbaFrame } from './types';

export const DECODE_LIMIT = 1500; // frames read from very long GIFs

interface ImgDecoder {
  tracks: { ready: Promise<void>; selectedTrack: { frameCount: number } | null };
  completed: Promise<void>;
  decode(o: { frameIndex: number }): Promise<{ image: VideoFrame }>;
  close(): void;
}
type Ctor = new (o: { data: ArrayBuffer; type: string }) => ImgDecoder;

type Progress = (stage: string, done: number, total: number) => void;

/**
 * The real type of an image file, read from its first bytes. A file's own type can be empty
 * or wrong (a renamed file, or one dragged in from some apps), so the bytes win.
 */
export function sniffType(b: Uint8Array): string {
  const at = (o: number, s: string) => [...s].every((c, i) => b[o + i] === c.charCodeAt(0));
  if (at(0, 'GIF8')) return 'image/gif';
  if (b[0] === 0x89 && at(1, 'PNG')) return 'image/png';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (at(0, 'RIFF') && at(8, 'WEBP')) return 'image/webp';
  if (at(0, 'BM')) return 'image/bmp';
  if (at(4, 'ftyp')) {
    const brand = String.fromCharCode(...b.slice(8, 12));
    if (/^avi[fs]$/.test(brand)) return 'image/avif';
    if (/^(heic|heix|heim|heis|hevc|hevx|mif1|msf1)$/.test(brand)) return 'image/heic';
  }
  return '';
}

/** Said when no decoder can read a file. HEIC is what iPhones and Macs save photos as by default. */
export function unreadableMessage(type: string): string {
  return type === 'image/heic'
    ? 'it is a HEIC photo, which this browser can\'t open. Save it as JPEG or PNG first (on a Mac: open it in Preview, then File > Export > JPEG)'
    : 'this browser can\'t open that file as a picture. Try a JPEG, PNG, GIF or WebP';
}

/** A still picture as a bitmap, trying each decoder the browser has. Null if none can read it. */
async function still(input: Blob, type: string): Promise<ImageBitmap | null> {
  const blob = type && type !== input.type ? new Blob([input], { type }) : input;
  try { return await createImageBitmap(blob); } catch {}
  // Some browsers decode more in an <img> than in createImageBitmap. Pages only (no DOM in a worker).
  if (typeof Image === 'undefined' || typeof URL.createObjectURL !== 'function') return null;
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return await createImageBitmap(img);
  } catch { return null; } finally { URL.revokeObjectURL(url); }
}

/** Yields source frames one at a time (bitmap must be closed by the caller). */
export async function* frames(input: Blob, onProgress?: Progress): AsyncGenerator<{ bitmap: ImageBitmap; delayMs: number; total: number }> {
  const ImageDecoder = (globalThis as unknown as { ImageDecoder?: Ctor }).ImageDecoder;
  const type = sniffType(new Uint8Array(await input.slice(0, 32).arrayBuffer())) || input.type;
  // Animated formats go through ImageDecoder for every frame. If it can't read the file
  // (an unusual encoder, or a browser that limits it), fall back to reading one still frame.
  if (ImageDecoder && /gif|webp|png|avif/.test(type)) {
    let yielded = 0;
    let dec: ImgDecoder | null = null;
    try {
      dec = new ImageDecoder({ data: await input.arrayBuffer(), type });
      await dec.tracks.ready; await dec.completed;
      const total = dec.tracks.selectedTrack?.frameCount ?? 1;
      const n = Math.min(total, DECODE_LIMIT);
      for (let i = 0; i < n; i++) {
        const { image } = await dec.decode({ frameIndex: i });
        const delayMs = image.duration ? image.duration / 1000 : 100;
        const bitmap = await createImageBitmap(image);
        image.close();
        onProgress?.('Decoding', i + 1, n);
        yielded++;
        yield { bitmap, delayMs, total };
      }
      return;
    } catch (e) {
      if (yielded) throw e;
    } finally { dec?.close(); }
  }
  const bitmap = await still(input, type);
  if (!bitmap) throw new Error(unreadableMessage(type));
  yield { bitmap, delayMs: 1000, total: 1 };
}

function canvas(w: number, h: number) {
  const c = new OffscreenCanvas(w, h);
  return c.getContext('2d', { willReadFrequently: true })!;
}

/** Content rectangle of a bitmap, ignoring solid borders (measured at ≤ 400 px). */
function trimRect(bm: ImageBitmap): Rect {
  const s = Math.min(1, 400 / Math.max(bm.width, bm.height));
  const w = Math.max(1, Math.round(bm.width * s)), h = Math.max(1, Math.round(bm.height * s));
  const ctx = canvas(w, h);
  ctx.drawImage(bm, 0, 0, w, h);
  const r = detectContent(ctx.getImageData(0, 0, w, h).data, w, h);
  return { x: r.x / s, y: r.y / s, w: r.w / s, h: r.h / s };
}

function render(ctx: OffscreenCanvasRenderingContext2D, bm: ImageBitmap, src: Rect, o: PrepareOptions): Uint8ClampedArray {
  const [bw, bh] = rotatedBox(SCREEN_W, SCREEN_H, o.rotate);
  const p = placeImage(src.w, src.h, bw, bh, o);
  ctx.save();
  ctx.fillStyle = o.background;
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  ctx.translate(SCREEN_W / 2, SCREEN_H / 2);
  ctx.rotate((o.rotate * Math.PI) / 180);
  ctx.translate(-bw / 2, -bh / 2);
  ctx.beginPath(); ctx.rect(0, 0, bw, bh); ctx.clip();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bm, src.x, src.y, src.w, src.h, p.x, p.y, p.w, p.h);
  ctx.restore();
  const rgba = new Uint8ClampedArray(ctx.getImageData(0, 0, SCREEN_W, SCREEN_H).data);
  if (o.dither) ditherRgb565(rgba, SCREEN_W, SCREEN_H);
  return rgba;
}

export async function prepare(input: Blob, options: Partial<PrepareOptions> = {}, onProgress?: Progress):
  Promise<{ frames: RgbaFrame[]; stats: PrepareStats }> {
  const o = { ...DEFAULT_OPTIONS, ...options };
  const maxFrames = Math.min(MAX_FRAMES, Math.max(1, Math.round(o.maxFrames)));
  const ctx = canvas(SCREEN_W, SCREEN_H);

  let out: RgbaFrame[] = [];
  let srcRect: Rect | null = null, size = { width: 0, height: 0 }, total = 0, srcDuration = 0, merged = 0;
  for await (const f of frames(input, onProgress)) {
    if (!srcRect) {
      size = { width: f.bitmap.width, height: f.bitmap.height };
      srcRect = o.trimBorders ? trimRect(f.bitmap) : { x: 0, y: 0, w: f.bitmap.width, h: f.bitmap.height };
    }
    total = f.total;
    const delayMs = o.fixedDelayMs ?? normalizeDelay(f.delayMs) / Math.max(0.05, o.speed);
    srcDuration += normalizeDelay(f.delayMs);
    const rgba = render(ctx, f.bitmap, srcRect, o);
    f.bitmap.close();
    // Streamed dedupe keeps memory flat for long GIFs.
    const r = dedupe(out.length ? [out[out.length - 1], { rgba, delayMs }] : [{ rgba, delayMs }], o.dedupe);
    if (r.merged) { out[out.length - 1] = r.frames[0]; merged++; } else out.push({ rgba, delayMs });
  }

  const before = out.length;
  out = reduceFrames(out, maxFrames).frames;
  const fit = fitDelays(out, maxFrames, o.longFrames);
  out = fit.frames;

  const trimmed = srcRect && o.trimBorders && (srcRect.x > 0.5 || srcRect.y > 0.5 || srcRect.w < size.width - 0.5 || srcRect.h < size.height - 0.5)
    ? { left: Math.round(srcRect.x), top: Math.round(srcRect.y), right: Math.round(size.width - srcRect.x - srcRect.w), bottom: Math.round(size.height - srcRect.y - srcRect.h) }
    : null;

  return {
    frames: out,
    stats: {
      source: { ...size, frames: total, durationMs: Math.round(srcDuration), decodedFrames: Math.min(total, DECODE_LIMIT) },
      trimmed,
      duplicatesMerged: merged,
      resampledFrom: before > maxFrames ? before : null,
      longFramesSplit: fit.split,
      longFramesClamped: fit.clamped,
      output: { frames: out.length, durationMs: Math.round(duration(out)), bytes: chunkCount(out.length) * 4096, chunks: chunkCount(out.length) },
    },
  };
}
