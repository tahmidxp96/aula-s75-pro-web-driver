import { describe, expect, it } from 'vitest';
import { DongleTransport } from '../src/transport/dongle';
import { waitForKeypress, onWakeWait } from '../src/core/wake';
import { dongleBatteryFrame } from '../src/protocol/s75pro/clock';

/** Minimal fake HIDDevice: replies by echoing, unless asleep. */
function fakeDevice(opts: { asleep?: boolean; battery?: number } = {}) {
  const t = new EventTarget();
  let asleep = !!opts.asleep;
  const dev = {
    opened: false, productName: 'fake',
    async open() { dev.opened = true; }, async close() { dev.opened = false; },
    addEventListener: t.addEventListener.bind(t), removeEventListener: t.removeEventListener.bind(t),
    sent: 0,
    async sendReport(_id: number, data: Uint8Array) {
      dev.sent++;
      if (asleep) return;
      const r = new Uint8Array(32); r.set(data.subarray(0, 3)); r[3] = opts.battery ?? 50;
      setTimeout(() => t.dispatchEvent(Object.assign(new Event('inputreport'), { data: new DataView(r.buffer) })), 5);
    },
    wake() { asleep = false; },
  };
  return dev;
}

describe('DongleTransport', () => {
  it('matches the echoed reply', async () => {
    const d = fakeDevice({ battery: 64 });
    const t = new DongleTransport(d as unknown as HIDDevice, { timeoutMs: 50 });
    await t.open();
    expect((await t.request(dongleBatteryFrame()))[3]).toBe(64);
  });

  it('asleep: waits for wake, then retries once', async () => {
    const d = fakeDevice({ asleep: true });
    const t = new DongleTransport(d as unknown as HIDDevice, {
      timeoutMs: 30, waitForWake: async () => { d.wake(); return true; },
    });
    await t.open();
    expect((await t.request(dongleBatteryFrame()))[3]).toBe(50);
    expect(d.sent).toBe(2);
  });

  it('asleep with no wake: clear error; replyOptional resolves empty without prompting', async () => {
    const d = fakeDevice({ asleep: true });
    let prompted = 0;
    const t = new DongleTransport(d as unknown as HIDDevice, { timeoutMs: 20, waitForWake: async () => (prompted++, false) });
    await t.open();
    await expect(t.request(dongleBatteryFrame())).rejects.toThrow(/asleep/);
    expect((await t.request(dongleBatteryFrame(), { replyOptional: true })).length).toBe(0);
    expect(prompted).toBe(1);
  });

  it('quiet requests are not logged', async () => {
    const d = fakeDevice();
    const t = new DongleTransport(d as unknown as HIDDevice, { timeoutMs: 50 });
    await t.open();
    const seen: string[] = [];
    t.onLog((e) => seen.push(e.dir));
    await t.request(dongleBatteryFrame(), { quiet: true });
    expect(seen.filter((x) => x === 'out')).toHaveLength(0);
    await t.request(dongleBatteryFrame());
    expect(seen.filter((x) => x === 'out')).toHaveLength(1);
  });
});

describe('waitForKeypress', () => {
  it('resolves true on keydown and reports waiting state', async () => {
    const target = new EventTarget();
    const states: boolean[] = [];
    const off = onWakeWait((w) => states.push(w));
    const p = waitForKeypress(1000, target);
    target.dispatchEvent(new Event('keydown'));
    expect(await p).toBe(true);
    off();
    expect(states).toEqual([false, true, false]);
  });
  it('times out false', async () => {
    expect(await waitForKeypress(20, new EventTarget())).toBe(false);
  });
});
