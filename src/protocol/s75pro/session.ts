import type { Packet, Transport } from '../../transport/types';

const W = 0x04;

/** 64-byte control command: 04 op 00.. count(lo,hi at 8,9). */
export function usbCmd(op: number, count = 0, b2 = 0): Uint8Array {
  const p = new Uint8Array(64);
  p[0] = W; p[1] = op; p[2] = b2; p[8] = count & 0xff; p[9] = (count >> 8) & 0xff;
  return p;
}

/** 64-byte data packet: payload at 0.., trailer aa 55 at 62,63. */
export function usbData(payload: ArrayLike<number>): Uint8Array {
  const p = new Uint8Array(64);
  p.set(Array.from(payload));
  p[62] = 0xaa; p[63] = 0x55;
  return p;
}

/** begin → header(op, n data packets) → data… → save → apply */
export const usbWrite = (op: number, data: Uint8Array[], apply = true, b2 = 0): Packet[] => [
  { bytes: usbCmd(0x18) },
  { bytes: usbCmd(op, data.length, b2) },
  ...data.map((bytes) => ({ bytes, data: true })),
  { bytes: usbCmd(0x02) },
  ...(apply ? [{ bytes: usbCmd(0xf0) }] : []),
];

/**
 * Thrown when a write stops after "begin" but before "save". What the firmware does with
 * a half-finished session is unknown, so no closing command is sent (a save could store
 * half the data); the user is told to unplug and reconnect instead.
 */
export class PartialWriteError extends Error {
  constructor(readonly cause: unknown) {
    super(`Stopped partway through the update (${(cause as Error)?.message ?? cause}). Unplug the keyboard, plug it back in, then try again.`);
    this.name = 'PartialWriteError';
  }
}

/** Sends a USB write sequence, checking each command ack (byte 3 = 01). */
export async function runUsb(t: Transport, packets: Packet[]) {
  let open = false; // between begin (04 18) and save (04 02)
  for (const p of packets) {
    const op = p.data ? -1 : p.bytes[1];
    try {
      const r = await t.request(p.bytes, { data: p.data });
      const needsAck = !p.data && op !== 0x02 && op !== 0xf0;
      if (needsAck && r[3] !== 0x01) throw new Error(`Keyboard didn't acknowledge 04 ${op.toString(16).padStart(2, '0')}`);
    } catch (e) {
      if (open && !(e instanceof PartialWriteError)) throw new PartialWriteError(e);
      throw e;
    }
    if (op === 0x18) open = true;
    if (op === 0x02) open = false;
  }
}
