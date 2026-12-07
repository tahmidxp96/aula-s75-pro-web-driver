import type { Transport } from '../transport/types';
import { PartialWriteError, runUsb, usbCmd } from '../protocol/s75pro/session';
import { CHUNK, screenHeader } from '../protocol/s75pro/screen';

/**
 * Wired only. Control commands go over the 0xFF13 feature interface; image data
 * goes as 4096-byte output reports on the separate 0xFF68 interface.
 */
export async function uploadScreen(control: Transport, screen: HIDDevice, image: Uint8Array, onProgress?: (done: number, total: number) => void) {
  if (control.kind !== 'usb') throw new Error('The screen can only be updated over the USB cable');
  const chunks = image.length / CHUNK;
  if (!Number.isInteger(chunks)) throw new Error('Image is not chunk-aligned');
  if (!screen.opened) await screen.open();

  await runUsb(control, [{ bytes: usbCmd(0x18) }, { bytes: screenHeader(chunks) }]);
  // From here until save, a failure (e.g. the cable pulled) leaves the upload half done.
  try {
    for (let i = 0; i < chunks; i++) {
      const ack = nextInput(screen, 300);
      await screen.sendReport(0, image.slice(i * CHUNK, (i + 1) * CHUNK));
      await ack; // the keyboard may or may not answer; pacing only
      onProgress?.(i + 1, chunks);
    }
    await runUsb(control, [{ bytes: usbCmd(0x02) }]);
  } catch (e) {
    throw e instanceof PartialWriteError ? e : new PartialWriteError(e);
  }
}

function nextInput(dev: HIDDevice, ms: number): Promise<void> {
  return new Promise((res) => {
    const done = () => { clearTimeout(t); dev.removeEventListener('inputreport', done); res(); };
    const t = setTimeout(done, ms);
    dev.addEventListener('inputreport', done);
  });
}
