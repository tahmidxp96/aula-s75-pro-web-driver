import { pad } from '../util/hex';
import { checkDongleFrame } from '../protocol/s75pro/safety';
import { isEcho } from '../protocol/s75pro/dongle';
import { BaseTransport } from './base';
import type { RequestOpts } from './types';

/** 2.4 GHz: 32-byte output reports; reply is an input report echoing bytes 0..2. */
export class DongleTransport extends BaseTransport {
  readonly kind = 'dongle' as const;
  readonly name: string;
  private onInput = (e: HIDInputReportEvent) => {
    const d = new Uint8Array(e.data.buffer, e.data.byteOffset, e.data.byteLength);
    this.log({ dir: 'in', bytes: d });
    this.waiters.forEach((w) => w(d));
  };
  private waiters = new Set<(d: Uint8Array) => void>();

  private timeoutMs: number;
  private waitForWake?: () => Promise<boolean>;

  constructor(private dev: HIDDevice, opts: { timeoutMs?: number; waitForWake?: () => Promise<boolean> } = {}) {
    super();
    this.name = dev.productName || '2.4 GHz receiver';
    this.timeoutMs = opts.timeoutMs ?? 1000;
    this.waitForWake = opts.waitForWake;
  }

  async open() {
    if (!this.dev.opened) await this.dev.open();
    this.dev.addEventListener('inputreport', this.onInput);
  }
  async close() {
    this.dev.removeEventListener('inputreport', this.onInput);
    if (this.dev.opened) await this.dev.close();
  }
  protected check(p: Uint8Array) { return checkDongleFrame(p); }

  /** Sends a frame; if the keyboard is asleep, waits for a keypress and retries once. */
  protected async exchange(p: Uint8Array, o: RequestOpts = {}) {
    const f = pad(p, 32);
    const r = await this.sendOnce(f);
    if (r) return r;
    if (o.replyOptional) return new Uint8Array(0);
    if (this.waitForWake) {
      this.log({ dir: 'info', text: 'No reply. Keyboard asleep? Press any key on it…' });
      if (await this.waitForWake()) {
        const r2 = await this.sendOnce(f);
        if (r2) return r2;
      }
    }
    throw new Error('No reply from receiver. Is the keyboard asleep or switched off? Press a key and retry.');
  }

  private async sendOnce(f: Uint8Array<ArrayBuffer>): Promise<Uint8Array | null> {
    let done!: (d: Uint8Array) => void;
    const reply = new Promise<Uint8Array | null>((res) => {
      const timer = setTimeout(() => { this.waiters.delete(done); res(null); }, this.timeoutMs);
      done = (d) => {
        if (!isEcho(f, d)) return;
        clearTimeout(timer);
        this.waiters.delete(done);
        res(d);
      };
      this.waiters.add(done);
    });
    this.log({ dir: 'out', bytes: f });
    await this.dev.sendReport(0, f);
    return reply;
  }
}
