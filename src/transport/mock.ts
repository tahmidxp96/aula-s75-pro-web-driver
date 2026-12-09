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
  /** Per-key colours as the keyboard would hold them: [index R G B] at index × 4. */
  readonly lights = new Uint8Array(576);
  private writingLights = -1; // next data offset while a 04 23 write is open
  private reads: Uint8Array[] = [];
  constructor(readonly kind: TransportKind, public battery = 77) {
    super();
    for (let i = 1; i <= 90; i++) this.lights.set([i, (i * 37) % 256, (i * 91) % 256, (i * 53) % 256], i * 4);
    this.name = `Demo S75 Pro (${kind === 'usb' ? 'USB' : '2.4 GHz'})`;
  }
  async open() { this.log({ dir: 'info', text: `${this.name} connected` }); }
  async close() {}
  protected check(p: Uint8Array, o: RequestOpts) { return this.kind === 'usb' ? checkUsbPacket(p, o.data) : checkDongleFrame(p); }

  protected async exchange(p: Uint8Array, o: RequestOpts = {}) {
    const f = pad(p, this.kind === 'usb' ? 64 : 32);
    if (++this.count === this.failOn) throw new Error('Mock keyboard unplugged');
    if (o.readOnly) {
      await sleep(5);
      const r = this.reads.shift() ?? new Uint8Array(64);
      this.log({ dir: 'in', bytes: r });
      return r;
    }
    this.log({ dir: 'out', bytes: f });
    if (this.kind === 'usb') this.track(f, !!o.data);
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

  /** Keeps per-key colours written with 04 23 and queues them for 04 f5 reads. */
  private track(f: Uint8Array, data: boolean) {
    if (data) {
      if (this.writingLights >= 0 && this.writingLights < this.lights.length) { this.lights.set(f.subarray(0, 64), this.writingLights); this.writingLights += 64; }
      return;
    }
    if (f[0] !== 0x04) return;
    this.writingLights = f[1] === 0x23 ? 0 : -1;
    if (f[1] === 0xf5) this.reads = Array.from({ length: 9 }, (_, i) => this.lights.slice(i * 64, i * 64 + 64));
  }
}
