import { usbCmd } from './session';

export const SCREEN_W = 135;
export const SCREEN_H = 240;
export const MAX_FRAMES = 141;
export const MAX_DELAY_MS = 510;   // header stores delay / 2 in one byte
export const CHUNK = 4096;
const HEAD = 256;
const FRAME_BYTES = SCREEN_W * SCREEN_H * 2;

export interface Frame { rgba: Uint8ClampedArray; delayMs: number } // rgba is SCREEN_W × SCREEN_H × 4

/** RGB565 little-endian, rows top-down. */
export function rgb565(rgba: ArrayLike<number>, out: Uint8Array, offset: number) {
  for (let i = 0, o = offset; i < SCREEN_W * SCREEN_H; i++, o += 2) {
    const r = rgba[i * 4], g = rgba[i * 4 + 1], b = rgba[i * 4 + 2];
    const v = ((r & 0xf8) << 8) | ((g & 0xfc) << 3) | (b >> 3);
    out[o] = v & 0xff; out[o + 1] = v >> 8;
  }
}

export const delayByte = (ms: number) => Math.min(255, Math.max(1, Math.round(ms / 2)));

/**
 * Upload image: 256-byte header [frame count, delay/2 per frame…, ff…], then frames
 * back to back, padded with ff to a whole number of 4096-byte chunks.
 */
export function screenImage(frames: Frame[]): Uint8Array {
  if (!frames.length) throw new Error('No frames');
  if (frames.length > MAX_FRAMES) throw new Error(`At most ${MAX_FRAMES} frames`);
  const total = HEAD + FRAME_BYTES * frames.length;
  const buf = new Uint8Array(Math.ceil(total / CHUNK) * CHUNK).fill(0xff);
  buf[0] = frames.length;
  frames.forEach((f, i) => {
    if (f.rgba.length !== SCREEN_W * SCREEN_H * 4) throw new Error('Frame has the wrong size');
    buf[1 + i] = delayByte(f.delayMs);
    rgb565(f.rgba, buf, HEAD + FRAME_BYTES * i);
  });
  return buf;
}

export const chunkCount = (frames: number) => Math.ceil((HEAD + FRAME_BYTES * frames) / CHUNK);

/** 04 72 header on the control interface: byte 2 = slot, count = number of 4096-byte chunks. */
export const screenHeader = (chunks: number, slot = 1) => usbCmd(0x72, chunks, slot);
