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

// ── Side lights (experimental) ──
// AULA's driver can set the side lights with the same lighting command, mode in byte 0
// and the rest zero, but its S75 Pro layout turns the feature off (sidelight="0").
// Source: open-aula's PROTOCOL.md (github.com/paulcoding810/open-aula). One test on an
// S75 Pro over 2.4 GHz found the firmware doesn't follow the driver's names, so each
// code lists both the driver's name and what that test saw.
export interface SideMode { code: number; driver: string; seen?: string }
export const SIDE_MODES: SideMode[] = [
  { code: 0x20, driver: 'Flowing', seen: 'flowing' },
  { code: 0x21, driver: 'Red' },
  { code: 0x22, driver: 'Yellow', seen: 'blue' },
  { code: 0x23, driver: 'Green', seen: 'pink / neon' },
  { code: 0x24, driver: 'Ice blue', seen: 'off' },
  { code: 0x25, driver: 'Blue', seen: 'nothing' },
  { code: 0x26, driver: 'Pink', seen: 'nothing' },
  { code: 0x27, driver: 'White', seen: 'nothing' },
  { code: 0x28, driver: 'Neon', seen: 'nothing' },
  { code: 0x29, driver: 'Off', seen: 'nothing' },
];
const sideCode = (code: number) => {
  if (!SIDE_MODES.some((m) => m.code === code)) throw new Error(`Unknown side light mode 0x${code.toString(16)}`);
  return code;
};

/** Wired: begin → 04 13 (1 packet) → [mode, 0…, aa 55] → save → apply. */
export const usbSideLightPackets = (code: number): Packet[] => usbWrite(0x13, [usbData([sideCode(code)])]);

/** Receiver: cmd 05, len 01, data[0] = mode, aa 55 at data[14]. */
export function dongleSideLightFrame(code: number, seq = 0): Uint8Array {
  const data = new Array(16).fill(0);
  data[0] = sideCode(code); data[14] = 0xaa; data[15] = 0x55;
  return buildDongleFrame(0x05, data, seq, 1);
}
