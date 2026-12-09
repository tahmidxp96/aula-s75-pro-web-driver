import type { Transport } from '../transport/types';
import { runUsb } from '../protocol/s75pro/session';
import { dongleClockFrame, usbClockPackets } from '../protocol/s75pro/clock';

const AUTO_KEY = 'kbwd.autoClock';
const FORMAT_KEY = 'kbwd.clockFormat';

/** Sets the keyboard's clock to this computer's local time. */
export async function syncClock(t: Transport, now = new Date(), quiet = false) {
  const twelve = getClockFormat() === '12h';
  if (t.kind === 'usb') await runUsb(t, usbClockPackets(now, twelve));
  else await t.request(dongleClockFrame(now, 0, twelve), { replyOptional: quiet, quiet });
  return now;
}

// The manual: after the power switch is turned off, time and date must be set again by a driver.
// Setting it on every connect is opt-in, though: the write sends the keyboard's screen back to its
// home page, which stops a GIF that was playing.
export const getAutoClock = () => { try { return localStorage.getItem(AUTO_KEY) === '1'; } catch { return false; } };
export const setAutoClock = (on: boolean) => { try { localStorage.setItem(AUTO_KEY, on ? '1' : '0'); } catch {} };

// The clock format: 24-hour (the default, and what the keyboard's screen shows) or 12-hour.
// 12-hour is experimental: it asks the keyboard for it with an untested flag (see clockFields),
// and the times this app writes follow the same choice.
export type ClockFormat = '24h' | '12h';
export const getClockFormat = (): ClockFormat => { try { return localStorage.getItem(FORMAT_KEY) === '12h' ? '12h' : '24h'; } catch { return '24h'; } };
export const setClockFormat = (f: ClockFormat) => { try { localStorage.setItem(FORMAT_KEY, f); } catch {} };

/** Hours and minutes for display, e.g. ['09', '05'] or ['9', '05', 'AM']. */
export function clockParts(d: Date, f: ClockFormat = getClockFormat()): [string, string, string?] {
  const m = String(d.getMinutes()).padStart(2, '0');
  if (f === '24h') return [String(d.getHours()).padStart(2, '0'), m];
  return [String(d.getHours() % 12 || 12), m, d.getHours() < 12 ? 'AM' : 'PM'];
}

/** A time with seconds in the chosen format, e.g. 21:05:09 or 9:05:09 PM. */
export function fmtTime(d: Date, f: ClockFormat = getClockFormat()) {
  const [h, m, ap] = clockParts(d, f);
  return `${h}:${m}:${String(d.getSeconds()).padStart(2, '0')}${ap ? ' ' + ap : ''}`;
}
