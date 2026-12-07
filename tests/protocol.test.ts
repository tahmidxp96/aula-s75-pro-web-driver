import { describe, expect, it } from 'vitest';
import { buildDongleFrame, dongleChecksum, withChecksum } from '../src/protocol/s75pro/dongle';
import { dongleBatteryFrame, dongleClockFrame, usbClockPackets } from '../src/protocol/s75pro/clock';
import { checkDongleFrame, checkUsbPacket } from '../src/protocol/s75pro/safety';
import { parseHex, toHex } from '../src/util/hex';

// 2026-12-07 11:22:33, Monday
const T = new Date(2026, 11, 7, 11, 22, 33);

describe('hex', () => {
  it('parses common formats', () => {
    expect(toHex(parseHex('04 18,0x00 aa'))).toBe('04 18 00 aa');
    expect(() => parseHex('0g')).toThrow();
  });
});

describe('dongle framing', () => {
  it('battery frame matches documented bytes (checksum 0x21)', () => {
    const f = dongleBatteryFrame();
    expect(f.length).toBe(32);
    expect(toHex(f.subarray(0, 3))).toBe('20 01 00');
    expect(f[31]).toBe(0x21);
  });
  it('clock frame layout and checksum', () => {
    const f = dongleClockFrame(T);
    expect(toHex(f.subarray(0, 19))).toBe('0c 10 00 00 01 5a 1a 0c 07 0b 16 21 00 01 00 00 00 aa 55');
    expect(f[31]).toBe(0xe6);
  });
  it('rejects oversize data and recomputes checksum', () => {
    expect(() => buildDongleFrame(1, new Array(29).fill(0))).toThrow();
    const f = withChecksum(parseHex('20 01 00'));
    expect(f[31]).toBe(dongleChecksum(f));
  });
});

describe('usb clock sequence', () => {
  it('begin → header(count 1) → data → save', () => {
    const pk = usbClockPackets(T);
    expect(pk).toHaveLength(4);
    expect(pk.map((p) => !!p.data)).toEqual([false, false, true, false]);
    const [b, h, d, s] = pk.map((p) => p.bytes);
    expect(toHex(b.subarray(0, 2))).toBe('04 18');
    expect(toHex(h.subarray(0, 10))).toBe('04 28 00 00 00 00 00 00 01 00');
    expect(toHex(d.subarray(0, 11))).toBe('00 01 5a 1a 0c 07 0b 16 21 00 01');
    expect(toHex(d.subarray(62))).toBe('aa 55');
    expect(toHex(s.subarray(0, 2))).toBe('04 02');
  });
});

describe('safety allowlist', () => {
  it('allows documented packets', () => {
    usbClockPackets(T).forEach((p) => expect(checkUsbPacket(p.bytes, p.data)).toBeNull());
    expect(checkDongleFrame(dongleBatteryFrame())).toBeNull();
  });
  it('blocks unknown opcodes, bad checksums, junk', () => {
    expect(checkUsbPacket(parseHex('04 99'))).toMatch(/allowlist/);
    expect(checkUsbPacket(parseHex('ff 00'))).toMatch(/Not a known/);
    const bad = dongleBatteryFrame(); bad[31] ^= 1;
    expect(checkDongleFrame(bad)).toMatch(/checksum/);
    expect(checkDongleFrame(buildDongleFrame(0x77))).toMatch(/allowlist/);
  });
});
