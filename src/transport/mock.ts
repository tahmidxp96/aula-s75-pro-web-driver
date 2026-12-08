import { pad, sleep } from '../util/hex';
import { checkDongleFrame, checkUsbPacket } from '../protocol/s75pro/safety';
import { buildDongleFrame } from '../protocol/s75pro/dongle';
import { BaseTransport } from './base';
import type { RequestOpts, TransportKind } from './types';

/** Fake S75 Pro for developing without hardware. Mimics documented replies. */
export class MockTransport extends BaseTransport {
  readonly mock = true;
  readonly name: string;
  /** Test hook: throw on this request number (1-based), to simulate an unplug mid-write. */
  failOn?: number;
  private count = 0;
  constructor(readonly kind: TransportKind, public battery = 77) {
    super();
    this.name = `Mock S75 Pro (${kind === 'usb' ? 'USB' : '2.4 GHz'})`;
  }
  async open() { this.log({ dir: 'info', text: `${this.name} connected` }); }
  async close() {}
  protected check(p: Uint8Array, o: RequestOpts) { return this.kind === 'usb' ? checkUsbPacket(p, o.data) : checkDongleFrame(p); }

  protected async exchange(p: Uint8Array, o: RequestOpts = {}) {
    const f = pad(p, this.kind === 'usb' ? 64 : 32);
    if (++this.count === this.failOn) throw new Error('Mock keyboard unplugged');
    this.log({ dir: 'out', bytes: f });
    if (this.kind === 'usb' && o.noReplyGapMs !== undefined) { await sleep(o.noReplyGapMs); return new Uint8Array(0); }
    await sleep(this.kind === 'usb' && o.ackDelayMs !== undefined ? Math.min(20, o.ackDelayMs) : 20);
    let r: Uint8Array;
    if (this.kind === 'usb') {
      r = f.slice();
      if (r[0] === 0x04 && r[62] !== 0xaa) r[3] = 0x01; // command ack: echo with byte 3 = 01
    } else {
      r = f[0] === 0x20 ? buildDongleFrame(0x20, [this.battery], f[2], 1) : f.slice();
    }
    this.log({ dir: 'in', bytes: r });
    return r;
  }
}
