import type { Transport } from '../transport/types';
import { decodePerKeyBlock, PER_KEY_BLOCK, usbReadColorsCommand, type KeyColors } from '../protocol/s75pro/perkey';
import { usbCmd } from '../protocol/s75pro/session';
import { stopLive } from './live';

/**
 * Reads the colour every key shows right now (USB only). The keyboard acknowledges the read
 * command, then hands back 9 blocks of 64 bytes; 04 02 closes the read, as AULA's driver does.
 * Only the keys in `keep` are returned, so stray bytes can't paint keys that don't exist.
 */
export async function readKeyColors(t: Transport, keep: Set<number>): Promise<KeyColors> {
  if (t.kind !== 'usb') throw new Error('Reading the key colours needs the USB cable');
  await stopLive();
  const ack = await t.request(usbReadColorsCommand());
  if (ack[3] !== 0x01) throw new Error("The keyboard didn't accept the read command");
  const buf = new Uint8Array(PER_KEY_BLOCK);
  try {
    for (let i = 0; i < PER_KEY_BLOCK / 64; i++) {
      const r = await t.request(new Uint8Array(0), { readOnly: true });
      if (r.length < 64) throw new Error('The keyboard sent a short reply');
      buf.set(r.subarray(0, 64), i * 64);
    }
  } finally {
    await t.request(usbCmd(0x02)).catch(() => {});
  }
  const all = decodePerKeyBlock(buf);
  const out: KeyColors = {};
  for (const k of keep) if (all[k]) out[k] = all[k];
  if (!Object.keys(out).length) throw new Error('The keyboard sent no key colours');
  return out;
}
