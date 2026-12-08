// Faces: original characters, each filling the whole 135×240 screen. None is based on an
// existing character. The style is flat colour blocks with square corners, one shaded plane
// down the right side and a light print grain. Each face has one small action, and every
// loop ends on the frame it started with.
import { SCREEN_H as H, SCREEN_W as W } from '../protocol/s75pro/screen';
import type { G, Sample } from './samples';

const TAU = Math.PI * 2;
const SANS = '-apple-system, "SF Pro Display", "Segoe UI", system-ui, sans-serif';
const rnd = (n: number) => ((Math.sin(n * 127.1) * 43758.5453) % 1 + 1) % 1;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => { const c = clamp(x); return c < .5 ? 4 * c * c * c : 1 - (-2 * c + 2) ** 3 / 2; };
/** 0 before a, up to 1 by b, held until c, back to 0 by d. */
const env = (t: number, a: number, b: number, c: number, d: number) => (t < a || t >= d ? 0 : t < b ? ease((t - a) / (b - a)) : t < c ? 1 : 1 - ease((t - c) / (d - c)));
/** Eye openness with a quick blink centred on `at` (wraps around the loop). */
const blink = (t: number, at: number, len = .04) => { const d = Math.min(Math.abs(t - at), 1 - Math.abs(t - at)); return d < len ? d / len : 1; };

function rr(g: G, x: number, y: number, w: number, h: number, r: number) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
const fill = (g: G, c: string) => { g.fillStyle = c; g.fill(); };
/** A block: the basic shape of every face. */
const sq = (g: G, x: number, y: number, w: number, h: number, r: number, c: string) => { rr(g, x, y, w, h, r); fill(g, c); };
const bg = (g: G, c: string) => { g.fillStyle = c; g.fillRect(0, 0, W, H); };
function poly(g: G, pts: [number, number][], c: string) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); fill(g, c); }
function line(g: G, pts: [number, number][], c: string, w: number) {
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
}
/** A square eye: white block, square iris that can look around, lids that close. */
function eye(g: G, cx: number, cy: number, s: number, open: number, iris: string, lx = 0, ly = 0, white = '#fff') {
  if (open < .15) { sq(g, cx - s / 2, cy - 2, s, 4, 2, '#111'); return; }
  const h = s * open;
  sq(g, cx - s / 2, cy - h / 2, s, h, s * .22, white);
  g.save(); rr(g, cx - s / 2, cy - h / 2, s, h, s * .22); g.clip();
  sq(g, cx - s * .3 + lx, cy - s * .3 + ly, s * .6, s * .6, s * .14, iris);
  sq(g, cx - s * .14 + lx, cy - s * .14 + ly, s * .28, s * .28, s * .06, '#111');
  sq(g, cx - s * .24 + lx, cy - s * .25 + ly, s * .13, s * .13, 1, '#fff');
  g.restore();
}
function spark(g: G, x: number, y: number, r: number, c: string) {
  g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * .35 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); fill(g, c);
}
/** The finish every face shares: a shaded plane down the right, and print grain. */
function finish(g: G, shade = .14) {
  poly(g, [[W * .64, 0], [W, 0], [W, H], [W * .5, H]], `rgba(0,0,0,${shade})`);
  g.fillStyle = 'rgba(0,0,0,.07)';
  for (let y = 3; y < H; y += 6) for (let x = (y / 6) % 2 ? 3 : 0; x < W; x += 6) g.fillRect(x, y, 1, 1);
}

type Face = [id: string, name: string, frames: number, delayMs: number, draw: (g: G, t: number) => void];

const FACES: Face[] = [
  ['face-prof-fizz', 'Professor Fizz', 48, 70, (g, t) => {
    bg(g, '#f2c9a0');
    sq(g, 10, -20, 115, 70, 30, '#f8dcc2');
    sq(g, -12, 92, 22, 48, 8, '#e3ad82'); sq(g, 125, 92, 22, 48, 8, '#e3ad82');
    const down = env(t, .3, .38, .55, .66), gy = 46 + down * 64, o = blink(t, .85);
    sq(g, 18, 88, 34, 8, 3, '#e5e5e5'); sq(g, 83, 88, 34, 8, 3, '#e5e5e5');
    eye(g, 36, 112, 28, o, '#2563eb'); eye(g, 100, 112, 28, o, '#2563eb');
    poly(g, [[62, 120], [74, 120], [80, 148], [56, 148]], '#e3ad82');
    for (let i = 0; i < 6; i++) sq(g, 8 + i * 20, 152 + Math.abs(i - 2.5) * 2, 24, 22, 9, '#f5f5f4');
    sq(g, 52, 180, 32, 8, 4, '#7c2d12');
    sq(g, 0, 206, W, 34, 0, '#f8fafc'); poly(g, [[48, 206], [67, 240], [86, 206]], '#0f766e'); poly(g, [[60, 206], [67, 222], [74, 206]], '#b91c1c');
    sq(g, -4, gy - 7, W + 8, 14, 3, '#3f3f46');
    for (const x of [36, 100]) { sq(g, x - 22, gy - 17, 44, 34, 9, '#b45309'); sq(g, x - 17, gy - 12, 34, 24, 6, `rgba(251,191,36,${.6 + down * .3})`); sq(g, x - 13, gy - 9, 9, 5, 2, 'rgba(255,255,255,.75)'); }
    const sp = env(t, .4, .44, .5, .58);
    if (sp > 0) { spark(g, 112, 22, 16 * sp, '#fde047'); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; sq(g, 110 + Math.cos(a) * 24 * sp, 20 + Math.sin(a) * 24 * sp, 4, 4, 1, '#fef08a'); } }
    finish(g);
  }],
  ['face-apprentice', 'Nervous Apprentice', 48, 70, (g, t) => {
    bg(g, '#fcd9b6');
    sq(g, -10, 96, 18, 40, 8, '#f0c39b'); sq(g, 127, 96, 18, 40, 8, '#f0c39b');
    sq(g, -6, -10, W + 12, 84, 16, '#78350f');
    for (let x = 4; x < W; x += 13) poly(g, [[x, 74], [x + 13, 74], [x + 6.5, 84]], '#78350f');
    for (let x = 10; x < W; x += 13) line(g, [[x, 20], [x + 3, 70]], '#92400e', 2);
    const dart = t < .2 ? -6 : t < .4 ? 6 : t < .5 ? -6 : t < .6 ? 6 : 0, o = blink(t, .95);
    eye(g, 38, 118, 34, o, '#16a34a', dart); eye(g, 97, 118, 34, o, '#16a34a', dart);
    sq(g, 60, 140, 14, 20, 6, '#efb98f');
    line(g, [[44, 182], [54, 176], [64, 182], [74, 176], [84, 182], [94, 176]], '#9a3412', 3.5);
    const sw = env(t, .6, .64, .82, .9), sy = 96 + clamp((t - .6) / .3) * 50;
    if (sw > 0) { g.globalAlpha = sw; g.beginPath(); g.moveTo(122, sy - 10); g.quadraticCurveTo(130, sy + 4, 122, sy + 6); g.quadraticCurveTo(114, sy + 4, 122, sy - 10); fill(g, '#7dd3fc'); g.globalAlpha = 1; }
    for (let i = 0; i < 6; i++) sq(g, i * 23, 204, 24, 36, 0, i % 2 ? '#facc15' : '#dc2626');
    finish(g);
  }],
  ['face-alien-tourist', 'Alien Tourist', 48, 70, (g, t) => {
    bg(g, '#4ade80');
    sq(g, 0, 0, W, 40, 0, '#22c55e');
    for (let i = 0; i < 3; i++) { const x = 24 + i * 43, y = 62 + (i === 1 ? -8 : 0); sq(g, x - 20, y - 20, 40, 40, 12, '#16a34a'); eye(g, x, y, 30, blink(t, .12 + i * .1, .035), '#a855f7'); }
    sq(g, 30, 112, 75, 6, 3, '#15803d');
    sq(g, 58, 120, 6, 10, 2, '#14532d'); sq(g, 71, 120, 6, 10, 2, '#14532d');
    sq(g, 32, 142, 71, 20, 10, '#14532d'); sq(g, 40, 142, 55, 7, 3, '#f0fdf4');
    line(g, [[0, 176], [28, 190]], '#e5e7eb', 4); line(g, [[W, 176], [107, 190]], '#e5e7eb', 4);
    sq(g, 18, 186, 99, 54, 10, '#e5e7eb'); sq(g, 18, 186, 99, 12, 6, '#cbd5e1');
    sq(g, 45, 194, 46, 40, 20, '#1f2937'); sq(g, 54, 203, 28, 22, 11, '#60a5fa'); sq(g, 92, 192, 18, 9, 3, '#f87171');
    finish(g);
    const fl = env(t, .7, .72, .74, .84); if (fl > 0) { g.fillStyle = `rgba(255,255,255,${fl * .5})`; g.fillRect(0, 0, W, H); }
  }],
  ['face-butler-bot', 'Butler Bot', 48, 70, (g, t) => {
    bg(g, '#cbd5e1');
    sq(g, 0, 0, W, 28, 0, '#e2e8f0');
    const spin = t * TAU * 2; sq(g, 63, -4, 9, 22, 2, '#64748b'); sq(g, 67 - Math.abs(Math.cos(spin)) * 22, 0, Math.abs(Math.cos(spin)) * 44 + 1, 6, 2, '#f59e0b');
    for (const [x, y] of [[8, 36], [127, 36], [8, 196], [127, 196]]) sq(g, x - 3, y - 3, 6, 6, 3, '#64748b');
    line(g, [[0, 70], [W, 70]], '#94a3b8', 2); line(g, [[0, 160], [W, 160]], '#94a3b8', 2);
    const o = blink(t, .6);
    for (const x of [36, 99]) { sq(g, x - 24, 100 - 10 * o, 48, Math.max(4, 20 * o), 6, '#0e7490'); sq(g, x - 20, 102 - 8 * o, 40, Math.max(2, 14 * o), 4, '#22d3ee'); }
    sq(g, 72, 76, 54, 50, 14, 'rgba(0,0,0,0)'); rr(g, 72, 76, 54, 50, 14); g.strokeStyle = '#ca8a04'; g.lineWidth = 4; g.stroke(); line(g, [[124, 120], [132, 200]], '#ca8a04', 1.5);
    const gl = env(t, .15, .25, .3, .42); if (gl > 0) { g.save(); rr(g, 72, 76, 54, 50, 14); g.clip(); line(g, [[64 + gl * 50, 70], [80 + gl * 50, 132]], 'rgba(255,255,255,.85)', 6); g.restore(); }
    sq(g, 28, 168, 79, 26, 8, '#475569'); for (let x = 36; x < 104; x += 10) sq(g, x, 172, 4, 18, 2, '#94a3b8');
    poly(g, [[67, 222], [26, 204], [26, 240]], '#111'); poly(g, [[67, 222], [108, 204], [108, 240]], '#111'); sq(g, 58, 213, 18, 18, 5, '#1f2937');
    finish(g, .1);
  }],
  ['face-old-hunter', 'Old Hunter', 48, 80, (g, t) => {
    bg(g, '#c08a62');
    const flick = .5 + .25 * Math.sin(t * TAU * 5) + .15 * Math.sin(t * TAU * 7 + 1);
    poly(g, [[W * .55, 0], [W, 0], [W, H], [W * .62, H]], `rgba(251,146,60,${.1 + flick * .12})`);
    poly(g, [[0, 0], [W, 0], [W, 150], [116, 150], [112, 40], [67, 18], [22, 40], [18, 150], [0, 150]], '#3f4a3c');
    sq(g, 0, 150, 18, 90, 0, '#3f4a3c'); sq(g, 117, 150, 18, 90, 0, '#3f4a3c');
    sq(g, 26, 76, 34, 9, 3, '#4b5563'); sq(g, 75, 76, 34, 9, 3, '#4b5563');
    const o = blink(t, .3), glint = env(t, .5, .56, .66, .74);
    eye(g, 43, 98, 24, o, '#a16207', 0, 0, '#f5f5f4'); eye(g, 92, 98, 24, o, '#a16207', 0, 0, '#f5f5f4');
    if (glint > 0) { sq(g, 44, 92, 6 * glint, 6 * glint, 2, '#fde68a'); sq(g, 93, 92, 6 * glint, 6 * glint, 2, '#fde68a'); }
    line(g, [[30, 66], [48, 118]], '#f1d3bd', 3);
    poly(g, [[60, 104], [75, 104], [80, 136], [55, 136]], '#a8714c');
    poly(g, [[20, 140], [115, 140], [104, 200], [80, 240], [55, 240], [31, 200]], '#9ca3af');
    sq(g, 42, 142, 51, 10, 5, '#57534e');
    for (let i = 0; i < 6; i++) sq(g, 60, 162 + i * 13, 15, 11, 4, i % 2 ? '#6b7280' : '#d1d5db');
    finish(g);
  }],
  ['face-swamp-witch', 'Swamp Witch', 48, 70, (g, t) => {
    bg(g, '#86c06c');
    const cackle = env(t, .2, .25, .55, .6), jaw = cackle * (5 + 4 * Math.abs(Math.sin(t * TAU * 10))), flop = Math.sin(t * TAU * 2) * 4;
    for (let i = 0; i < 5; i++) { sq(g, -6 + i * 5, 50, 6, 150 + rnd(i) * 40, 3, '#18181b'); sq(g, 135 - i * 5, 50, 6, 150 + rnd(i + 9) * 40, 3, '#18181b'); }
    eye(g, 42, 94, 26, blink(t, .8), '#dc2626', 3, 0, '#fef9c3'); eye(g, 93, 94, 26, blink(t, .8), '#dc2626', 3, 0, '#fef9c3');
    poly(g, [[22, 72], [60, 80], [58, 86], [22, 80]], '#1a2e05'); poly(g, [[75, 82], [113, 68], [113, 76], [77, 88]], '#1a2e05');
    poly(g, [[67, 96], [56, 148], [84, 150]], '#6aa055'); sq(g, 84, 132, 7, 7, 3, '#4d7c0f');
    sq(g, 30, 168, 75, 10 + jaw * 2, 6, '#3f0d0d'); sq(g, 64, 168, 9, 9 + jaw, 2, '#facc15'); sq(g, 30, 166, 75, 5, 2, '#5f8f4c');
    sq(g, -10, 40 + flop * .3, W + 20, 18, 6, '#4c1d95');
    poly(g, [[16, 42 + flop * .3], [118, 42 + flop * .3], [84, -4], [100, -12], [70, -14], [40, -4]], '#5b21b6');
    sq(g, 18, 30 + flop * .3, 99, 10, 2, '#a3e635');
    finish(g);
  }],
  ['face-dwarf-smith', 'Dwarf Smith', 48, 70, (g, t) => {
    bg(g, '#e0a878');
    sq(g, -6, -20, W + 12, 76, 30, '#9ca3af'); sq(g, -6, 46, W + 12, 16, 4, '#6b7280'); sq(g, 62, -10, 11, 58, 4, '#d1d5db');
    for (const x of [12, 123]) sq(g, x - 4, 50, 8, 8, 4, '#e5e7eb');
    const o = blink(t, .45);
    sq(g, 22, 70, 36, 10, 4, '#c2410c'); sq(g, 77, 70, 36, 10, 4, '#c2410c');
    eye(g, 40, 96, 22, o, '#1e3a8a'); eye(g, 95, 96, 22, o, '#1e3a8a');
    sq(g, 50, 104, 35, 32, 14, '#d08a5c'); sq(g, 52, 112, 14, 10, 4, 'rgba(30,30,30,.45)');
    poly(g, [[0, 132], [W, 132], [W, 240], [0, 240]], '#ea580c');
    for (let i = 0; i < 8; i++) line(g, [[10 + i * 16, 146], [12 + i * 15, 240]], '#c2410c', 2);
    sq(g, 22, 132, 91, 18, 8, '#c2410c'); sq(g, 50, 150, 35, 8, 4, '#7c2d12');
    for (const [x, y] of [[34, 196], [101, 196], [67, 220]]) { sq(g, x - 8, y - 8, 16, 16, 5, '#facc15'); sq(g, x - 3, y - 3, 6, 6, 2, '#ea580c'); }
    for (let i = 0; i < 6; i++) { const u = (t * 2 + i / 6) % 1, sx = 67 + (i - 2.5) * 8 + (i - 2.5) * 22 * u, sy = 12 - Math.sin(u * Math.PI) * 10 + u * 34; g.globalAlpha = 1 - u; spark(g, sx, sy, 5, '#fde047'); g.globalAlpha = 1; }
    finish(g);
  }],
  ['face-sir-clank', 'Sir Clank', 48, 70, (g, t) => {
    const open = env(t, .25, .4, .66, .7), shake = t > .7 && t < .78 ? Math.sin((t - .7) * 300) * 3 * (1 - (t - .7) / .08) : 0;
    bg(g, '#94a3b8');
    g.save(); g.translate(shake, 0);
    sq(g, 0, 0, W, 40, 0, '#cbd5e1'); sq(g, 58, -10, 19, 40, 6, '#dc2626');
    sq(g, 14, 54, 107, 150, 12, '#fcd9b6');
    eye(g, 42, 104, 26, .75 + open * .25, '#1d4ed8'); eye(g, 93, 104, 26, .75 + open * .25, '#1d4ed8');
    sq(g, 60, 122, 15, 22, 6, '#efb98f'); sq(g, 48, 160 - open * 2, 39, 6 + open * 8, 4, '#9a3412');
    const vy = 50 - open * 150;
    sq(g, 8, vy, 119, 160, 14, '#64748b'); sq(g, 8, vy, 119, 18, 8, '#7b8ba1');
    sq(g, 16, vy + 48, 103, 12, 4, '#0f172a');
    if (open < .3) { sq(g, 36, vy + 51, 10, 6, 2, '#e2e8f0'); sq(g, 89, vy + 51, 10, 6, 2, '#e2e8f0'); }
    for (let i = 0; i < 5; i++) sq(g, 24 + i * 20, vy + 90, 7, 44, 3, '#475569');
    g.restore();
    sq(g, 0, 210, W, 30, 0, '#475569'); for (let x = 0; x < W; x += 15) sq(g, x + 2, 214, 11, 4, 2, '#94a3b8');
    finish(g);
  }],
  ['face-wood-spirit', 'Wood Spirit', 60, 90, (g, t) => {
    bg(g, '#92400e');
    for (let i = 0; i < 9; i++) { rr(g, 67 - 70 + i * 8, 120 - 130 + i * 14, 140 - i * 16, 260 - i * 28, 40 - i * 3); g.strokeStyle = 'rgba(69,26,3,.4)'; g.lineWidth = 2; g.stroke(); }
    sq(g, 12, 66, 46, 16, 8, '#65a30d'); sq(g, 77, 66, 46, 16, 8, '#65a30d'); sq(g, 8, 60, 18, 12, 6, '#a3e635'); sq(g, 109, 60, 18, 12, 6, '#a3e635');
    const wake = env(t, .2, .45, .7, .9);
    for (const x of [35, 100]) { sq(g, x - 20, 100 - 2 - wake * 10, 40, 4 + wake * 20, 6, '#1c0a04'); if (wake > .2) { g.save(); g.shadowColor = '#86efac'; g.shadowBlur = 14 * wake; sq(g, x - 7 * wake, 100 - 7 * wake, 14 * wake, 14 * wake, 3, '#bbf7d0'); g.restore(); } }
    sq(g, 58, 118, 19, 34, 8, '#7c2d12');
    sq(g, 46, 172 - wake * 4, 43, 10 + wake * 14, 8, '#1c0a04');
    for (let i = 0; i < 4; i++) sq(g, 8 + i * 14, 210 - i * 8, 18, 12, 6, '#4d7c0f');
    finish(g);
    for (let i = 0; i < 6; i++) { const u = (t + i / 6) % 1, x = (rnd(i) * W + u * 70) % W, y = u * (H + 30) - 15; g.save(); g.translate(x, y); g.rotate(u * TAU + i); sq(g, -7, -3.5, 14, 7, 3.5, i % 2 ? '#84cc16' : '#f59e0b'); g.restore(); }
  }],
  ['face-mr-badger', 'Mr. Badger', 48, 70, (g, t) => {
    bg(g, '#71717a');
    poly(g, [[0, 70], [52, 200], [26, 240], [0, 240]], '#18181b'); poly(g, [[W, 70], [83, 200], [109, 240], [W, 240]], '#18181b');
    sq(g, 48, 40, 39, 200, 14, '#f4f4f5');
    const push = env(t, .3, .38, .42, .5), tw = Math.sin(t * TAU * 4) * 2, o = blink(t, .75), gy = 112 - push * 8;
    eye(g, 30, 116, 22, o, '#78350f', 0, 0, '#d4d4d8'); eye(g, 105, 116, 22, o, '#78350f', 0, 0, '#d4d4d8');
    for (const x of [30, 105]) { rr(g, x - 20, gy - 17, 40, 34, 8); g.strokeStyle = '#ca8a04'; g.lineWidth = 4; g.stroke(); }
    line(g, [[50, gy], [85, gy]], '#ca8a04', 4);
    sq(g, 52, 168, 31, 22, 10, '#18181b');
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) line(g, [[67 + s * 18, 184 + i * 5], [67 + s * 62, 176 + i * 9 + tw * s]], '#e4e4e7', 1.5);
    sq(g, -10, -10, W + 20, 60, 14, '#854d0e'); sq(g, -10, 40, W + 20, 14, 6, '#713f12');
    for (let x = 0; x < W; x += 10) line(g, [[x, 0], [x, 50]], 'rgba(253,230,138,.22)', 1.5);
    for (let y = 6; y < 50; y += 8) line(g, [[0, y], [W, y]], 'rgba(253,230,138,.18)', 1.5);
    if (push > 0) sq(g, 112, 150 - push * 30, 30, 36, 10, '#52525b');
    finish(g);
  }],
  ['face-jazz-cat', 'Jazz Cat', 48, 70, (g, t) => {
    bg(g, '#111');
    const nod = Math.abs(Math.sin(t * TAU * 4)) * 6;
    g.save(); g.translate(0, nod - 3);
    poly(g, [[-4, 72], [6, -10], [52, 44]], '#111'); poly(g, [[10, 56], [14, 14], [42, 42]], '#7c3aed');
    poly(g, [[139, 72], [129, -10], [83, 44]], '#111'); poly(g, [[125, 56], [121, 14], [93, 42]], '#7c3aed');
    g.save(); g.translate(80, 30); g.rotate(.25); sq(g, -60, -18, 120, 30, 14, '#dc2626'); sq(g, -4, -28, 8, 12, 4, '#dc2626'); g.restore();
    for (const x of [36, 99]) { sq(g, x - 24, 104, 48, 24, 8, '#facc15'); sq(g, x - 26, 100, 52, 15, 4, '#111'); sq(g, x - 3, 108, 6, 20, 3, '#111'); }
    poly(g, [[58, 150], [77, 150], [67.5, 162]], '#f472b6');
    line(g, [[52, 176], [67, 168], [83, 176]], '#e5e7eb', 2.5);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) line(g, [[67 + s * 20, 166 + i * 6], [67 + s * 70, 156 + i * 12]], '#e5e7eb', 1.5);
    g.restore();
    poly(g, [[W * .64, 0], [W, 0], [W, H], [W * .5, H]], 'rgba(124,58,237,.18)');
    for (let i = 0; i < 3; i++) { const u = (t + i / 3) % 1, x = 112 + Math.sin(u * TAU + i) * 8, y = 230 - u * 210; g.globalAlpha = Math.sin(u * Math.PI); sq(g, x - 5, y - 4, 10, 8, 4, '#fde68a'); sq(g, x + 3, y - 18, 3, 16, 1, '#fde68a'); g.globalAlpha = 1; }
    finish(g, 0);
  }],
  ['face-detective-owl', 'Detective Owl', 48, 70, (g, t) => {
    bg(g, '#92400e');
    sq(g, 4, 58, 127, 150, 40, '#d6a575');
    const zoom = env(t, .3, .42, .6, .72), o = blink(t, .9);
    sq(g, 8, 82, 56, 56, 18, '#fef3c7'); eye(g, 36, 110, 40, o, '#f59e0b');
    const r = 30 + zoom * 16; sq(g, 100 - r, 110 - r, r * 2, r * 2, r * .5, '#fef3c7'); eye(g, 100, 110, 40 + zoom * 24, o, '#f59e0b');
    rr(g, 100 - r - 3, 110 - r - 3, r * 2 + 6, r * 2 + 6, r * .55); g.strokeStyle = '#ca8a04'; g.lineWidth = 5; g.stroke();
    line(g, [[100 + r * .8, 110 + r * .8], [140, 220]], '#78350f', 8);
    poly(g, [[56, 140], [79, 140], [67.5, 172]], '#f59e0b');
    for (let i = 0; i < 6; i++) line(g, [[18 + i * 18, 200], [26 + i * 18, 210], [34 + i * 18, 200]], '#a16207', 3);
    sq(g, -10, -10, W + 20, 62, 16, '#a8a29e'); sq(g, -10, 44, W + 20, 12, 4, '#78716c');
    for (let x = 0; x < W; x += 10) line(g, [[x, 0], [x, 50]], 'rgba(87,83,78,.45)', 1.5);
    for (let y = 6; y < 50; y += 8) line(g, [[0, y], [W, y]], 'rgba(87,83,78,.4)', 1.5);
    finish(g);
  }],
  ['face-capt-squawk', 'Captain Squawk', 48, 70, (g, t) => {
    bg(g, '#22c55e');
    const sq2 = env(t, .2, .24, .32, .38);
    sq(g, 22, 150, 91, 90, 30, '#86efac');
    eye(g, 38, 96, 32, blink(t, .6), '#facc15');
    sq(g, 76, 74, 46, 42, 12, '#111'); line(g, [[0, 64], [W, 64]], '#111', 3);
    poly(g, [[40, 128], [95, 128], [67.5, 186 - sq2 * 6]], '#f59e0b');
    if (sq2 > 0) poly(g, [[46, 140 + sq2 * 8], [89, 140 + sq2 * 8], [67.5, 194 + sq2 * 10]], '#b45309');
    sq(g, -10, -10, W + 20, 58, 14, '#dc2626'); for (let x = 10; x < W; x += 22) sq(g, x, 18, 7, 7, 3.5, '#fff');
    poly(g, [[110, 40], [140, 30], [140, 70]], '#dc2626');
    const fu = clamp((t - .22) / .5), fa = t < .22 ? 1 : t < .72 ? 1 - fu * .9 : (t - .72) / .28;
    const fx = t < .22 || t > .72 ? 30 : 30 + Math.sin(fu * TAU * 1.5) * 20, fy = t < .22 || t > .72 ? 8 : 8 - fu * 40 + 60 * fu * fu;
    g.globalAlpha = Math.min(1, fa); g.save(); g.translate(fx, fy); g.rotate(t < .22 || t > .72 ? -.5 : fu * 3); sq(g, -5, -16, 10, 32, 5, '#2563eb'); g.restore(); g.globalAlpha = 1;
    if (sq2 > .5) { g.font = `900 20px ${SANS}`; g.fillStyle = '#fde047'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SQUAWK!', 67, 222); }
    finish(g);
  }],
  ['face-sleepy-sloth', 'Sleepy Sloth', 60, 90, (g, t) => {
    bg(g, '#8b6a4a');
    sq(g, 10, 40, 115, 180, 48, '#e7d3b5');
    const yawn = env(t, .15, .32, .38, .5), sleep = env(t, .45, .55, .82, .95);
    g.save(); g.translate(36, 100); g.rotate(-.35); sq(g, -26, -14, 52, 28, 14, '#5b4636'); g.restore();
    g.save(); g.translate(99, 100); g.rotate(.35); sq(g, -26, -14, 52, 28, 14, '#5b4636'); g.restore();
    const o = Math.max(.1, .55 * (1 - sleep) - yawn * .4);
    eye(g, 36, 102, 20, o, '#3f2a1a', 0, 2, '#f5f5f4'); eye(g, 99, 102, 20, o, '#3f2a1a', 0, 2, '#f5f5f4');
    sq(g, 55, 128, 25, 16, 8, '#3f2a1a');
    sq(g, 67 - 10 - yawn * 12, 160, 20 + yawn * 24, 6 + yawn * 32, 10, '#7f1d1d');
    sq(g, 0, 222, W, 18, 0, '#78350f'); for (let x = 0; x < W; x += 12) line(g, [[x, 222], [x + 8, 240]], '#a16207', 2);
    if (sleep > .3) for (let i = 0; i < 3; i++) { const u = clamp((t - .5 - i * .08) / .3); g.globalAlpha = sleep * Math.sin(u * Math.PI); g.font = `900 ${14 + i * 6}px ${SANS}`; g.fillStyle = '#fef3c7'; g.textAlign = 'center'; g.fillText('z', 100 + i * 10, 64 - u * 40); g.globalAlpha = 1; }
    finish(g);
  }],
  ['face-coral-blob', 'Coral Blob', 48, 70, (g, t) => {
    const wob = Math.sin(t * TAU * 2);
    bg(g, '#f472b6');
    sq(g, 10 + wob * 3, 20, 46, 26, 13, 'rgba(255,255,255,.3)');
    for (let i = 0; i < 12; i++) sq(g, 14 + rnd(i) * 104, 128 + rnd(i + 9) * 30, 4, 4, 2, '#be185d');
    eye(g, 38, 98 + wob * 2, 34, blink(t, .9), '#1e293b'); eye(g, 97, 98 + wob * 2, 34, blink(t, .9), '#1e293b');
    sq(g, 24, 130, 18, 10, 5, 'rgba(190,24,93,.35)'); sq(g, 93, 130, 18, 10, 5, 'rgba(190,24,93,.35)');
    const blow = clamp((t - .1) / .45), pop = env(t, .55, .57, .58, .64);
    sq(g, 55, 168, 25, 16, 8, '#9d174d');
    if (t > .1 && t < .55) { const r = 6 + blow * 44; rr(g, 67.5 - r, 168 - r * 2, r * 2, r * 2, r * .6); g.fillStyle = 'rgba(253,242,248,.25)'; g.fill(); g.strokeStyle = 'rgba(253,242,248,.9)'; g.lineWidth = 2.5; g.stroke(); sq(g, 67.5 - r * .6, 168 - r * 1.7, r * .35, r * .2, 3, '#fff'); }
    if (pop > 0) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; line(g, [[67 + Math.cos(a) * 30, 130 + Math.sin(a) * 30], [67 + Math.cos(a) * 52, 130 + Math.sin(a) * 52]], `rgba(253,242,248,${pop})`, 3); }
    finish(g);
    for (let i = 0; i < 5; i++) { const u = (t + i / 5) % 1; sq(g, 6 + rnd(i) * 120, H - u * (H + 10), 6, 6, 3, 'rgba(255,255,255,.4)'); }
  }],
  ['face-grumpy-puffer', 'Grumpy Puffer', 48, 70, (g, t) => {
    const puff = env(t, .2, .32, .55, .75);
    bg(g, '#facc15');
    sq(g, 10, 150 - puff * 10, 115, 90, 30, '#fef9c3');
    for (let i = 0; i < 7; i++) { const y = 12 + i * 34, s = 4 + puff * 16; poly(g, [[0, y - 8], [s, y], [0, y + 8]], '#a16207'); poly(g, [[W, y - 8], [W - s, y], [W, y + 8]], '#a16207'); }
    for (let i = 0; i < 4; i++) { const x = 20 + i * 32, s = 4 + puff * 14; poly(g, [[x - 8, 0], [x, s], [x + 8, 0]], '#a16207'); }
    for (let i = 0; i < 6; i++) sq(g, 22 + i * 17, 36 + (i % 2) * 6, 5, 5, 2.5, '#ca8a04');
    const ey = 96 - puff * 4;
    eye(g, 38, ey, 28 - puff * 6, blink(t, .9), '#0f172a'); eye(g, 97, ey, 28 - puff * 6, blink(t, .9), '#0f172a');
    poly(g, [[16, 72 - puff * 4], [56, 82], [56, 90], [16, 80 - puff * 4]], '#713f12'); poly(g, [[79, 82], [119, 72 - puff * 4], [119, 80 - puff * 4], [79, 90]], '#713f12');
    sq(g, 8, 120, 30 + puff * 10, 30 + puff * 10, 14, 'rgba(234,88,12,.25)'); sq(g, 97 - puff * 10, 120, 30 + puff * 10, 30 + puff * 10, 14, 'rgba(234,88,12,.25)');
    sq(g, 54, 176 - puff * 6, 27, 8 + (1 - puff) * 4, 4, '#713f12');
    finish(g);
    const sigh = env(t, .75, .8, .85, .95); if (sigh > 0) for (let i = 0; i < 3; i++) sq(g, 70 + i * 14, 200 - i * 16 - sigh * 10, 8 + i * 3, 8 + i * 3, 6, `rgba(224,242,254,${sigh * .8})`);
  }],
  ['face-starfish-surfer', 'Starfish Surfer', 48, 70, (g, t) => {
    bg(g, '#fb923c');
    for (let i = 0; i < 30; i++) sq(g, rnd(i) * W, rnd(i + 3) * 190, 4, 4, 2, '#fdba74');
    poly(g, [[0, 0], [40, 0], [0, 50]], '#f97316'); poly(g, [[W, 0], [95, 0], [W, 50]], '#f97316');
    sq(g, 6, 82, 56, 34, 10, '#111'); sq(g, 73, 82, 56, 34, 10, '#111'); sq(g, 58, 90, 19, 7, 3, '#111');
    const gl = (t * 2) % 1; if (gl < .3) { g.save(); rr(g, 6, 82, 123, 34, 10); g.clip(); line(g, [[gl * 500 - 20, 120], [gl * 500, 78]], 'rgba(255,255,255,.75)', 5); g.restore(); }
    sq(g, 28, 136, 79, 36, 16, '#7c2d12'); sq(g, 36, 136, 63, 10, 3, '#fff');
    const wx = -40 + t * (W + 80);
    g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 3) { const d = x - wx; g.lineTo(x, 214 - Math.exp(-(d * d) / 500) * 30 + Math.sin(x / 9 + t * TAU) * 2); } g.lineTo(W, H); fill(g, '#0ea5e9');
    for (let i = 0; i < 6; i++) sq(g, wx - 14 + i * 6, 180 - rnd(i) * 14, 5, 5, 2.5, 'rgba(255,255,255,.9)');
    finish(g);
  }],
  ['face-shy-octopus', 'Shy Octopus', 60, 70, (g, t) => {
    bg(g, '#0b0a1f');
    const peek = env(t, .08, .28, .55, .64), y0 = 240 - peek * 240;
    const ink = env(t, .6, .66, .8, 1);
    g.save(); g.translate(0, y0);
    bg(g, '#a855f7'); sq(g, 0, 0, W, 50, 0, '#c084fc'); sq(g, 14, 10, 40, 22, 11, 'rgba(255,255,255,.25)');
    eye(g, 38, 96, 36, blink(t, .4), '#1e1b4b', peek > .9 ? 6 : 0, -3); eye(g, 97, 96, 36, blink(t, .4), '#1e1b4b', peek > .9 ? 6 : 0, -3);
    sq(g, 16, 124, 22, 12, 6, 'rgba(244,114,182,.6)'); sq(g, 97, 124, 22, 12, 6, 'rgba(244,114,182,.6)');
    sq(g, 58, 140, 19, 14, 7, '#581c87');
    for (let i = 0; i < 5; i++) { const wig = Math.sin(t * TAU * 2 + i) * 5; sq(g, 4 + i * 27 + wig, 172, 22, 70, 11, '#9333ea'); for (let k = 0; k < 3; k++) sq(g, 10 + i * 27 + wig, 186 + k * 16, 10, 10, 5, '#d8b4fe'); }
    finish(g);
    g.restore();
    if (ink > 0) for (let i = 0; i < 8; i++) sq(g, rnd(i) * 110 - 10, 140 + rnd(i + 5) * 90 - ink * 30, 40 + rnd(i + 2) * 30, 34 + rnd(i + 2) * 24, 20, `rgba(10,8,25,${ink * .85})`);
  }],
  ['face-pixel-hero', 'Pixel Hero', 40, 90, (g, t) => {
    const o = blink(t, .3, .03) > .5;
    const rows = [
      'hhhhhhhhhhhhhhhh', 'hhhhhhhhhhhhhhhh', 'hhhhhhhhhhhhhhhh', 'hhhhhhhhhhhhhhhh', 'hhhhhhhhhhhhhhhh', 'bbbbbbbbbbbbbbbb', 'bbbbbbbbbbbbbbbb',
      'hsssssssssssssh', 'ssssssssssssssss', 'ssddddssssddddss', 'ssssssssssssssss',
      o ? 'sswwwwssssswwwws' : 'ssssssssssssssss', o ? 'sswwkkssssswwkks' : 'sskkkkssssskkkks', o ? 'sswwkkssssswwkks' : 'ssssssssssssssss',
      'ssssssssssssssss', 'sssssssnnsssssss', 'sssssssnnsssssss', 'ssssssssssssssss', 'ssssmmmmmmmmssss', 'sssssmmmmmmsssss', 'ssssssssssssssss',
      'ssssssssssssssss', 'cccccccwwccccccc', 'ccccccccwccccccc', 'cccccccccccccccc', 'cccccccccccccccc', 'cccccccccccccccc', 'cccccccccccccccc', 'cccccccccccccccc'];
    const pal: Record<string, string> = { h: '#92400e', b: '#dc2626', s: '#fcd34d', d: '#92400e', w: '#fff', k: '#111', n: '#f59e0b', m: '#7f1d1d', c: '#2563eb' };
    const pw = W / 16, ph = H / rows.length;
    rows.forEach((r, j) => { for (let i = 0; i < 16; i++) { g.fillStyle = pal[r[i]] ?? pal.s; g.fillRect(Math.floor(i * pw), Math.floor(j * ph), Math.ceil(pw), Math.ceil(ph)); } });
    const up = env(t, .5, .55, .75, .9), uy = 30 - clamp((t - .5) / .4) * 16;
    if (up > 0) { g.globalAlpha = up; g.font = `900 22px ui-monospace, Menlo, monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#111'; g.fillText('+1UP', W / 2 + 2, uy + 2); g.fillStyle = '#4ade80'; g.fillText('+1UP', W / 2, uy); g.globalAlpha = 1; }
    finish(g, .08);
  }],
  ['face-boss-skull', 'Boss Skull', 48, 60, (g, t) => {
    bg(g, '#e7e5e4');
    const chat = env(t, .3, .34, .56, .6), jaw = chat * Math.abs(Math.sin(t * TAU * 12)) * 12, flare = .6 + .25 * Math.sin(t * TAU * 3) + chat * .3;
    line(g, [[96, 0], [86, 26], [98, 42], [88, 62]], '#78716c', 3); line(g, [[20, 20], [30, 40]], '#a8a29e', 2);
    for (const x of [36, 99]) { sq(g, x - 26, 78, 52, 52, 18, '#1c1917'); g.save(); g.shadowColor = '#f97316'; g.shadowBlur = 18 * flare; sq(g, x - 9 * flare, 104 - 10 * flare, 18 * flare, 20 * flare, 5, '#fb923c'); sq(g, x - 4, 100, 8, 9, 3, '#fef08a'); g.restore(); }
    poly(g, [[67.5, 140], [56, 162], [79, 162]], '#1c1917');
    sq(g, 0, 176, W, 64, 0, '#1c1917');
    for (let i = 0; i < 7; i++) sq(g, 4 + i * 18.5, 176, 16, 16, 3, '#fafaf9');
    g.save(); g.translate(0, jaw); sq(g, 0, 196, W, 50, 0, '#d6d3d1'); for (let i = 0; i < 7; i++) sq(g, 4 + i * 18.5, 196, 16, 14, 3, '#fafaf9'); g.restore();
    finish(g);
    for (let i = 0; i < 6; i++) { const u = (t * 2 + i / 6) % 1; g.globalAlpha = 1 - u; sq(g, 10 + rnd(i) * 110, 80 - u * 70, 4, 4, 2, '#fb923c'); g.globalAlpha = 1; }
  }],
  ['face-slime-buddy', 'Slime Buddy', 48, 70, (g, t) => {
    const j = Math.sin(t * TAU * 2);
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#86efac'); gr.addColorStop(1, '#16a34a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    sq(g, 12 + j * 3, 14, 52, 24, 12, 'rgba(255,255,255,.4)'); sq(g, 70 - j * 3, 20, 16, 12, 6, 'rgba(255,255,255,.3)');
    for (let i = 0; i < 4; i++) { const u = (t + i / 4) % 1; sq(g, 16 + rnd(i) * 100, H - u * (H + 20), 8 + rnd(i + 3) * 8, 8 + rnd(i + 3) * 8, 8, `rgba(220,252,231,${Math.sin(u * Math.PI) * .5})`); }
    const ey = 100 + j * 4, o = blink(t, .7);
    sq(g, 24, ey - 22 * o, 26, Math.max(4, 44 * o), 12, '#052e16'); sq(g, 85, ey - 22 * o, 26, Math.max(4, 44 * o), 12, '#052e16');
    if (o > .5) { sq(g, 30, ey - 14, 8, 10, 4, '#fff'); sq(g, 91, ey - 14, 8, 10, 4, '#fff'); }
    sq(g, 14, 140 + j * 3, 26, 14, 7, 'rgba(244,114,182,.5)'); sq(g, 95, 140 + j * 3, 26, 14, 7, 'rgba(244,114,182,.5)');
    g.beginPath(); g.moveTo(44, 158 + j * 3); g.quadraticCurveTo(67.5, 190 + j * 2, 91, 158 + j * 3); g.strokeStyle = '#052e16'; g.lineWidth = 6; g.lineCap = 'round'; g.stroke();
    finish(g, .1);
  }],
  ['face-mech-pilot', 'Mech Pilot', 48, 60, (g, t) => {
    bg(g, '#e2e8f0');
    sq(g, 0, 0, W, 44, 0, '#f8fafc'); sq(g, 56, 0, 23, 64, 6, '#f97316'); sq(g, 0, 150, 10, 60, 0, '#f97316'); sq(g, 125, 150, 10, 60, 0, '#f97316');
    sq(g, 8, 70, 119, 100, 26, '#0b1220');
    g.save(); rr(g, 8, 70, 119, 100, 26); g.clip();
    const cx = 46, cy = 120, a = t * TAU;
    for (const r of [12, 24, 36]) { g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.strokeStyle = 'rgba(34,211,238,.35)'; g.lineWidth = 1.5; g.stroke(); }
    g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 40, a - .7, a); g.closePath(); g.fillStyle = 'rgba(34,211,238,.25)'; g.fill();
    line(g, [[cx, cy], [cx + Math.cos(a) * 40, cy + Math.sin(a) * 40]], '#67e8f9', 2);
    for (let i = 0; i < 3; i++) { const ba = i * 2.1 + .5, d = ((a - ba) % TAU + TAU) % TAU, k = Math.max(0, 1 - d / 2.5); sq(g, cx + Math.cos(ba) * (14 + i * 9) - 3, cy + Math.sin(ba) * (14 + i * 9) - 3, 6, 6, 3, `rgba(248,113,113,${k})`); }
    eye(g, 98, 116, 28, blink(t, .55), '#16a34a', 0, 0, '#e2e8f0');
    line(g, [[0, 80], [W, 160]], 'rgba(255,255,255,.08)', 16);
    g.restore();
    sq(g, 24, 186, 87, 30, 10, '#94a3b8'); for (let x = 32; x < 108; x += 11) sq(g, x, 191, 5, 20, 2.5, '#475569');
    finish(g, .1);
  }],
];

export const FACE_SAMPLES: Sample[] = FACES.map(([id, name, frames, delayMs, draw]) => ({ id, name, group: 'faces', frames, delayMs, draw }));
