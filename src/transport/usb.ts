import { pad, sleep } from '../util/hex';
import { checkUsbPacket } from '../protocol/s75pro/safety';
import { BaseTransport } from './base';
import type { RequestOpts } from './types';

/** Wired: 64-byte feature reports, no report ID. Send, wait ~35 ms, read ack. */
export class UsbFeatureTransport extends BaseTransport {
  readonly kind = 'usb' as const;
  readonly name: string;

  constructor(private dev: HIDDevice, private ackDelayMs = 35) {
    super();
    this.name = dev.productName || 'USB keyboard';
  }

  async open() { if (!this.dev.opened) await this.dev.open(); }
  async close() { if (this.dev.opened) await this.dev.close(); }
  protected check(p: Uint8Array, o: RequestOpts) { return checkUsbPacket(p, o.data); }

  protected async exchange(p: Uint8Array, o: RequestOpts = {}) {
    if (o.readOnly) {
      await sleep(o.ackDelayMs ?? 3);
    } else {
      const pkt = pad(p, 64);
      this.log({ dir: 'out', bytes: pkt });
      await this.dev.sendFeatureReport(0, pkt);
      if (o.noReplyGapMs !== undefined) { await sleep(o.noReplyGapMs); return new Uint8Array(0); }
      await sleep(o.ackDelayMs ?? this.ackDelayMs);
    }
    const dv = await Promise.race([
      this.dev.receiveFeatureReport(0),
      sleep(1500).then(() => { throw new Error('Keyboard did not answer (USB read timed out).'); }),
    ]);
    let r = new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength);
    if (r.length === 65 && r[0] === 0) r = r.slice(1); // some platforms prepend report ID 0
    this.log({ dir: 'in', bytes: r });
    return r;
  }
}
