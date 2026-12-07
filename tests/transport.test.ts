import { describe, expect, it } from 'vitest';
import { MockTransport } from '../src/transport/mock';
import { SafetyError } from '../src/transport/types';
import { dongleBatteryFrame, usbClockPackets } from '../src/protocol/s75pro/clock';
import { parseHex } from '../src/util/hex';

describe('MockTransport', () => {
  it('acks USB commands with byte 3 = 01', async () => {
    const t = new MockTransport('usb');
    const r = await t.request(usbClockPackets(new Date())[0].bytes);
    expect(r[3]).toBe(1);
  });
  it('returns battery over dongle', async () => {
    const r = await new MockTransport('dongle', 42).request(dongleBatteryFrame());
    expect(r[3]).toBe(42);
  });
  it('blocks unsafe packets unless unlocked, and keeps the queue alive', async () => {
    const t = new MockTransport('usb');
    await expect(t.request(parseHex('04 99'))).rejects.toBeInstanceOf(SafetyError);
    await expect(t.request(parseHex('04 99'), { unsafe: true })).resolves.toBeDefined();
  });
  it('serializes requests in order', async () => {
    const t = new MockTransport('usb');
    const seen: number[] = [];
    t.onLog((e) => e.dir === 'out' && e.bytes && seen.push(e.bytes[1]));
    await Promise.all([0x18, 0x28, 0x02].map((op) => t.request(parseHex(`04 ${op.toString(16).padStart(2, "0")}`))));
    expect(seen).toEqual([0x18, 0x28, 0x02]);
  });
});
