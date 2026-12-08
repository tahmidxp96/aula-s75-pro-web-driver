import type { KeyDef } from '../devices/layouts/types';
import { Board3D, SCREEN_FOCUS, type Focus } from './Board3D';

// Each page header shows the part of the keyboard that page is about, cropped and faded
// into the corner. Advanced is a tool page, so it gets none.

const DARK = '--kc:#141416';
const hash = (n: number) => ((Math.sin(n * 12.9898) * 43758.5453) % 1 + 1) % 1;
const MACRO = ['KeyJ', 'KeyK', 'KeyL'];
const TAP = ['KeyE', 'KeyY', 'KeyN', 'KeyF'];
const COMBO = ['Fn', 'Digit1', 'Digit2', 'Digit3'];

interface Art {
  focus: Focus;
  class?: string;
  style?: string;
  idle?: boolean;
  vars?: (d: KeyDef, x: number, y: number) => string;
  keyClass?: (d: KeyDef, x: number, y: number) => string;
}

// Each crop has one small motion: keys pressing, the knob turning, light moving. The
// press timing comes from --seq (order), --step (gap between presses) and --cycle.
const ARTS: Record<string, Art> = {
  // The rainbow wave, with a few keys tapped now and then.
  lighting: {
    focus: { x: 7, y: 2.5, span: 10 }, idle: true, style: '--rest:.95;--cycle:4.8s;--step:1.1s',
    vars: (d) => { const i = TAP.indexOf(d.code ?? ''); return i < 0 ? '' : `--seq:${i}`; },
    keyClass: (d) => (TAP.includes(d.code ?? '') ? 'press' : ''),
  },
  // The screen corner showing the clock, with light sliding across the glass.
  screen: { focus: { ...SCREEN_FOCUS, x: SCREEN_FOCUS.x - 0.8, span: 5.5 }, class: 'glare', style: '--lc:#fff;--lb:.3' },
  // The F row lit, each key flashing in turn as if being remapped.
  keymap: {
    focus: { x: 7.5, y: 1.4, span: 8 }, style: '--cycle:7.2s;--step:.55s',
    vars: (d, _x, y) => { if (y >= 1 / 6) return DARK; const f = /^F(\d+)$/.exec(d.code ?? ''); return f ? `--kc:var(--accent);--seq:${+f[1] - 1}` : '--kc:#fff'; },
    keyClass: (d) => (/^F\d+$/.test(d.code ?? '') ? 'press' : ''),
  },
  // A short sequence of keys pressing one after another.
  macros: {
    focus: { x: 8.6, y: 3.5, span: 5.5 },
    vars: (d) => { const i = MACRO.indexOf(d.code ?? ''); return i < 0 ? DARK : `--kc:var(--accent);--seq:${i}`; },
    keyClass: (d) => (MACRO.includes(d.code ?? '') ? 'press' : ''),
  },
  // The knob turning one way, pausing, then back.
  settings: { focus: { x: 15.2, y: 0.4, span: 4.5 }, class: 'turn', style: '--lc:#fff;--lb:.35' },
  // The whole board with its wave, and Fn held while three keys are pressed.
  guide: {
    focus: { x: 8, y: 3, span: 19 }, idle: true, style: '--rest:.95;--cycle:3.6s;--step:.35s',
    vars: (d) => { const i = COMBO.indexOf(d.label === 'Fn' ? 'Fn' : d.code ?? ''); return i < 0 ? '' : `--seq:${i}`; },
    keyClass: (d) => (COMBO.includes(d.label === 'Fn' ? 'Fn' : d.code ?? '') ? 'press' : ''),
  },
  // Most keys already green; the rest light green as they are pressed.
  diagnostics: {
    focus: { x: 5, y: 3, span: 8.5 }, style: '--rest:.12;--cycle:5.4s;--step:.4s',
    vars: (_d, x, y) => {
      const h = hash(x * 97 + y * 13);
      return h < 0.55 ? '--kc:#2fd36b' : h < 0.75 ? `--kc:#2fd36b;--seq:${Math.floor(((h - 0.55) / 0.2) * 12)}` : DARK;
    },
    keyClass: (_d, x, y) => { const h = hash(x * 97 + y * 13); return h >= 0.55 && h < 0.75 ? 'press' : ''; },
  },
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
