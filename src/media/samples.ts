// Original keyboard puns, memes and roasts, drawn in the browser at the screen's
// native 135×240. The roasts poke at generic habits, not named companies, and the
// game/TV memes parody catchphrases with our own keycaps and emoji (no characters,
// logos or screenshots). No downloads and no third-party GIFs, so there's nothing to license
// and the page keeps working offline. Emoji use the visitor's own system font.
import { SCREEN_H as H, SCREEN_W as W } from '../protocol/s75pro/screen';
import { encodeGif } from './gif';
import type { RgbaFrame } from './types';

export type G = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Draw = (g: G, t: number) => void; // t: 0 → 1 over one loop

export type SampleGroup = 'puns' | 'brands' | 'membrane' | 'popculture';
export const SAMPLE_GROUPS: [SampleGroup, string][] = [['puns', 'Puns and memes'], ['brands', 'Roasting big keyboard brands'], ['membrane', 'Roasting membrane keyboards'], ['popculture', 'Game and TV memes']];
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
/** A swinging price tag. */
function priceTag(g: G, x: number, y: number, s: string, rot: number) {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.strokeStyle = '#e5e7eb'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -18); g.lineTo(0, -4); g.stroke();
  g.fillStyle = '#fef08a'; rr(g, -26, -4, 52, 26, 5); g.fill();
  g.fillStyle = '#1d1d1f'; g.beginPath(); g.arc(0, 2, 2.5, 0, TAU); g.fill();
  txt(g, s, 0, 13, 13, '#b91c1c', 900); g.restore();
}
function bar(g: G, x: number, y: number, w: number, h: number, p: number, fg: string) {
  g.fillStyle = 'rgba(255,255,255,.18)'; rr(g, x, y, w, h, h / 2); g.fill();
  g.fillStyle = fg; rr(g, x, y, Math.max(h, w * p), h, h / 2); g.fill();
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
  { id: 'wallet', name: 'Me vs My Wallet', frames: 30, delayMs: 60, draw: (g, t) => {
    bg(g, '#1c1917', '#44403c');
    cap(g, 'ME: JUST ONE', 26, 15); cap(g, 'MORE KEYBOARD', 46, 15);
    for (let i = 0; i < 4; i++) { const p = (t + i / 4) % 1; emo(g, '⌨️', 20 + p * 100, 80 + Math.sin(p * TAU) * 10, 20, p * 3); }
    cap(g, 'MY WALLET:', 130, 16, '#fca5a5');
    emo(g, '👛', W / 2 - 18, 185, 38, Math.sin(t * TAU * 6) * .12); emo(g, '💀', W / 2 + 24, 182, 30);
    emo(g, '💧', W / 2 - 30, 168 + (t * 40) % 30, 10);
  } },
  { id: 'endgame', name: 'My Endgame Keyboard', frames: 40, delayMs: 70, draw: (g, t) => {
    bg(g, '#0b1020', '#312e81');
    const n = 1 + Math.floor(t * 8);
    key(g, W / 2, 120, 90, 56, `#${n}`, `#${['f87171', 'fb923c', 'facc15', '4ade80', '22d3ee', '60a5fa', 'a78bfa', 'f472b6'][n - 1]}`, 0, 22);
    cap(g, 'MY ENDGAME', 36, 20); cap(g, 'KEYBOARD', 60, 20, '#fde047');
    cap(g, n > 6 ? 'THIS ONE FOR SURE' : 'FINAL ONE. REALLY.', 205, 13, '#c7d2fe');
  } },
  { id: 'lube', name: 'Lubed and Loving It', frames: 24, delayMs: 50, draw: (g, t) => {
    bg(g, '#ecfeff', '#38bdf8');
    emo(g, '🖌️', 40 + Math.sin(t * TAU) * 20, 70, 34, Math.sin(t * TAU) * .4);
    for (let i = 0; i < 3; i++) key(g, 30 + i * 38, 140, 32, 30, ['J', 'K', 'L'][i], '#ffffff', 0, 13);
    for (let i = 0; i < 5; i++) emo(g, '✨', 15 + rnd(i) * 105, 110 + rnd(i + 3) * 60, 10, 0, 1, 1, .4 + .6 * Math.abs(Math.sin(t * TAU * 2 + i)));
    cap(g, '3 HOURS. 87 SWITCHES.', 200, 13, '#fff'); cap(g, 'WORTH IT', 224, 22);
  } },

  // ── Roasting big keyboard brands (generic, no names) ──
  { id: 'rgb-tax', name: 'The RGB Tax', group: 'brands', frames: 30, delayMs: 50, draw: (g, t) => {
    bg(g, '#0a0a0a', '#262626');
    key(g, W / 2, 120, 84, 50, 'RGB', `#${[0xef4444, 0xf59e0b, 0x22c55e, 0x3b82f6, 0xa855f7][Math.floor(t * 10) % 5].toString(16).padStart(6, '0')}`, 0, 18);
    priceTag(g, W / 2 + 34, 70, `$${149 + Math.floor(t * 6) * 25}`, Math.sin(t * TAU * 2) * .25);
    cap(g, 'THE RGB TAX', 30, 20, '#fde047');
    cap(g, '+40 FPS*', 186, 22, '#4ade80'); cap(g, '*NOT HOW FPS WORKS', 214, 11, '#d4d4d8');
  } },
  { id: 'bloatware', name: '2 GB to Change a Color', group: 'brands', frames: 40, delayMs: 70, draw: (g, t) => {
    bg(g, '#111827', '#374151');
    txt(g, 'INSTALLING DRIVER…', W / 2, 56, 11, '#e5e7eb', 700, true);
    const p = Math.min(.99, ease(t * 1.6));
    bar(g, 14, 70, W - 28, 10, p, '#60a5fa');
    txt(g, `${Math.round(p * 100)}%  ·  2.1 GB`, W / 2, 94, 11, '#9ca3af', 700, true);
    if (t > .6) emo(g, '💀', W / 2, 130, 30, Math.sin(t * TAU * 4) * .1);
    cap(g, 'BLOATWARE', 24, 20, '#f87171');
    cap(g, 'ALL THIS TO', 190, 15); cap(g, 'CHANGE ONE COLOR', 212, 15, '#fde047');
  } },
  { id: 'account', name: 'Log In to Type', group: 'brands', frames: 30, delayMs: 60, draw: (g, t) => {
    bg(g, '#f8fafc', '#cbd5e1');
    g.fillStyle = '#fff'; rr(g, 14, 62, W - 28, 96, 10); g.fill(); g.strokeStyle = '#94a3b8'; g.lineWidth = 1; g.stroke();
    txt(g, 'Sign in', W / 2, 78, 12, '#0f172a');
    g.fillStyle = '#e2e8f0'; rr(g, 24, 90, W - 48, 16, 4); g.fill(); rr(g, 24, 112, W - 48, 16, 4); g.fill();
    txt(g, '•'.repeat(Math.floor(t * 10)), W / 2, 121, 10, '#334155');
    g.fillStyle = '#2563eb'; rr(g, 34, 134, W - 68, 16, 8); g.fill(); txt(g, 'Log in', W / 2, 142, 9, '#fff');
    emo(g, '🤨', 112, 50, 22);
    cap(g, 'CREATE AN ACCOUNT', 26, 13); cap(g, 'TO USE YOUR', 186, 16); cap(g, 'KEYBOARD', 210, 22, '#fde047');
  } },
  { id: 'firmware', name: 'Update 1 of 47', group: 'brands', frames: 40, delayMs: 60, draw: (g, t) => {
    bg(g, '#1e1b4b', '#4338ca');
    const n = 1 + Math.floor(t * 12);
    txt(g, `UPDATE ${n} OF 47`, W / 2, 70, 13, '#e0e7ff', 800, true);
    bar(g, 14, 84, W - 28, 10, (t * 12) % 1, '#a5b4fc');
    emo(g, '🔌', W / 2, 135, 40, Math.sin(t * TAU * 8) * .08);
    g.strokeStyle = '#ef4444'; g.lineWidth = 4; g.beginPath(); g.arc(W / 2, 135, 26, 0, TAU); g.moveTo(W / 2 - 18, 117); g.lineTo(W / 2 + 18, 153); g.stroke();
    cap(g, 'FIRMWARE TIME', 30, 17); cap(g, 'DO NOT UNPLUG', 192, 16, '#fca5a5'); cap(g, 'EVER.', 216, 20, '#fde047');
  } },
  { id: 'rebrand', name: 'New Logo, Same Keyboard', group: 'brands', frames: 32, delayMs: 70, draw: (g, t) => {
    bg(g, '#18181b', '#52525b');
    const i = Math.floor(t * 4);
    key(g, W / 2, 112, 70, 56, '', '#27272a', 0);
    emo(g, ['🐍', '🦂', '🐉', '🦅'][i], W / 2, 108, 30);
    priceTag(g, W / 2 + 36, 66, `$${[99, 129, 159, 199][i]}`, Math.sin(t * TAU * 4) * .2);
    cap(g, `"ALL-NEW" ${2024 + i}`, 28, 15, '#d4d4d8');
    cap(g, 'NEW LOGO', 184, 22, '#fde047'); cap(g, 'SAME KEYBOARD', 210, 17);
  } },
  { id: 'gold-usb', name: 'Gold-Plated Bits', group: 'brands', frames: 24, delayMs: 50, draw: (g, t) => {
    bg(g, '#1c1917', '#78350f');
    g.fillStyle = '#a8a29e'; rr(g, W / 2 - 18, 70, 36, 58, 6); g.fill();
    const gold = g.createLinearGradient(W / 2 - 14, 0, W / 2 + 14, 0); gold.addColorStop(0, '#b45309'); gold.addColorStop(.5, '#fde68a'); gold.addColorStop(1, '#b45309');
    g.fillStyle = gold; g.fillRect(W / 2 - 13, 46, 26, 26);
    for (let i = 0; i < 6; i++) emo(g, '✨', W / 2 + Math.cos(t * TAU + i) * 36, 60 + Math.sin(t * TAU + i) * 26, 12);
    emo(g, '💰', 30, 150 + bounce(t * 2) * -6, 22); emo(g, '💰', 105, 150 + bounce(t * 2 + .5) * -6, 22);
    cap(g, 'GOLD-PLATED USB', 24, 14, '#fde68a');
    cap(g, 'YOUR BITS', 192, 18); cap(g, 'ARRIVE RICHER', 214, 16, '#fde047');
  } },
  { id: 'tray-apps', name: 'Seven Tray Apps', group: 'brands', frames: 40, delayMs: 60, draw: (g, t) => {
    bg(g, '#0f172a', '#1e293b');
    g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(0, 96, W, 26);
    const icons = ['⌨️', '🖱️', '🎧', '🌈', '⚙️', '📡', '🛰️'], n = 1 + Math.floor(t * 7.99);
    for (let i = 0; i < n; i++) emo(g, icons[i], 10 + i * 18.5, 109, 14);
    txt(g, `RAM used: ${(0.3 * n).toFixed(1)} GB`, W / 2, 140, 11, n > 5 ? '#f87171' : '#94a3b8', 700, true);
    cap(g, 'ONE KEYBOARD', 40, 18); cap(g, 'SEVEN', 182, 22, '#fde047'); cap(g, 'TRAY APPS', 206, 18);
  } },

  // ── Roasting membrane keyboards ──
  { id: 'sponge-cake', name: 'Typing on Sponge Cake', group: 'membrane', frames: 30, delayMs: 60, draw: (g, t) => {
    bg(g, '#fff7ed', '#fdba74');
    const sink = bounce(t * 2);
    g.fillStyle = '#fde68a'; rr(g, 16, 128 + sink * 4, W - 32, 34 - sink * 4, 10); g.fill();
    g.fillStyle = '#fbcfe8'; rr(g, 16, 124 + sink * 4, W - 32, 8, 4); g.fill();
    key(g, W / 2, 110 + sink * 18, 50, 36, 'A', '#e5e7eb', 0, 15);
    emo(g, '👆', W / 2 + 14, 78 + sink * 18, 24, .3);
    txt(g, '*squish*', W / 2, 186, 12, '#9a3412', 800);
    cap(g, 'MEMBRANE USERS', 26, 15); cap(g, 'TYPING ON', 46, 15);
    cap(g, 'SPONGE CAKE', 218, 20, '#fde047');
  } },
  { id: 'boop', name: 'Boop vs Clack', group: 'membrane', frames: 24, delayMs: 60, draw: (g, t) => {
    g.fillStyle = '#e5e7eb'; g.fillRect(0, 0, W, H / 2); g.fillStyle = '#111827'; g.fillRect(0, H / 2, W, H / 2);
    const tap = Math.floor(t * 4) % 2;
    txt(g, 'MEMBRANE', W / 2, 18, 11, '#6b7280', 800);
    key(g, W / 2, 62, 40, 32, 'K', '#d1d5db', tap ? .3 : 0, 13);
    txt(g, tap ? '*boop*' : '', W / 2, 100, 10, '#9ca3af', 500);
    txt(g, 'MECHANICAL', W / 2, 136, 11, '#9ca3af', 800);
    const sh = tap ? Math.sin(t * TAU * 16) * 3 : 0;
    key(g, W / 2 + sh, 176, 40, 32, 'K', '#f472b6', tap ? 1 : 0, 13);
    if (tap) cap(g, 'CLACK!', W / 2 + 8, 22, '#fde047', -.2, 100), cap(g, 'THOCK!', 214, 18, '#fde047', .15, 36);
  } },
  { id: 'ghosted', name: 'Ghosted', group: 'membrane', frames: 32, delayMs: 60, draw: (g, t) => {
    bg(g, '#1e1b4b', '#0f172a');
    ['W', 'A', 'D'].forEach((l, i) => key(g, 30 + i * 38, 130, 32, 30, l, i === 0 ? '#4ade80' : '#e5e7eb', 1, 13));
    for (const [i, x] of [[1, 68], [2, 106]] as const) emo(g, '👻', x, 104 - ease(t * 1.4 - i * .1) * 70, 22, Math.sin(t * TAU * 2 + i) * .3, 1, 1, Math.max(0, 1 - t * 1.2));
    cap(g, 'PRESSED 3 KEYS', 192, 15); cap(g, '2 GHOSTED ME', 216, 17, '#c4b5fd');
  } },
  { id: 'participation', name: 'Participation Trophy', group: 'membrane', frames: 24, delayMs: 60, draw: (g, t) => {
    bg(g, '#f1f5f9', '#94a3b8');
    emo(g, '🏆', W / 2, 100, 60, Math.sin(t * TAU) * .06);
    g.fillStyle = '#475569'; g.beginPath(); g.ellipse(W / 2, 68, 16, 8 + bounce(t * 2) * 2, 0, Math.PI, 0); g.fill();
    cap(g, 'RUBBER DOME:', 26, 18); cap(g, 'THE PARTICIPATION', 180, 14, '#fde047'); cap(g, 'TROPHY OF', 200, 14, '#fde047'); cap(g, 'KEYBOARDS', 222, 18);
  } },
  { id: 'came-free', name: 'Came Free With the PC', group: 'membrane', frames: 24, delayMs: 70, draw: (g, t) => {
    bg(g, '#cbd5e1', '#64748b');
    emo(g, '🖥️', W / 2, 80, 50); emo(g, '⌨️', W / 2, 128, 40, Math.sin(t * TAU) * .05);
    priceTag(g, 108, 118, 'FREE', Math.sin(t * TAU * 2) * .2);
    cap(g, 'YOUR KEYBOARD', 24, 16); cap(g, 'CAME FREE WITH', 176, 15); cap(g, 'THE PC', 196, 15); cap(g, 'AND IT SHOWS', 222, 16, '#fde047');
  } },
  { id: 'first-thock', name: 'First Thock', group: 'membrane', frames: 30, delayMs: 50, draw: (g, t) => {
    bg(g, '#4c1d95', '#db2777');
    const boom = ease(t * 2);
    g.save(); g.translate(W / 2, 110); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2;
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t; g.beginPath(); g.moveTo(Math.cos(a) * 34, Math.sin(a) * 34); g.lineTo(Math.cos(a) * (40 + boom * 30), Math.sin(a) * (40 + boom * 30)); g.stroke(); }
    g.restore();
    emo(g, t < .25 ? '🙂' : '🤯', W / 2, 110, 50 + boom * 8);
    cap(g, 'MEMBRANE USER\'S', 26, 15); cap(g, 'FIRST THOCK', 206, 22, '#fde047');
  } },
  { id: 'press-harder', name: 'Did It Register?', group: 'membrane', frames: 32, delayMs: 50, draw: (g, t) => {
    bg(g, '#fefce8', '#a3a3a3');
    const hit = Math.floor(t * 8), ok = hit >= 6, p = bounce(t * 4);
    key(g, W / 2, 130, 54, 42, 'R', ok ? '#4ade80' : '#d4d4d8', ok ? 1 : p * .25, 18);
    emo(g, '👇', W / 2 + 6, 86 + p * 12, 30);
    txt(g, ok ? 'r' : '_', W / 2, 60, 16, '#1d1d1f', 700, true);
    cap(g, ok ? 'FINALLY' : 'PRESS HARDER', 28, 17, ok ? '#4ade80' : '#fff');
    cap(g, 'DID IT REGISTER?', 210, 15, '#fde047');
  } },
  // ── Game and TV memes (catchphrase parodies, original art) ──
  { id: 'konami', name: 'Konami Code', group: 'popculture', frames: 48, delayMs: 70, draw: (g, t) => {
    bg(g, '#0f172a', '#1e1b4b'); stars(g, t, 16);
    const seq = ['↑', '↑', '↓', '↓', '←', '→', '←', '→', 'B', 'A'], n = Math.floor(t * 14);
    seq.forEach((l, i) => key(g, 19 + (i % 5) * 24.5, 102 + Math.floor(i / 5) * 32, 21, 24, l, i < n ? '#4ade80' : '#cbd5e1', i === n - 1 ? 1 : 0, 11));
    cap(g, 'ENTER THE CODE', 40, 16, '#a5b4fc');
    if (n >= 10) cap(g, '+30 LIVES', 205, 24, Math.floor(t * 20) % 2 ? '#fde047' : '#4ade80');
    else cap(g, `${n}/10`, 205, 18, '#94a3b8');
  } },
  { id: 'you-died', name: 'You Died', group: 'popculture', frames: 40, delayMs: 70, draw: (g, t) => {
    g.fillStyle = '#0a0a0a'; g.fillRect(0, 0, W, H);
    emo(g, '⌨️', W / 2, 150, 54);
    const tip = ease(t * 2.2);
    emo(g, '☕', W / 2 + 22, 98 + tip * 18, 34, tip * 1.9);
    if (t > .25) { g.fillStyle = `rgba(120,53,15,${Math.min(.8, (t - .25) * 3)})`; g.beginPath(); g.ellipse(W / 2 + 6, 162, 10 + (t - .25) * 40, 5 + (t - .25) * 12, 0, 0, TAU); g.fill(); }
    if (t > .45) {
      const a = Math.min(1, (t - .45) * 3);
      g.fillStyle = `rgba(0,0,0,${a * .75})`; g.fillRect(0, 56, W, 50);
      g.globalAlpha = a; g.font = `400 26px Georgia, "Times New Roman", serif`; g.fillStyle = '#b91c1c';
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('YOU DIED', W / 2, 82); g.globalAlpha = 1;
    }
    cap(g, 'COFFEE vs KEYBOARD', 222, 13, '#d4d4d8');
  } },
  { id: 'praise-spacebar', name: 'Praise the Spacebar', group: 'popculture', frames: 32, delayMs: 60, draw: (g, t) => {
    bg(g, '#78350f', '#fbbf24');
    g.save(); g.translate(W / 2, 110); g.rotate(t * TAU / 6);
    for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); g.fillStyle = i % 2 ? 'rgba(255,255,255,.18)' : 'rgba(255,255,255,.05)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-18, -200); g.lineTo(18, -200); g.fill(); }
    g.restore();
    key(g, W / 2, 140, 118, 30, '', '#fef3c7', 0);
    emo(g, '🙌', W / 2, 92 + Math.sin(t * TAU) * 4, 46);
    cap(g, 'PRAISE THE', 30, 20); cap(g, 'SPACEBAR', 205, 26, '#fff7ed');
  } },
  { id: 'take-this', name: "It's Dangerous to Go Alone", group: 'popculture', frames: 32, delayMs: 60, draw: (g, t) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    emo(g, '🔥', 22, 120, 22 + Math.sin(t * TAU * 4) * 2); emo(g, '🔥', W - 22, 120, 22 + Math.cos(t * TAU * 4) * 2);
    emo(g, '🧓', W / 2, 92, 30);
    txt(g, "IT'S DANGEROUS TO GO", W / 2, 34, 10, '#fff', 700, true); txt(g, 'ALONE! TAKE THIS.', W / 2, 48, 10, '#fff', 700, true);
    const up = ease(t * 1.6);
    key(g, W / 2, 168 - up * 22, 34, 30, 'W', '#fde047', 0, 13);
    if (up > .95) for (let i = 0; i < 4; i++) emo(g, '✨', W / 2 + Math.cos(i * 1.6 + t * 8) * 28, 146 + Math.sin(i * 1.6 + t * 8) * 18, 10);
    cap(g, 'TAKE THIS.', 218, 18, '#fde047');
  } },
  { id: 'here-we-go', name: 'Here We Go Again', group: 'popculture', frames: 32, delayMs: 60, draw: (g, t) => {
    bg(g, '#14532d', '#365314');
    emo(g, '😮‍💨', W / 2, 100, 56);
    g.save(); g.translate(W / 2, 100); g.rotate(-t * TAU); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 46, .3, TAU - .3); g.stroke(); g.restore();
    cap(g, 'AH SH*T,', 30, 22); cap(g, 'HERE WE GO', 176, 20, '#fde047'); cap(g, 'AGAIN', 200, 22, '#fde047');
    cap(g, '(REMAPPING KEYS)', 224, 12, '#d9f99d');
  } },
  { id: 'wild-membrane', name: 'A Wild Membrane Appeared', group: 'popculture', frames: 48, delayMs: 70, draw: (g, t) => {
    g.fillStyle = '#d9f99d'; g.fillRect(0, 0, W, H); g.fillStyle = '#a3e635'; g.beginPath(); g.ellipse(W / 2, 112, 52, 12, 0, 0, TAU); g.fill();
    emo(g, '⌨️', W / 2, 88 + bounce(t * 4) * -4, 52);
    g.fillStyle = '#fff'; rr(g, 6, 150, W - 12, 82, 8); g.fill(); g.strokeStyle = '#1f2937'; g.lineWidth = 3; g.stroke();
    const lines = t < .5 ? ['A wild MEMBRANE', 'KEYBOARD appeared!'] : ["It's not very", 'effective…'];
    const shown = Math.floor(((t % .5) / .35) * 40);
    let left = shown;
    lines.forEach((l, i) => { const part = l.slice(0, Math.max(0, left)); left -= l.length; g.font = '700 9.5px ui-monospace, Menlo, monospace'; g.fillStyle = '#111827'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(part, 13, 166 + i * 18); });
    if (Math.floor(t * 8) % 2) txt(g, '▼', W - 20, 220, 9, '#111827');
  } },
  { id: 'fatality', name: 'Fatality', group: 'popculture', frames: 40, delayMs: 60, draw: (g, t) => {
    g.fillStyle = '#0b0b0b'; g.fillRect(0, 0, W, H);
    const essay = ['My 3000-word', 'essay, due', 'in 1 hour…'], keep = t < .3 ? 1 : Math.max(0, 1 - (t - .3) * 5);
    const total = essay.join('').length; let left = Math.round(total * keep);
    essay.forEach((l, i) => { const part = l.slice(0, Math.max(0, left)); left -= l.length; txt(g, part, W / 2, 40 + i * 18, 12, '#e5e7eb', 700, true); });
    key(g, W / 2, 128, 96, 38, '⌫ Backspace', '#ef4444', t > .3 && t < .5 ? Math.floor(t * 40) % 2 : 0, 12);
    if (t > .5) { const sh = Math.sin(t * TAU * 14) * (t < .65 ? 3 : 0); cap(g, 'FATALITY', 194 + sh, 26, '#dc2626'); for (let i = 0; i < 5; i++) { g.fillStyle = '#991b1b'; g.fillRect(22 + i * 22, 206, 3, (t - .5) * 50 * rnd(i + 1)); } }
    else cap(g, 'FINISH IT', 194, 22, '#fca5a5');
  } },
  { id: 'hadoukey', name: 'Hadou-KEY-n', group: 'popculture', frames: 36, delayMs: 50, draw: (g, t) => {
    bg(g, '#1e3a8a', '#0ea5e9');
    const n = Math.floor(t * 9);
    ['↓', '↘', '→', 'P'].forEach((l, i) => key(g, 22 + i * 30, 190, 26, 26, l, i < n ? '#fde047' : '#e0f2fe', i === n - 1 ? 1 : 0, 13));
    if (n >= 4) {
      const x = -10 + ((t - 4 / 9) / (5 / 9)) * (W + 40);
      const gr = g.createRadialGradient(x, 100, 2, x, 100, 26); gr.addColorStop(0, '#fff'); gr.addColorStop(.4, '#7dd3fc'); gr.addColorStop(1, 'rgba(14,165,233,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, 100, 26, 0, TAU); g.fill();
      cap(g, 'HADOU-KEY-N!', 40, 20, '#fde047', -.05);
    } else cap(g, 'CHARGING…', 40, 18);
  } },
  { id: 'rgb-lie', name: 'The RGB Is a Lie', group: 'popculture', frames: 24, delayMs: 70, draw: (g, t) => {
    g.fillStyle = '#e5e7eb'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#cbd5e1'; g.lineWidth = 1; for (let x = 0; x < W; x += 34) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y < H; y += 34) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    emo(g, '🍰', W / 2, 150, 48, Math.sin(t * TAU) * .05);
    g.save(); g.translate(W / 2, 70); g.rotate(-.12); g.font = `700 16px "Marker Felt", "Comic Sans MS", cursive`; g.fillStyle = '#b91c1c'; g.textAlign = 'center';
    g.fillText('THE RGB', 0, 0); g.fillText('IS A LIE', 4, 22); g.restore();
    cap(g, '(+40 FPS)', 212, 14, '#fde047');
  } },
  { id: 'thocks', name: 'The One Who Thocks', group: 'popculture', frames: 24, delayMs: 60, draw: (g, t) => {
    const hit = (t * 2) % 1 < .15, sh = hit ? (rnd(Math.floor(t * 50)) - .5) * 6 : 0;
    g.save(); g.translate(sh, sh * .6); bg(g, '#052e16', '#166534');
    emo(g, '🎩', W / 2, 62, 40);
    key(g, W / 2, 126, 60, 50, 'THOCK', '#d4d4d8', hit ? 1 : 0, 11);
    if (hit) cap(g, 'THOCK', W / 2 + 36, 18, '#fde047', .3, 100);
    cap(g, 'I AM THE ONE', 192, 18); cap(g, 'WHO THOCKS', 216, 22, '#bbf7d0'); g.restore();
  } },
  { id: 'jesse-lube', name: 'Jesse, We Need to Lube', group: 'popculture', frames: 24, delayMs: 60, draw: (g, t) => {
    bg(g, '#fde68a', '#d97706');
    emo(g, '🧪', 34, 92, 34, Math.sin(t * TAU) * .2); emo(g, '🖌️', 100, 92, 34, Math.sin(t * TAU + 1) * .4);
    for (let i = 0; i < 4; i++) key(g, 22 + i * 30, 140, 24, 24, '', ['#ef4444', '#3b82f6', '#a16207', '#16a34a'][i], 0);
    cap(g, 'JESSE,', 34, 24); cap(g, 'WE NEED', 186, 20, '#fff'); cap(g, 'TO LUBE', 212, 24, '#fff');
  } },
  { id: 'run-lights', name: 'R-U-N Lights', group: 'popculture', frames: 48, delayMs: 80, draw: (g, t) => {
    g.fillStyle = '#1c1917'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#3f6212'; g.lineWidth = 1.5; g.beginPath(); for (let x = 0; x <= W; x += 4) g.lineTo(x, 26 + Math.sin(x / 10) * 4); g.stroke();
    const word = 'RUN', i = Math.floor(t * 6), lit = i < 3 ? word[i] : '';
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach((l, j) => {
      const on = l === lit, x = 19 + (j % 5) * 24.5, y = 54 + Math.floor(j / 5) * 28;
      if (on) { const gr = g.createRadialGradient(x, y, 2, x, y, 22); gr.addColorStop(0, ['#f87171', '#facc15', '#4ade80'][i] + 'cc'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - 22, y - 22, 44, 44); }
      key(g, x, y, 20, 20, l, on ? ['#f87171', '#facc15', '#4ade80'][i] : '#44403c', on ? 1 : 0, 9);
    });
    cap(g, i >= 3 ? 'R U N' : '…', 222, 22, '#fca5a5');
  } },
  { id: 'group-buy', name: 'Group Buy Is Coming', group: 'popculture', frames: 40, delayMs: 70, draw: (g, t) => {
    bg(g, '#0c4a6e', '#e0f2fe');
    for (let i = 0; i < 20; i++) { g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc((rnd(i) * W + Math.sin(t * TAU + i) * 6 + W) % W, ((t + rnd(i + 30)) % 1) * H, 1.5 + rnd(i + 7) * 1.5, 0, TAU); g.fill(); }
    emo(g, '📦', W / 2, 112, 46, Math.sin(t * TAU) * .05);
    cap(g, 'GROUP BUY', 40, 24); cap(g, 'IS COMING', 66, 20, '#e0f2fe');
    cap(g, t > .5 ? `MONTH ${6 + Math.floor((t - .5) * 12)}. STILL COMING.` : 'ANY DAY NOW…', 200, 12, '#fff');
  } },
  { id: 'drinking-bird', name: 'Drinking Bird on Y', group: 'popculture', frames: 32, delayMs: 60, draw: (g, t) => {
    bg(g, '#fef9c3', '#fde047');
    const ang = Math.sin(t * TAU) * .7, press = ang > .55;
    key(g, 98, 172, 36, 32, 'Y', '#ffffff', press ? 1 : 0, 15);
    g.strokeStyle = '#78716c'; g.lineWidth = 3; g.beginPath(); g.moveTo(40, 200); g.lineTo(52, 120); g.lineTo(64, 200); g.stroke();
    g.save(); g.translate(52, 120); g.rotate(ang); g.strokeStyle = '#38bdf8'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 30); g.lineTo(0, -40); g.stroke();
    g.fillStyle = '#ef4444'; g.beginPath(); g.arc(0, 32, 9, 0, TAU); g.fill(); g.restore();
    emo(g, '🐦', 52 + Math.sin(ang) * 46, 120 - Math.cos(ang) * 46, 22, ang);
    const ys = Math.floor(t * 8) + 1;
    txt(g, 'Y'.repeat(Math.min(12, ys)), W / 2, 40, 13, '#78350f', 800, true);
    cap(g, 'WORK FROM HOME', 222, 15);
  } },
  { id: 'one-does-not', name: 'One Does Not Simply', group: 'popculture', frames: 32, delayMs: 70, draw: (g, t) => {
    bg(g, '#292524', '#57534e');
    const n = 1 + Math.floor(t * 6);
    for (let i = 0; i < n; i++) emo(g, '⌨️', W / 2 + (i % 2 ? 8 : -8), 170 - i * 14, 34, (i % 2 ? .08 : -.08));
    emo(g, '🤌', 26, 100, 26);
    cap(g, 'ONE DOES NOT SIMPLY', 32, 13); cap(g, 'BUY ONE KEYBOARD', 220, 15, '#fde047');
  } },
  { id: 'this-is-the-way', name: 'This Is the Way', group: 'popculture', frames: 32, delayMs: 60, draw: (g, t) => {
    bg(g, '#44403c', '#a8a29e');
    const p = bounce(t * 2), y = 70 + p * 40, bump = p > .35 && p < .55;
    g.fillStyle = '#1c1917'; rr(g, 30, 100, 75, 60, 6); g.fill(); g.fillStyle = '#57534e'; rr(g, 36, 104, 63, 14, 4); g.fill();
    g.fillStyle = '#b45309'; g.fillRect(W / 2 - 4, y, 8, 50); g.fillRect(W / 2 - 14, y, 28, 8);
    g.fillStyle = '#e7e5e4'; g.beginPath(); g.moveTo(W / 2 + 4, 118); g.lineTo(W / 2 + 12, 128); g.lineTo(W / 2 + 4, 138); g.fill();
    if (bump) txt(g, '*bump*', W / 2 + 34, 128, 11, '#fef3c7', 800);
    cap(g, 'THIS IS THE WAY', 36, 16); cap(g, '(TACTILE)', 206, 20, '#fde047');
  } },
  { id: 'pivot', name: 'PIVOT!', group: 'popculture', frames: 24, delayMs: 60, draw: (g, t) => {
    bg(g, '#fff7ed', '#fb923c');
    g.fillStyle = '#7c2d12'; g.fillRect(0, 60, 12, 120); g.fillRect(W - 12, 60, 12, 120);
    g.save(); g.translate(W / 2, 120); g.rotate(Math.sin(t * TAU * 2) * .9);
    g.fillStyle = '#1f2937'; rr(g, -56, -16, 112, 32, 6); g.fill();
    g.fillStyle = '#e5e7eb'; for (let r = 0; r < 3; r++) for (let c = 0; c < 10; c++) g.fillRect(-52 + c * 10.5, -12 + r * 9, 8, 6);
    g.restore();
    const n = 1 + Math.floor(t * 3);
    cap(g, 'PIVOT' + '!'.repeat(n), 34, 20 + n * 3, '#fff', Math.sin(t * TAU * 4) * .08);
    cap(g, 'FITTING IT ON THE DESK', 216, 11, '#7c2d12');
  } },
  { id: 'eternity-later', name: 'One Eternity Later', group: 'popculture', frames: 40, delayMs: 80, draw: (g, t) => {
    if (t < .55) {
      bg(g, '#111827', '#374151');
      txt(g, 'UPDATING FIRMWARE…', W / 2, 96, 11, '#e5e7eb', 700, true);
      bar(g, 14, 110, W - 28, 10, Math.min(.99, t * 2.4), '#60a5fa');
      txt(g, `${Math.min(99, Math.floor(t * 240))}%`, W / 2, 134, 11, '#9ca3af', 700, true);
    } else {
      g.fillStyle = '#7dd3fc'; g.fillRect(0, 0, W, H);
      g.save(); g.translate(W / 2, H / 2);
      for (let i = 0; i < 16; i++) { g.rotate(TAU / 16); g.fillStyle = i % 2 ? '#38bdf8' : '#bae6fd'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-20, -220); g.lineTo(20, -220); g.fill(); }
      g.restore();
      const k = ease((t - .55) * 4);
      cap(g, 'ONE', 90, 20 * k + 1, '#fde047', -.1); cap(g, 'ETERNITY', 120, 24 * k + 1, '#fde047', .05); cap(g, 'LATER', 150, 22 * k + 1, '#fde047', -.05);
      cap(g, 'FIRMWARE UPDATED', 210, 12);
    }
  } },
  { id: 'shall-not-pass', name: 'You Shall Not Pass', group: 'popculture', frames: 32, delayMs: 60, draw: (g, t) => {
    bg(g, '#1c1917', '#7f1d1d');
    for (let i = 0; i < 6; i++) key(g, 12 + i * 22.5, 168, 20, 16, '', '#57534e', 0);
    key(g, W / 2 + 12, 132, 36, 34, 'Esc', '#f5f5f4', 0, 12);
    emo(g, '🧙', W / 2 + 12, 92, 30);
    const x = 10 + Math.min(1, (t % .5) * 3) * 40 - (t % .5 > .33 ? ((t % .5) - .33) * 120 : 0);
    g.fillStyle = '#fde047'; g.fillRect(x, 130, 6, 18);
    cap(g, 'YOU SHALL', 30, 20); cap(g, 'NOT PASS', 206, 24, '#fca5a5');
  } },
  { id: 'cool-cool', name: 'Cool Cool Cool', group: 'popculture', frames: 40, delayMs: 60, draw: (g, t) => {
    bg(g, '#0f172a', '#1e40af');
    const n = Math.floor(ease(t * 1.2) * 27);
    for (let i = 0; i < n; i++) txt(g, 'COOL', 24 + (i % 3) * 43, 26 + Math.floor(i / 3) * 18, 12, `hsl(${200 + i * 5} 90% 75%)`, 800, true);
    if (t > .8) cap(g, 'NO DOUBT NO DOUBT', 216, 14, '#fde047');
    else key(g, W / 2, 210, 44, 30, 'C', '#93c5fd', Math.floor(t * 30) % 2, 13);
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
