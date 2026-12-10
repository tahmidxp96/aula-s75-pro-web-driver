// Drawing and motion helpers shared by the face animations.
//
// Every motion helper here is periodic over t ∈ [0, 1): what a face draws at t = 0 is what it
// would draw at t = 1, so the GIF loops without a jump. The motion is built from a damped
// spring, which gives the classic animation principles for free: anticipation (a small dip
// before a move), overshoot and settle (the spring rings once), squash and stretch (rig), and
// follow-through on loose parts (kick).
import { SCREEN_H as H, SCREEN_W as W } from '../protocol/s75pro/screen';
import type { G } from './samples';

export { H, W };
export type { G };
export const TAU = Math.PI * 2;
export const SANS = '-apple-system, "SF Pro Display", "Segoe UI", system-ui, sans-serif';
export const MONO = 'ui-monospace, Menlo, monospace';
export const rnd = (n: number) => ((Math.sin(n * 127.1) * 43758.5453) % 1 + 1) % 1;
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const pos = (x: number) => Math.max(0, x);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** Position within the loop, wrapped into [0, 1). */
export const wrap = (x: number) => ((x % 1) + 1) % 1;
export const ease = (x: number) => { const c = clamp(x); return c < .5 ? 4 * c * c * c : 1 - (-2 * c + 2) ** 3 / 2; };
/** A wave that repeats `n` whole times per loop (n must be a whole number for a seamless loop). */
export const wave = (t: number, n = 1, phase = 0) => Math.sin((t * n + phase) * TAU);

/**
 * Damped spring from 0 to 1 over x ∈ [0, 1]. It overshoots (about 18% with the default
 * decay, more with a lower one), rings once and lands exactly on 1 at x = 1.
 */
export const spring = (x: number, decay = 6) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-decay * x) * Math.cos(3.5 * Math.PI * x));

/**
 * An action with anticipation and overshoot. 0 outside [a, d]. Just after `a` it dips below
 * zero by `antic` (the wind-up), springs up past 1 and settles by `b`, holds until `c`, then
 * drops back with a small undershoot and lands on exactly 0 at `d`. Times wrap around the loop.
 * The result can go a little below 0 or above 1: clamp it with pos() where a size can't be negative.
 */
export function pop(t: number, a: number, b: number, c: number, d: number, antic = .12, decay = 6) {
  const span = wrap(d - a) || 1, x = wrap(t - a);
  if (x >= span) return 0;
  const rb = wrap(b - a), rc = Math.max(rb, wrap(c - a));
  if (x < rb) {
    const u = x / rb, k = antic ? .3 : 0;
    return u < k ? -antic * Math.sin(Math.PI * u / k) : spring((u - k) / (1 - k), decay);
  }
  if (x < rc) return 1;
  return 1 - spring((x - rc) / (span - rc), decay);
}

/**
 * A jolt that rings out: 0 before `at`, then a decaying wobble (first swing positive) that is
 * back on exactly 0 after `len`. For follow-through: hats, ears, jowls, impacts.
 */
export function kick(t: number, at: number, len = .2, rings = 2, decay = 4) {
  const x = wrap(t - at) / len;
  return x >= 1 ? 0 : Math.exp(-decay * x) * Math.sin(TAU * rings * x);
}

/**
 * A value that springs from key to key. `ks` is a list of [time, value] in time order; the loop
 * wraps from the last key back to the first. Each move takes `dur` of the loop.
 */
export function keys(t: number, ks: [number, number][], dur = .1, decay = 7) {
  let i = ks.length - 1;
  for (let k = 0; k < ks.length; k++) if (ks[k][0] <= t) i = k;
  const v = ks[i][1], prev = ks[(i - 1 + ks.length) % ks.length][1];
  return prev + (v - prev) * spring(wrap(t - ks[i][0]) / dur, decay);
}

/** Eye openness with a blink centred on `at`: the lid snaps shut, then opens with a slight overshoot. */
export function blink(t: number, at: number, len = .03) {
  const d = wrap(t - at + .5) - .5;
  if (d < -len || d > len * 3) return 1;
  if (d < 0) return 1 - ease((d + len) / len);
  return spring(d / (len * 3), 7);
}

/**
 * Squash and stretch for the whole character. s > 0 stretches tall and thin, s < 0 squashes
 * short and wide, keeping the volume. Pivots on (px, py), plus rotation and a shift. A slight
 * overscan keeps full-bleed shapes covering the edges while they move.
 */
export function rig(g: G, o: { s?: number; rot?: number; dx?: number; dy?: number; px?: number; py?: number; over?: number }, draw: () => void) {
  const { s = 0, rot = 0, dx = 0, dy = 0, px = W / 2, py = H * .8, over = 1.04 } = o;
  g.save(); g.translate(px + dx, py + dy); g.rotate(rot);
  g.scale(over / Math.sqrt(1 + s), over * (1 + s)); g.translate(-px, -py);
  draw(); g.restore();
}
/** The same squash and stretch for one part, around its own centre. */
export function part(g: G, cx: number, cy: number, o: { s?: number; rot?: number; dx?: number; dy?: number; k?: number }, draw: () => void) {
  const { s = 0, rot = 0, dx = 0, dy = 0, k = 1 } = o;
  g.save(); g.translate(cx + dx, cy + dy); g.rotate(rot); g.scale(k / Math.sqrt(1 + s), k * (1 + s)); g.translate(-cx, -cy);
  draw(); g.restore();
}

// ── Shapes ──
export function rr(g: G, x: number, y: number, w: number, h: number, r: number) {
  if (w < 0) { x += w; w = -w; }
  if (h < 0) { y += h; h = -h; }
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
export const fill = (g: G, c: string | CanvasGradient) => { g.fillStyle = c; g.fill(); };
/** A block: the basic shape of every face. */
export const sq = (g: G, x: number, y: number, w: number, h: number, r: number, c: string) => { rr(g, x, y, w, h, r); fill(g, c); };
/** A block given by its centre. */
export const sqc = (g: G, cx: number, cy: number, w: number, h: number, r: number, c: string) => sq(g, cx - w / 2, cy - h / 2, w, h, r, c);
export const bg = (g: G, c: string) => { g.fillStyle = c; g.fillRect(0, 0, W, H); };
export function vgrad(g: G, a: string, b: string, y0 = 0, y1 = H) {
  const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
export function poly(g: G, pts: [number, number][], c: string) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); fill(g, c); }
export function line(g: G, pts: [number, number][], c: string, w: number) {
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
}
export function curve(g: G, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, c: string, w: number) {
  g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.stroke();
}
export function circle(g: G, x: number, y: number, r: number, c: string) { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); fill(g, c); }
export function ring(g: G, x: number, y: number, r: number, c: string, w: number) { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.strokeStyle = c; g.lineWidth = w; g.stroke(); }
export function spark(g: G, x: number, y: number, r: number, c: string) {
  if (r <= 0) return;
  g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * .35 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); fill(g, c);
}
export function glow(g: G, x: number, y: number, r: number, c: string) {
  if (r <= 0) return;
  const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
}
export function text(g: G, s: string, x: number, y: number, size: number, c: string, weight = 900, font = SANS) {
  g.font = `${weight} ${size}px ${font}`; g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y);
}

/**
 * A square eye: white block, square iris with a darker rim, pupil, two highlights and a soft
 * lid shadow. `open` above 1 makes the eye pop wide (overshoot after a blink); below .15 it is shut.
 * `pupil` scales the pupil (surprise shrinks it, delight widens it).
 */
export function eye(g: G, cx: number, cy: number, s: number, open: number, iris: string, lx = 0, ly = 0, white = '#fff', pupil = 1) {
  if (open < .15) { sq(g, cx - s / 2, cy - 2, s, 4, 2, '#111'); return; }
  const h = s * Math.min(open, 1.3);
  rr(g, cx - s / 2, cy - h / 2, s, h, s * .22); fill(g, white);
  g.save(); rr(g, cx - s / 2, cy - h / 2, s, h, s * .22); g.clip();
  sq(g, cx - s * .32 + lx, cy - s * .32 + ly, s * .64, s * .64, s * .16, 'rgba(0,0,0,.35)');
  sq(g, cx - s * .28 + lx, cy - s * .28 + ly, s * .56, s * .56, s * .13, iris);
  sq(g, cx - s * .2 + lx, cy + s * .02 + ly, s * .4, s * .2, s * .08, 'rgba(255,255,255,.18)');
  const p = s * .28 * pupil;
  sq(g, cx - p / 2 + lx, cy - p / 2 + ly, p, p, s * .06, '#111');
  sq(g, cx - s * .24 + lx, cy - s * .25 + ly, s * .13, s * .13, 1, '#fff');
  sq(g, cx + s * .1 + lx, cy + s * .08 + ly, s * .06, s * .06, 1, 'rgba(255,255,255,.8)');
  g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(cx - s / 2, cy - h / 2, s, Math.max(2, h * .16));
  g.restore();
}

/** The finish every face shares: a shaded plane down the right, and print grain. */
export function finish(g: G, shade = .14) {
  poly(g, [[W * .64, 0], [W, 0], [W, H], [W * .5, H]], `rgba(0,0,0,${shade})`);
  g.fillStyle = 'rgba(0,0,0,.07)';
  for (let y = 3; y < H; y += 6) for (let x = (y / 6) % 2 ? 3 : 0; x < W; x += 6) g.fillRect(x, y, 1, 1);
}

export type FaceDraw = (g: G, t: number) => void;
export type Face = [id: string, name: string, frames: number, delayMs: number, draw: FaceDraw];
