import type { Transport } from '../transport/types';
import { runUsb } from '../protocol/s75pro/session';
import { dongleBatteryFrame } from '../protocol/s75pro/clock';
import { dongleSettingsFrame, usbSettingsPackets, type Settings } from '../protocol/s75pro/settings';

/**
 * Sends the settings and says whether the keyboard confirmed them.
 *
 * Over 2.4 GHz a sleeping keyboard misses the frame, and it isn't confirmed on hardware that
 * settings frames are always answered. So when no answer comes, a battery read (which an awake
 * keyboard does answer) finds out which it is: it asks for a keypress if the keyboard is asleep and
 * throws if it stays silent. Then the settings go out once more.
 */
export async function writeSettings(t: Transport, s: Settings): Promise<boolean> {
  if (t.kind !== 'dongle') { await runUsb(t, usbSettingsPackets(s)); return true; }
  const send = async () => (await t.request(dongleSettingsFrame(s), { replyOptional: true })).length > 0;
  if (await send()) return true;
  await t.request(dongleBatteryFrame());
  return send();
}
