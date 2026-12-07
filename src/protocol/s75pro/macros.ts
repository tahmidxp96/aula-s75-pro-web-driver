import type { Packet } from '../../transport/types';
import { usbCmd } from './session';

export type Step =
  | { t: 'down'; hid: number }
  | { t: 'up'; hid: number }
  | { t: 'delay'; ms: number };

export interface Macro { name: string; steps: Step[] }

export const MAX_MACROS = 100;
export const MIN_DELAY = 10;
export const MAX_DELAY = 0xffff;
const TABLE = 400;            // 100 × 4-byte entries
const MEMORY = 0xe00 - 64;    // conservative limit used by the reference tooling

export const MODES = ['Play once', 'Repeat N times', 'Toggle', 'Repeat while held', 'Click to play'];

export function encodeStep(s: Step): [number, number, number, number] {
  if (s.t === 'delay') {
    const ms = Math.min(MAX_DELAY, Math.max(MIN_DELAY, Math.round(s.ms)));
    return [ms & 0xff, ms >> 8, 0x00, 0x50];
  }
  return [0, 0, s.hid & 0xff, s.t === 'down' ? 0xb0 : 0x30];
}

/** Bytes used by macros (table + records), for a capacity meter. */
export const macroBytes = (ms: Macro[]) => TABLE + ms.reduce((n, m) => n + 8 + m.steps.length * 4, 0);
export const MACRO_CAPACITY = MEMORY;

/**
 * Macro memory image: 400-byte offset table (u16 LE per slot, ff ff ff ff = empty),
 * then records [u16 LE step count, 6 × 00, steps…]. Padded to whole 64-byte packets
 * plus one, with aa 55 in the final two bytes.
 */
export function macroImage(ms: Macro[]): Uint8Array {
  if (ms.length > MAX_MACROS) throw new Error(`At most ${MAX_MACROS} macros`);
  const len = macroBytes(ms);
  if (len > MEMORY) throw new Error(`Macros use ${len} bytes; the keyboard holds about ${MEMORY}`);
  const packets = Math.floor(len / 64) + (len % 64 ? 2 : 1);
  const buf = new Uint8Array(packets * 64);
  buf.fill(0xff, 0, TABLE);
  let off = TABLE;
  ms.forEach((m, i) => {
    buf[i * 4] = off & 0xff; buf[i * 4 + 1] = off >> 8; buf[i * 4 + 2] = 0; buf[i * 4 + 3] = 0;
    buf[off] = m.steps.length & 0xff; buf[off + 1] = m.steps.length >> 8;
    m.steps.forEach((s, j) => buf.set(encodeStep(s), off + 8 + j * 4));
    off += 8 + m.steps.length * 4;
  });
  buf[buf.length - 2] = 0xaa; buf[buf.length - 1] = 0x55;
  return buf;
}

/** Wired: 04 19 → 04 15 (n packets) → data… → save. (No begin/apply, matching the vendor driver.) */
export function usbMacroPackets(ms: Macro[]): Packet[] {
  const img = macroImage(ms);
  const n = img.length / 64;
  return [
    { bytes: usbCmd(0x19) },
    { bytes: usbCmd(0x15, n) },
    ...Array.from({ length: n }, (_, i) => ({ bytes: img.slice(i * 64, i * 64 + 64), data: true })),
    { bytes: usbCmd(0x02) },
  ];
}

/** Keys a macro presses but never releases, and releases of keys it never pressed. */
export function unbalanced(steps: Step[]): { held: number[]; orphanUps: number } {
  const down = new Set<number>(); let orphanUps = 0;
  for (const s of steps) {
    if (s.t === 'down') down.add(s.hid);
    else if (s.t === 'up') { if (down.has(s.hid)) down.delete(s.hid); else orphanUps++; }
  }
  return { held: [...down], orphanUps };
}

/**
 * Cleans a recording so it is safe to play: drops releases of keys it never pressed
 * (e.g. the Enter that started recording), releases any key still held at the end
 * (otherwise the keyboard would keep it pressed after the macro), merges adjacent
 * delays and drops leading/trailing delays.
 */
export function tidy(steps: Step[]): Step[] {
  const down = new Set<number>(), kept: Step[] = [];
  for (const s of steps) {
    if (s.t === 'up' && !down.has(s.hid)) continue;
    if (s.t === 'down') { if (down.has(s.hid)) continue; down.add(s.hid); }
    if (s.t === 'up') down.delete(s.hid);
    kept.push(s);
  }
  for (const hid of [...down].reverse()) kept.push({ t: 'delay', ms: MIN_DELAY }, { t: 'up', hid });
  const out: Step[] = [];
  for (const s of kept) {
    const last = out[out.length - 1];
    if (s.t === 'delay' && last?.t === 'delay') last.ms = Math.min(MAX_DELAY, last.ms + s.ms);
    else out.push({ ...s });
  }
  while (out[0]?.t === 'delay') out.shift();
  while (out[out.length - 1]?.t === 'delay') out.pop();
  return out;
}
