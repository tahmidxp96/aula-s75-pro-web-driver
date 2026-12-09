import type { Transport } from '../transport/types';
import { dongleMacroFrames, usbMacroPackets, type Macro } from '../protocol/s75pro/macros';
import { runUsb } from '../protocol/s75pro/session';

/** Writes every macro. Over the receiver this is experimental (see dongleMacroFrames). */
export async function writeMacros(t: Transport, ms: Macro[]) {
  if (t.kind === 'dongle') {
    for (const f of dongleMacroFrames(ms)) await t.request(f, { replyOptional: true });
  } else {
    await runUsb(t, usbMacroPackets(ms));
  }
}
