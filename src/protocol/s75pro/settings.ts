import type { Packet } from '../../transport/types';
import { buildDongleFrame } from './dongle';
import { usbData, usbWrite } from './session';

export interface Settings {
  winLock: boolean;   // disable Win/⌘ key
  altF4: boolean;     // disable Alt+F4
  altTab: boolean;    // disable Alt+Tab
  fnToggle: boolean;  // Fn latches instead of momentary
  sleep: number;      // index into SLEEP_OPTIONS
  response: number;   // 1–5 key response / debounce level (units undocumented)
}

export const SLEEP_OPTIONS = ['Never', '1 minute', '5 minutes', '30 minutes'];
export const DEFAULT_SETTINGS: Settings = { winLock: false, altF4: false, altTab: false, fnToggle: false, sleep: 0, response: 1 };

const b = (v: boolean) => (v ? 1 : 0);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(v)));

/** 14-byte settings payload shared by USB and dongle. */
export function settingsPayload(s: Settings): number[] {
  return [0x00, 0x01, b(s.winLock), b(s.altF4), b(s.altTab), b(s.fnToggle), clamp(s.sleep, 0, 3), 0, clamp(s.response, 1, 5), 0, 0, 0, 0, 0];
}

/** Wired: begin → 04 17 (b2=1, 1 packet) → data → save. No apply. */
export const usbSettingsPackets = (s: Settings): Packet[] => usbWrite(0x17, [usbData(settingsPayload(s))], false, 1);

/** Receiver: single frame cmd 07, len 16. */
export const dongleSettingsFrame = (s: Settings, seq = 0) => buildDongleFrame(0x07, [...settingsPayload(s), 0xaa, 0x55], seq);
