import type { Transport } from '../transport/types';
import { usbLivePackets, type KeyColors } from '../protocol/s75pro/perkey';

/** Gap after each live data packet; the driver streams these without reading replies. */
const DATA_GAP_MS = 2;
/** Reply byte 3 the keyboard uses for "busy"; the driver sends the header again once. */
const BUSY = 0xff;

/** accepted: the keyboard acknowledged the header and the colours were sent. reply: its byte 3. */
export interface LiveResult { accepted: boolean; reply: number }

/**
 * Sends one live frame over USB: header (acknowledged), 8 data packets without replies,
 * then the closing 04 02. This follows AULA's driver (DeviceDriver.exe, 0x4328c0 and the
 * send routine at 0x44efa0): a busy reply gets the header sent once more, and a frame the
 * keyboard doesn't accept is skipped rather than treated as fatal.
 *
 * Kept out of the traffic log unless log is set, so the log stays readable.
 * fast shortens the wait before each acknowledgement read (35 ms → 10 ms).
 */
export async function sendLiveFrame(t: Transport, colors: KeyColors, fast = false, log = false): Promise<LiveResult> {
  if (t.kind !== 'usb') throw new Error('Live lighting needs the USB cable');
  const opts = { quiet: !log, ackDelayMs: fast ? 10 : undefined };
  const [head, ...rest] = usbLivePackets(colors);
  const end = rest.pop()!;
  let r = await t.request(head.bytes, opts);
  if (r[3] === BUSY) r = await t.request(head.bytes, opts);
  const reply = r[3] ?? 0;
  if (reply !== 0x01) return { accepted: false, reply };
  for (const p of rest) await t.request(p.bytes, { data: true, quiet: !log, noReplyGapMs: DATA_GAP_MS });
  await t.request(end.bytes, opts);
  return { accepted: true, reply };
}

// Only one live source runs at a time, and any other write stops it first so its packets
// can't land between a live header and its data.
let stopper: (() => Promise<void>) | null = null;

export function setLiveStopper(fn: (() => Promise<void>) | null) { stopper = fn; }
export const liveRunning = () => stopper !== null;
export async function stopLive() { const s = stopper; stopper = null; await s?.(); }
