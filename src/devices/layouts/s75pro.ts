import type { KeyDef, Layout } from './types';

// S75 Pro physical layout with firmware key indexes (from community reverse
// engineering). Each row is 16 units wide.
const k = (idx: number, code: string, label: string, w = 1): KeyDef => ({ idx, code, label, w });
const gap = (w: number): KeyDef => ({ w });
const run = (start: number, keys: [string, string][]) => keys.map(([code, label], i) => k(start + i, code, label));
const L = (s: string) => [...s].map((c): [string, string] => [`Key${c}`, c]);

export const FN_INDEX = 96;

/**
 * Where the 135 × 240 screen sits: the 1-unit gap at the right end of the Enter and
 * Shift rows (key units from the left, and rows), the same gap the layout leaves blank.
 */
export const SCREEN_AREA = { x: 15, row: 3, w: 1, rows: 2 };

export const S75PRO: Layout = {
  name: 'AULA S75 Pro',
  units: 16,
  rows: [
    [k(1, 'Escape', 'Esc'), gap(0.25), ...run(2, Array.from({ length: 4 }, (_, i): [string, string] => [`F${i + 1}`, `F${i + 1}`])), gap(0.25),
      ...run(6, Array.from({ length: 4 }, (_, i): [string, string] => [`F${i + 5}`, `F${i + 5}`])), gap(0.25),
      ...run(10, Array.from({ length: 4 }, (_, i): [string, string] => [`F${i + 9}`, `F${i + 9}`])), gap(0.25),
      k(119, 'Delete', 'Del'), { code: 'AudioVolumeMute', label: 'Knob', round: true }],
    [...run(19, [['Backquote', '`'], ...'1234567890'.split('').map((d): [string, string] => [`Digit${d}`, d]), ['Minus', '-'], ['Equal', '=']]),
      k(103, 'Backspace', '⌫', 2), k(117, 'Home', 'Home')],
    [k(37, 'Tab', 'Tab', 1.5), ...run(38, [...L('QWERTYUIOP'), ['BracketLeft', '['], ['BracketRight', ']']]), k(67, 'Backslash', '\\', 1.5),
      k(120, 'End', 'End')],
    [k(55, 'CapsLock', 'Caps', 1.75), ...run(56, [...L('ASDFGHJKL'), ['Semicolon', ';'], ['Quote', "'"]]), k(85, 'Enter', 'Enter', 2.25), gap(1)],
    [k(73, 'ShiftLeft', 'Shift', 2.25), ...run(74, [...L('ZXCVBNM'), ['Comma', ','], ['Period', '.'], ['Slash', '/']]),
      k(84, 'ShiftRight', 'Shift', 1.75), k(101, 'ArrowUp', '↑'), gap(1)],
    [k(91, 'ControlLeft', 'Ctrl', 1.25), k(92, 'MetaLeft', 'Win', 1.25), k(93, 'AltLeft', 'Alt', 1.25), k(94, 'Space', '', 6.25),
      k(95, 'AltRight', 'Alt'), { idx: FN_INDEX, label: 'Fn', silent: true }, k(98, 'ControlRight', 'Ctrl'),
      k(99, 'ArrowLeft', '←'), k(100, 'ArrowDown', '↓'), k(102, 'ArrowRight', '→')],
  ],
};

/** Indexes that may be written (every keyed position except Fn). */
export const REMAPPABLE = new Set(S75PRO.rows.flat().filter((d) => d.idx !== undefined && d.idx !== FN_INDEX).map((d) => d.idx!));
