import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, dongleSettingsFrame, settingsPayload, usbSettingsPackets } from '../src/protocol/s75pro/settings';
import { encodeStep, macroImage, tidy, unbalanced, usbMacroPackets, type Macro } from '../src/protocol/s75pro/macros';
import { encodeAction } from '../src/protocol/s75pro/keymap';
import { checkDongleFrame, checkUsbPacket } from '../src/protocol/s75pro/safety';
import { runUsb } from '../src/protocol/s75pro/session';
import { MockTransport } from '../src/transport/mock';
import { toHex } from '../src/util/hex';

describe('settings', () => {
  const s = { winLock: true, altF4: false, altTab: true, fnToggle: true, sleep: 2, response: 3 };
  it('payload layout', () => {
    expect(toHex(Uint8Array.from(settingsPayload(s)))).toBe('00 01 01 00 01 01 02 00 03 00 00 00 00 00');
  });
  it('USB: begin → 04 17 b2=1 count 1 → data → save (no apply)', async () => {
    const pk = usbSettingsPackets(s);
    expect(pk.map((p) => toHex(p.bytes.subarray(0, 3)))).toEqual(['04 18 00', '04 17 01', '00 01 01', '04 02 00']);
    expect(pk[1].bytes[8]).toBe(1);
    pk.forEach((p) => expect(checkUsbPacket(p.bytes, p.data)).toBeNull());
    await expect(runUsb(new MockTransport('usb'), pk)).resolves.toBeUndefined();
  });
  it('dongle frame', () => {
    const f = dongleSettingsFrame(DEFAULT_SETTINGS);
    expect(toHex(f.subarray(0, 3))).toBe('07 10 00');
    expect(toHex(f.subarray(17, 19))).toBe('aa 55');
    expect(checkDongleFrame(f)).toBeNull();
  });
});

describe('macros', () => {
  const m: Macro = { name: 'hi', steps: [{ t: 'down', hid: 0x0b }, { t: 'delay', ms: 300 }, { t: 'up', hid: 0x0b }] };
  it('encodes steps', () => {
    expect(encodeStep({ t: 'down', hid: 4 })).toEqual([0, 0, 4, 0xb0]);
    expect(encodeStep({ t: 'up', hid: 4 })).toEqual([0, 0, 4, 0x30]);
    expect(encodeStep({ t: 'delay', ms: 300 })).toEqual([0x2c, 0x01, 0, 0x50]);
    expect(encodeStep({ t: 'delay', ms: 1 })[0]).toBe(10); // clamped
  });
  it('image: table, record, padding, trailer', () => {
    const img = macroImage([m]);
    // len = 400 + 8 + 12 = 420 → floor(420/64)=6, remainder → 8 packets
    expect(img.length).toBe(8 * 64);
    expect(toHex(img.subarray(0, 4))).toBe('90 01 00 00');   // offset 400
    expect(toHex(img.subarray(4, 8))).toBe('ff ff ff ff');   // empty slot
    expect(toHex(img.subarray(400, 408))).toBe('03 00 00 00 00 00 00 00');
    expect(toHex(img.subarray(408, 412))).toBe('00 00 0b b0');
    expect(toHex(img.subarray(img.length - 2))).toBe('aa 55');
  });
  it('empty set and limits', () => {
    expect(macroImage([]).length).toBe(8 * 64); // 400 → 6 + 2
    expect(() => macroImage(Array(101).fill({ name: '', steps: [] }))).toThrow();
    expect(() => macroImage([{ name: 'big', steps: Array(900).fill({ t: 'delay', ms: 10 }) }])).toThrow(/bytes/);
  });
  it('tidy makes recordings safe to play', () => {
    const steps = tidy([
      { t: 'up', hid: 0x28 },                        // Enter released after clicking Record
      { t: 'down', hid: 0xe1 }, { t: 'delay', ms: 40 }, { t: 'delay', ms: 20 },
      { t: 'down', hid: 0x04 }, { t: 'up', hid: 0x04 },
    ]);                                              // Shift never released
    expect(steps).toEqual([
      { t: 'down', hid: 0xe1 }, { t: 'delay', ms: 60 }, { t: 'down', hid: 0x04 }, { t: 'up', hid: 0x04 },
      { t: 'delay', ms: 10 }, { t: 'up', hid: 0xe1 },
    ]);
    expect(unbalanced(steps)).toEqual({ held: [], heldButtons: [], orphanUps: 0 });
    expect(unbalanced([{ t: 'down', hid: 4 }, { t: 'up', hid: 5 }])).toEqual({ held: [4], heldButtons: [], orphanUps: 1 });
  });
  it('USB sequence runs on mock', async () => {
    const pk = usbMacroPackets([m]);
    expect(toHex(pk[0].bytes.subarray(0, 2))).toBe('04 19');
    expect(toHex(pk[1].bytes.subarray(0, 2))).toBe('04 15');
    expect(pk[1].bytes[8]).toBe(8);
    expect(toHex(pk[pk.length - 1].bytes.subarray(0, 2))).toBe('04 02');
    await expect(runUsb(new MockTransport('usb'), pk)).resolves.toBeUndefined();
  });
  it('binding and tidy', () => {
    expect(encodeAction({ t: 'macro', index: 0, mode: 1, loops: 3 })).toEqual([6, 0, 1, 3]);
    expect(tidy([{ t: 'delay', ms: 5 }, { t: 'down', hid: 4 }, { t: 'delay', ms: 20 }, { t: 'delay', ms: 30 }, { t: 'up', hid: 4 }, { t: 'delay', ms: 9 }]))
      .toEqual([{ t: 'down', hid: 4 }, { t: 'delay', ms: 50 }, { t: 'up', hid: 4 }]);
  });
});
