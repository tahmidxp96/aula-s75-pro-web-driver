import type { KeyDef } from '../devices/layouts/types';
import { Board3D, SCREEN_FOCUS, type Focus } from './Board3D';

// Each page header shows the part of the keyboard that page is about, cropped and faded
// into the corner. Advanced is a tool page, so it gets none.

const DARK = '--kc:#141416';
const hash = (n: number) => ((Math.sin(n * 12.9898) * 43758.5453) % 1 + 1) % 1;
const MACRO = ['KeyJ', 'KeyK', 'KeyL'];

interface Art {
  focus: Focus;
  class?: string;
  style?: string;
  idle?: boolean;
  vars?: (d: KeyDef, x: number, y: number) => string;
  keyClass?: (d: KeyDef) => string;
}

const ARTS: Record<string, Art> = {
  // Only the lights, no case or caps, with the rainbow wave running through them.
  lighting: { focus: { x: 7, y: 2.5, span: 11 }, class: 'lights', idle: true, style: '--lb:.6' },
  // The screen corner, showing the clock.
  screen: { focus: { ...SCREEN_FOCUS, x: SCREEN_FOCUS.x - 0.8, span: 5.5 }, style: '--lc:#fff;--lb:.3' },
  // The Fn row lit, the rest dark: this page is about what keys do.
  keymap: { focus: { x: 7.5, y: 1.4, span: 8 }, class: 'static', vars: (_d, _x, y) => (y < 1 / 6 ? '--kc:#fff' : DARK) },
  // A short sequence of keys pressing one after another.
  macros: {
    focus: { x: 8.6, y: 3.5, span: 5.5 }, class: 'static',
    vars: (d) => { const i = MACRO.indexOf(d.code ?? ''); return i < 0 ? DARK : `--kc:var(--accent);--seq:${i}`; },
    keyClass: (d) => (MACRO.includes(d.code ?? '') ? 'press' : ''),
  },
  // The knob, turning slowly.
  settings: { focus: { x: 15.2, y: 0.4, span: 4.5 }, class: 'static spin', style: '--lc:#fff;--lb:.35' },
  // The whole board with its wave: the guide covers every key.
  guide: { focus: { x: 8, y: 3, span: 19 }, idle: true },
  // Keys that have been tested, in green.
  diagnostics: { focus: { x: 5, y: 3, span: 8.5 }, class: 'static', vars: (_d, x, y) => (hash(x * 97 + y * 13) < 0.6 ? '--kc:#2fd36b' : DARK) },
};

export function PageArt({ tab }: { tab: string }) {
  const a = ARTS[tab];
  if (!a) return null;
  return (
    <div class="page-art">
      <Board3D focus={a.focus} class={a.class} style={a.style} idle={a.idle} vars={a.vars} keyClass={a.keyClass} />
    </div>
  );
}

export const hasPageArt = (tab: string) => tab in ARTS;
