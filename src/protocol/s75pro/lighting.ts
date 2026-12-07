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
