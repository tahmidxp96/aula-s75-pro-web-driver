// Standard USB HID usage IDs.
export interface KeyCode { hid: number; label: string; code?: string }

const range = (start: number, labels: string[], codes?: string[]) =>
  labels.map((label, i) => ({ hid: start + i, label, code: codes?.[i] }));

const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const digits = '1234567890'.split('');

export const KEYBOARD: KeyCode[] = [
  ...range(0x04, letters, letters.map((c) => `Key${c}`)),
  ...range(0x1e, digits, digits.map((d) => `Digit${d}`)),
  ...range(0x28, ['Enter', 'Esc', 'Backspace', 'Tab', 'Space', '-', '=', '[', ']', '\\'],
    ['Enter', 'Escape', 'Backspace', 'Tab', 'Space', 'Minus', 'Equal', 'BracketLeft', 'BracketRight', 'Backslash']),
  ...range(0x33, [';', "'", '`', ',', '.', '/', 'Caps Lock'], ['Semicolon', 'Quote', 'Backquote', 'Comma', 'Period', 'Slash', 'CapsLock']),
  ...range(0x3a, Array.from({ length: 12 }, (_, i) => `F${i + 1}`), Array.from({ length: 12 }, (_, i) => `F${i + 1}`)),
  ...range(0x46, ['Print Screen', 'Scroll Lock', 'Pause', 'Insert', 'Home', 'Page Up', 'Delete', 'End', 'Page Down', '→', '←', '↓', '↑'],
    ['PrintScreen', 'ScrollLock', 'Pause', 'Insert', 'Home', 'PageUp', 'Delete', 'End', 'PageDown', 'ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp']),
  { hid: 0x65, label: 'Menu', code: 'ContextMenu' },
  ...range(0x68, Array.from({ length: 12 }, (_, i) => `F${i + 13}`), Array.from({ length: 12 }, (_, i) => `F${i + 13}`)),
  ...range(0xe0, ['Left Ctrl', 'Left Shift', 'Left Alt', 'Left Win/⌘', 'Right Ctrl', 'Right Shift', 'Right Alt', 'Right Win/⌘'],
    ['ControlLeft', 'ShiftLeft', 'AltLeft', 'MetaLeft', 'ControlRight', 'ShiftRight', 'AltRight', 'MetaRight']),
];

export const CONSUMER: KeyCode[] = [
  { hid: 0xcd, label: 'Play/Pause' }, { hid: 0xb5, label: 'Next track' }, { hid: 0xb6, label: 'Previous track' },
  { hid: 0xb7, label: 'Stop' }, { hid: 0xe2, label: 'Mute' }, { hid: 0xe9, label: 'Volume up' }, { hid: 0xea, label: 'Volume down' },
  { hid: 0x192, label: 'Calculator' }, { hid: 0x18a, label: 'Mail' }, { hid: 0x183, label: 'Media player' },
  { hid: 0x194, label: 'My computer' }, { hid: 0x221, label: 'Search' }, { hid: 0x223, label: 'Browser home' },
  { hid: 0x224, label: 'Browser back' }, { hid: 0x225, label: 'Browser forward' }, { hid: 0x227, label: 'Browser refresh' },
  { hid: 0x22a, label: 'Bookmarks' },
];

export const MODS = [
  { bit: 0x01, label: 'Ctrl' }, { bit: 0x02, label: 'Shift' }, { bit: 0x04, label: 'Alt' }, { bit: 0x08, label: 'Win/⌘' },
];

export const byCode = new Map(KEYBOARD.filter((k) => k.code).map((k) => [k.code!, k]));
export const kbLabel = (hid: number) => KEYBOARD.find((k) => k.hid === hid)?.label ?? `0x${hid.toString(16)}`;
export const ccLabel = (hid: number) => CONSUMER.find((k) => k.hid === hid)?.label ?? `Media 0x${hid.toString(16)}`;
