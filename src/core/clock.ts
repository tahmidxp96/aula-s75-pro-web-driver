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
// So by default the clock is set each time the keyboard connects.
export const getAutoClock = () => { try { return localStorage.getItem(AUTO_KEY) !== '0'; } catch { return true; } };
export const setAutoClock = (on: boolean) => { try { localStorage.setItem(AUTO_KEY, on ? '1' : '0'); } catch {} };
