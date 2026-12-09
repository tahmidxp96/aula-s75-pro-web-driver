import type { Transport } from '../transport/types';
import { runUsb } from '../protocol/s75pro/session';
import { dongleClockFrame, usbClockPackets } from '../protocol/s75pro/clock';

const AUTO_KEY = 'kbwd.autoClock';

/** Sets the keyboard's clock to this computer's local time. */
export async function syncClock(t: Transport, now = new Date(), quiet = false) {
  if (t.kind === 'usb') await runUsb(t, usbClockPackets(now));
  else await t.request(dongleClockFrame(now), { replyOptional: quiet, quiet });
  return now;
}

// The manual: after the power switch is turned off, time and date must be set again by a driver.
// Setting it on every connect is opt-in, though: the write sends the keyboard's screen back to its
// home page, which stops a GIF that was playing.
export const getAutoClock = () => { try { return localStorage.getItem(AUTO_KEY) === '1'; } catch { return false; } };
export const setAutoClock = (on: boolean) => { try { localStorage.setItem(AUTO_KEY, on ? '1' : '0'); } catch {} };

/** A time with seconds in 24-hour form, as the keyboard's screen shows it, e.g. 21:05:09. */
export const fmtTime = (d: Date) => [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, '0')).join(':');
