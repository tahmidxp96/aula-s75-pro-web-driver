import type { KeyDef, Layout } from './types';

const k = (code: string, label: string, w = 1): KeyDef => ({ code, label, w });
const gap = (w: number): KeyDef => ({ w });
const letters = (s: string) => [...s].map((c) => k(`Key${c}`, c));
const fkeys = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => k(`F${a + i}`, `F${a + i}`));

// Generic ANSI 75% with a top-right knob, matching the S75 Pro's arrangement.
// Every row sums to 16 units.
export const ANSI75: Layout = {
  name: 'ANSI 75%',
  units: 16,
  rows: [
    [k('Escape', 'Esc'), gap(0.25), ...fkeys(1, 4), gap(0.25), ...fkeys(5, 8), gap(0.25), ...fkeys(9, 12), gap(0.25),
      k('Delete', 'Del'), { code: 'AudioVolumeMute', label: 'Knob', round: true }],
    [k('Backquote', '`'), ...'1234567890'.split('').map((d) => k(`Digit${d}`, d)), k('Minus', '-'), k('Equal', '='),
      k('Backspace', '⌫', 2), k('Home', 'Home')],
    [k('Tab', 'Tab', 1.5), ...letters('QWERTYUIOP'), k('BracketLeft', '['), k('BracketRight', ']'), k('Backslash', '\\', 1.5),
      k('PageUp', 'PgUp')],
    [k('CapsLock', 'Caps', 1.75), ...letters('ASDFGHJKL'), k('Semicolon', ';'), k('Quote', "'"), k('Enter', 'Enter', 2.25),
      k('PageDown', 'PgDn')],
    [k('ShiftLeft', 'Shift', 2.25), ...letters('ZXCVBNM'), k('Comma', ','), k('Period', '.'), k('Slash', '/'),
      k('ShiftRight', 'Shift', 1.75), k('ArrowUp', '↑'), k('End', 'End')],
    [k('ControlLeft', 'Ctrl', 1.25), k('MetaLeft', 'Win', 1.25), k('AltLeft', 'Alt', 1.25), k('Space', '', 6.25),
      k('AltRight', 'Alt'), { label: 'Fn', silent: true }, k('ControlRight', 'Ctrl'), k('ArrowLeft', '←'), k('ArrowDown', '↓'), k('ArrowRight', '→')],
  ],
};

/** Extra keys that aren't on the grid but are worth recognising. */
export const EXTRA_LABELS: Record<string, string> = {
  AudioVolumeUp: 'Knob ↻ (Vol+)', AudioVolumeDown: 'Knob ↺ (Vol−)', MetaRight: 'Right Win/⌘', ContextMenu: 'Menu',
  PrintScreen: 'PrtSc', Insert: 'Ins', ScrollLock: 'ScrLk', Pause: 'Pause',
};

export const layoutCodes = (l: Layout) =>
  l.rows.flat().filter((d) => d.code && !d.silent).map((d) => d.code!);
