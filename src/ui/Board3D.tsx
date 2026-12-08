import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { KeyDef, Layout } from '../devices/layouts/types';
import { S75PRO, SCREEN_AREA } from '../devices/layouts/s75pro';
import { keycapLabel, useOS } from '../core/platform';

interface Cell { d: KeyDef; x: number; row: number; w: number }

/** Every visible key with its left edge (in key units) and row. */
function cells(layout: Layout): Cell[] {
  const out: Cell[] = [];
  layout.rows.forEach((row, r) => {
    let u = 0;
    for (const d of row) {
      const w = d.w ?? 1;
      if (d.code || d.label) out.push({ d, x: u, row: r, w });
      u += w;
    }
  });
  return out;
}

const KEYS = cells(S75PRO);
const ROWS = S75PRO.rows.length;
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const two = (n: number) => String(n).padStart(2, '0');

/** The time as the keyboard's own clock shows it, updated each minute. */
function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let id = 0;
    const tick = () => { setNow(new Date()); id = window.setTimeout(tick, 60_000 - (Date.now() % 60_000)); };
    id = window.setTimeout(tick, 60_000 - (Date.now() % 60_000));
    return () => clearTimeout(id);
  }, []);
  return now;
}

function Clock() {
  const now = useClock();
  return <><b>{two(now.getHours())}</b><b>{two(now.getMinutes())}</b>
    <small>{now.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</small></>;
}

// Flat or 3D for the lighting previews, shared by every preview and remembered.
export type BoardView = 'flat' | '3d';
const VIEW_KEY = 'kbwd.boardView';
const viewSubs = new Set<(v: BoardView) => void>();
const readView = (): BoardView => { try { return localStorage.getItem(VIEW_KEY) === 'flat' ? 'flat' : '3d'; } catch { return '3d'; } };
export function useBoardView(): [BoardView, (v: BoardView) => void] {
  const [v, setV] = useState(readView);
  useEffect(() => { viewSubs.add(setV); return () => { viewSubs.delete(setV); }; }, []);
  const set = (n: BoardView) => { try { localStorage.setItem(VIEW_KEY, n); } catch {} viewSubs.forEach((f) => f(n)); };
  return [v, set];
}

/** The small switch shown in a preview's caption: Flat, or the 3D view (named by `other`). */
export function ViewSwitch({ other = '3D' }: { other?: string }) {
  const [v, set] = useBoardView();
  return (
    <span class="seg view-switch" role="radiogroup" aria-label="Preview style">
      <button role="radio" aria-checked={v === 'flat'} onClick={() => set('flat')}>Flat</button>
      <button role="radio" aria-checked={v === '3d'} onClick={() => set('3d')}>{other}</button>
    </span>
  );
}

interface Props {
  /** Extra classes on the board: an effect family (breath, wave…), rainbow, off. */
  class?: string;
  /** CSS custom properties for the whole board: --lc colour, --lb brightness, --dur speed. */
  style?: string;
  /** Per-key custom properties, as KeyboardView's varsFor; x/y are the key centre in 0–1. */
  vars?: (d: KeyDef, x: number, y: number) => string;
  /** The idle rainbow wave (the Connect screen). */
  idle?: boolean;
  /** What the screen shows; the time when left out. */
  screen?: ComponentChildren;
  /** Zoom in on one spot: x/y in key units from the top-left key, span = key units across the view. */
  focus?: Focus;
  /** Extra classes per key, for page-specific touches (a key mid-press). */
  keyClass?: (d: KeyDef, x: number, y: number) => string;
}

export interface Focus { x: number; y: number; span: number }
/** The screen corner, for the Screen page. */
export const SCREEN_FOCUS: Focus = { x: SCREEN_AREA.x + SCREEN_AREA.w / 2, y: SCREEN_AREA.row + SCREEN_AREA.rows / 2, span: 3 };

/**
 * The S75 Pro drawn in 3D with CSS only: a tilted case, keycaps floating over their
 * lights, the knob and the screen. Drawn from the layout data, not from AULA's artwork.
 * Decorative, so hidden from screen readers. Animations run only while the board is on
 * screen, and neither they nor the pointer tilt run when reduced motion is on.
 */
export function Board3D({ class: cls = '', style, vars, idle, screen, focus, keyClass }: Props) {
  const os = useOS();
  const wrap = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrap.current, st = stage.current;
    if (!el || !st) return;
    const io = new IntersectionObserver(([e]) => st.toggleAttribute('data-run', e.isIntersecting && !reduced()));
    io.observe(el);
    if (reduced()) return () => io.disconnect();
    let frame = 0;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * 2 - 1, py = ((e.clientY - r.top) / r.height) * 2 - 1;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => { st.style.setProperty('--px', px.toFixed(3)); st.style.setProperty('--py', py.toFixed(3)); });
    };
    const leave = () => { cancelAnimationFrame(frame); st.style.removeProperty('--px'); st.style.removeProperty('--py'); };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => { io.disconnect(); cancelAnimationFrame(frame); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); };
  }, []);

  const s = SCREEN_AREA;
  const classes = ['b3d', idle && 'idle', focus && 'focus', cls].filter(Boolean).join(' ');
  const fstyle = focus ? `--cx:${focus.x};--cy:${focus.y};--span:${focus.span}` : '';
  return (
    <div class={classes} style={[fstyle, style].filter(Boolean).join(';')} ref={wrap} aria-hidden="true">
      <div class="b3d-stage" ref={stage}>
        <div class="b3d-shadow" />
        <div class="b3d-glow" />
        <div class="b3d-case">
          <div class="b3d-front" />
          <div class="b3d-side" />
          <div class="b3d-well" />
          {KEYS.map(({ d, x, row, w }) => {
            const cx = (x + w / 2) / S75PRO.units, cy = (row + 0.5) / ROWS;
            const pos = `--x:${cx.toFixed(3)};left:calc(var(--u)*(var(--pad) + ${x}));top:calc(var(--u)*(var(--pad) + ${row}));width:calc(var(--u)*${w})`
              + (vars ? ';' + vars(d, cx, cy) : '');
            if (d.round) return <div key={`${row}-${x}`} class="b3d-knob" style={pos}><i /></div>;
            const extra = keyClass?.(d, cx, cy);
            return <div key={`${row}-${x}`} class={extra ? `b3d-k ${extra}` : 'b3d-k'} style={pos}><span class="b3d-cap">{keycapLabel(d.code, d.label, os)}</span></div>;
          })}
          <div class="b3d-screen" style={`left:calc(var(--u)*(var(--pad) + ${s.x}));top:calc(var(--u)*(var(--pad) + ${s.row}));width:calc(var(--u)*${s.w});height:calc(var(--u)*${s.rows})`}>
            <div class={screen ? 'b3d-lcd custom' : 'b3d-lcd'}>{screen ?? <Clock />}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
