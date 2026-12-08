import { useEffect, useRef } from 'preact/hooks';
import type { KeyDef } from '../devices/layouts/types';
import { SCREEN_H, SCREEN_W } from '../protocol/s75pro/screen';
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
  /** Plays the built-in animations on the keyboard's screen. */
  gifs?: boolean;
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
  // The screen corner playing the built-in animations, a random one every few seconds.
  screen: { focus: { ...SCREEN_FOCUS, x: SCREEN_FOCUS.x - 0.8, span: 5.5 }, class: 'glare', style: '--lc:#fff;--lb:.3', gifs: true },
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
      <Board3D focus={a.focus} class={a.class} style={a.style} idle={a.idle} vars={a.vars} keyClass={a.keyClass}
        screen={a.gifs ? <ShuffledGifs /> : undefined} />
    </div>
  );
}

export const hasPageArt = (tab: string) => tab in ARTS;

const SHOW_MS = 5000;

/**
 * The built-in screen animations, a random one every few seconds. The library loads on
 * demand (it is shared with the Screen page), frames are drawn at each animation's own
 * speed, and drawing stops while the header is off screen. With reduced motion it shows
 * one still frame.
 */
function ShuffledGifs() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current, g = c?.getContext('2d');
    if (!c || !g) return;
    let raf = 0, timer = 0, alive = true, last = -1;
    let io: IntersectionObserver | undefined;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    import('../media/samples').then(({ SAMPLES }) => {
      if (!alive) return;
      const pool = SAMPLES.filter((x) => x.group !== 'name');
      let s = pool[Math.floor(Math.random() * pool.length)], t0 = performance.now();
      const draw = (frame: number) => { g.clearRect(0, 0, SCREEN_W, SCREEN_H); s.draw(g, frame / s.frames); };
      if (still) { draw(Math.floor(s.frames * .35)); return; }
      const loop = (now: number) => {
        const f = Math.floor((now - t0) / s.delayMs) % s.frames;
        if (f !== last) { last = f; draw(f); }
        raf = requestAnimationFrame(loop);
      };
      const pick = () => {
        // Fade out, swap to a different animation, fade back in.
        c.style.opacity = '0';
        timer = window.setTimeout(() => {
          let n = s;
          while (pool.length > 1 && n === s) n = pool[Math.floor(Math.random() * pool.length)];
          s = n; t0 = performance.now(); last = -1;
          c.style.opacity = '1';
          timer = window.setTimeout(pick, SHOW_MS);
        }, 300);
      };
      const start = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); clearTimeout(timer); timer = window.setTimeout(pick, SHOW_MS); };
      const stop = () => { cancelAnimationFrame(raf); clearTimeout(timer); c.style.opacity = '1'; };
      io = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()));
      io.observe(c);
    });
    return () => { alive = false; cancelAnimationFrame(raf); clearTimeout(timer); io?.disconnect(); };
  }, []);
  return <canvas ref={ref} width={SCREEN_W} height={SCREEN_H} />;
}
