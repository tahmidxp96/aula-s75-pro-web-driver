import type { Packet } from '../../transport/types';
import { usbCmd } from './session';
import { buildDongleFrame, DONGLE_DATA } from './dongle';

export type Step =
  | { t: 'down'; hid: number }
  | { t: 'up'; hid: number }
  | { t: 'delay'; ms: number }
  // Mouse button press and release (experimental): event bytes 90 and 10 in AULA's driver,
  // as decoded by open-aula and AulaToolkit; not yet confirmed on a real keyboard.
  | { t: 'mdown'; btn: MouseButton }
  | { t: 'mup'; btn: MouseButton };

/** 1 left, 2 right, 4 middle. */
export type MouseButton = 1 | 2 | 4;
export const MOUSE_BUTTONS: [MouseButton, string][] = [[1, 'Left'], [2, 'Right'], [4, 'Middle']];
export const isMouseButton = (v: unknown): v is MouseButton => v === 1 || v === 2 || v === 4;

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
  if (s.t === 'mdown' || s.t === 'mup') return [0, 0, s.btn, s.t === 'mdown' ? 0x90 : 0x10];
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
  return macroBuffer(ms, (len) => (Math.floor(len / 64) + (len % 64 ? 2 : 1)) * 64);
}

/** Fills a buffer of size(len) bytes with the table and records, aa 55 in the last two bytes. */
function macroBuffer(ms: Macro[], size: (len: number) => number): Uint8Array {
  if (ms.length > MAX_MACROS) throw new Error(`At most ${MAX_MACROS} macros`);
  const len = macroBytes(ms);
  if (len > MEMORY) throw new Error(`Macros use ${len} bytes; the keyboard holds about ${MEMORY}`);
  const buf = new Uint8Array(size(len));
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

/**
 * Receiver (experimental): cmd 09 frames of 28 bytes, seq = chunk index. Sizing follows
 * AULA's driver as decoded by open-aula (web/protocols/aula04.js macroBlockWireless) and
 * AulaToolkit, which reports it working over the receiver: floor(len / 28) + 1 chunks, plus
 * one more when len isn't a multiple of 28; every frame says 28 bytes except the last, which
 * says len % 28. Not yet confirmed with this app on a real keyboard.
 */
export function dongleMacroFrames(ms: Macro[]): Uint8Array[] {
  const len = macroBytes(ms);
  const chunks = Math.floor(len / DONGLE_DATA) + 1 + (len % DONGLE_DATA ? 1 : 0);
  const img = macroBuffer(ms, () => chunks * DONGLE_DATA);
  return Array.from({ length: chunks }, (_, i) =>
    buildDongleFrame(0x09, img.slice(i * DONGLE_DATA, i * DONGLE_DATA + DONGLE_DATA), i, i === chunks - 1 ? len % DONGLE_DATA : DONGLE_DATA));
}

/** Keys a macro presses but never releases, and releases of keys it never pressed. */
export function unbalanced(steps: Step[]): { held: number[]; heldButtons: MouseButton[]; orphanUps: number } {
  const down = new Set<number>(), buttons = new Set<MouseButton>(); let orphanUps = 0;
  for (const s of steps) {
    if (s.t === 'down') down.add(s.hid);
    else if (s.t === 'up') { if (down.has(s.hid)) down.delete(s.hid); else orphanUps++; }
    else if (s.t === 'mdown') buttons.add(s.btn);
    else if (s.t === 'mup') { if (buttons.has(s.btn)) buttons.delete(s.btn); else orphanUps++; }
  }
  return { held: [...down], heldButtons: [...buttons], orphanUps };
}

/** A full click: press, a short pause, release. */
export const mouseClick = (btn: MouseButton): Step[] => [{ t: 'mdown', btn }, { t: 'delay', ms: 30 }, { t: 'mup', btn }];

/**
 * Cleans a recording so it is safe to play: drops releases of keys it never pressed
 * (e.g. the Enter that started recording), releases any key still held at the end
 * (otherwise the keyboard would keep it pressed after the macro), merges adjacent
 * delays and drops leading/trailing delays.
 */
export function tidy(steps: Step[]): Step[] {
  const down = new Set<number>(), buttons = new Set<MouseButton>(), kept: Step[] = [];
  for (const s of steps) {
    if (s.t === 'up' && !down.has(s.hid)) continue;
    if (s.t === 'down') { if (down.has(s.hid)) continue; down.add(s.hid); }
    if (s.t === 'up') down.delete(s.hid);
    if (s.t === 'mup' && !buttons.has(s.btn)) continue;
    if (s.t === 'mdown') { if (buttons.has(s.btn)) continue; buttons.add(s.btn); }
    if (s.t === 'mup') buttons.delete(s.btn);
    kept.push(s);
  }
  for (const btn of [...buttons].reverse()) kept.push({ t: 'delay', ms: MIN_DELAY }, { t: 'mup', btn });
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

const isByte = (v: unknown) => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 0xff;

/** Validates one step from untrusted JSON; null if it isn't well formed. */
export function parseStep(v: unknown): Step | null {
  if (!v || typeof v !== 'object') return null;
  const s = v as Record<string, unknown>;
  switch (s.t) {
    case 'down': case 'up': return isByte(s.hid) ? { t: s.t, hid: s.hid as number } : null;
    case 'mdown': case 'mup': return isMouseButton(s.btn) ? { t: s.t, btn: s.btn } : null;
    case 'delay': return Number.isFinite(s.ms) ? { t: 'delay', ms: Math.min(MAX_DELAY, Math.max(MIN_DELAY, Math.round(s.ms as number))) } : null;
    default: return null;
  }
}

/** Validates a macro list from untrusted JSON, dropping malformed steps and anything past MAX_MACROS. */
export function parseMacros(v: unknown): Macro[] {
  if (!Array.isArray(v)) return [];
  return v.slice(0, MAX_MACROS).filter((m) => m && typeof m === 'object').map((m, i) => ({
    name: typeof m.name === 'string' ? m.name.slice(0, 200) : `Macro ${i + 1}`,
    steps: Array.isArray(m.steps) ? m.steps.map(parseStep).filter((x: Step | null): x is Step => x !== null) : [],
  }));
}
