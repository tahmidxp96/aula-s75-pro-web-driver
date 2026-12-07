import { describe, expect, it } from 'vitest';
import { DEFAULT_LIGHTING, dongleLightingFrame, dongleSideLightFrame, lightingPayload, usbLightingPackets, usbSideLightPackets, parseColor, hexColor } from '../src/protocol/s75pro/lighting';
import { checkDongleFrame, checkUsbPacket } from '../src/protocol/s75pro/safety';
import { runUsb } from '../src/protocol/s75pro/session';
import { MockTransport } from '../src/transport/mock';
import { toHex } from '../src/util/hex';

const L = { mode: 4, color: [0x12, 0x34, 0x56] as [number, number, number], rainbow: true, brightness: 3, speed: 2, direction: 3 };

describe('lighting payload', () => {
  it('lays out bytes per spec', () => {
    expect(toHex(Uint8Array.from(lightingPayload(L)))).toBe('04 12 34 56 00 00 00 00 01 03 02 03 00 00');
  });
  it('clamps out-of-range values', () => {
    const p = lightingPayload({ ...L, mode: 99, brightness: 9, speed: -1, direction: 7, color: [300, -5, 10] });
    expect([p[0], p[1], p[2], p[9], p[10], p[11]]).toEqual([19, 255, 0, 5, 0, 3]);
  });
});

describe('usb lighting sequence', () => {
  it('begin → 04 13 count 1 → data → save → apply', () => {
    const pk = usbLightingPackets(L);
    expect(pk.map((p) => toHex(p.bytes.subarray(0, 2)))).toEqual(['04 18', '04 13', '04 12', '04 02', '04 f0']);
    expect(pk[1].bytes[8]).toBe(1);
    expect(pk[2].data).toBe(true);
    expect(toHex(pk[2].bytes.subarray(62))).toBe('aa 55');
  });
  it('data packet starting with 04 (Glittering) passes safety only as data', () => {
    const data = usbLightingPackets(L)[2].bytes;
    expect(checkUsbPacket(data, true)).toBeNull();
    expect(checkUsbPacket(data)).toMatch(/allowlist/); // would look like opcode 0x12
  });
  it('runs end-to-end on the mock', async () => {
    await expect(runUsb(new MockTransport('usb'), usbLightingPackets(DEFAULT_LIGHTING))).resolves.toBeUndefined();
  });
});

describe('dongle lighting frame', () => {
  it('cmd 05, len 16, payload + aa 55, valid checksum', () => {
    const f = dongleLightingFrame(L);
    expect(toHex(f.subarray(0, 3))).toBe('05 10 00');
    expect(toHex(f.subarray(3, 19))).toBe('04 12 34 56 00 00 00 00 01 03 02 03 00 00 aa 55');
    expect(checkDongleFrame(f)).toBeNull();
  });
});

describe('colour helpers', () => {
  it('round-trips hex', () => expect(hexColor(parseColor('#a1b2c3'))).toBe('#a1b2c3'));
});

describe('side lights (experimental)', () => {
  it('USB: lighting write with the mode alone in byte 0', () => {
    const pk = usbSideLightPackets(0x24);
    expect(pk.filter((p) => !p.data).map((p) => p.bytes[1])).toEqual([0x18, 0x13, 0x02, 0xf0]);
    for (const p of pk) expect(checkUsbPacket(p.bytes, !!p.data)).toBeNull();
    const d = pk[2].bytes;
    expect(d[0]).toBe(0x24);
    expect([...d.slice(1, 62)].every((b) => b === 0)).toBe(true);
    expect([d[62], d[63]]).toEqual([0xaa, 0x55]);
  });
  it('dongle: cmd 05, len 01, aa55 at data[14]', () => {
    const f = dongleSideLightFrame(0x20, 3);
    expect([f[0], f[1], f[2], f[3]]).toEqual([0x05, 0x01, 3, 0x20]);
    expect([f[3 + 14], f[3 + 15]]).toEqual([0xaa, 0x55]);
    expect(checkDongleFrame(f)).toBeNull();
  });
  it('refuses codes outside the driver list', () => {
    expect(() => usbSideLightPackets(0x13)).toThrow();
    expect(() => usbSideLightPackets(0x22)).toThrow(); // colour codes only restart the cycle
    expect(() => dongleSideLightFrame(0x25)).toThrow(); // driver code that does nothing on the S75 Pro
  });
  it('extras go where the main lighting keeps colour, rainbow, brightness and speed', () => {
    const x = { color: [1, 2, 3] as [number, number, number], rainbow: true, brightness: 9, speed: 2 };
    const d = usbSideLightPackets(0x20, x)[2].bytes;
    expect([...d.slice(0, 12)]).toEqual([0x20, 1, 2, 3, 0, 0, 0, 0, 1, 5, 2, 0]);
    const f = dongleSideLightFrame(0x20, 0, x);
    expect([f[0], f[1], f[3], f[4], f[12], f[13]]).toEqual([0x05, 0x10, 0x20, 1, 5, 2]);
    expect(checkDongleFrame(f)).toBeNull();
  });
  it('sends over the mock USB keyboard', async () => {
    await expect(runUsb(new MockTransport('usb'), usbSideLightPackets(0x20))).resolves.toBeUndefined();
  });
});
