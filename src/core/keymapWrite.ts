import type { Transport } from '../transport/types';
import { dongleKeymapFrames, usbKeymapPackets, type Keymap, type Layer } from '../protocol/s75pro/keymap';
import { runUsb } from '../protocol/s75pro/session';

/** Writes a whole layer over whichever transport is connected. */
export async function writeKeymap(t: Transport, layer: Layer, map: Keymap) {
  if (t.kind === 'dongle') {
    for (const f of dongleKeymapFrames(layer, map)) await t.request(f, { replyOptional: true });
  } else {
    await runUsb(t, usbKeymapPackets(layer, map));
  }
}
