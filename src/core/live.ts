import type { Transport } from '../transport/types';
import { usbLivePackets, type KeyColors } from '../protocol/s75pro/perkey';

/** Gap after each live data packet; the driver streams these without reading replies. */
const DATA_GAP_MS = 2;

/**
 * Sends one live frame over USB: header (acknowledged), 8 data packets without replies,
 * then the closing 04 02. Kept out of the traffic log so the log stays readable.
 * fast shortens the wait before each acknowledgement read (35 ms → 10 ms).
 */
export async function sendLiveFrame(t: Transport, colors: KeyColors, fast = false) {
  if (t.kind !== 'usb') throw new Error('Live lighting needs the USB cable');
  const ackDelayMs = fast ? 10 : undefined;
  const [head, ...rest] = usbLivePackets(colors);
  const end = rest.pop()!;
  const r = await t.request(head.bytes, { quiet: true, ackDelayMs });
  if (r[3] !== 0x01) throw new Error('Keyboard didn\'t accept the live colours');
  for (const p of rest) await t.request(p.bytes, { data: true, quiet: true, noReplyGapMs: DATA_GAP_MS });
  await t.request(end.bytes, { quiet: true, ackDelayMs });
}

// Only one live source runs at a time, and any other write stops it first so its packets
// can't land between a live header and its data.
let stopper: (() => Promise<void>) | null = null;

export function setLiveStopper(fn: (() => Promise<void>) | null) { stopper = fn; }
export const liveRunning = () => stopper !== null;
export async function stopLive() { const s = stopper; stopper = null; await s?.(); }
