// Features taken from open-aula's and AulaToolkit's protocol notes: mouse actions on keys,
// mouse clicks in macros, macros over the receiver, reading back key colours, profiles,
// backups and reset.
import { beforeEach, describe, expect, it } from 'vitest';

class MemStorage {
  m = new Map<string, string>();
  get length() { return this.m.size; }
  key(i: number) { return [...this.m.keys()][i] ?? null; }
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { this.m.set(k, String(v)); }
  removeItem(k: string) { this.m.delete(k); }
  clear() { this.m.clear(); }
}
const mem = new MemStorage();
(globalThis as { localStorage?: unknown }).localStorage = mem;

const { MOUSE_ACTIONS, actionLabel, encodeAction, parseAction, keymapBlock } = await import('../src/protocol/s75pro/keymap');
const { dongleMacroFrames, encodeStep, macroBytes, mouseClick, parseMacros, tidy, unbalanced } = await import('../src/protocol/s75pro/macros');
const { checkDongleFrame, checkUsbPacket } = await import('../src/protocol/s75pro/safety');
const { decodePerKeyBlock, perKeyBlock, usbPerKeyPackets } = await import('../src/protocol/s75pro/perkey');
const { parseLighting, DEFAULT_LIGHTING } = await import('../src/protocol/s75pro/lighting');
const { parseSettings, DEFAULT_SETTINGS } = await import('../src/protocol/s75pro/settings');
const { runUsb } = await import('../src/protocol/s75pro/session');
const { MockTransport } = await import('../src/transport/mock');
const { readKeyColors } = await import('../src/core/readColors');
const { toHex } = await import('../src/util/hex');
const setup = await import('../src/ui/setup');
const storage = await import('../src/ui/storage');
const { makeBackup, readBackup, restoreBackup } = await import('../src/ui/backup');
const { frameAt } = await import('../src/media/keys');

describe('mouse actions on keys (experimental)', () => {
  it('encodes as 01 a b 00, matching open-aula and AulaToolkit', () => {
    expect(encodeAction({ t: 'mouse', id: 1 })).toEqual([1, 1, 1, 0]);   // left click
    expect(encodeAction({ t: 'mouse', id: 4 })).toEqual([1, 1, 3, 0]);   // double click
    expect(encodeAction({ t: 'mouse', id: 5 })).toEqual([1, 3, 1, 0]);   // scroll up
    expect(encodeAction({ t: 'mouse', id: 6 })).toEqual([1, 3, 0xff, 0]); // scroll down
    expect(encodeAction({ t: 'mouse', id: 8 })).toEqual([1, 1, 0x10, 0]); // button 5
    expect(() => encodeAction({ t: 'mouse', id: 99 })).toThrow();
  });
  it('labels, parses and lands in the keymap block', () => {
    expect(actionLabel({ t: 'mouse', id: 3 })).toBe('R click');
    expect(parseAction({ t: 'mouse', id: 2 })).toEqual({ t: 'mouse', id: 2 });
    expect(parseAction({ t: 'mouse', id: 42 })).toBeNull();
    const b = keymapBlock({ 1: { t: 'mouse', id: 1 } });
    expect(toHex(b.subarray(4, 8))).toBe('01 01 01 00');
    expect(new Set(MOUSE_ACTIONS.map((m) => m.id)).size).toBe(MOUSE_ACTIONS.length);
  });
});

describe('mouse clicks in macros (experimental)', () => {
  it('encodes press 90 and release 10', () => {
    expect(encodeStep({ t: 'mdown', btn: 2 })).toEqual([0, 0, 2, 0x90]);
    expect(encodeStep({ t: 'mup', btn: 2 })).toEqual([0, 0, 2, 0x10]);
  });
  it('tidy releases a held button and drops stray releases', () => {
    expect(tidy([{ t: 'mup', btn: 1 }, { t: 'mdown', btn: 4 }])).toEqual([{ t: 'mdown', btn: 4 }, { t: 'delay', ms: 10 }, { t: 'mup', btn: 4 }]);
    expect(unbalanced(mouseClick(1))).toEqual({ held: [], heldButtons: [], orphanUps: 0 });
    expect(unbalanced([{ t: 'mdown', btn: 1 }]).heldButtons).toEqual([1]);
  });
  it('parseMacros keeps valid steps only', () => {
    const v = parseMacros([{ name: 'a', steps: [{ t: 'down', hid: 4 }, { t: 'mdown', btn: 3 }, { t: 'delay', ms: 1 }, { t: 'mup', btn: 1 }, 'x'] }, null, 5]);
    expect(v).toEqual([{ name: 'a', steps: [{ t: 'down', hid: 4 }, { t: 'delay', ms: 10 }, { t: 'mup', btn: 1 }] }]);
    expect(parseMacros('nope')).toEqual([]);
  });
});

describe('macros over the receiver (experimental)', () => {
  const m = { name: 'x', steps: [{ t: 'down', hid: 4 }, { t: 'delay', ms: 20 }, { t: 'up', hid: 4 }] as const };
  it('splits the image into cmd 09 frames sized like the vendor driver', () => {
    const len = macroBytes([{ ...m, steps: [...m.steps] }]); // 400 + 8 + 12 = 420 = 15 × 28
    expect(len).toBe(420);
    const fs = dongleMacroFrames([{ ...m, steps: [...m.steps] }]);
    expect(fs).toHaveLength(16);
    fs.forEach((f, i) => { expect(f[0]).toBe(0x09); expect(f[2]).toBe(i); expect(checkDongleFrame(f)).toBeNull(); });
    expect(fs[0][1]).toBe(28);
    expect(fs[15][1]).toBe(0);                     // len % 28
    expect(toHex(fs[15].subarray(29, 31))).toBe('aa 55'); // last two data bytes
    expect(toHex(fs[0].subarray(3, 7))).toBe('90 01 00 00'); // M1 at offset 400
  });
  it('adds a frame for a partial chunk, whose length is the remainder', () => {
    const fs = dongleMacroFrames([{ name: 'y', steps: [{ t: 'down', hid: 4 }] }]); // 412 bytes
    expect(fs).toHaveLength(Math.floor(412 / 28) + 2);
    expect(fs[fs.length - 1][1]).toBe(412 % 28);
  });
});

describe('reading key colours back', () => {
  it('decodes [index R G B] at index × 4 and skips mismatched slots', () => {
    const b = perKeyBlock({ 3: [1, 2, 3], 80: [255, 0, 9] });
    b[8] = 0; b[9] = 0; // no slot for index 2 anyway
    expect(decodePerKeyBlock(b)).toEqual({ 3: [1, 2, 3], 80: [255, 0, 9] });
  });
  it('round-trips through the demo keyboard', async () => {
    const t = new MockTransport('usb');
    expect(checkUsbPacket(new Uint8Array([0x04, 0xf5]))).toBeNull();
    await runUsb(t, usbPerKeyPackets({ 5: [10, 20, 30], 6: [40, 50, 60] }, 5));
    const got = await readKeyColors(t, new Set([5, 6, 7]));
    expect(got).toEqual({ 5: [10, 20, 30], 6: [40, 50, 60] });
  });
  it('refuses over the receiver', async () => {
    await expect(readKeyColors(new MockTransport('dongle'), new Set([1]))).rejects.toThrow(/USB/);
  });
});

describe('untrusted JSON', () => {
  it('lighting and settings fill defaults and clamp', () => {
    expect(parseLighting({ mode: 99, color: 'red', brightness: -3 })).toEqual({ ...DEFAULT_LIGHTING, mode: 19, brightness: 0 });
    expect(parseSettings({ winLock: 'yes', sleep: 9 })).toEqual({ ...DEFAULT_SETTINGS, sleep: 3 });
  });
});

describe('profiles, write everything and reset', () => {
  beforeEach(() => mem.clear());
  it('saves the current edits, lists and deletes', () => {
    storage.settingsStore.save({ ...DEFAULT_SETTINGS, winLock: true });
    setup.saveProfile('Games');
    setup.saveProfile('Work');
    expect(setup.listProfiles().map((p) => p.name)).toEqual(['Games', 'Work']);
    expect(setup.listProfiles()[0].setup.settings.winLock).toBe(true);
    expect(() => setup.saveProfile('  ')).toThrow();
    expect(setup.deleteProfile('Games').map((p) => p.name)).toEqual(['Work']);
  });
  it('writes every part and records each as sent', async () => {
    const t = new MockTransport('usb');
    const s = { ...setup.currentSetup(), keymap: { base: { 1: { t: 'disabled' as const } }, fn: {} }, macros: [{ name: 'm', steps: mouseClick(1) }] };
    const r = await setup.writeSetup(t, s);
    expect(r.done).toEqual(['base layer', 'Fn layer', 'settings', 'macros', 'lighting effect']);
    expect(storage.keymapStore.sent().base).toEqual({ 1: { t: 'disabled' } });
    expect(storage.macroStore.sent()).toEqual(s.macros);
  });
  it('skips macros over the receiver', async () => {
    const r = await setup.writeSetup(new MockTransport('dongle'), setup.currentSetup());
    expect(r.done).not.toContain('macros');
    expect(r.skipped[0]).toMatch(/macros/);
  });
  it('a failure partway keeps the parts already written', async () => {
    const t = new MockTransport('usb');
    t.failOn = 16; // the base layer takes 13 packets, so this is inside the Fn layer
    await expect(setup.writeSetup(t, { ...setup.currentSetup(), keymap: { base: { 2: { t: 'disabled' } }, fn: { 2: { t: 'disabled' } } } })).rejects.toThrow();
    expect(storage.keymapStore.sent()).toEqual({ base: { 2: { t: 'disabled' } }, fn: {} });
  });
  it('reset clears the keymap and settings but keeps recorded macros in the editor', async () => {
    storage.keymapStore.markSent({ base: { 1: { t: 'disabled' } }, fn: {} });
    storage.settingsStore.markSent({ ...DEFAULT_SETTINGS, altTab: true });
    storage.macroStore.markSent([{ name: 'keep', steps: [] }]);
    await setup.resetKeyboard(new MockTransport('usb'));
    expect(storage.keymapStore.load()).toEqual({ base: {}, fn: {} });
    expect(storage.settingsStore.load()).toEqual(DEFAULT_SETTINGS);
    expect(storage.macroStore.sent()).toEqual([]);
    expect(storage.macroStore.load()).toEqual([{ name: 'keep', steps: [] }]);
  });
});

describe('backup file', () => {
  beforeEach(() => mem.clear());
  it('includes app data but not the GIPHY key or other sites\' keys', () => {
    mem.setItem('kbwd.macros', '[]'); mem.setItem('kbwd.giphyKey', 'secret'); mem.setItem('other', 'x');
    const b = makeBackup(mem as unknown as Storage, new Date(0));
    expect(b.data).toEqual({ 'kbwd.macros': '[]' });
  });
  it('restores only valid entries and rejects other files', () => {
    const entries = readBackup({ kind: 'aula-s75-pro-web-driver-backup', version: 1, data: { 'kbwd.os': 'mac', 'evil': 'x', 'kbwd.giphyKey': 'k', 'kbwd.n': 5 } });
    expect(entries).toEqual({ 'kbwd.os': 'mac' });
    restoreBackup(entries, mem as unknown as Storage);
    expect(mem.getItem('kbwd.os')).toBe('mac');
    expect(() => readBackup({ kind: 'x' })).toThrow();
    expect(() => readBackup({ kind: 'aula-s75-pro-web-driver-backup', version: 2, data: {} })).toThrow(/newer/);
  });
});

describe('picture on the keys', () => {
  it('picks frames by elapsed time and loops', () => {
    const fs = [{ delayMs: 100 }, { delayMs: 50 }];
    expect(frameAt(fs, 0)).toBe(0);
    expect(frameAt(fs, 120)).toBe(1);
    expect(frameAt(fs, 160)).toBe(0);
  });
});
