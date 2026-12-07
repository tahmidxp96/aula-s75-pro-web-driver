import type { Packet } from '../../transport/types';
import { buildDongleFrame } from './dongle';
import { usbData, usbWrite } from './session';

export interface Lighting {
  mode: number;        // effect id, see EFFECTS
  color: [number, number, number];
  rainbow: boolean;    // "colourful" flag: effect cycles colours instead of using `color`
  brightness: number;  // 0–5
  speed: number;       // 0–5
  direction: number;   // 0 left, 1 right, 2 up, 3 down
}

export const EFFECTS: { id: number; name: string }[] = [
  'Off', 'Static', 'Single on', 'Single off', 'Glittering', 'Fluttering', 'Colourful', 'Breath', 'Spectrum',
  'Outward', 'Scrolling', 'Rolling', 'Rotating', 'Explode', 'Launch', 'Ripples', 'Flowing', 'Pulsating', 'Tilt', 'Shuttle',
].map((name, id) => ({ id, name }));

export const DIRECTIONS = ['Left', 'Right', 'Up', 'Down'];
export const LIGHT_MAX = 5;

export const DEFAULT_LIGHTING: Lighting = { mode: 1, color: [255, 255, 255], rainbow: false, brightness: 5, speed: 3, direction: 0 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(v)));

/** 14-byte lighting payload shared by USB and dongle. */
export function lightingPayload(l: Lighting): number[] {
  const [r, g, b] = l.color.map((c) => clamp(c, 0, 255));
  return [clamp(l.mode, 0, 19), r, g, b, 0, 0, 0, 0, l.rainbow ? 1 : 0,
    clamp(l.brightness, 0, LIGHT_MAX), clamp(l.speed, 0, LIGHT_MAX), clamp(l.direction, 0, 3), 0, 0];
}

/** Wired: begin → 04 13 (1 packet) → data → save → apply. */
export const usbLightingPackets = (l: Lighting): Packet[] => usbWrite(0x13, [usbData(lightingPayload(l))]);

/** Receiver (experimental): single frame cmd 05, len 16, payload + aa 55. */
export function dongleLightingFrame(l: Lighting, seq = 0): Uint8Array {
  const data = [...lightingPayload(l), 0xaa, 0x55];
  return buildDongleFrame(0x05, data, seq);
}

export const hexColor = ([r, g, b]: number[]) => '#' + [r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('');
export const parseColor = (h: string): [number, number, number] =>
  [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) || 0) as [number, number, number];

// ── Side and bottom lights (experimental) ──
// The S75 Pro has two separate light zones besides the keys: the light bar (its mode is
// switched with Fn + Z, and no command for it is known) and the side/bottom lights (Fn + /
// colour, Fn + Right Shift effect, Fn + Right Alt brightness, Fn + Right Ctrl speed).
// The command below reaches the side/bottom lights, not the light bar (confirmed on a
// real S75 Pro, 2026-12). The side lights have 5 effects (Fn + Right Shift); turning
// them on starts at effect 1, and Fn + / changes the colour only in effect 3.
// Same lighting command as the main backlight, with the side light code in byte 0 and
// the rest zero. Bytes match open-aula's working implementation
// (github.com/paulcoding810/open-aula, web/protocols/aula04.js setBarLight).
// AULA's driver names codes 0x20-0x29 as colours, but tested on a real S75 Pro
// (2026-12), 0x24 turns the side lights off and 0x20-0x23 all just turn them back on,
// restarting their current effect. 0x25-0x29 do
// nothing (open-aula's test). So the only real choices are on and off.
export interface SideMode { code: number; name: string }
export const SIDE_MODES: SideMode[] = [
  { code: 0x20, name: 'On' },
  { code: 0x24, name: 'Off' },
];
const sideCode = (code: number) => {
  if (!SIDE_MODES.some((m) => m.code === code)) throw new Error(`Unknown side light mode 0x${code.toString(16)}`);
  return code;
};

/**
 * Untested extra fields: colour, rainbow, brightness and speed, placed where the main
 * lighting payload keeps them. AULA's driver leaves them zero for the side lights, so
 * the firmware may ignore them.
 */
export interface SideExtras { color: [number, number, number]; rainbow: boolean; brightness: number; speed: number }
export const DEFAULT_SIDE_EXTRAS: SideExtras = { color: [255, 255, 255], rainbow: true, brightness: 5, speed: 3 };

function sidePayload(code: number, x?: SideExtras): number[] {
  if (!x) return [sideCode(code)];
  const [r, g, b] = x.color.map((c) => clamp(c, 0, 255));
  return [sideCode(code), r, g, b, 0, 0, 0, 0, x.rainbow ? 1 : 0, clamp(x.brightness, 0, LIGHT_MAX), clamp(x.speed, 0, LIGHT_MAX), 0];
}

/** Wired: begin → 04 13 (1 packet) → [mode, (extras), 0…, aa 55] → save → apply. */
export const usbSideLightPackets = (code: number, x?: SideExtras): Packet[] => usbWrite(0x13, [usbData(sidePayload(code, x))]);

/** Receiver: cmd 05, data[0] = mode, aa 55 at data[14]. len 01 as the driver sends it; 0x10 with extras. */
export function dongleSideLightFrame(code: number, seq = 0, x?: SideExtras): Uint8Array {
  const data = new Array(16).fill(0);
  sidePayload(code, x).forEach((v, i) => { data[i] = v; });
  data[14] = 0xaa; data[15] = 0x55;
  return buildDongleFrame(0x05, data, seq, x ? 0x10 : 1);
}
