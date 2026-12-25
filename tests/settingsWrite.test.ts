import { describe, expect, it } from 'vitest';
import { DongleTransport } from '../src/transport/dongle';
import { writeSettings } from '../src/core/settingsWrite';
import { DEFAULT_SETTINGS } from '../src/protocol/s75pro/settings';

/** Fake receiver that records command bytes. Asleep: answers nothing. muteSettings: never answers cmd 07. */
function fake(opts: { asleep?: boolean; muteSettings?: boolean; wakes?: boolean } = {}) {
  const ev = new EventTarget();
  const got: number[] = [];
  let asleep = !!opts.asleep;
  const dev = {
    opened: true, productName: 'fake', async open() {}, async close() {},
    addEventListener: ev.addEventListener.bind(ev), removeEventListener: ev.removeEventListener.bind(ev),
    async sendReport(_id: number, d: Uint8Array) {
      if (asleep) return;
      got.push(d[0]);
      if (opts.muteSettings && d[0] === 0x07) return;
      const r = d.slice();
      setTimeout(() => ev.dispatchEvent(Object.assign(new Event('inputreport'), { data: new DataView(r.buffer) })), 1);
    },
  };
  const t = new DongleTransport(dev as unknown as HIDDevice, {
    timeoutMs: 20, waitForWake: async () => { if (opts.wakes) asleep = false; return !!opts.wakes; },
  });
  return { t, got };
}

describe('writeSettings over 2.4 GHz', () => {
  it('awake: sends once and is confirmed', async () => {
    const { t, got } = fake(); await t.open();
    expect(await writeSettings(t, DEFAULT_SETTINGS)).toBe(true);
    expect(got).toEqual([0x07]);
  });
  it('asleep, then woken: the settings are sent again', async () => {
    const { t, got } = fake({ asleep: true, wakes: true }); await t.open();
    expect(await writeSettings(t, DEFAULT_SETTINGS)).toBe(true);
    expect(got).toEqual([0x20, 0x07]);
  });
  it('asleep and not woken: fails instead of claiming success', async () => {
    const { t } = fake({ asleep: true }); await t.open();
    await expect(writeSettings(t, DEFAULT_SETTINGS)).rejects.toThrow(/asleep/);
  });
  it('awake but silent on settings: not an error, but not confirmed', async () => {
    const { t } = fake({ muteSettings: true }); await t.open();
    expect(await writeSettings(t, DEFAULT_SETTINGS)).toBe(false);
  });
});
