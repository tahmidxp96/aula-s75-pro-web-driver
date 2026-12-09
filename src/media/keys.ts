// Turns a picture or GIF into small frames for playing on the keys: each frame is drawn
// centred and cropped to fill a w × h grid, which the live lighting code samples per key.
import { frames } from './prepare';

export interface KeyFrame { px: Uint8ClampedArray; delayMs: number }
export const KEY_FRAMES_MAX = 300;

/** Delay for a frame: GIFs often say 0 or 10 ms meaning "default", which browsers play at 100 ms. */
const delay = (ms: number) => (ms <= 10 ? 100 : Math.min(ms, 10_000));

export async function decodeForKeys(input: Blob, w: number, h: number, max = KEY_FRAMES_MAX): Promise<KeyFrame[]> {
  const cv = new OffscreenCanvas(w, h);
  const g = cv.getContext('2d', { willReadFrequently: true })!;
  const out: KeyFrame[] = [];
  for await (const f of frames(input)) {
    const bm = f.bitmap;
    if (out.length < max) {
      const s = Math.max(w / bm.width, h / bm.height);
      const dw = bm.width * s, dh = bm.height * s;
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      g.imageSmoothingQuality = 'high';
      g.drawImage(bm, (w - dw) / 2, (h - dh) / 2, dw, dh);
      out.push({ px: new Uint8ClampedArray(g.getImageData(0, 0, w, h).data), delayMs: delay(f.delayMs) });
    }
    bm.close();
    if (out.length >= max) break;
  }
  if (!out.length) throw new Error('no frames in that file');
  return out;
}

/** Index of the frame to show t ms after the start, looping. */
export function frameAt(fs: { delayMs: number }[], t: number): number {
  const total = fs.reduce((s, f) => s + f.delayMs, 0);
  if (!total) return 0;
  let r = t % total;
  for (let i = 0; i < fs.length; i++) { if (r < fs[i].delayMs) return i; r -= fs[i].delayMs; }
  return fs.length - 1;
}
