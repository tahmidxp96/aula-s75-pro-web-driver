// Original animations drawn in the browser at the screen's native 135×240. Picked to read
// well on a small 16-bit screen seen from an angle: big shapes, few words, slow loops.
// The calm set is slow, seamless loops for a quiet desk. No downloads and no third-party GIFs, so there's nothing to license
// and the page keeps working offline. Emoji use the visitor's own system font.
// The computer logos are the one exception: they're trademarks of their owners, drawn here
// as vector shapes so people can show which computer the keyboard is paired with.
import { SCREEN_H as H, SCREEN_W as W } from '../protocol/s75pro/screen';
import { encodeGif } from './gif';
import type { RgbaFrame } from './types';

export type G = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Draw = (g: G, t: number) => void; // t: 0 → 1 over one loop

export type SampleGroup = 'puns' | 'os' | 'tech' | 'pixel' | 'symbols' | 'name' | 'calm' | 'trippy' | 'noir';
export const SAMPLE_GROUPS: [SampleGroup, string][] = [['puns', 'Keyboard'], ['os', 'Computer logos'], ['tech', 'Code, games & AI'], ['pixel', 'Pixel art'], ['symbols', 'Symbols'], ['name', 'Your name'], ['calm', 'Calm scenes'], ['trippy', 'Psychedelic loops'], ['noir', 'Abstract on black']];
export interface Sample { id: string; name: string; frames: number; delayMs: number; draw: Draw; group?: SampleGroup }

const TAU = Math.PI * 2;
const EMOJI = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
const SANS = '-apple-system, "SF Pro Display", "Segoe UI", system-ui, sans-serif';
const rnd = (n: number) => ((Math.sin(n * 127.1) * 43758.5453) % 1 + 1) % 1;
const ease = (x: number) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;
const bounce = (x: number) => Math.abs(Math.sin(x * Math.PI));

function bg(g: G, a: string, b: string) {
  const gr = g.createLinearGradient(0, 0, W * .4, H);
  gr.addColorStop(0, a); gr.addColorStop(1, b);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
function rr(g: G, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
/** A sculpted keycap centred on (x, y). `press` 0–1 pushes it down. */
function key(g: G, x: number, y: number, w: number, h: number, label: string, color = '#f5f5f7', press = 0, size = 14) {
  const d = 7 * (1 - press), skirt = Math.max(2, d);
  g.save(); g.translate(x - w / 2, y - h / 2 + (7 - d));
  g.fillStyle = 'rgba(0,0,0,.35)'; rr(g, 2, skirt + 4, w, h, 9); g.fill();
  g.fillStyle = shade(color, -.28); rr(g, 0, skirt, w, h, 9); g.fill();
  const top = g.createLinearGradient(0, 0, 0, h);
  top.addColorStop(0, shade(color, .12)); top.addColorStop(1, shade(color, -.06));
  g.fillStyle = top; rr(g, 0, 0, w, h, 9); g.fill();
  g.fillStyle = 'rgba(255,255,255,.35)'; rr(g, 5, 3, w - 10, 3, 2); g.fill();
  g.fillStyle = lum(color) > .55 ? '#1d1d1f' : '#fff';
  g.font = `700 ${size}px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(label, w / 2, h / 2 + 1);
  g.restore();
}
function emo(g: G, ch: string, x: number, y: number, size: number, rot = 0, sx = 1, sy = 1, alpha = 1) {
  g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(rot); g.scale(sx, sy);
  g.font = `${size}px ${EMOJI}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(ch, 0, 0); g.restore();
}
/** Meme caption: heavy white type with a dark outline. */
function cap(g: G, s: string, y: number, size = 18, color = '#fff', rot = 0, x = W / 2) {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.font = `900 ${size}px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  while (g.measureText(s).width > W - 10 && size > 9) g.font = `900 ${--size}px ${SANS}`;
  g.lineWidth = Math.max(3, size / 4.5); g.strokeStyle = 'rgba(0,0,0,.8)'; g.lineJoin = 'round';
  g.strokeText(s, 0, 0); g.fillStyle = color; g.fillText(s, 0, 0); g.restore();
}
function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16), f = (c: number) => Math.round(k >= 0 ? c + (255 - c) * k : c * (1 + k));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
function lum(hex: string) { const n = parseInt(hex.slice(1), 16); return (.3 * (n >> 16) + .59 * ((n >> 8) & 255) + .11 * (n & 255)) / 255; }
function stars(g: G, t: number, n = 30) {
  for (let i = 0; i < n; i++) { g.fillStyle = `rgba(255,255,255,${.3 + .7 * Math.abs(Math.sin(t * TAU * 2 + i))})`; g.fillRect(rnd(i) * W, rnd(i + 50) * H, 1.5, 1.5); }
}

/** Plain UI text (no meme outline). */
function txt(g: G, s: string, x: number, y: number, size: number, color: string, weight = 700, mono = false) {
  g.font = `${weight} ${size}px ${mono ? 'ui-monospace, Menlo, monospace' : SANS}`; g.fillStyle = color;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y);
}

// ── Helpers for the calm set ──
function sky(g: G, top: string, bottom: string) {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, top); gr.addColorStop(1, bottom);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
function glow(g: G, x: number, y: number, r: number, c: string) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
}
function mix(a: string, b: string, k: number) {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',')})`;
}
function hills(g: G, y: number, c: string, seed: number, t: number) {
  g.fillStyle = c; g.beginPath(); g.moveTo(0, H);
  for (let x = 0; x <= W; x += 5) g.lineTo(x, y + Math.sin(x / (22 + seed * 6) + seed) * 10 + Math.sin(t * TAU + seed) * .8);
  g.lineTo(W, H); g.fill();
}
function cloud(g: G, x: number, y: number, s: number, c: string) {
  g.fillStyle = c; g.beginPath();
  g.arc(x, y, 10 * s, 0, TAU); g.arc(x + 12 * s, y - 5 * s, 12 * s, 0, TAU); g.arc(x + 26 * s, y, 10 * s, 0, TAU); g.rect(x, y, 26 * s, 10 * s);
  g.fill();
}
function pines(g: G, base: number, c: string, h: number, _t: number) {
  g.fillStyle = c;
  for (let x = -6; x < W + 12; x += h * .55) {
    const hh = h * (.75 + rnd(x + base) * .5);
    g.beginPath(); g.moveTo(x, base - hh); g.lineTo(x + hh * .38, base); g.lineTo(x - hh * .38, base); g.fill();
  }
  g.fillRect(0, base, W, H - base);
}
function fog(g: G, y: number, t: number, a: number) {
  for (let i = 0; i < 3; i++) {
    const x = (((t + i / 3) % 1) * (W + 120)) - 60;
    g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.ellipse(x, y + i * 4, 50, 8, 0, 0, TAU); g.fill();
  }
}
function leaf(g: G, x: number, y: number, dir: number, rot: number) {
  g.save(); g.translate(x, y); g.rotate(dir * (Math.PI / 2 - rot)); g.fillStyle = '#84cc16';
  g.beginPath(); g.ellipse(0, -11, 7, 12, 0, 0, TAU); g.fill(); g.restore();
}

export const SAMPLES: Sample[] = [
  { id: 'shift-happens', name: 'Shift Happens', frames: 24, delayMs: 50, draw: (g, t) => {
    bg(g, '#1e3a8a', '#7c3aed');
    const dx = Math.sin(t * TAU) * 28;
    for (let i = 0; i < 3; i++) key(g, W / 2 + dx * (1 - i * .3), 120, 100, 50, '⇧ Shift', '#e0e7ff', 0, 15);
    key(g, W / 2 + dx, 120, 100, 50, '⇧ Shift', '#fbbf24', 0, 15);
    cap(g, 'SHIFT', 40, 30); cap(g, 'HAPPENS', 200, 26, '#fde047');
  } },
  { id: 'escape-plan', name: 'Escape Plan', frames: 32, delayMs: 50, draw: (g, t) => {
    bg(g, '#14532d', '#4ade80');
    const x = -30 + ease(t * 1.2) * (W + 60), hop = bounce(t * 8) * 8;
    key(g, x, 140 - hop, 50, 44, 'Esc', '#f87171', 0, 15);
    emo(g, '🦵', x - 10, 178 - hop, 18, Math.sin(t * TAU * 8) * .5); emo(g, '🦵', x + 10, 178 - hop, 18, -Math.sin(t * TAU * 8) * .5);
    cap(g, 'MY ESCAPE', 40, 22); cap(g, 'PLAN', 66, 22, '#fde047'); cap(g, 'BRB', 220, 16, '#dcfce7');
  } },
  { id: 'space-bar', name: 'Space Bar', frames: 32, delayMs: 60, draw: (g, t) => {
    g.fillStyle = '#05051a'; g.fillRect(0, 0, W, H); stars(g, t, 40);
    emo(g, '🪐', 110, 30, 26, t * .4);
    key(g, W / 2, 150 + Math.sin(t * TAU) * 8, 120, 32, '', '#d4d4d8', 0);
    emo(g, '🍸', W / 2 - 20, 125 + Math.sin(t * TAU) * 8, 22); emo(g, '👨‍🚀', W / 2 + 22, 118 + Math.sin(t * TAU + 1) * 10, 30, Math.sin(t * TAU) * .2);
    cap(g, 'MEET ME AT THE', 60, 15); cap(g, 'SPACE BAR', 205, 24, '#a5f3fc');
  } },
  { id: 'caps-lock', name: 'Caps Lock Mood', frames: 16, delayMs: 50, draw: (g, t) => {
    bg(g, '#7f1d1d', '#ef4444');
    const sh = Math.sin(t * TAU * 6) * 3;
    key(g, W / 2 + sh, 130, 90, 46, 'CAPS 🔒', '#fde047', 0, 14);
    g.fillStyle = '#22c55e'; g.beginPath(); g.arc(W / 2 + 34 + sh, 116, 3, 0, TAU); g.fill();
    cap(g, 'WHY ARE', 36, 24, '#fff', -.05 + sh * .01); cap(g, 'WE YELLING', 64, 22, '#fff', .04);
    cap(g, 'I\'M NOT. YOU ARE.', 205, 14, '#fecaca');
  } },
  { id: 'keyboard-warrior', name: 'Keyboard Warrior', frames: 16, delayMs: 50, draw: (g, t) => {
    bg(g, '#450a0a', '#b91c1c');
    for (let i = 0; i < 5; i++) key(g, 18 + i * 25, 190, 22, 22, 'WASDQ'[i], '#fca5a5', Math.floor(t * 16 + i * 3) % 3 === 0 ? 1 : 0, 10);
    emo(g, '🪖', W / 2, 92 + bounce(t * 4) * -4, 36); emo(g, '😤', W / 2, 120 + bounce(t * 4) * -4, 46);
    emo(g, '⚔️', W / 2 + 40, 140, 26, Math.sin(t * TAU * 2) * .4);
    cap(g, 'KEYBOARD', 32, 24, '#fde047'); cap(g, 'WARRIOR', 56, 24, '#fde047');
  } },
  { id: 'hot-keys', name: 'Hot Keys', frames: 20, delayMs: 50, draw: (g, t) => {
    bg(g, '#1c1917', '#7c2d12');
    [['⌘', 38], ['C', 68], ['V', 98]].forEach(([l, x], i) => {
      key(g, x as number, 140, 28, 28, l as string, '#fdba74', 0, 13);
      emo(g, '🔥', x as number, 112 - bounce(t * 3 + i * .3) * 8, 22 + bounce(t * 5 + i) * 4);
    });
    cap(g, 'CAREFUL,', 50, 20); cap(g, 'HOT KEYS', 200, 28, '#fb923c');
  } },
  { id: 'enter-tainment', name: 'Enter-tainment', frames: 24, delayMs: 60, draw: (g, t) => {
    bg(g, '#312e81', '#c026d3');
    for (let i = 0; i < 6; i++) emo(g, '🍿', 15 + rnd(i) * 105, ((t + rnd(i + 2)) % 1) * 90 + 20, 16, t * TAU);
    key(g, W / 2, 140, 74, 56, '⏎ Enter', '#a7f3d0', bounce(t * 2) > .9 ? 1 : 0, 15);
    cap(g, 'PURE', 40, 18); cap(g, 'ENTER-', 200, 26, '#fde047'); cap(g, 'TAINMENT', 226, 22, '#fde047');
  } },
  { id: 'tabulous', name: 'Tab-ulous', frames: 24, delayMs: 50, draw: (g, t) => {
    bg(g, '#fdf2f8', '#f9a8d4');
    key(g, W / 2, 125, 80, 46, '⇥ Tab', '#f472b6', 0, 16);
    emo(g, '😎', W / 2, 92, 26, Math.sin(t * TAU) * .1);
    for (let i = 0; i < 6; i++) emo(g, '✨', W / 2 + Math.cos(t * TAU + i) * 52, 125 + Math.sin(t * TAU + i) * 44, 14, 0, 1, 1, .5 + .5 * Math.sin(t * TAU * 3 + i));
    cap(g, 'FEELING', 40, 20); cap(g, 'TAB-ULOUS', 200, 26, '#ffffff');
  } },
  { id: 'f5', name: 'Feeling F5', frames: 24, delayMs: 50, draw: (g, t) => {
    bg(g, '#ecfeff', '#22d3ee');
    key(g, W / 2, 125, 54, 50, 'F5', '#0e7490', 0, 18);
    g.save(); g.translate(W / 2, 125); g.rotate(t * TAU); g.strokeStyle = '#0891b2'; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.arc(0, 0, 46, 0, Math.PI * 1.5); g.stroke(); g.fillStyle = '#0891b2'; g.beginPath(); g.moveTo(0, -54); g.lineTo(10, -46); g.lineTo(0, -38); g.fill(); g.restore();
    emo(g, '🍹', 108, 195, 26);
    cap(g, 'FEELING', 36, 22); cap(g, 'REFRESHED', 200, 22, '#ffffff');
  } },
  { id: 'fn-tastic', name: 'Fn-tastic', frames: 24, delayMs: 50, draw: (g, t) => {
    g.fillStyle = `hsl(${t * 360} 85% 55%)`; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 7; i++) { g.fillStyle = `hsla(${t * 360 + i * 50},90%,60%,.6)`; g.fillRect(0, i * 34 + Math.sin(t * TAU + i) * 6, W, 18); }
    key(g, W / 2, 125, 56, 52, 'Fn', '#1d1d1f', bounce(t * 4) > .95 ? 1 : 0, 20);
    cap(g, 'I\'M', 40, 22); cap(g, 'FN-TASTIC', 200, 26);
  } },
  { id: 'type-a', name: 'Type A Personality', frames: 24, delayMs: 50, draw: (g, t) => {
    bg(g, '#f1f5f9', '#94a3b8');
    key(g, W / 2, 120, 64, 60, 'A', '#2563eb', Math.floor(t * 12) % 2, 30);
    emo(g, '💼', 30, 180, 22); emo(g, '📈', 105, 180, 22); emo(g, '☕', 68, 182, 20, Math.sin(t * TAU * 4) * .1);
    cap(g, 'TOTALLY A', 36, 18); cap(g, 'TYPE A', 62, 26, '#bfdbfe'); cap(g, 'PERSONALITY', 220, 16);
  } },
  { id: 'home', name: 'Home Sweet Home', frames: 24, delayMs: 60, draw: (g, t) => {
    bg(g, '#fff7ed', '#fdba74');
    emo(g, '🏠', W / 2, 92, 54, Math.sin(t * TAU) * .05);
    key(g, W / 2, 158, 70, 38, '⇱ Home', '#ffffff', 0, 14);
    for (let i = 0; i < 3; i++) emo(g, '💛', 28 + i * 40, 30 + Math.sin(t * TAU + i) * 6, 14);
    cap(g, 'HOME SWEET', 205, 18, '#9a3412'); cap(g, 'HOME KEY', 226, 18, '#ffffff');
  } },
  { id: 'delicious', name: 'Del-icious', frames: 24, delayMs: 50, draw: (g, t) => {
    bg(g, '#fdf4ff', '#e879f9');
    const bite = Math.floor(t * 4);
    emo(g, '🍩', W / 2, 90, 58, t * TAU * .25);
    g.fillStyle = '#f5d0fe';
    for (let i = 0; i < bite; i++) { g.beginPath(); g.arc(W / 2 + 26 - i * 6, 64 + i * 4, 10, 0, TAU); g.fill(); }
    key(g, W / 2, 158, 56, 40, 'Del', '#a21caf', bite === 3 ? 1 : 0, 16);
    cap(g, 'DEL-ICIOUS', 210, 24, '#ffffff');
  } },
  { id: 'qwerty', name: 'QWERTY Party', frames: 24, delayMs: 50, draw: (g, t) => {
    bg(g, '#0c0a1d', '#4c1d95');
    'QWERTY'.split('').forEach((l, i) => key(g, 16 + i * 20.5, 120 - bounce(t * 2 + i / 6) * 34, 19, 22, l, `#${['f87171', 'fb923c', 'facc15', '4ade80', '60a5fa', 'c084fc'][i]}`, 0, 11));
    for (let i = 0; i < 10; i++) { g.fillStyle = `hsl(${i * 36 + t * 360},90%,65%)`; g.fillRect(rnd(i) * W, ((t * 2 + rnd(i + 3)) % 1) * H, 4, 4); }
    emo(g, '🪩', W / 2, 40, 30, t * TAU);
    cap(g, 'QWERTY', 185, 26, '#fde047'); cap(g, 'PARTY', 212, 22);
  } },
  // ── More puns and memes ──
  { id: 'thock-and-roll', name: 'Thock and Roll', frames: 24, delayMs: 50, draw: (g, t) => {
    bg(g, '#111827', '#9d174d');
    emo(g, '🎸', W / 2, 92, 54, -.5 + Math.sin(t * TAU * 2) * .15);
    'THOCK'.split('').forEach((l, i) => key(g, 18 + i * 25, 158, 22, 24, l, '#f9a8d4', Math.floor(t * 10 + i * 2) % 5 === 0 ? 1 : 0, 11));
    for (let i = 0; i < 4; i++) emo(g, '🎵', 20 + rnd(i) * 95, 40 + ((t + rnd(i + 9)) % 1) * -30 + 20, 14);
    cap(g, 'THOCK', 205, 24, '#fde047'); cap(g, 'AND ROLL', 228, 18);
  } },
  { id: 'ctrl-yourself', name: 'Ctrl Yourself', frames: 30, delayMs: 60, draw: (g, t) => {
    const calm = t > .5;
    bg(g, calm ? '#064e3b' : '#7f1d1d', calm ? '#34d399' : '#f97316');
    const sh = calm ? 0 : Math.sin(t * TAU * 12) * 4;
    emo(g, calm ? '😌' : '🤬', W / 2 + sh, 84, 56);
    key(g, W / 2, 160, 70, 40, 'Ctrl', '#f5f5f7', calm ? 1 : 0, 15);
    cap(g, calm ? 'MUCH BETTER' : 'SIR. PLEASE.', 30, 16);
    cap(g, 'CTRL YOURSELF', 215, 18, '#fde047');
  } },
  { id: 'pgup', name: 'PgUp Your Game', frames: 24, delayMs: 50, draw: (g, t) => {
    bg(g, '#0f172a', '#1d4ed8');
    for (let i = 0; i < 5; i++) txt(g, '▲', 20 + i * 24, H - ((t * 1.5 + i / 5) % 1) * H, 14, 'rgba(147,197,253,.6)', 900);
    key(g, W / 2, 140 - ease(t * 1.3) * 40, 60, 44, 'PgUp', '#93c5fd', 0, 15);
    emo(g, '🏆', W / 2, 52 - ease(t * 1.3) * 10, 26);
    cap(g, 'PGUP', 200, 26, '#fde047'); cap(g, 'YOUR GAME', 224, 18);
  } },
  // ── Calm scenes (slow, seamless loops) ──
  { id: 'sunrise', name: 'Sunrise', group: 'calm', frames: 60, delayMs: 100, draw: (g, t) => {
    const k = (1 - Math.cos(t * TAU)) / 2; // 0 → 1 → 0: rise and set back
    sky(g, mix('#1e1b4b', '#7dd3fc', k), mix('#9d174d', '#fde68a', k));
    const sy = 170 - k * 90;
    glow(g, W / 2, sy, 60, `rgba(253,224,71,${.25 + k * .35})`);
    g.fillStyle = '#fde047'; g.beginPath(); g.arc(W / 2, sy, 18, 0, TAU); g.fill();
    hills(g, 170, '#65a30d', 1, t); hills(g, 190, '#3f6212', 2, t); hills(g, 212, '#1a2e05', 3, t);
  } },
  { id: 'moonlight', name: 'Moonlight', group: 'calm', frames: 60, delayMs: 100, draw: (g, t) => {
    sky(g, '#020617', '#1e3a8a');
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${.25 + .75 * (.5 + .5 * Math.sin(t * TAU + i * 1.7))})`; g.fillRect(rnd(i) * W, rnd(i + 99) * 150, 1.3, 1.3); }
    glow(g, 92, 62, 46, 'rgba(226,232,240,.22)');
    g.fillStyle = '#f1f5f9'; g.beginPath(); g.arc(92, 62, 20, 0, TAU); g.fill();
    g.fillStyle = '#0b1638'; g.beginPath(); g.arc(101, 56, 18, 0, TAU); g.fill();
    for (let i = 0; i < 2; i++) cloud(g, ((t + i * .5) % 1) * (W + 80) - 40, 110 + i * 26, .8 + i * .2, 'rgba(148,163,184,.35)');
    g.fillStyle = '#0f172a'; g.fillRect(0, 196, W, 44);
    for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(241,245,249,${.15 + .2 * Math.sin(t * TAU * 2 + i)})`; g.fillRect(80 + Math.sin(t * TAU + i) * 6, 202 + i * 6, 24 - i * 3, 1.5); }
  } },
  { id: 'beach', name: 'Beach Waves', group: 'calm', frames: 60, delayMs: 90, draw: (g, t) => {
    sky(g, '#38bdf8', '#e0f2fe');
    glow(g, 100, 46, 34, 'rgba(254,240,138,.5)'); g.fillStyle = '#fef08a'; g.beginPath(); g.arc(100, 46, 13, 0, TAU); g.fill();
    cloud(g, ((t * .5) % 1) * (W + 60) - 30, 32, .7, 'rgba(255,255,255,.85)');
    g.fillStyle = '#0284c7'; g.fillRect(0, 110, W, 60);
    g.fillStyle = '#fde68a'; g.fillRect(0, 150, W, 90);
    const reach = (1 - Math.cos(t * TAU)) / 2;
    g.fillStyle = 'rgba(14,165,233,.9)'; g.beginPath(); g.moveTo(0, 140);
    for (let x = 0; x <= W; x += 5) g.lineTo(x, 150 + reach * 26 + Math.sin(x / 12 + t * TAU) * 3);
    g.lineTo(W, 140); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2; g.beginPath();
    for (let x = 0; x <= W; x += 5) g.lineTo(x, 150 + reach * 26 + Math.sin(x / 12 + t * TAU) * 3);
    g.stroke();
    emo(g, '🐚', 30, 214, 14); emo(g, '⛱️', 104, 196, 30);
  } },
  { id: 'misty-forest', name: 'Misty Forest', group: 'calm', frames: 60, delayMs: 100, draw: (g, t) => {
    sky(g, '#d1fae5', '#a7f3d0');
    pines(g, 120, '#6ee7b7', 22, 0); fog(g, 128, t, .35);
    pines(g, 160, '#10b981', 28, 0); fog(g, 170, t + .3, .3);
    pines(g, 204, '#065f46', 34, 0); fog(g, 214, t + .6, .25);
    for (let i = 0; i < 6; i++) { const y = ((t + rnd(i)) % 1) * H; g.fillStyle = `rgba(254,249,195,${.6 * Math.sin(Math.PI * ((t + rnd(i)) % 1))})`; g.beginPath(); g.arc(rnd(i + 5) * W + Math.sin(t * TAU + i) * 6, y, 1.6, 0, TAU); g.fill(); }
  } },
  { id: 'breezy-tree', name: 'Tree in the Breeze', group: 'calm', frames: 60, delayMs: 90, draw: (g, t) => {
    sky(g, '#fef9c3', '#bbf7d0');
    g.fillStyle = '#86efac'; g.beginPath(); g.ellipse(W / 2, 236, 110, 40, 0, 0, TAU); g.fill();
    const sway = Math.sin(t * TAU) * .05;
    g.save(); g.translate(W / 2, 210); g.rotate(sway);
    g.fillStyle = '#78350f'; g.beginPath(); g.moveTo(-7, 0); g.lineTo(-4, -70); g.lineTo(4, -70); g.lineTo(7, 0); g.fill();
    [[-22, -86, 30, '#16a34a'], [22, -88, 30, '#22c55e'], [0, -112, 36, '#15803d'], [-8, -80, 24, '#4ade80'], [12, -104, 22, '#4ade80']].forEach(([x, y, r, c]) => {
      g.fillStyle = c as string; g.beginPath(); g.arc((x as number) + Math.sin(t * TAU + (x as number)) * 2, y as number, r as number, 0, TAU); g.fill();
    });
    g.restore();
    for (let i = 0; i < 5; i++) { const p = (t + i / 5) % 1; g.save(); g.translate(30 + p * 90 + Math.sin(p * TAU * 2 + i) * 10, 80 + p * 140); g.rotate(p * TAU * 2); g.fillStyle = '#65a30d'; g.beginPath(); g.ellipse(0, 0, 4, 2, 0, 0, TAU); g.fill(); g.restore(); }
  } },
  { id: 'sprout', name: 'Little Sprout', group: 'calm', frames: 48, delayMs: 90, draw: (g, t) => {
    sky(g, '#ecfccb', '#bef264');
    const sway = Math.sin(t * TAU) * .12;
    g.fillStyle = '#c2410c'; g.beginPath(); g.moveTo(40, 160); g.lineTo(95, 160); g.lineTo(88, 210); g.lineTo(47, 210); g.fill();
    g.fillStyle = '#9a3412'; g.fillRect(36, 154, 63, 12);
    g.save(); g.translate(W / 2, 156); g.rotate(sway);
    g.strokeStyle = '#4d7c0f'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-4, -30, 0, -58); g.stroke();
    leaf(g, 0, -56, -1, .3 + Math.sin(t * TAU * 2) * .1); leaf(g, 0, -56, 1, .3 - Math.sin(t * TAU * 2) * .1);
    g.fillStyle = '#65a30d'; g.beginPath(); g.ellipse(0, -14, 18, 15, 0, 0, TAU); g.fill();
    const blink = (t * 4) % 1 > .92;
    g.fillStyle = '#1a2e05';
    if (blink) { g.fillRect(-9, -16, 6, 2); g.fillRect(3, -16, 6, 2); }
    else { g.beginPath(); g.arc(-6, -16, 2.6, 0, TAU); g.arc(6, -16, 2.6, 0, TAU); g.fill(); }
    g.strokeStyle = '#1a2e05'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, -10, 4, .2, Math.PI - .2); g.stroke();
    g.fillStyle = 'rgba(244,114,182,.5)'; g.beginPath(); g.arc(-11, -10, 3, 0, TAU); g.arc(11, -10, 3, 0, TAU); g.fill();
    g.restore();
    txt(g, 'hello ♡', W / 2, 40, 13, '#3f6212', 700);
  } },
  { id: 'rain-window', name: 'Rain on the Window', group: 'calm', frames: 60, delayMs: 80, draw: (g, t) => {
    sky(g, '#1e293b', '#334155');
    for (let i = 0; i < 9; i++) glow(g, rnd(i) * W, 60 + rnd(i + 3) * 160, 12 + rnd(i + 6) * 14, `hsla(${30 + rnd(i + 9) * 40},90%,65%,.25)`);
    for (let i = 0; i < 18; i++) {
      const x = rnd(i + 20) * W, p = (t * (1 + Math.floor(rnd(i + 40) * 2)) + rnd(i + 60)) % 1, y = p * (H + 20) - 10;
      g.strokeStyle = 'rgba(203,213,225,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y - 18); g.lineTo(x, y); g.stroke();
      g.fillStyle = 'rgba(226,232,240,.75)'; g.beginPath(); g.arc(x, y, 2, 0, TAU); g.fill();
    }
    g.fillStyle = '#0f172a'; g.fillRect(W / 2 - 2, 0, 4, H); g.fillRect(0, H / 2 - 2, W, 4);
    emo(g, '☕', 108, 222, 18);
  } },
  { id: 'aurora', name: 'Aurora', group: 'calm', frames: 60, delayMs: 100, draw: (g, t) => {
    sky(g, '#020617', '#0f172a');
    for (let i = 0; i < 25; i++) { g.fillStyle = `rgba(255,255,255,${.3 + .5 * Math.sin(t * TAU + i)})`; g.fillRect(rnd(i + 3) * W, rnd(i + 70) * 120, 1.2, 1.2); }
    for (let b = 0; b < 3; b++) {
      const col = ['74,222,128', '45,212,191', '192,132,252'][b];
      for (let x = 0; x < W; x += 2) {
        const y = 60 + b * 18 + Math.sin(x / 18 + t * TAU + b) * 12 + Math.sin(x / 7 - t * TAU) * 3;
        const gr = g.createLinearGradient(0, y - 40, 0, y + 6); gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(1, `rgba(${col},${.35 + .15 * Math.sin(t * TAU + x / 20)})`);
        g.fillStyle = gr; g.fillRect(x, y - 40, 2, 46);
      }
    }
    g.fillStyle = '#334155'; g.beginPath(); g.moveTo(0, 240); g.lineTo(0, 190); g.lineTo(30, 160); g.lineTo(55, 186); g.lineTo(85, 150); g.lineTo(135, 196); g.lineTo(135, 240); g.fill();
    g.fillStyle = '#e2e8f0'; g.beginPath(); g.moveTo(85, 150); g.lineTo(74.5, 160.5); g.lineTo(96, 160); g.fill();
    g.fillStyle = '#1e293b'; g.fillRect(0, 214, W, 26);
  } },
  { id: 'campfire', name: 'Campfire', group: 'calm', frames: 40, delayMs: 80, draw: (g, t) => {
    sky(g, '#0c0a09', '#292524');
    for (let i = 0; i < 20; i++) { g.fillStyle = `rgba(255,255,255,${.25 + .5 * Math.sin(t * TAU + i * 2)})`; g.fillRect(rnd(i + 8) * W, rnd(i + 31) * 100, 1.2, 1.2); }
    glow(g, W / 2, 168, 80, `rgba(251,146,60,${.22 + .06 * Math.sin(t * TAU * 3)})`);
    g.strokeStyle = '#78350f'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(42, 196); g.lineTo(93, 182); g.moveTo(42, 182); g.lineTo(93, 196); g.stroke();
    for (let i = 0; i < 3; i++) {
      const h = 46 - i * 12 + Math.sin(t * TAU * 3 + i * 2) * 5, w = 22 - i * 6;
      g.fillStyle = ['#f97316', '#fbbf24', '#fef3c7'][i];
      g.beginPath(); g.moveTo(W / 2 - w, 186); g.quadraticCurveTo(W / 2 - w * .8 + Math.sin(t * TAU * 2 + i) * 4, 186 - h * .6, W / 2 + Math.sin(t * TAU * 3 + i) * 3, 186 - h);
      g.quadraticCurveTo(W / 2 + w * .8 + Math.cos(t * TAU * 2 + i) * 4, 186 - h * .6, W / 2 + w, 186); g.fill();
    }
    for (let i = 0; i < 6; i++) { const p = (t * 2 + rnd(i)) % 1; g.fillStyle = `rgba(253,186,116,${1 - p})`; g.fillRect(W / 2 + Math.sin(p * 9 + i) * 14, 150 - p * 90, 1.6, 1.6); }
  } },
  { id: 'ripples', name: 'Pond Ripples', group: 'calm', frames: 60, delayMs: 90, draw: (g, t) => {
    sky(g, '#134e4a', '#0f766e');
    for (let k = 0; k < 2; k++) {
      const [cx, cy] = k ? [92, 160] : [44, 90];
      for (let r = 0; r < 3; r++) {
        const p = (t + r / 3 + k * .5) % 1;
        g.strokeStyle = `rgba(204,251,241,${.5 * (1 - p)})`; g.lineWidth = 1.5; g.beginPath(); g.ellipse(cx, cy, 6 + p * 40, 3 + p * 18, 0, 0, TAU); g.stroke();
      }
    }
    [[100, 70, 14], [30, 190, 12], [70, 214, 9]].forEach(([x, y, r], i) => {
      g.fillStyle = '#4ade80'; g.beginPath(); g.moveTo(x, y); g.arc(x, y + Math.sin(t * TAU + i) * 1.5, r, .3, TAU - .1); g.fill();
    });
    emo(g, '🌸', 100, 66, 12);
    const a = t * TAU; emo(g, '🐟', W / 2 + Math.cos(a) * 34, 130 + Math.sin(a) * 50, 16, a + Math.PI / 2, 1, 1, .7);
  } },
  { id: 'cherry-blossom', name: 'Cherry Blossoms', group: 'calm', frames: 60, delayMs: 90, draw: (g, t) => {
    sky(g, '#fdf2f8', '#fbcfe8');
    g.strokeStyle = '#57534e'; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-5, 40); g.quadraticCurveTo(50, 50, 90, 26); g.moveTo(40, 46); g.lineTo(62, 70); g.stroke();
    [[20, 40], [48, 36], [70, 30], [88, 22], [60, 70], [34, 50]].forEach(([x, y], i) => {
      g.fillStyle = i % 2 ? '#f9a8d4' : '#fbcfe8'; g.beginPath(); g.arc(x, y + Math.sin(t * TAU + i) * 1, 9, 0, TAU); g.fill();
    });
    for (let i = 0; i < 14; i++) {
      const p = (t + rnd(i)) % 1, x = (rnd(i + 11) * W + p * 40 + Math.sin(p * TAU * 2 + i) * 10) % W, y = 40 + p * 210;
      g.save(); g.translate(x, y); g.rotate(p * TAU * 2 + i); g.fillStyle = 'rgba(244,114,182,.85)'; g.beginPath(); g.ellipse(0, 0, 3.5, 2, 0, 0, TAU); g.fill(); g.restore();
    }
  } },
  { id: 'lava-lamp', name: 'Lava Lamp', group: 'calm', frames: 60, delayMs: 90, draw: (g, t) => {
    g.fillStyle = '#1e1b4b'; g.fillRect(0, 0, W, H);
    g.save(); g.beginPath(); g.moveTo(48, 30); g.lineTo(87, 30); g.lineTo(104, 196); g.lineTo(31, 196); g.closePath(); g.clip();
    const gr = g.createLinearGradient(0, 30, 0, 196); gr.addColorStop(0, '#7c3aed'); gr.addColorStop(1, '#db2777'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 5; i++) {
      const y = 196 - ((Math.sin(t * TAU + i * 1.3) + 1) / 2) * 160, x = W / 2 + Math.sin(t * TAU * 2 + i * 2) * 14;
      g.fillStyle = '#fb923c'; g.beginPath(); g.ellipse(x, y, 12 + rnd(i) * 6, 14 + Math.sin(t * TAU + i) * 4, 0, 0, TAU); g.fill();
    }
    g.restore();
    g.fillStyle = '#94a3b8'; g.beginPath(); g.moveTo(52, 14); g.lineTo(83, 14); g.lineTo(87, 30); g.lineTo(48, 30); g.fill();
    g.beginPath(); g.moveTo(31, 196); g.lineTo(104, 196); g.lineTo(92, 226); g.lineTo(43, 226); g.fill();
  } },
  // ── Psychedelic (seamless: every motion completes whole cycles per loop) ──
  { id: 'hypno-spiral', name: 'Hypno Spiral', group: 'trippy', frames: 48, delayMs: 50, draw: (g, t) => {
    g.save(); g.translate(W / 2, H / 2);
    for (let i = 0; i < 24; i++) {
      g.rotate(TAU / 24);
      g.fillStyle = `hsl(${i * 15 + t * 360} 95% 58%)`;
      g.beginPath(); g.moveTo(0, 0);
      for (let r = 0; r <= 160; r += 8) { const a = r / 30 + t * TAU; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      for (let r = 160; r >= 0; r -= 8) { const a = r / 30 + t * TAU + TAU / 48; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      g.fill();
    }
    g.restore();
    g.fillStyle = '#000'; g.beginPath(); g.arc(W / 2, H / 2, 6 + Math.sin(t * TAU * 2) * 2, 0, TAU); g.fill();
  } },
  { id: 'kaleidoscope', name: 'Kaleidoscope', group: 'trippy', frames: 48, delayMs: 60, draw: (g, t) => {
    g.fillStyle = `hsl(${t * 360 + 260} 60% 10%)`; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W / 2, H / 2);
    // 12 mirrored arms; rotating by two arms per loop lands each arm on a same-handed one.
    for (let k = 0; k < 12; k++) {
      g.save(); g.rotate(k * TAU / 12 + t * TAU / 6); if (k % 2) g.scale(-1, 1);
      for (let i = 0; i < 10; i++) {
        const r = 8 + i * 13 + Math.sin(t * TAU + i) * 5, a = .22 + Math.sin(t * TAU * 2 + i * .7) * .12;
        g.fillStyle = `hsla(${i * 36 + t * 360} 95% ${55 + (i % 3) * 8}% / .8)`;
        g.beginPath(); g.ellipse(Math.sin(a) * r, -Math.cos(a) * r, 5 + i * .7, 3 + i * .4, a, 0, TAU); g.fill();
      }
      g.restore();
    }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 4, 0, TAU); g.fill();
    g.restore();
  } },
  { id: 'rainbow-tunnel', name: 'Rainbow Tunnel', group: 'trippy', frames: 40, delayMs: 50, draw: (g, t) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const cx = W / 2 + Math.sin(t * TAU) * 10, cy = H / 2 + Math.cos(t * TAU) * 16;
    // Rings move two steps per loop so colour and shade both line up at the seam.
    for (let i = 16; i >= -2; i--) {
      const d = Math.max(0, (i + (1 - t) * 2) / 14), r = d * d * 190;
      g.fillStyle = `hsl(${(i - 2 + (1 - t) * 2) * 26 + 720} 95% ${45 + (((i % 2) + 2) % 2) * 15}%)`;
      g.beginPath(); g.ellipse(W / 2 + (cx - W / 2) * (1 - Math.min(1, d)), H / 2 + (cy - H / 2) * (1 - Math.min(1, d)), r * .7, r, 0, 0, TAU); g.fill();
    }
  } },
  { id: 'plasma', name: 'Plasma', group: 'trippy', frames: 40, delayMs: 60, draw: (g, t) => {
    const img = g.createImageData(W, H), d = img.data, a = t * TAU;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const v = Math.sin(x / 11 + a) + Math.sin(y / 17 - a) + Math.sin((x + y) / 19 + a) + Math.sin(Math.hypot(x - W / 2, y - H / 2) / 9 - a * 2);
      const i = (y * W + x) * 4;
      d[i] = 128 + 127 * Math.sin(v * Math.PI); d[i + 1] = 128 + 127 * Math.sin(v * Math.PI + 2.1); d[i + 2] = 128 + 127 * Math.sin(v * Math.PI + 4.2); d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  } },
  { id: 'op-art', name: 'Melting Stripes', group: 'trippy', frames: 40, delayMs: 60, draw: (g, t) => {
    for (let y = 0; y < H; y += 2) {
      const off = Math.sin(y / 18 + t * TAU) * 14 + Math.sin(y / 7 - t * TAU * 2) * 4;
      for (let x = -20; x < W + 20; x += 16) {
        g.fillStyle = `hsl(${(x + y) * 1.2 + t * 360} 90% 55%)`;
        g.fillRect(x + off, y, 8, 2);
      }
    }
  } },
  { id: 'mandala', name: 'Mandala Bloom', group: 'trippy', frames: 48, delayMs: 60, draw: (g, t) => {
    bg(g, '#1e1b4b', '#4c1d95');
    g.save(); g.translate(W / 2, H / 2);
    for (let ring = 5; ring >= 1; ring--) {
      const n = ring * 6, len = ring * 13 + Math.sin(t * TAU + ring) * 5;
      for (let i = 0; i < n; i++) {
        g.save(); g.rotate(i * TAU / n + (ring % 2 ? 1 : -1) * t * TAU / n);
        g.fillStyle = `hsla(${ring * 55 + t * 360} 90% 62% / .85)`;
        g.beginPath(); g.ellipse(0, -len, 4 + ring, len * .32, 0, 0, TAU); g.fill(); g.restore();
      }
    }
    g.fillStyle = '#fde047'; g.beginPath(); g.arc(0, 0, 8 + Math.sin(t * TAU * 2) * 2, 0, TAU); g.fill();
    g.restore();
  } },

  // ── Abstract on black ──
  { id: 'warp-stars', name: 'Warp Speed', group: 'noir', frames: 40, delayMs: 50, draw: (g, t) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) {
      const a = rnd(i) * TAU, p = (t + rnd(i + 200)) % 1, z = p * p;
      const r0 = 4 + z * 170, r1 = 4 + Math.max(0, z - .04) * 170;
      g.strokeStyle = `rgba(255,255,255,${.2 + p * .8})`; g.lineWidth = .5 + p * 1.6;
      g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * r1, H / 2 + Math.sin(a) * r1); g.lineTo(W / 2 + Math.cos(a) * r0, H / 2 + Math.sin(a) * r0); g.stroke();
    }
  } },
  { id: 'orbits', name: 'Orbits', group: 'noir', frames: 60, delayMs: 50, draw: (g, t) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W / 2, H / 2);
    glow(g, 0, 0, 30, 'rgba(250,204,21,.5)'); g.fillStyle = '#fde047'; g.beginPath(); g.arc(0, 0, 6, 0, TAU); g.fill();
    [[30, 1, '#38bdf8'], [50, -2, '#f472b6'], [74, 1, '#a3e635'], [98, -1, '#c084fc']].forEach(([r, sp, c], i) => {
      g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1; g.beginPath(); g.ellipse(0, 0, r as number * .62, r as number, i * .4, 0, TAU); g.stroke();
      const a = t * TAU * (sp as number) + i * 1.3, x = Math.cos(a) * (r as number) * .62, y = Math.sin(a) * (r as number);
      const rx = x * Math.cos(i * .4) - y * Math.sin(i * .4), ry = x * Math.sin(i * .4) + y * Math.cos(i * .4);
      glow(g, rx, ry, 10, (c as string) + '88'); g.fillStyle = c as string; g.beginPath(); g.arc(rx, ry, 3.2, 0, TAU); g.fill();
    });
    g.restore();
  } },
  { id: 'lissajous', name: 'Neon Lissajous', group: 'noir', frames: 60, delayMs: 50, draw: (g, t) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const ph = t * TAU;
    for (let k = 0; k < 2; k++) {
      g.strokeStyle = k ? 'rgba(34,211,238,.9)' : 'rgba(34,211,238,.25)'; g.lineWidth = k ? 1.4 : 5;
      g.beginPath();
      for (let i = 0; i <= 400; i++) { const u = i / 400 * TAU; g.lineTo(W / 2 + Math.sin(3 * u + ph) * 54, H / 2 + Math.sin(4 * u) * 96); }
      g.stroke();
    }
    const u = t * TAU * 2; glow(g, W / 2 + Math.sin(3 * u + ph) * 54, H / 2 + Math.sin(4 * u) * 96, 12, 'rgba(255,255,255,.9)');
  } },
  { id: 'digital-rain', name: 'Digital Rain', group: 'noir', frames: 40, delayMs: 60, draw: (g, t) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    g.font = '700 10px ui-monospace, Menlo, monospace'; g.textAlign = 'center'; g.textBaseline = 'top';
    const glyphs = '01アイウエオカキクケコ<>/{}=+*', cols = 13;
    for (let c = 0; c < cols; c++) {
      const speed = 1 + Math.floor(rnd(c) * 2), head = ((t * speed + rnd(c + 50)) % 1) * 34 - 6;
      for (let j = 0; j < 12; j++) {
        const row = Math.floor(head) - j; if (row < 0 || row > 24) continue;
        const ch = glyphs[Math.floor(rnd(c * 31 + row * 7 + Math.floor(t * 8)) * glyphs.length)];
        g.fillStyle = j === 0 ? '#dcfce7' : `rgba(34,197,94,${1 - j / 12})`;
        g.fillText(ch, 6 + c * 10, row * 10);
      }
    }
  } },
  { id: 'wire-cube', name: 'Wireframe Cube', group: 'noir', frames: 60, delayMs: 50, draw: (g, t) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const a = t * TAU, b = t * TAU * 2, s3 = 34;
    const pts = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => [x, y, z])));
    const pr = pts.map(([x, y, z]) => {
      let X = x * Math.cos(a) - z * Math.sin(a), Z = x * Math.sin(a) + z * Math.cos(a);
      const Y = y * Math.cos(b) - Z * Math.sin(b); Z = y * Math.sin(b) + Z * Math.cos(b);
      const k = 3 / (4 + Z); return [W / 2 + X * s3 * k, H / 2 + Y * s3 * k];
    });
    g.strokeStyle = '#f472b6'; g.lineWidth = 1.6; g.shadowColor = '#f472b6'; g.shadowBlur = 8;
    pts.forEach((p, i) => pts.forEach((q, j) => { if (j > i && p.filter((v, k) => v !== q[k]).length === 1) { g.beginPath(); g.moveTo(pr[i][0], pr[i][1]); g.lineTo(pr[j][0], pr[j][1]); g.stroke(); } }));
    g.shadowBlur = 0;
  } },
  { id: 'dot-wave', name: 'Dot Wave', group: 'noir', frames: 48, delayMs: 50, draw: (g, t) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    for (let y = 0; y < 18; y++) for (let x = 0; x < 10; x++) {
      const px = 12 + x * 12.4, py = 16 + y * 12.4, d = Math.hypot(px - W / 2, py - H / 2);
      const k = (Math.sin(d / 12 - t * TAU) + 1) / 2;
      g.fillStyle = `rgba(255,255,255,${.15 + k * .85})`; g.beginPath(); g.arc(px, py, .8 + k * 2.6, 0, TAU); g.fill();
    }
  } },
];

// ── Computer logos ──
// Vector shapes on a 24×24 grid. Apple and Windows paths follow the CC0 Simple Icons set;
// the penguin and the Mac face are drawn for this page.
type Logo = 'apple' | 'mac' | 'windows' | 'linux';
const APPLE = 'M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701';
let paths: Record<string, Path2D> | null = null;
function logoPaths() {
  if (paths) return paths;
  const win = new Path2D();
  for (const [x, y] of [[0, 0], [12.6, 0], [0, 12.6], [12.6, 12.6]]) win.rect(x + .5, y + .5, 10.9, 10.9);
  const mac = new Path2D(); // rounded square
  mac.moveTo(5, 1); mac.arcTo(23, 1, 23, 23, 4); mac.arcTo(23, 23, 1, 23, 4); mac.arcTo(1, 23, 1, 1, 4); mac.arcTo(1, 1, 23, 1, 4); mac.closePath();
  const macLeft = new Path2D(); // the light half, split by a nose profile
  macLeft.moveTo(5, 1); macLeft.lineTo(13.2, 1); macLeft.bezierCurveTo(12.2, 5, 11, 9, 10.2, 13); macLeft.lineTo(12.6, 13);
  macLeft.bezierCurveTo(12.4, 16.5, 12.6, 20, 13.2, 23); macLeft.lineTo(5, 23); macLeft.arcTo(1, 23, 1, 1, 4); macLeft.arcTo(1, 1, 23, 1, 4); macLeft.closePath();
  const tux = new Path2D(); // body
  tux.ellipse(12, 15, 7.6, 8.4, 0, 0, TAU); tux.ellipse(12, 7, 5.2, 5.6, 0, 0, TAU);
  paths = { apple: new Path2D(APPLE), windows: win, mac, macLeft, linux: tux };
  return paths;
}
/** Draws a logo centred on (x, y), `size` px wide. `mono` paints it one colour. */
function logo(g: G, kind: Logo, x: number, y: number, size: number, mono?: string) {
  const p = logoPaths(), k = size / 24;
  g.save(); g.translate(x - size / 2, y - size / 2); g.scale(k, k);
  if (kind === 'apple' || kind === 'windows') { g.fillStyle = mono ?? (kind === 'apple' ? '#1d1d1f' : '#0078d4'); g.fill(p[kind]); }
  if (kind === 'mac') {
    g.fillStyle = mono ?? '#1f6fe5'; g.fill(p.mac);
    if (!mono) { g.fillStyle = '#7cc7ff'; g.fill(p.macLeft); }
    else { g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = .7; g.stroke(p.macLeft); }
    g.strokeStyle = mono ? 'rgba(0,0,0,.55)' : '#0b2a5b'; g.lineWidth = 1.3; g.lineCap = 'round';
    g.beginPath(); g.moveTo(7.5, 6.5); g.lineTo(7.5, 9.5); g.moveTo(16.5, 6.5); g.lineTo(16.5, 9.5); g.stroke();
    g.beginPath(); g.moveTo(6.5, 16); g.quadraticCurveTo(12, 19.5, 17.5, 16); g.stroke();
  }
  if (kind === 'linux') {
    const ink = mono ?? '#111', belly = mono ? 'rgba(0,0,0,.18)' : '#f5f5f5', beak = mono ? 'rgba(0,0,0,.35)' : '#f5a623';
    g.fillStyle = beak; // feet behind the body
    g.beginPath(); g.ellipse(7.6, 22.6, 3.6, 1.6, -.15, 0, TAU); g.ellipse(16.4, 22.6, 3.6, 1.6, .15, 0, TAU); g.fill();
    g.fillStyle = ink; g.fill(p.linux);
    g.fillStyle = belly; g.beginPath(); g.ellipse(12, 16.4, 5.2, 6.4, 0, 0, TAU); g.ellipse(12, 8.4, 3.4, 3, 0, 0, TAU); g.fill();
    g.fillStyle = mono ? 'rgba(0,0,0,.6)' : '#fff'; g.beginPath(); g.ellipse(10.3, 6.2, 1.3, 1.6, 0, 0, TAU); g.ellipse(13.7, 6.2, 1.3, 1.6, 0, 0, TAU); g.fill();
    g.fillStyle = mono ? '#000' : '#111'; g.beginPath(); g.arc(10.6, 6.6, .6, 0, TAU); g.arc(13.4, 6.6, .6, 0, TAU); g.fill();
    g.fillStyle = beak; g.beginPath(); g.moveTo(9.9, 8.6); g.quadraticCurveTo(12, 7.4, 14.1, 8.6); g.quadraticCurveTo(12, 10.6, 9.9, 8.6); g.fill();
  }
  g.restore();
}
/** A light band sweeping across the logo once per loop. */
function sheen(g: G, kind: Logo, x: number, y: number, size: number, t: number, alpha = .55) {
  const p = logoPaths(), k = size / 24, sx = -size + t * size * 3;
  g.save(); g.translate(x - size / 2, y - size / 2); g.scale(k, k); g.clip(p[kind]); g.scale(1 / k, 1 / k);
  const gr = g.createLinearGradient(sx, 0, sx + size * .5, size * .5);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, `rgba(255,255,255,${alpha})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, size, size); g.restore();
}
const LOGO_NAME: Record<Logo, string> = { apple: 'Apple', mac: 'Mac face', windows: 'Windows', linux: 'Linux penguin' };
// Colour backgrounds: two gradient stops whose hue drifts over the loop.
const LOGO_HUE: Record<Logo, [number, number]> = { apple: [280, 200], mac: [205, 250], windows: [200, 220], linux: [35, 15] };
const RAINBOW = ['#61bb46', '#fdb827', '#f5821f', '#e03a3e', '#963d97', '#009ddc'];

function logoSample(kind: Logo, look: 'color' | 'black' | 'white'): Sample {
  const size = kind === 'windows' ? 74 : 84, name = `${LOGO_NAME[kind]} on ${look === 'color' ? 'colour' : look}`;
  return { id: `logo-${kind}-${look}`, name, group: 'os', frames: 48, delayMs: 70, draw: (g, t) => {
    const fy = H / 2 - 6 + Math.sin(t * TAU) * 5;
    if (look === 'color') {
      const [a, b] = LOGO_HUE[kind], d = Math.sin(t * TAU) * 18;
      bg(g, `hsl(${a + d},85%,58%)`, `hsl(${b - d},80%,38%)`);
      const mono = kind === 'apple' || kind === 'windows' ? '#fff' : undefined;
      g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 14; g.shadowOffsetY = 6; logo(g, kind, W / 2, fy, size, mono); g.restore();
      sheen(g, kind, W / 2, fy, size, t);
    } else if (look === 'black') {
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
      const halo = { apple: '#ffffff', mac: '#4aa8ff', windows: '#2b9bff', linux: '#ffc24a' }[kind];
      g.save(); g.shadowColor = halo; g.shadowBlur = 10 + 10 * (.5 + .5 * Math.sin(t * TAU));
      logo(g, kind, W / 2, fy, size, kind === 'apple' ? '#f5f5f7' : undefined); g.restore();
      if (kind === 'linux') { g.save(); g.globalAlpha = .9; logo(g, kind, W / 2, fy, size); g.restore(); }
      sheen(g, kind, W / 2, fy, size, t, .35);
    } else {
      g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.ellipse(W / 2, H / 2 + size / 2 + 8, size * (.36 - Math.sin(t * TAU) * .04), 4, 0, 0, TAU); g.fill();
      logo(g, kind, W / 2, fy, size);
    }
  } };
}
const LOGO_SAMPLES: Sample[] = [
  ...(['apple', 'mac', 'windows', 'linux'] as Logo[]).flatMap((k) => (['color', 'black', 'white'] as const).map((l) => logoSample(k, l))),
  { id: 'logo-apple-rainbow', name: 'Rainbow Apple', group: 'os', frames: 48, delayMs: 70, draw: (g, t) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const size = 84, x = W / 2, y = H / 2 - 6 + Math.sin(t * TAU) * 5, k = size / 24;
    g.save(); g.translate(x - size / 2, y - size / 2); g.scale(k, k); g.clip(logoPaths().apple);
    RAINBOW.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, 2 + i * 22 / 6, 24, 22 / 6 + .1); });
    g.restore(); sheen(g, 'apple', x, y, size, t, .4);
  } },
  { id: 'logo-windows-classic', name: 'Four-colour Windows', group: 'os', frames: 48, delayMs: 70, draw: (g, t) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    const size = 74, y = H / 2 - 6, k = size / 24;
    ['#f25022', '#7fba00', '#00a4ef', '#ffb900'].forEach((c, i) => {
      const lift = Math.max(0, Math.sin((t - i / 4) * TAU)) * 6;
      g.fillStyle = c; g.fillRect(W / 2 - size / 2 + ((i % 2) * 12.6 + .5) * k, y - size / 2 + (Math.floor(i / 2) * 12.6 + .5) * k - lift, 10.9 * k, 10.9 * k);
    });
  } },
];
SAMPLES.push(...LOGO_SAMPLES);

// ── Keyboard scenes, pixel art and symbols ──
// Pixel art: each sprite is rows of palette letters ('.' is empty), drawn as solid squares.
function pix(g: G, rows: string[], pal: Record<string, string>, x: number, y: number, s: number) {
  rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = pal[r[i]]; if (c) { g.fillStyle = c; g.fillRect(Math.round(x + i * s), Math.round(y + j * s), s, s); } } });
}
const CAT = [
  '..........b..b..',
  '.........bbbbbb.',
  '.........bwbbwb.',
  '..bbbbbbbbbbpbb.',
  '.bbbbbbbbbbbbbb.',
  'bbbbbbbbbbbbbbb.',
  'bbbbbbbbbbbbbbb.',
  'bbbbbbbbbbbbbb..',
  '.bbbbbbbbbbbb...',
  'tttt............',
];
const SHIP = [
  '.....ww.....',
  '....wwww....',
  '....wbbw....',
  '...wwbbww...',
  '...wwwwww...',
  '..wwwwwwww..',
  '.rwwwwwwwwr.',
  'rrwwwwwwwwrr',
  'rr.ww..ww.rr',
  '....o..o....',
];
const CUP = [
  '.wwwwwwwww...',
  '.wcccccccw...',
  '.wwwwwwwwwww.',
  '.wwwwwwwwww.w',
  '.wwwwwwwwww.w',
  '.wwwwwwwwwww.',
  '.wwwwwwwww...',
  '..wwwwwww....',
  'sssssssssss..',
];
const HEART = [
  '.rr...rr.',
  'rwrr.rrrr',
  'rwrrrrrrr',
  'rrrrrrrrr',
  '.rrrrrrr.',
  '..rrrrr..',
  '...rrr...',
  '....r....',
];
/** A small pixel 'z' that drifts up and fades. */
function zee(g: G, x: number, y: number, s: number, a: number) {
  g.globalAlpha = a; pix(g, ['ppp', '..p', '.p.', 'p..', 'ppp'], { p: '#c4b5fd' }, x, y, s); g.globalAlpha = 1;
}
function starPath(g: G, x: number, y: number, r: number) {
  g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); }
  g.closePath();
}
function heartPath(g: G, x: number, y: number, r: number) {
  g.beginPath(); g.moveTo(x, y + r * .9);
  g.bezierCurveTo(x - r * 1.5, y - r * .1, x - r * .9, y - r * 1.2, x, y - r * .45);
  g.bezierCurveTo(x + r * .9, y - r * 1.2, x + r * 1.5, y - r * .1, x, y + r * .9); g.closePath();
}
/** A big glowing symbol on black that breathes once per loop. */
function glowSymbol(id: string, name: string, color: string, paint: (g: G, k: number) => void): Sample {
  return { id, name, group: 'symbols', frames: 40, delayMs: 80, draw: (g, t) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const k = .5 + .5 * Math.sin(t * TAU);
    g.save(); g.shadowColor = color; g.shadowBlur = 8 + 16 * k; g.fillStyle = color; g.strokeStyle = color; paint(g, k); g.restore();
  } };
}
const SYM_FONT = '"SF Pro Display","Segoe UI Symbol","Apple Symbols","Noto Sans Symbols 2",system-ui,sans-serif';

const EXTRA_SAMPLES: Sample[] = [
  { id: 'slow-press', name: 'Slow Press', frames: 40, delayMs: 60, draw: (g, t) => {
    bg(g, '#111827', '#030712');
    const p = ease(Math.max(0, Math.sin(t * TAU))), r = 30 + p * 40;
    g.strokeStyle = `rgba(248,113,113,${.6 * p})`; g.lineWidth = 3; g.beginPath(); g.arc(W / 2, H / 2, r, 0, TAU); g.stroke();
    key(g, W / 2, H / 2, 72, 66, 'Esc', '#f87171', p, 20);
  } },
  { id: 'switch', name: 'Inside a Switch', frames: 40, delayMs: 60, draw: (g, t) => {
    bg(g, '#0f172a', '#1e1b4b');
    const p = ease(Math.max(0, Math.sin(t * TAU))) * 26, cx = W / 2;
    g.fillStyle = '#334155'; rr(g, cx - 46, 150, 92, 46, 6); g.fill();               // bottom housing
    g.strokeStyle = '#facc15'; g.lineWidth = 3; g.beginPath();                        // spring
    const top = 118 + p, bot = 176, n = 7;
    for (let i = 0; i <= n; i++) g.lineTo(cx + (i % 2 ? 14 : -14), top + (bot - top) * i / n);
    g.stroke();
    g.fillStyle = '#ef4444'; rr(g, cx - 9, 70 + p, 18, 52, 3); g.fill();            // stem
    rr(g, cx - 20, 70 + p, 40, 9, 3); g.fill(); rr(g, cx - 4, 58 + p, 8, 20, 2); g.fill();
    g.fillStyle = 'rgba(148,163,184,.35)'; rr(g, cx - 50, 96, 100, 60, 8); g.fill(); // clear top housing
    g.strokeStyle = 'rgba(226,232,240,.6)'; g.lineWidth = 1.5; rr(g, cx - 50, 96, 100, 60, 8); g.stroke();
    txt(g, p > 22 ? 'thock' : '', cx, 222, 18, '#fde68a', 800);
  } },
  { id: 'key-ripple', name: 'Key Ripple', frames: 48, delayMs: 60, draw: (g, t) => {
    g.fillStyle = '#05050a'; g.fillRect(0, 0, W, H);
    for (let y = 0; y < 11; y++) for (let x = 0; x < 6; x++) {
      const px = 13 + x * 22, py = 12 + y * 21.5, d = Math.hypot(px - W / 2, py - H / 2);
      const k = Math.max(0, Math.sin(d / 18 - t * TAU));
      g.fillStyle = `hsl(${(d * 2 + t * 360) % 360},85%,${12 + k * 50}%)`; rr(g, px - 9, py - 8 + k * 2, 18, 16, 4); g.fill();
    }
  } },

  { id: 'pixel-cat', name: 'Sleepy Cat', group: 'pixel', frames: 40, delayMs: 100, draw: (g, t) => {
    g.fillStyle = '#1e1b4b'; g.fillRect(0, 0, W, H);
    pix(g, ['...yy..', '..y....', '..y....', '...yy..'], { y: '#fde68a' }, 96, 22, 4);   // moon
    for (let i = 0; i < 12; i++) { g.fillStyle = `rgba(255,255,255,${.3 + .6 * (Math.sin(t * TAU + i) > .6 ? 1 : 0)})`; g.fillRect(Math.round(rnd(i) * 120) + 6, Math.round(rnd(i + 9) * 90) + 6, 3, 3); }
    g.fillStyle = '#7c2d12'; g.fillRect(10, 176, 115, 10);                            // shelf
    const breathe = Math.sin(t * TAU) > 0 ? 0 : 1;
    pix(g, CAT, { b: '#f97316', w: '#1c1917', p: '#fda4af', t: '#ea580c' }, 20, 128 + breathe * 2, 6);
    for (let i = 0; i < 3; i++) { const u = (t + i / 3) % 1; zee(g, 96 + u * 14, 118 - u * 70, 3, 1 - u); }
  } },
  { id: 'pixel-ship', name: 'Pixel Rocket', group: 'pixel', frames: 32, delayMs: 60, draw: (g, t) => {
    g.fillStyle = '#020617'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) { const y = (rnd(i + 3) * H + t * H * (1 + (i % 3))) % H; g.fillStyle = i % 3 ? '#475569' : '#e2e8f0'; g.fillRect(Math.round(rnd(i) * 130), Math.round(y), 3, 3 + (i % 3) * 3); }
    const f = Math.floor(t * 8) % 2;
    pix(g, SHIP, { w: '#e2e8f0', b: '#38bdf8', r: '#ef4444', o: '#f59e0b' }, 31, 84, 6);
    pix(g, f ? ['oyyo', '.oo.', '.o..'] : ['oyyo', 'oyyo', '.oo.', '..o.'], { o: '#f97316', y: '#fde047' }, 55, 144, 6);
  } },
  { id: 'pixel-coffee', name: 'Coffee Break', group: 'pixel', frames: 32, delayMs: 90, draw: (g, t) => {
    g.fillStyle = '#292524'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) {
      const ph = t * TAU + j * .8 + i * 2, x = 34 + i * 18 + Math.round(Math.sin(ph) * 1.5) * 4, y = 120 - j * 10 - ((t * 60 + i * 20) % 10);
      g.fillStyle = `rgba(231,229,228,${.15 + .1 * (6 - j) / 6})`; g.fillRect(x, Math.round(y), 6, 6);
    }
    pix(g, CUP, { w: '#f5f5f4', c: '#78350f', s: '#a8a29e' }, 25, 132, 7);
  } },
  { id: 'pixel-heart', name: 'Pixel Heart', group: 'pixel', frames: 24, delayMs: 60, draw: (g, t) => {
    g.fillStyle = '#0a0a0a'; g.fillRect(0, 0, W, H);
    const beat = t < .15 || (t > .3 && t < .42) ? 13 : 11, w = 9 * beat;
    pix(g, HEART, { r: '#ef4444', w: '#fecaca' }, Math.round((W - w) / 2), Math.round(H / 2 - 4 * beat), beat);
  } },

  glowSymbol('sym-cmd', 'Command', '#60a5fa', (g, k) => { g.font = `300 ${100 + k * 6}px ${SYM_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('⌘', W / 2, H / 2); }),
  glowSymbol('sym-opt', 'Option', '#34d399', (g, k) => { g.font = `300 ${140 + k * 8}px ${SYM_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('⌥', W / 2, H / 2); }),
  glowSymbol('sym-moon', 'Moon', '#fde68a', (g) => {
    g.beginPath(); g.arc(W / 2, H / 2, 44, 0, TAU); g.fill();
    g.shadowBlur = 0; g.fillStyle = '#000'; g.beginPath(); g.arc(W / 2 + 22, H / 2 - 16, 40, 0, TAU); g.fill();
  }),
  glowSymbol('sym-heart', 'Heart', '#f43f5e', (g, k) => { heartPath(g, W / 2, H / 2 + 6, 40 + k * 4); g.fill(); }),
  glowSymbol('sym-star', 'Star', '#facc15', (g, k) => { g.translate(W / 2, H / 2); g.rotate(k * .3); starPath(g, 0, 0, 52); g.fill(); }),
];

SAMPLES.unshift(...EXTRA_SAMPLES.filter((x) => !x.group));
SAMPLES.push(...EXTRA_SAMPLES.filter((x) => x.group));

// ── Code, games and AI (abstract, no characters) ──
const CODE_COLORS = ['#c084fc', '#60a5fa', '#34d399', '#fbbf24', '#f472b6', '#94a3b8'];
const TECH_SAMPLES: Sample[] = [
  { id: 'code-scroll', name: 'Code Scroll', group: 'tech', frames: 48, delayMs: 60, draw: (g, t) => {
    g.fillStyle = '#0d1117'; g.fillRect(0, 0, W, H);
    const lh = 10, n = 30, off = t * n * lh;
    for (let i = 0; i < n + 26; i++) {
      const y = i * lh - (off % (n * lh)) + 6, k = i % n;
      if (y < -lh || y > H) continue;
      g.fillStyle = '#30363d'; g.fillRect(6, y, 8, 5);                                // line number
      let x = 20 + (Math.floor(rnd(k + 7) * 4)) * 8;                                  // indent
      const parts = 1 + Math.floor(rnd(k) * 4);
      for (let j = 0; j < parts && x < W - 8; j++) { const w = 8 + rnd(k * 5 + j) * 30; g.fillStyle = CODE_COLORS[Math.floor(rnd(k * 3 + j) * 6)]; rr(g, x, y, Math.min(w, W - 6 - x), 5, 2); g.fill(); x += w + 4; }
    }
    if (Math.floor(t * 8) % 2) { g.fillStyle = '#e6edf3'; g.fillRect(W - 20, H - 24, 7, 12); }
  } },
  { id: 'prompt', name: 'Blinking Prompt', group: 'tech', frames: 24, delayMs: 80, draw: (g, t) => {
    g.fillStyle = '#020a05'; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 3) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, y, W, 1); }   // scanlines
    g.save(); g.shadowColor = '#22c55e'; g.shadowBlur = 14; g.fillStyle = '#4ade80';
    g.font = `800 64px ui-monospace, Menlo, monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('>', W / 2 - 22, H / 2);
    if (t < .5) g.fillRect(W / 2 + 4, H / 2 + 18, 34, 9);
    g.restore();
  } },
  { id: 'brackets', name: 'Curly Braces', group: 'tech', frames: 40, delayMs: 70, draw: (g, t) => {
    bg(g, '#1e1b4b', '#0f172a');
    const k = .5 + .5 * Math.sin(t * TAU), gap = 18 + k * 14;
    g.save(); g.shadowColor = '#a78bfa'; g.shadowBlur = 12; g.fillStyle = '#ddd6fe';
    g.font = `300 96px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('{', W / 2 - gap, H / 2 - 6); g.fillText('}', W / 2 + gap, H / 2 - 6);
    g.fillStyle = '#f0abfc'; g.beginPath(); g.arc(W / 2, H / 2, 3 + k * 4, 0, TAU); g.fill(); g.restore();
  } },
  { id: 'git-graph', name: 'Branches', group: 'tech', frames: 48, delayMs: 70, draw: (g, t) => {
    g.fillStyle = '#0b0f14'; g.fillRect(0, 0, W, H);
    const lanes = [38, 68, 98], col = ['#60a5fa', '#f472b6', '#34d399'], step = 40, off = t * step * 3;
    g.lineWidth = 4; g.lineCap = 'round';
    for (let L = 0; L < 3; L++) { g.strokeStyle = col[L]; g.globalAlpha = L ? .9 : 1; g.beginPath(); g.moveTo(lanes[L], 0); g.lineTo(lanes[L], H); g.stroke(); }
    g.globalAlpha = 1;
    for (let i = -1; i < 9; i++) {
      const y = i * step + (off % (step * 3)) - step, L = ((i % 3) + 3) % 3;
      if (L) { g.strokeStyle = col[L]; g.beginPath(); g.moveTo(lanes[0], y - 30); g.bezierCurveTo(lanes[0], y - 12, lanes[L], y - 18, lanes[L], y); g.stroke(); }
      g.fillStyle = '#0b0f14'; g.strokeStyle = col[L]; g.lineWidth = 3; g.beginPath(); g.arc(lanes[L], y, 6, 0, TAU); g.fill(); g.stroke(); g.lineWidth = 4;
    }
  } },
  { id: 'xp-bar', name: 'Level Up', group: 'tech', frames: 40, delayMs: 60, draw: (g, t) => {
    bg(g, '#18181b', '#09090b');
    const fill = Math.min(1, t / .75), done = t > .75;
    txt(g, done ? 'LEVEL UP' : 'XP', W / 2, 92, done ? 24 : 18, done ? '#fde047' : '#a1a1aa', 900);
    g.fillStyle = '#27272a'; rr(g, 14, 116, W - 28, 18, 9); g.fill();
    const gr = g.createLinearGradient(14, 0, W - 14, 0); gr.addColorStop(0, '#22d3ee'); gr.addColorStop(1, '#a855f7');
    g.fillStyle = gr; rr(g, 14, 116, Math.max(18, (W - 28) * fill), 18, 9); g.fill();
    if (done) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = 20 + (t - .75) * 200; g.fillStyle = '#fde047'; g.fillRect(W / 2 + Math.cos(a) * r, 125 + Math.sin(a) * r, 3, 3); }
    for (let i = 0; i < 5; i++) pix(g, ['.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..'], { r: i < 3 + (done ? 2 : 0) ? '#ef4444' : '#3f3f46' }, 14 + i * 22, 160, 3);
  } },
  { id: 'pixel-hills', name: '8-bit Hills', group: 'tech', frames: 48, delayMs: 70, draw: (g, t) => {
    g.fillStyle = '#38bdf8'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fef08a'; g.fillRect(90, 26, 20, 20);
    const layer = (base: number, amp: number, speed: number, color: string, seed: number) => {
      g.fillStyle = color;
      for (let x = 0; x < W; x += 5) { const u = x + t * speed * 135; const h = base - Math.round((Math.sin(u / 23 + seed) * amp + Math.sin(u / 9 + seed * 2) * amp * .3) / 5) * 5; g.fillRect(x, h, 5, H - h); }
    };
    layer(150, 26, 1, '#6366f1', 1); layer(185, 18, 2, '#16a34a', 4); layer(215, 8, 3, '#854d0e', 7);
  } },
  { id: 'neural-net', name: 'Neural Net', group: 'tech', frames: 48, delayMs: 60, draw: (g, t) => {
    g.fillStyle = '#05010f'; g.fillRect(0, 0, W, H);
    const layers = [3, 5, 5, 2].map((n, L) => Array.from({ length: n }, (_, i) => [20 + L * 32, H / 2 + (i - (n - 1) / 2) * 34] as [number, number]));
    for (let L = 0; L < 3; L++) for (const a of layers[L]) for (const b of layers[L + 1]) {
      g.strokeStyle = 'rgba(167,139,250,.18)'; g.lineWidth = 1; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    }
    const phase = (t * 3) % 1, L = Math.floor(t * 3);
    for (const a of layers[L]) for (const b of layers[L + 1]) { g.fillStyle = '#e9d5ff'; g.beginPath(); g.arc(a[0] + (b[0] - a[0]) * phase, a[1] + (b[1] - a[1]) * phase, 1.8, 0, TAU); g.fill(); }
    layers.forEach((ns, i) => ns.forEach(([x, y], j) => {
      const lit = i === L + 1 && phase > .8 || (i === L && phase < .2) ? 1 : .35 + .2 * rnd(i * 9 + j);
      g.save(); g.shadowColor = '#a78bfa'; g.shadowBlur = 12 * lit; g.fillStyle = `rgba(196,181,253,${lit})`; g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill(); g.restore();
    }));
  } },
  { id: 'ai-sparkle', name: 'Sparkle', group: 'tech', frames: 48, delayMs: 60, draw: (g, t) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const spark = (x: number, y: number, r: number, rot: number, a: number) => {
      g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha = a; g.beginPath();
      for (let i = 0; i < 4; i++) { const q = i * Math.PI / 2; g.quadraticCurveTo(Math.cos(q + Math.PI / 4) * r * .12, Math.sin(q + Math.PI / 4) * r * .12, Math.cos(q + Math.PI / 2) * r, Math.sin(q + Math.PI / 2) * r); }
      g.closePath(); g.fill(); g.restore();
    };
    const gr = g.createLinearGradient(20, 60, 115, 180); gr.addColorStop(0, `hsl(${200 + Math.sin(t * TAU) * 30},90%,65%)`); gr.addColorStop(1, `hsl(${290 + Math.sin(t * TAU) * 30},85%,65%)`);
    g.fillStyle = gr; g.shadowColor = '#c4b5fd'; g.shadowBlur = 16;
    spark(W / 2 - 6, H / 2 + 8, 48 + Math.sin(t * TAU) * 4, 0, 1);
    spark(W / 2 + 34, H / 2 - 42, 16, 0, .4 + .6 * Math.abs(Math.sin(t * TAU + 1)));
    spark(W / 2 + 30, H / 2 + 52, 10, 0, .4 + .6 * Math.abs(Math.sin(t * TAU + 2.5)));
    g.shadowBlur = 0;
  } },
  { id: 'thinking', name: 'Thinking…', group: 'tech', frames: 30, delayMs: 60, draw: (g, t) => {
    bg(g, '#0f172a', '#020617');
    g.fillStyle = '#1e293b'; rr(g, 16, 96, W - 32, 50, 25); g.fill();
    g.beginPath(); g.moveTo(30, 140); g.lineTo(22, 160); g.lineTo(46, 144); g.fill();
    for (let i = 0; i < 3; i++) { const b = Math.max(0, Math.sin((t - i * .15) * TAU)); g.fillStyle = `rgba(226,232,240,${.4 + .6 * b})`; g.beginPath(); g.arc(46 + i * 21, 121 - b * 7, 6, 0, TAU); g.fill(); }
  } },
];
SAMPLES.push(...TECH_SAMPLES);

// ── Your name ── (made on the fly from what the visitor types)
export const NAME_KEY = 'kbwd.screenName';
/** Lines of text, as big as fits in a w × h box. */
function fitLines(g: G, lines: string[], max: number, w: number, h: number) {
  let size = max;
  const widest = () => Math.max(...lines.map((l) => g.measureText(l).width));
  g.font = `900 ${size}px ${SANS}`;
  while ((widest() > w || size * lines.length * 1.05 > h) && size > 12) g.font = `900 ${--size}px ${SANS}`;
  return size;
}
/** Paints the name as large as it fits. One word that would come out small runs up the
 *  screen instead, using the 240 px height. */
function nameText(g: G, text: string, max: number, paint: (line: string, y: number) => void) {
  const lines = text.trim().split(/\s+/).slice(0, 3);
  let size = fitLines(g, lines, max, W - 14, H - 30), turn = false;
  if (lines.length === 1 && size < 44) { const s2 = fitLines(g, lines, 110, H - 24, W - 20); turn = s2 > size; size = turn ? s2 : fitLines(g, lines, max, W - 14, H - 30); }
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
  if (turn) { g.translate(W / 2, H / 2); g.rotate(-Math.PI / 2); g.translate(-W / 2, -H / 2); }
  lines.forEach((l, i) => paint(l, H / 2 + (i - (lines.length - 1) / 2) * size * 1.05));
  g.restore();
}
export function nameSamples(raw: string): Sample[] {
  const text = (raw.trim() || 'S75').slice(0, 24);
  return [
    { id: 'name-neon', name: `${text}: neon`, group: 'name', frames: 40, delayMs: 70, draw: (g, t) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
      const k = .5 + .5 * Math.sin(t * TAU);
      g.save(); g.shadowColor = '#e879f9'; g.shadowBlur = 8 + 14 * k; g.fillStyle = '#fdf4ff';
      nameText(g, text, 72, (l, y) => g.fillText(l, W / 2, y)); g.restore();
    } },
    { id: 'name-gradient', name: `${text}: colour`, group: 'name', frames: 48, delayMs: 70, draw: (g, t) => {
      const h = t * 360; bg(g, `hsl(${h},80%,55%)`, `hsl(${h + 70},80%,35%)`);
      g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 10; g.shadowOffsetY = 4; g.fillStyle = '#fff';
      nameText(g, text, 72, (l, y) => g.fillText(l, W / 2, y + Math.sin(t * TAU) * 4)); g.restore();
    } },
    { id: 'name-outline', name: `${text}: outline`, group: 'name', frames: 40, delayMs: 60, draw: (g, t) => {
      g.fillStyle = '#0b0b0f'; g.fillRect(0, 0, W, H);
      g.lineJoin = 'round';
      nameText(g, text, 72, (l, y) => {
        g.lineWidth = 3; g.strokeStyle = '#0ea5e9'; g.strokeText(l, W / 2, y);
        g.lineWidth = 3; g.strokeStyle = '#e0f2fe'; g.setLineDash([14, 50]); g.lineDashOffset = -t * 64; g.strokeText(l, W / 2, y); g.setLineDash([]);
      });
    } },
  ];
}

/** Renders a sample to frames at the screen's native size. */
export function renderSample(s: Sample): RgbaFrame[] {
  const c = new OffscreenCanvas(W, H), g = c.getContext('2d', { willReadFrequently: true })!;
  const out: RgbaFrame[] = [];
  for (let i = 0; i < s.frames; i++) {
    g.clearRect(0, 0, W, H);
    s.draw(g, i / s.frames);
    out.push({ rgba: g.getImageData(0, 0, W, H).data, delayMs: s.delayMs });
  }
  return out;
}

/** The sample as a GIF file, ready to feed into prepare() like any upload. */
export function sampleFile(s: Sample): File {
  return new File([encodeGif(renderSample(s), W, H) as BlobPart], `${s.id}.gif`, { type: 'image/gif' });
}
