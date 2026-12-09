import type { Packet } from '../../transport/types';
import { buildDongleFrame } from './dongle';
import { usbCmd, usbData, usbWrite } from './session';

// Per-key colours ("User Lighting" in AULA's driver) and the live colour stream the driver
// uses for its music and real-time effects. Byte layouts were read from the driver's own
// code (DeviceDriver.exe, S75Pro Driver Beta 1.0.0.2, December 2026). Each key's light index
// equals its key index on the S75 Pro (all 80 keys checked against rgb-keyboard.xml).

export type Rgb = [number, number, number];
/** light index → colour; missing keys stay dark. */
export type KeyColors = Record<number, Rgb>;

/** Lighting mode that shows the stored per-key colours. */
export const PER_KEY_MODE = 0x80;
export const PER_KEY_BLOCK = 576; // 9 × 64 bytes
export const LIVE_BLOCK = 512;    // 8 × 64 bytes
const MAX_INDEX = 127;

const byte = (v: number) => Math.min(255, Math.max(0, Math.round(v)));
const validIndex = (i: number) => Number.isInteger(i) && i > 0 && i <= MAX_INDEX;

/** Lighting payload that switches the keyboard to per-key mode (colour and speed unused). */
export function perKeyModePayload(brightness: number): number[] {
  return [PER_KEY_MODE, 0, 0, 0, 0, 0, 0, 0, 0, Math.min(5, Math.max(0, Math.round(brightness))), 0, 0, 0, 0];
}

/** 576-byte block: [index R G B] at index × 4, aa 55 in the last two bytes. */
export function perKeyBlock(colors: KeyColors): Uint8Array {
  const b = new Uint8Array(PER_KEY_BLOCK);
  for (const [k, c] of Object.entries(colors)) {
    const i = Number(k);
    if (!validIndex(i)) throw new Error(`Light index ${k} is out of range`);
    b.set([i, byte(c[0]), byte(c[1]), byte(c[2])], i * 4);
  }
  b[574] = 0xaa; b[575] = 0x55;
  return b;
}

/**
 * Wired: per-key mode first (04 13), then the colours (04 23, 9 packets), each as its own
 * begin → header → data → save → apply session, the order the driver uses.
 */
export function usbPerKeyPackets(colors: KeyColors, brightness: number): Packet[] {
  const b = perKeyBlock(colors);
  const chunks = Array.from({ length: 9 }, (_, i) => b.slice(i * 64, i * 64 + 64));
  return [...usbWrite(0x13, [usbData(perKeyModePayload(brightness))]), ...usbWrite(0x23, chunks)];
}

/** Receiver (experimental): lighting frame with mode 0x80, then 21 frames of cmd 14. */
export function donglePerKeyFrames(colors: KeyColors, brightness: number): Uint8Array[] {
  const b = perKeyBlock(colors);
  const mode = buildDongleFrame(0x05, [...perKeyModePayload(brightness), 0xaa, 0x55], 0);
  const data = Array.from({ length: 21 }, (_, i) => {
    const d = b.slice(i * 28, Math.min(PER_KEY_BLOCK, i * 28 + 28));
    return buildDongleFrame(0x14, d, i, d.length);
  });
  return [mode, ...data];
}

/** 512-byte live frame: [index R G B] entries packed one after another, zero padded. */
export function liveBlock(colors: KeyColors): Uint8Array {
  const b = new Uint8Array(LIVE_BLOCK);
  let o = 0;
  for (const [k, c] of Object.entries(colors)) {
    const i = Number(k);
    if (!validIndex(i)) continue;
    if (o + 4 > LIVE_BLOCK) break;
    b.set([i, byte(c[0]), byte(c[1]), byte(c[2])], o);
    o += 4;
  }
  return b;
}

/**
 * Wired live frame: 04 20 (count 8) → 8 data packets → 04 02. No begin and no apply,
 * matching the driver. Nothing is stored; the keyboard shows the colours while they arrive.
 */
export function usbLivePackets(colors: KeyColors): Packet[] {
  const b = liveBlock(colors);
  return [
    { bytes: usbCmd(0x20, 8) },
    ...Array.from({ length: 8 }, (_, i) => ({ bytes: b.slice(i * 64, i * 64 + 64), data: true })),
    { bytes: usbCmd(0x02) },
  ];
}

/** Validates saved colours from untrusted JSON. */
export function parseKeyColors(v: unknown): KeyColors {
  const out: KeyColors = {};
  if (!v || typeof v !== 'object') return out;
  for (const [k, c] of Object.entries(v)) {
    const i = Number(k);
    if (validIndex(i) && Array.isArray(c) && c.length === 3 && c.every((x) => Number.isInteger(x) && x >= 0 && x <= 255)) out[i] = [c[0], c[1], c[2]];
  }
  return out;
}

/**
 * Reads back what the keys show (04 f5, then 9 feature reports of 64 bytes, then 04 02).
 * open-aula (web/protocols/aula04.js readUserLight) reads it this way, and AulaToolkit polls
 * it on a real S75 Pro over USB; it returns the colours the LEDs show at that moment, so a
 * running effect gives a snapshot of one frame.
 */
export const usbReadColorsCommand = () => usbCmd(0xf5, PER_KEY_BLOCK / 64);

/** Decodes a 576-byte read-back block: [index R G B] at index × 4; slots whose index byte doesn't match are skipped. */
export function decodePerKeyBlock(b: Uint8Array): KeyColors {
  const out: KeyColors = {};
  for (let i = 1; i <= MAX_INDEX && i * 4 + 3 < b.length; i++) {
    if (b[i * 4] === i) out[i] = [b[i * 4 + 1], b[i * 4 + 2], b[i * 4 + 3]];
  }
  return out;
}
