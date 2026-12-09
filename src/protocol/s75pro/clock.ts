import type { Packet } from '../../transport/types';
import { buildDongleFrame } from './dongle';
import { usbData, usbWrite } from './session';

/**
 * Clock fields shared by both transports (before the aa 55 trailer).
 * No field sets a 12-hour format: byte 9 = 1 was tried on hardware (December 2026) and the screen
 * stayed 24-hour.
 */
function clockFields(d: Date): number[] {
  return [0x00, 0x01, 0x5a, d.getFullYear() - 2000, d.getMonth() + 1, d.getDate(),
    d.getHours(), d.getMinutes(), d.getSeconds(), 0x00, d.getDay()];
}

/** Wired: begin, clock header (1 data packet), data, end/save. No apply. */
export const usbClockPackets = (d: Date): Packet[] => usbWrite(0x28, [usbData(clockFields(d))], false);

/** Dongle: single frame, 16 data bytes ending aa 55. */
export function dongleClockFrame(d: Date, seq = 0): Uint8Array {
  const data = new Array(16).fill(0);
  clockFields(d).forEach((v, i) => (data[i] = v));
  data[14] = 0xaa; data[15] = 0x55;
  return buildDongleFrame(0x0c, data, seq);
}

export const dongleBatteryFrame = (seq = 0) => buildDongleFrame(0x20, [0], seq, 1);
