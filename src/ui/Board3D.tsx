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

/**
 * The S75 Pro drawn in 3D with CSS only: a tilted case, keycaps floating over their
 * lights, the knob and the screen. Drawn from the layout data, not from AULA's artwork.
 * Decorative, so hidden from screen readers. The light wave runs only while the board is
 * on screen, and neither it nor the pointer tilt runs when reduced motion is on.
 */
export function Board3D() {
  const os = useOS();
  const now = useClock();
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
  return (
    <div class="b3d" ref={wrap} aria-hidden="true">
      <div class="b3d-stage" ref={stage}>
        <div class="b3d-shadow" />
        <div class="b3d-glow" />
        <div class="b3d-case">
          <div class="b3d-front" />
          <div class="b3d-side" />
          <div class="b3d-well" />
          {KEYS.map(({ d, x, row, w }) => {
            const pos = `--x:${(x + w / 2) / S75PRO.units};left:calc(var(--u)*(var(--pad) + ${x}));top:calc(var(--u)*(var(--pad) + ${row}));width:calc(var(--u)*${w})`;
            if (d.round) return <div key={`${row}-${x}`} class="b3d-knob" style={pos}><i /></div>;
            const label = keycapLabel(d.code, d.label, os);
            return <div key={`${row}-${x}`} class="b3d-k" style={pos}><span class="b3d-cap">{label}</span></div>;
          })}
          <div class="b3d-screen" style={`left:calc(var(--u)*(var(--pad) + ${s.x}));top:calc(var(--u)*(var(--pad) + ${s.row}));width:calc(var(--u)*${s.w});height:calc(var(--u)*${s.rows})`}>
            <div class="b3d-lcd"><b>{two(now.getHours())}</b><b>{two(now.getMinutes())}</b>
              <small>{now.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</small></div>
          </div>
        </div>
      </div>
    </div>
  );
}
