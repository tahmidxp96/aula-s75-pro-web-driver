import type { Packet } from '../../transport/types';
import { buildDongleFrame } from './dongle';
import { usbData, usbWrite } from './session';

/**
 * Clock fields shared by both transports (before the aa 55 trailer).
 * Byte 9 is 0 in the vendor driver and every other driver we know of. `twelveHour` puts a 1 there
 * as an untested guess that it picks the screen's 12-hour format; the hour is always sent as 0–23.
 */
function clockFields(d: Date, twelveHour = false): number[] {
  return [0x00, 0x01, 0x5a, d.getFullYear() - 2000, d.getMonth() + 1, d.getDate(),
    d.getHours(), d.getMinutes(), d.getSeconds(), twelveHour ? 0x01 : 0x00, d.getDay()];
}

/** Wired: begin, clock header (1 data packet), data, end/save. No apply. */
export const usbClockPackets = (d: Date, twelveHour = false): Packet[] => usbWrite(0x28, [usbData(clockFields(d, twelveHour))], false);

/** Dongle: single frame, 16 data bytes ending aa 55. */
export function dongleClockFrame(d: Date, seq = 0, twelveHour = false): Uint8Array {
  const data = new Array(16).fill(0);
  clockFields(d, twelveHour).forEach((v, i) => (data[i] = v));
  data[14] = 0xaa; data[15] = 0x55;
  return buildDongleFrame(0x0c, data, seq);
}

export const dongleBatteryFrame = (seq = 0) => buildDongleFrame(0x20, [0], seq, 1);
