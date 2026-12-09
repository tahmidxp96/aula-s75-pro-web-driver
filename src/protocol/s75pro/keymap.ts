import type { Packet } from '../../transport/types';
import { REMAPPABLE } from '../../devices/layouts/s75pro';
import { ccLabel, kbLabel, MODS } from '../keycodes';
import { buildDongleFrame } from './dongle';
import { usbWrite } from './session';

export type KeyAction =
  | { t: 'default' }
  | { t: 'disabled' }
  | { t: 'key'; hid: number; mods: number }   // mods: HID modifier bitmask (left-side bits 01..08)
  | { t: 'media'; usage: number }
  | { t: 'macro'; index: number; mode: number; loops: number } // index 0-based
  | { t: 'mouse'; id: number };                // experimental, see MOUSE_ACTIONS

export type Layer = 'base' | 'fn';

/**
 * Mouse actions a key can send (experimental). Entries are 01 a b 00. The bytes come from
 * AULA's driver as decoded by open-aula (web/keycodes.js) and AulaToolkit, which agree on
 * them; open-aula's PROTOCOL.md table writes the buttons as 01 btn 00 00 instead, so these
 * still need checking on a real keyboard (docs/HARDWARE-CHECKLIST.md).
 */
export const MOUSE_ACTIONS: { id: number; label: string; short: string; bytes: [number, number] }[] = [
  { id: 1, label: 'Left click', short: 'L click', bytes: [0x01, 0x01] },
  { id: 3, label: 'Right click', short: 'R click', bytes: [0x01, 0x02] },
  { id: 2, label: 'Middle click', short: 'M click', bytes: [0x01, 0x04] },
  { id: 4, label: 'Double click', short: '2× click', bytes: [0x01, 0x03] },
  { id: 5, label: 'Scroll up', short: 'Scroll ↑', bytes: [0x03, 0x01] },
  { id: 6, label: 'Scroll down', short: 'Scroll ↓', bytes: [0x03, 0xff] },
  { id: 7, label: 'Back (mouse button 4)', short: 'Back', bytes: [0x01, 0x08] },
  { id: 8, label: 'Forward (mouse button 5)', short: 'Fwd', bytes: [0x01, 0x10] },
];
const mouseAction = (id: number) => MOUSE_ACTIONS.find((m) => m.id === id);
export type Keymap = Record<number, KeyAction>; // firmware index → action; missing = default

export const BLOCK = 576; // 9 × 64 bytes
const USB_OP = { base: 0x11, fn: 0x27 };
const DONGLE_OP = { base: 0x10, fn: 0x12 };

export function encodeAction(a: KeyAction): [number, number, number, number] {
  switch (a.t) {
    case 'default': return [0, 0, 0, 0];
    case 'disabled': return [0x05, 0x03, 0, 0];
    case 'macro': return [0x06, a.index & 0xff, a.mode & 0xff, a.loops & 0xff];
    case 'media': return [0x03, a.usage & 0xff, (a.usage >> 8) & 0xff, 0];
    case 'mouse': {
      const m = mouseAction(a.id);
      if (!m) throw new Error(`Unknown mouse action ${a.id}`);
      return [0x01, m.bytes[0], m.bytes[1], 0];
    }
    case 'key':
      // A lone modifier key is sent as its modifier bit.
      if (a.hid >= 0xe0 && a.hid <= 0xe7) return [0x02, (1 << (a.hid - 0xe0)) | a.mods, 0, 0];
      return [0x02, a.mods & 0xff, a.hid & 0xff, 0];
  }
}

/** Full 576-byte layer image. Unlisted keys are written as default. */
export function keymapBlock(map: Keymap): Uint8Array {
  const b = new Uint8Array(BLOCK);
  for (const [k, a] of Object.entries(map)) {
    const idx = Number(k);
    if (a.t === 'default') continue;
    if (!REMAPPABLE.has(idx)) throw new Error(`Key index ${idx} can't be remapped`);
    b.set(encodeAction(a), idx * 4);
  }
  b[574] = 0xaa; b[575] = 0x55;
  return b;
}

export function usbKeymapPackets(layer: Layer, map: Keymap): Packet[] {
  const b = keymapBlock(map);
  const chunks = Array.from({ length: 9 }, (_, i) => b.slice(i * 64, i * 64 + 64));
  return usbWrite(USB_OP[layer], chunks);
}

/** 21 frames of 28 bytes; seq = chunk index; last frame carries 16 bytes. */
export function dongleKeymapFrames(layer: Layer, map: Keymap): Uint8Array[] {
  const b = keymapBlock(map);
  return Array.from({ length: 21 }, (_, i) => {
    const data = b.slice(i * 28, Math.min(BLOCK, i * 28 + 28));
    return buildDongleFrame(DONGLE_OP[layer], data, i, data.length);
  });
}

export function actionLabel(a: KeyAction | undefined, modLabels: string[] = MODS.map((m) => m.label)): string {
  if (!a || a.t === 'default') return '';
  if (a.t === 'disabled') return '⦸';
  if (a.t === 'media') return ccLabel(a.usage);
  if (a.t === 'macro') return `M${a.index + 1}`;
  if (a.t === 'mouse') return mouseAction(a.id)?.short ?? 'Mouse';
  if (a.hid >= 0xe0 && a.hid <= 0xe7 && !a.mods) return modLabels[(a.hid - 0xe0) % 4]; // lone modifier, e.g. '⌘ Cmd'
  const mods = MODS.filter((m) => a.mods & m.bit).map((m) => modLabels[MODS.indexOf(m)].replace(/^\S+ (?=\w)/, ''));
  return [...mods, kbLabel(a.hid)].join('+');
}

/**
 * Mac-style modifiers via remapping (the keyboard's own Win/Mac mode has no
 * documented command): Cmd next to the space bar, Option outside it.
 * Left Win(92) ↔ Left Alt(93); Right Alt(95) → Right Cmd.
 */
export const MAC_MODIFIERS: Keymap = {
  92: { t: 'key', hid: 0xe2, mods: 0 }, // Win key position → Option (Left Alt)
  93: { t: 'key', hid: 0xe3, mods: 0 }, // Alt key position → Cmd (Left GUI)
  95: { t: 'key', hid: 0xe7, mods: 0 }, // Right Alt position → Right Cmd
};

export const withMacModifiers = (m: Keymap, on: boolean): Keymap => {
  const out = { ...m };
  for (const k of Object.keys(MAC_MODIFIERS)) delete out[Number(k)];
  return on ? { ...out, ...MAC_MODIFIERS } : out;
};

export const hasMacModifiers = (m: Keymap) =>
  Object.entries(MAC_MODIFIERS).every(([k, v]) => JSON.stringify(m[Number(k)]) === JSON.stringify(v));

const byte = (v: unknown, max = 0xff): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max;

/** Validates one action from untrusted JSON; returns null if it isn't a well-formed action. */
export function parseAction(v: unknown): KeyAction | null {
  if (!v || typeof v !== 'object') return null;
  const a = v as Record<string, unknown>;
  switch (a.t) {
    case 'default': case 'disabled': return { t: a.t };
    case 'key': return byte(a.hid) && byte(a.mods) ? { t: 'key', hid: a.hid, mods: a.mods } : null;
    case 'media': return byte(a.usage, 0xffff) ? { t: 'media', usage: a.usage } : null;
    case 'mouse': return byte(a.id) && mouseAction(a.id) ? { t: 'mouse', id: a.id } : null;
    case 'macro': return byte(a.index, 99) && byte(a.mode, 4) && byte(a.loops) ? { t: 'macro', index: a.index, mode: a.mode, loops: a.loops } : null;
    default: return null;
  }
}

/** Keeps only remappable indexes with valid actions; reports how many entries were dropped. */
export function parseKeymap(v: unknown): { map: Keymap; dropped: number } {
  const map: Keymap = {};
  let dropped = 0;
  if (v && typeof v === 'object') for (const [k, raw] of Object.entries(v)) {
    const i = Number(k), a = parseAction(raw);
    if (REMAPPABLE.has(i) && a) map[i] = a; else dropped++;
  }
  return { map, dropped };
}
