// Twenty original keyboard-pun animations, drawn in the browser at the screen's
// native 135×240. No downloads and no third-party GIFs, so there's nothing to license
// and the page keeps working offline. Emoji use the visitor's own system font.
import { SCREEN_H as H, SCREEN_W as W } from '../protocol/s75pro/screen';
import { encodeGif } from './gif';
import type { RgbaFrame } from './types';

export type G = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Draw = (g: G, t: number) => void; // t: 0 → 1 over one loop

export interface Sample { id: string; name: string; frames: number; delayMs: number; draw: Draw }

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

export const SAMPLES: Sample[] = [
  { id: 'shift-happens', name: 'Shift Happens', frames: 24, delayMs: 50, draw: (g, t) => {
    bg(g, '#1e3a8a', '#7c3aed');
    const dx = Math.sin(t * TAU) * 28;
    for (let i = 0; i < 3; i++) key(g, W / 2 + dx * (1 - i * .3) - i * 0, 120, 100, 50, '⇧ Shift', '#e0e7ff', 0, 15);
    key(g, W / 2 + dx, 120, 100, 50, '⇧ Shift', '#fbbf24', 0, 15);
    cap(g, 'SHIFT', 40, 30); cap(g, 'HAPPENS', 200, 26, '#fde047');
  } },
  { id: 'ctrl-alt-delight', name: 'Ctrl Alt Delight', frames: 30, delayMs: 60, draw: (g, t) => {
    bg(g, '#831843', '#f472b6');
    const k = Math.floor(t * 4);
    key(g, 30, 110, 44, 40, 'Ctrl', '#f5f5f7', k >= 1 ? 1 : 0, 12);
    key(g, 70, 110, 36, 40, 'Alt', '#f5f5f7', k >= 2 ? 1 : 0, 12);
    key(g, 108, 110, 40, 40, 'Del', '#fb7185', k >= 3 ? 1 : 0, 12);
    if (k >= 3) for (let i = 0; i < 8; i++) emo(g, '✨', W / 2 + Math.cos(i + t * 9) * 55, 110 + Math.sin(i * 2 + t * 9) * 50, 14);
    cap(g, 'CTRL + ALT +', 44, 18); cap(g, k >= 3 ? 'DELIGHT' : '…', 180, 30, '#fde047');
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
  { id: 'any-key', name: 'Where\'s the Any Key?', frames: 36, delayMs: 60, draw: (g, t) => {
    bg(g, '#0f172a', '#334155');
    const labels = ['Q', 'W', 'E', 'A', 'S', 'D', 'Z', 'X', 'C'];
    labels.forEach((l, i) => key(g, 30 + (i % 3) * 38, 100 + Math.floor(i / 3) * 38, 32, 30, l, '#e2e8f0', 0, 12));
    const a = t * TAU; emo(g, '🔍', W / 2 + Math.cos(a) * 34, 138 + Math.sin(a * 2) * 30, 30);
    cap(g, 'PRESS ANY KEY', 36, 16, '#38bdf8'); cap(g, 'WHERE\'S THE', 196, 15); cap(g, 'ANY KEY?!', 220, 20, '#fde047');
  } },
  { id: 'backspace', name: 'Backspace to Reality', frames: 40, delayMs: 70, draw: (g, t) => {
    g.fillStyle = '#0b1020'; g.fillRect(0, 0, W, H);
    const msg = 'I WILL FINISH THIS TODAY', n = t < .45 ? msg.length : Math.max(0, Math.round(msg.length * (1 - (t - .45) / .4)));
    g.font = `700 14px ui-monospace, Menlo, monospace`; g.fillStyle = '#4ade80'; g.textAlign = 'left'; g.textBaseline = 'top';
    const rows = ['I WILL', 'FINISH THIS', 'TODAY'];
    let left = n, last = 0, lastW = 0;
    rows.forEach((r, i) => {
      const part = r.slice(0, Math.max(0, left)); left -= r.length + 1;
      if (part) { g.fillText(part, 10, 30 + i * 20); last = i; lastW = g.measureText(part).width; }
    });
    if (Math.floor(t * 12) % 2) g.fillRect(10 + lastW + 2, 30 + last * 20, 8, 16);
    key(g, W / 2, 150, 104, 40, '⌫ Backspace', '#94a3b8', t > .45 && t < .85 ? Math.floor(t * 30) % 2 : 0, 13);
    cap(g, 'BACKSPACE TO', 200, 15); cap(g, 'REALITY', 222, 20, '#f472b6');
  } },
  { id: 'no-keys-given', name: 'No Keys Given', frames: 30, delayMs: 50, draw: (g, t) => {
    bg(g, '#fef3c7', '#f59e0b');
    'ASDFGHJKL'.split('').forEach((l, i) => { const y = ((t + rnd(i)) % 1) * (H + 60) - 30; key(g, 18 + rnd(i + 4) * 100, y, 26, 24, l, '#ffffff', 0, 11); });
    emo(g, '🤷', W / 2, 120, 64);
    cap(g, 'NO KEYS', 36, 26); cap(g, 'GIVEN', 205, 28, '#fff');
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
  { id: 'insert-coin', name: 'Insert Coin', frames: 30, delayMs: 50, draw: (g, t) => {
    bg(g, '#18181b', '#3f3f46'); stars(g, t, 12);
    const y = 40 + ease(t * 1.4) * 80;
    if (t < .7) emo(g, '🪙', W / 2, y, 26, t * TAU * 3);
    key(g, W / 2, 150, 60, 44, 'Ins', '#facc15', t > .7 && t < .8 ? 1 : 0, 16);
    cap(g, t > .72 ? 'PLAYER 1 READY' : 'INSERT COIN', 210, 16, t > .72 ? '#4ade80' : '#facc15');
  } },
  { id: 'type-a', name: 'Type A Personality', frames: 24, delayMs: 50, draw: (g, t) => {
    bg(g, '#f1f5f9', '#94a3b8');
    key(g, W / 2, 120, 64, 60, 'A', '#2563eb', Math.floor(t * 12) % 2, 30);
    emo(g, '💼', 30, 180, 22); emo(g, '📈', 105, 180, 22); emo(g, '☕', 68, 182, 20, Math.sin(t * TAU * 4) * .1);
    cap(g, 'TOTALLY A', 36, 18); cap(g, 'TYPE A', 62, 26, '#bfdbfe'); cap(g, 'PERSONALITY', 220, 16);
  } },
  { id: 'clickbait', name: 'Clickbait', frames: 30, delayMs: 50, draw: (g, t) => {
    bg(g, '#082f49', '#0ea5e9');
    const y = 200 - ease((t - .2) / .6) * 110;
    g.strokeStyle = '#e2e8f0'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(W / 2 + 30, 0); g.lineTo(W / 2 + 30, y - 22); g.stroke();
    emo(g, '🪝', W / 2 + 30, y - 22, 16);
    key(g, W / 2 + 30, y, 40, 34, 'Click', '#f97316', 0, 11);
    emo(g, '🎣', 30, 40, 34);
    g.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 4; i++) g.fillRect(0, 190 + i * 12 + Math.sin(t * TAU + i) * 2, W, 2);
    cap(g, 'TOTAL', 88, 16); cap(g, 'CLICKBAIT', 112, 22, '#fde047');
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
];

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
