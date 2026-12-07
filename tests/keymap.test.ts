import { describe, expect, it } from 'vitest';
import { S75PRO, REMAPPABLE, FN_INDEX } from '../src/devices/layouts/s75pro';
import { actionLabel, dongleKeymapFrames, encodeAction, keymapBlock, usbKeymapPackets } from '../src/protocol/s75pro/keymap';
import { checkDongleFrame, checkUsbPacket } from '../src/protocol/s75pro/safety';
import { runUsb } from '../src/protocol/s75pro/session';
import { MockTransport } from '../src/transport/mock';
import { toHex } from '../src/util/hex';

describe('S75 Pro layout', () => {
  it('rows are 16 units, 80 indexed keys, Fn excluded from remapping', () => {
    S75PRO.rows.forEach((r) => expect(r.reduce((s, k) => s + (k.w ?? 1), 0)).toBe(16));
    const idx = S75PRO.rows.flat().filter((d) => d.idx !== undefined).map((d) => d.idx);
    expect(idx).toHaveLength(80);
    expect(new Set(idx).size).toBe(80);
    expect(REMAPPABLE.has(FN_INDEX)).toBe(false);
    expect(REMAPPABLE.size).toBe(79);
  });
});

describe('encodeAction', () => {
  it('encodes each type', () => {
    expect(encodeAction({ t: 'default' })).toEqual([0, 0, 0, 0]);
    expect(encodeAction({ t: 'disabled' })).toEqual([5, 3, 0, 0]);
    expect(encodeAction({ t: 'key', hid: 0x06, mods: 0x01 })).toEqual([2, 1, 6, 0]); // Ctrl+C
    expect(encodeAction({ t: 'key', hid: 0xe1, mods: 0 })).toEqual([2, 2, 0, 0]);    // Left Shift alone
    expect(encodeAction({ t: 'media', usage: 0x192 })).toEqual([3, 0x92, 0x01, 0]);  // Calculator, LE
  });
  it('labels', () => {
    expect(actionLabel({ t: 'key', hid: 0x06, mods: 0x03 })).toBe('Ctrl+Shift+C');
    expect(actionLabel({ t: 'media', usage: 0xe9 })).toBe('Volume up');
  });
});

describe('keymap block', () => {
  it('places entries at idx×4 with aa 55 trailer', () => {
    const b = keymapBlock({ 56: { t: 'key', hid: 0x04, mods: 0 }, 1: { t: 'disabled' } });
    expect(b.length).toBe(576);
    expect(toHex(b.subarray(224, 228))).toBe('02 00 04 00');
    expect(toHex(b.subarray(4, 8))).toBe('05 03 00 00');
    expect(toHex(b.subarray(574))).toBe('aa 55');
  });
  it('refuses Fn and unknown indexes', () => {
    expect(() => keymapBlock({ [FN_INDEX]: { t: 'disabled' } })).toThrow();
    expect(() => keymapBlock({ 14: { t: 'disabled' } })).toThrow();
  });
});

describe('transports', () => {
  const map = { 56: { t: 'key' as const, hid: 0x05, mods: 0 } };
  it('USB: begin, 04 11 count 9, 9 data packets, save, apply', async () => {
    const pk = usbKeymapPackets('base', map);
    expect(pk).toHaveLength(13);
    expect(toHex(pk[1].bytes.subarray(0, 2))).toBe('04 11');
    expect(pk[1].bytes[8]).toBe(9);
    expect(pk.filter((p) => p.data)).toHaveLength(9);
    expect(toHex(usbKeymapPackets('fn', map)[1].bytes.subarray(0, 2))).toBe('04 27');
    pk.forEach((p) => expect(checkUsbPacket(p.bytes, p.data)).toBeNull()); // incl. chunks without aa 55
    expect(toHex(pk[10].bytes.subarray(62))).toBe('aa 55');
    await expect(runUsb(new MockTransport('usb'), pk)).resolves.toBeUndefined();
  });
  it('dongle: 21 frames, seq 0..20, last len 16, valid', () => {
    const f = dongleKeymapFrames('fn', map);
    expect(f).toHaveLength(21);
    expect(f.map((x) => x[2])).toEqual([...Array(21).keys()]);
    expect(f[0][1]).toBe(28);
    expect(f[20][1]).toBe(16);
    expect(f[0][0]).toBe(0x12);
    f.forEach((x) => expect(checkDongleFrame(x)).toBeNull());
    expect(toHex(f[20].subarray(3 + 14, 3 + 16))).toBe('aa 55');
  });
});

import { parseKeymap } from '../src/protocol/s75pro/keymap';
describe('parseKeymap', () => {
  it('keeps valid remappable entries and drops the rest', () => {
    const [a, b, c] = [...REMAPPABLE];
    const { map, dropped } = parseKeymap({ [a]: { t: 'disabled' }, 96: { t: 'disabled' }, [b]: { t: 'key', hid: 999, mods: 0 }, [c]: { t: 'media', usage: 0xe9 }, x: 1 });
    expect(map).toEqual({ [a]: { t: 'disabled' }, [c]: { t: 'media', usage: 0xe9 } });
    expect(dropped).toBe(3);
  });
});
