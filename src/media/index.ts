// Public, UI-free API. Works in any modern Chromium page or worker.
//
//   import { prepareInWorker, encodeGif, screenImage } from './media';
//   const { frames, stats } = await prepareInWorker(file, { fit: 'cover', maxFrames: 60 });
//   const gif = encodeGif(frames);            // keyboard-ready GIF (Uint8Array)
//   const bin = screenImage(frames);          // raw upload image for the S75 Pro
import { SCREEN_H, SCREEN_W, screenImage as toScreen } from '../protocol/s75pro/screen';
import { encodeGif as gif } from './gif';
import type { PrepareOptions, PrepareStats, RgbaFrame } from './types';

export { prepare } from './prepare';
export { DEFAULT_OPTIONS } from './types';
export type { PrepareOptions, PrepareStats, RgbaFrame, Fit, Rotation } from './types';
export { SCREEN_W, SCREEN_H };

export const encodeGif = (frames: RgbaFrame[]) => gif(frames, SCREEN_W, SCREEN_H);
export const screenImage = (frames: RgbaFrame[]) => toScreen(frames);

let worker: Worker | null = null;
let seq = 0;
let pending: ((e: Error) => void) | null = null;

/** Runs prepare() in a background worker so the page stays responsive. */
export function prepareInWorker(input: Blob, options: Partial<PrepareOptions> = {},
  onProgress?: (stage: string, done: number, total: number) => void): Promise<{ frames: RgbaFrame[]; stats: PrepareStats }> {
  // A newer request supersedes the running one: stop the busy worker instead of
  // letting it finish work nobody will look at.
  if (pending) { worker?.terminate(); worker = null; pending(new DOMException('Superseded', 'AbortError')); }
  worker ??= new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  const id = ++seq, w = worker;
  return new Promise((res, rej) => {
    pending = rej;
    const onMsg = (e: MessageEvent) => {
      if (e.data.id !== id) return;
      if (e.data.progress) return onProgress?.(e.data.progress.stage, e.data.progress.done, e.data.progress.total);
      w.removeEventListener('message', onMsg);
      pending = null;
      e.data.error ? rej(new Error(e.data.error)) : res(e.data.result);
    };
    w.addEventListener('message', onMsg);
    w.postMessage({ id, input, options });
  });
}
export { SAMPLES, renderSample, sampleFile, type Sample } from './samples';
