import { describe, expect, it } from 'vitest';
import { keycapLabel, modNames } from '../src/core/platform';
import { MAC_MODIFIERS, actionLabel, hasMacModifiers, keymapBlock, withMacModifiers } from '../src/protocol/s75pro/keymap';
import { UDEV_RULES } from '../src/ui/Platform';
import { toHex } from '../src/util/hex';

describe('OS labels', () => {
  it('keycaps follow the OS', () => {
    expect(keycapLabel('MetaLeft', 'Win', 'mac')).toBe('⌘');
    expect(keycapLabel('AltLeft', 'Alt', 'mac')).toBe('⌥');
    expect(keycapLabel('MetaLeft', 'Win', 'linux')).toBe('Super');
    expect(keycapLabel('MetaLeft', 'Win', 'windows')).toBe('Win');
    expect(keycapLabel('KeyA', 'A', 'mac')).toBe('A');
  });
  it('shortcut labels follow the OS', () => {
    expect(actionLabel({ t: 'key', hid: 0x06, mods: 0x08 }, modNames('mac'))).toBe('Cmd+C');
    expect(actionLabel({ t: 'key', hid: 0x06, mods: 0x08 }, modNames('windows'))).toBe('Win+C');
  });
});

describe('Mac modifier preset', () => {
  it('swaps left Win/Alt and maps right Alt to right Cmd, keeping other remaps', () => {
    const m = withMacModifiers({ 56: { t: 'disabled' } }, true);
    expect(hasMacModifiers(m)).toBe(true);
    expect(m[56]).toEqual({ t: 'disabled' });
    const b = keymapBlock(m);
    expect(toHex(b.subarray(92 * 4, 92 * 4 + 4))).toBe('02 04 00 00'); // Left Alt bit
    expect(toHex(b.subarray(93 * 4, 93 * 4 + 4))).toBe('02 08 00 00'); // Left GUI bit
    expect(toHex(b.subarray(95 * 4, 95 * 4 + 4))).toBe('02 80 00 00'); // Right GUI bit
  });
  it('restores cleanly', () => {
    const off = withMacModifiers(withMacModifiers({}, true), false);
    expect(off).toEqual({});
    expect(Object.keys(MAC_MODIFIERS)).toHaveLength(3);
  });
});

describe('udev rules', () => {
  it('cover both USB IDs with uaccess', () => {
    expect(UDEV_RULES).toMatch(/0c45.*800a.*uaccess/);
    expect(UDEV_RULES).toMatch(/05ac.*024f.*uaccess/);
  });
});

describe('lone modifier legends', () => {
  it('use OS names', () => {
    expect(actionLabel({ t: 'key', hid: 0xe3, mods: 0 }, modNames('mac'))).toBe('⌘ Cmd');
    expect(actionLabel({ t: 'key', hid: 0xe6, mods: 0 }, modNames('windows'))).toBe('Alt');
  });
});
