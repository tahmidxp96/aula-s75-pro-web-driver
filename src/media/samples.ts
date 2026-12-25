// Original animations drawn in the browser at the screen's native 135×240. Picked to read
// well on a small 16-bit screen seen from an angle: big shapes, few words, slow loops.
// The calm set is slow, seamless loops for a quiet desk. No downloads and no third-party GIFs, so there's nothing to license
// and the page keeps working offline. Emoji use the visitor's own system font.
// The Tech and Code logos are the exception: they're trademarks of their owners, drawn here
// as simplified vector shapes for people who want to show the brands and tools they use.
import { SCREEN_H as H, SCREEN_W as W } from '../protocol/s75pro/screen';
import { encodeGif } from './gif';
import type { RgbaFrame } from './types';
import { FACE_SAMPLES } from './faces';

export type G = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Draw = (g: G, t: number) => void; // t: 0 → 1 over one loop

export type SampleGroup = 'faces' | 'games' | 'films' | 'code' | 'logos' | 'calm' | 'abstract' | 'name';
export const SAMPLE_GROUPS: [SampleGroup, string][] = [['faces', 'Faces'], ['games', 'Games & pixel art'], ['films', 'Films'], ['code', 'Code & AI'], ['logos', 'Logos'], ['calm', 'Calm'], ['abstract', 'Abstract'], ['name', 'Your name']];
export interface Sample { id: string; name: string; frames: number; delayMs: number; draw: Draw; group?: SampleGroup }

const TAU = Math.PI * 2;
const EMOJI = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
const SANS = '-apple-system, "SF Pro Display", "Segoe UI", system-ui, sans-serif';
const rnd = (n: number) => ((Math.sin(n * 127.1) * 43758.5453) % 1 + 1) % 1;
const ease = (x: number) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;
/** A story that ends where it began: 0 → 1 by `a`, holds until `b`, back to 0 by the end of the loop. */
const arc = (t: number, a: number, b: number) => (t < a ? ease(t / a) : t < b ? 1 : 1 - ease((t - b) / (1 - b)));
/** Whole steps up to `n` by `a`, held, then counted back down to 0 by the end (typing, then deleting). */
const steps = (t: number, n: number, a: number, b: number) => (t < a ? Math.floor(t / a * (n + 1)) : t < b ? n : Math.ceil((1 - (t - b) / (1 - b)) * n - 1e-9));

function bg(g: G, a: string, b: string) {
  const gr = g.createLinearGradient(0, 0, W * .4, H);
  gr.addColorStop(0, a); gr.addColorStop(1, b);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
function rr(g: G, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function emo(g: G, ch: string, x: number, y: number, size: number, rot = 0, sx = 1, sy = 1, alpha = 1) {
  g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(rot); g.scale(sx, sy);
  g.font = `${size}px ${EMOJI}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(ch, 0, 0); g.restore();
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
    cloud(g, t * (W + 60) - 30, 32, .7, 'rgba(255,255,255,.85)');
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
    // The fish emoji faces left, so it's mirrored to point right, then turned to the way it's swimming.
    const a = t * TAU, heading = Math.atan2(Math.cos(a) * 50, -Math.sin(a) * 34);
    emo(g, '🐟', W / 2 + Math.cos(a) * 34, 130 + Math.sin(a) * 50, 16, heading, -1, 1, .7);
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
  { id: 'hypno-spiral', name: 'Hypno Spiral', group: 'abstract', frames: 48, delayMs: 50, draw: (g, t) => {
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
  { id: 'kaleidoscope', name: 'Kaleidoscope', group: 'abstract', frames: 48, delayMs: 60, draw: (g, t) => {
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
  { id: 'rainbow-tunnel', name: 'Rainbow Tunnel', group: 'abstract', frames: 40, delayMs: 50, draw: (g, t) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const cx = W / 2 + Math.sin(t * TAU) * 10, cy = H / 2 + Math.cos(t * TAU) * 16;
    // Rings move two steps per loop so colour and shade both line up at the seam.
    for (let i = 16; i >= -2; i--) {
      const d = Math.max(0, (i + (1 - t) * 2) / 14), r = d * d * 190;
      g.fillStyle = `hsl(${(i - 2 + (1 - t) * 2) * 26 + 720} 95% ${45 + (((i % 2) + 2) % 2) * 15}%)`;
      g.beginPath(); g.ellipse(W / 2 + (cx - W / 2) * (1 - Math.min(1, d)), H / 2 + (cy - H / 2) * (1 - Math.min(1, d)), r * .7, r, 0, 0, TAU); g.fill();
    }
  } },
  { id: 'plasma', name: 'Plasma', group: 'abstract', frames: 40, delayMs: 60, draw: (g, t) => {
    const img = g.createImageData(W, H), d = img.data, a = t * TAU;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const v = Math.sin(x / 11 + a) + Math.sin(y / 17 - a) + Math.sin((x + y) / 19 + a) + Math.sin(Math.hypot(x - W / 2, y - H / 2) / 9 - a * 2);
      const i = (y * W + x) * 4;
      d[i] = 128 + 127 * Math.sin(v * Math.PI); d[i + 1] = 128 + 127 * Math.sin(v * Math.PI + 2.1); d[i + 2] = 128 + 127 * Math.sin(v * Math.PI + 4.2); d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  } },
  { id: 'op-art', name: 'Melting Stripes', group: 'abstract', frames: 40, delayMs: 60, draw: (g, t) => {
    for (let y = 0; y < H; y += 2) {
      const off = Math.sin(y / 18 + t * TAU) * 14 + Math.sin(y / 7 - t * TAU * 2) * 4;
      for (let x = -20; x < W + 20; x += 16) {
        g.fillStyle = `hsl(${(x + y) * 1.2 + t * 360} 90% 55%)`;
        g.fillRect(x + off, y, 8, 2);
      }
    }
  } },
  { id: 'mandala', name: 'Mandala Bloom', group: 'abstract', frames: 48, delayMs: 60, draw: (g, t) => {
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
  { id: 'warp-stars', name: 'Warp Speed', group: 'abstract', frames: 40, delayMs: 50, draw: (g, t) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) {
      const a = rnd(i) * TAU, p = (t + rnd(i + 200)) % 1, z = p * p;
      const r0 = 4 + z * 170, r1 = 4 + Math.max(0, z - .04) * 170;
      g.strokeStyle = `rgba(255,255,255,${.2 + p * .8})`; g.lineWidth = .5 + p * 1.6;
      g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * r1, H / 2 + Math.sin(a) * r1); g.lineTo(W / 2 + Math.cos(a) * r0, H / 2 + Math.sin(a) * r0); g.stroke();
    }
  } },
  { id: 'orbits', name: 'Orbits', group: 'abstract', frames: 60, delayMs: 50, draw: (g, t) => {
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
  { id: 'lissajous', name: 'Neon Lissajous', group: 'abstract', frames: 60, delayMs: 50, draw: (g, t) => {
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
  { id: 'digital-rain', name: 'Digital Rain', group: 'abstract', frames: 40, delayMs: 60, draw: (g, t) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    g.font = '700 10px ui-monospace, Menlo, monospace'; g.textAlign = 'center'; g.textBaseline = 'top';
    const glyphs = '01アイウエオカキクケコ<>/{}=+*', cols = 13;
    for (let c = 0; c < cols; c++) {
      const speed = 1 + Math.floor(rnd(c) * 2), head = ((t * speed + rnd(c + 50)) % 1) * 34 - 6;
      for (let j = 0; j < 12; j++) {
        const row = Math.floor(head) - j; if (row < 0 || row > 24) continue;
        const ch = glyphs[Math.floor(rnd(c * 31 + row * 7 + Math.floor(t * 8) % 8) * glyphs.length)];
        g.fillStyle = j === 0 ? '#dcfce7' : `rgba(34,197,94,${1 - j / 12})`;
        g.fillText(ch, 6 + c * 10, row * 10);
      }
    }
  } },
  { id: 'wire-cube', name: 'Wireframe Cube', group: 'abstract', frames: 60, delayMs: 50, draw: (g, t) => {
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
  { id: 'dot-wave', name: 'Dot Wave', group: 'abstract', frames: 48, delayMs: 50, draw: (g, t) => {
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
  return { id: `logo-${kind}-${look}`, name, group: 'logos', frames: 48, delayMs: 70, draw: (g, t) => {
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
  { id: 'logo-apple-rainbow', name: 'Rainbow Apple', group: 'logos', frames: 48, delayMs: 70, draw: (g, t) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const size = 84, x = W / 2, y = H / 2 - 6 + Math.sin(t * TAU) * 5, k = size / 24;
    g.save(); g.translate(x - size / 2, y - size / 2); g.scale(k, k); g.clip(logoPaths().apple);
    RAINBOW.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, 2 + i * 22 / 6, 24, 22 / 6 + .1); });
    g.restore(); sheen(g, 'apple', x, y, size, t, .4);
  } },
  { id: 'logo-windows-classic', name: 'Microsoft', group: 'logos', frames: 48, delayMs: 70, draw: (g, t) => {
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
function glowSymbol(id: string, name: string, color: string, paint: (g: G, k: number, t: number) => void): Sample {
  return { id, name, group: 'abstract', frames: 40, delayMs: 80, draw: (g, t) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const k = .5 + .5 * Math.sin(t * TAU);
    g.save(); g.shadowColor = color; g.shadowBlur = 8 + 16 * k; g.fillStyle = color; g.strokeStyle = color; paint(g, k, t); g.restore();
  } };
}
const SYM_FONT = '"SF Pro Display","Segoe UI Symbol","Apple Symbols","Noto Sans Symbols 2",system-ui,sans-serif';

const EXTRA_SAMPLES: Sample[] = [
  { id: 'pixel-cat', name: 'Sleepy Cat', group: 'games', frames: 40, delayMs: 100, draw: (g, t) => {
    g.fillStyle = '#1e1b4b'; g.fillRect(0, 0, W, H);
    pix(g, ['...yy..', '..y....', '..y....', '...yy..'], { y: '#fde68a' }, 96, 22, 4);   // moon
    for (let i = 0; i < 12; i++) { g.fillStyle = `rgba(255,255,255,${.3 + .6 * (Math.sin(t * TAU + i) > .6 ? 1 : 0)})`; g.fillRect(Math.round(rnd(i) * 120) + 6, Math.round(rnd(i + 9) * 90) + 6, 3, 3); }
    g.fillStyle = '#7c2d12'; g.fillRect(10, 176, 115, 10);                            // shelf
    const breathe = Math.sin(t * TAU) > 0 ? 0 : 1;
    pix(g, CAT, { b: '#f97316', w: '#1c1917', p: '#fda4af', t: '#ea580c' }, 20, 128 + breathe * 2, 6);
    for (let i = 0; i < 3; i++) { const u = (t + i / 3) % 1; zee(g, 96 + u * 14, 118 - u * 70, 3, 1 - u); }
  } },
  { id: 'pixel-ship', name: 'Pixel Rocket', group: 'games', frames: 32, delayMs: 60, draw: (g, t) => {
    g.fillStyle = '#020617'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) { const y = (rnd(i + 3) * H + t * H * (1 + (i % 3))) % H; g.fillStyle = i % 3 ? '#475569' : '#e2e8f0'; g.fillRect(Math.round(rnd(i) * 130), Math.round(y), 3, 3 + (i % 3) * 3); }
    const f = Math.floor(t * 8) % 2;
    pix(g, SHIP, { w: '#e2e8f0', b: '#38bdf8', r: '#ef4444', o: '#f59e0b' }, 31, 84, 6);
    pix(g, f ? ['oyyo', '.oo.', '.o..'] : ['oyyo', 'oyyo', '.oo.', '..o.'], { o: '#f97316', y: '#fde047' }, 55, 144, 6);
  } },
  { id: 'pixel-coffee', name: 'Coffee Break', group: 'games', frames: 32, delayMs: 90, draw: (g, t) => {
    g.fillStyle = '#292524'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) {
      const ph = t * TAU + j * .8 + i * 2, x = 34 + i * 18 + Math.round(Math.sin(ph) * 1.5) * 4, y = 120 - j * 10 - ((t * 60 + i * 20) % 10);
      g.fillStyle = `rgba(231,229,228,${.15 + .1 * (6 - j) / 6})`; g.fillRect(x, Math.round(y), 6, 6);
    }
    pix(g, CUP, { w: '#f5f5f4', c: '#78350f', s: '#a8a29e' }, 25, 132, 7);
  } },
  { id: 'pixel-heart', name: 'Pixel Heart', group: 'games', frames: 24, delayMs: 60, draw: (g, t) => {
    g.fillStyle = '#0a0a0a'; g.fillRect(0, 0, W, H);
    const beat = t < .15 || (t > .3 && t < .42) ? 13 : 11, w = 9 * beat;
    pix(g, HEART, { r: '#ef4444', w: '#fecaca' }, Math.round((W - w) / 2), Math.round(H / 2 - 4 * beat), beat);
  } },

  glowSymbol('sym-cmd', 'Command', '#60a5fa', (g, k) => { g.font = `300 ${100 + k * 6}px ${SYM_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('⌘', W / 2, H / 2); }),
  glowSymbol('sym-opt', 'Option', '#34d399', (g, k) => { g.font = `300 ${140 + k * 8}px ${SYM_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('⌥', W / 2, H / 2); }),
  glowSymbol('sym-moon', 'Moon', '#fde68a', (g, _k, t) => {
    // A few stars twinkle in turn around the moon.
    for (let i = 0; i < 9; i++) { const a = Math.max(0, Math.sin((t + i / 9) * TAU)) ** 3; g.globalAlpha = a; g.fillRect(Math.round(10 + rnd(i + 3) * 115), Math.round(20 + rnd(i + 21) * 200), 2, 2); }
    g.globalAlpha = 1;
    g.beginPath(); g.arc(W / 2, H / 2, 44, 0, TAU); g.fill();
    g.shadowBlur = 0; g.fillStyle = '#000'; g.beginPath(); g.arc(W / 2 + 22, H / 2 - 16, 40, 0, TAU); g.fill();
  }),
  glowSymbol('sym-heart', 'Heart', '#f43f5e', (g, _k, t) => { const beat = Math.exp(-((t - .1) ** 2) / .002) + .7 * Math.exp(-((t - .26) ** 2) / .002); heartPath(g, W / 2, H / 2 + 6, 40 + beat * 6); g.fill(); }),
  glowSymbol('sym-star', 'Star', '#facc15', (g, k) => { g.translate(W / 2, H / 2); g.rotate(k * .3); starPath(g, 0, 0, 52); g.fill(); }),
];

SAMPLES.push(...EXTRA_SAMPLES);

// ── Code, games and AI (homages to familiar tropes; no characters, logos or names) ──
const CODE_COLORS = ['#c084fc', '#60a5fa', '#34d399', '#fbbf24', '#f472b6', '#94a3b8'];
const TECH_SAMPLES: Sample[] = [
  { id: 'code-scroll', name: 'Code Scroll', group: 'code', frames: 48, delayMs: 60, draw: (g, t) => {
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
  { id: 'prompt', name: 'Blinking Prompt', group: 'code', frames: 24, delayMs: 80, draw: (g, t) => {
    g.fillStyle = '#020a05'; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 3) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, y, W, 1); }   // scanlines
    g.save(); g.shadowColor = '#22c55e'; g.shadowBlur = 14; g.fillStyle = '#4ade80';
    g.font = `800 64px ui-monospace, Menlo, monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('>', W / 2 - 22, H / 2);
    if (t < .5) g.fillRect(W / 2 + 4, H / 2 + 18, 34, 9);
    g.restore();
  } },
  { id: 'brackets', name: 'Curly Braces', group: 'code', frames: 40, delayMs: 70, draw: (g, t) => {
    bg(g, '#1e1b4b', '#0f172a');
    const k = .5 + .5 * Math.sin(t * TAU), gap = 18 + k * 14;
    g.save(); g.shadowColor = '#a78bfa'; g.shadowBlur = 12; g.fillStyle = '#ddd6fe';
    g.font = `300 96px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('{', W / 2 - gap, H / 2 - 6); g.fillText('}', W / 2 + gap, H / 2 - 6);
    g.fillStyle = '#f0abfc'; g.beginPath(); g.arc(W / 2, H / 2, 3 + k * 4, 0, TAU); g.fill(); g.restore();
  } },
  { id: 'git-graph', name: 'Branches', group: 'code', frames: 48, delayMs: 70, draw: (g, t) => {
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
  { id: 'xp-bar', name: 'Level Up', group: 'games', frames: 48, delayMs: 60, draw: (g, t) => {
    bg(g, '#18181b', '#09090b');
    // Fill the bar, level up with a burst, then the bar drains back to empty for the next level.
    const fill = t < .55 ? ease(t / .55) : t < .82 ? 1 : 1 - ease((t - .82) / .18), up = t > .55 && t < .9;
    const burst = up ? (t - .55) / .35 : 0, k = up ? Math.min(1, burst * 4, (1 - burst) * 4) : 0;
    g.globalAlpha = 1 - k; txt(g, 'XP', W / 2, 92, 18, '#a1a1aa', 900);
    g.globalAlpha = k; txt(g, 'LEVEL UP', W / 2, 92, 24, '#fde047', 900); g.globalAlpha = 1;
    g.fillStyle = '#27272a'; rr(g, 14, 116, W - 28, 18, 9); g.fill();
    const gr = g.createLinearGradient(14, 0, W - 14, 0); gr.addColorStop(0, '#22d3ee'); gr.addColorStop(1, '#a855f7');
    g.fillStyle = gr; rr(g, 14, 116, Math.max(18, (W - 28) * fill), 18, 9); g.fill();
    if (up) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = 20 + burst * 70; g.globalAlpha = 1 - burst; g.fillStyle = '#fde047'; g.fillRect(W / 2 + Math.cos(a) * r, 125 + Math.sin(a) * r, 3, 3); }
    g.globalAlpha = 1;
    for (let i = 0; i < 5; i++) pix(g, ['.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..'], { r: i < 3 + (up ? 2 : 0) ? '#ef4444' : '#3f3f46' }, 14 + i * 22, 160, 3);
  } },
  { id: 'pixel-hills', name: '8-bit Hills', group: 'games', frames: 48, delayMs: 70, draw: (g, t) => {
    g.fillStyle = '#38bdf8'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fef08a'; g.fillRect(90, 26, 20, 20);
    const layer = (base: number, amp: number, speed: number, color: string, seed: number) => {
      g.fillStyle = color;
      for (let x = 0; x < W; x += 5) { const u = (x + t * speed * W) / W * TAU; const h = base - Math.round((Math.sin(u * 6 + seed) * amp + Math.sin(u * 15 + seed * 2) * amp * .3) / 5) * 5; g.fillRect(x, h, 5, H - h); }
    };
    layer(150, 26, 1, '#6366f1', 1); layer(185, 18, 2, '#16a34a', 4); layer(215, 8, 3, '#854d0e', 7);
  } },
  { id: 'neural-net', name: 'Neural Net', group: 'code', frames: 48, delayMs: 60, draw: (g, t) => {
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
  { id: 'ai-sparkle', name: 'Sparkle', group: 'code', frames: 48, delayMs: 60, draw: (g, t) => {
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
  { id: 'thinking', name: 'Thinking…', group: 'code', frames: 30, delayMs: 60, draw: (g, t) => {
    bg(g, '#0f172a', '#020617');
    g.fillStyle = '#1e293b'; rr(g, 16, 96, W - 32, 50, 25); g.fill();
    g.beginPath(); g.moveTo(30, 140); g.lineTo(22, 160); g.lineTo(46, 144); g.fill();
    for (let i = 0; i < 3; i++) { const b = Math.max(0, Math.sin((t - i * .15) * TAU)); g.fillStyle = `rgba(226,232,240,${.4 + .6 * b})`; g.beginPath(); g.arc(46 + i * 21, 121 - b * 7, 6, 0, TAU); g.fill(); }
  } },
];
SAMPLES.push(...TECH_SAMPLES);

// ── Pop-culture homages: games, tech, AI and movies ──
const MONO = 'ui-monospace, Menlo, Consolas, monospace';
/** Neon text with a glow. */
function neon(g: G, str: string, x: number, y: number, size: number, color: string, blur = 12, weight = 900, font = SANS) {
  g.save(); g.shadowColor = color; g.shadowBlur = blur; g.fillStyle = color;
  g.font = `${weight} ${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  while (g.measureText(str).width > W - 8 && size > 9) g.font = `${weight} ${--size}px ${font}`;
  g.fillText(str, x, y); g.restore();
}
function sunsetGrid(g: G, t: number, horizon = 150) {
  const dusk = g.createLinearGradient(0, 0, 0, horizon);
  dusk.addColorStop(0, '#1a0633'); dusk.addColorStop(.6, '#7a1f6b'); dusk.addColorStop(1, '#ff6a3d');
  g.fillStyle = dusk; g.fillRect(0, 0, W, horizon);
  g.fillStyle = '#ffcf5a'; g.beginPath(); g.arc(W / 2, horizon, 34, Math.PI, 0); g.fill();
  g.fillStyle = '#7a1f6b'; for (let i = 0; i < 4; i++) g.fillRect(W / 2 - 36, horizon - 6 - i * 7, 72, 2 + i * .5);
  g.fillStyle = '#12021f'; g.fillRect(0, horizon, W, H - horizon);
  g.strokeStyle = '#ff3ea5'; g.lineWidth = 1.2;
  for (let i = -6; i <= 6; i++) { g.beginPath(); g.moveTo(W / 2 + i * 6, horizon); g.lineTo(W / 2 + i * 40, H); g.stroke(); }
  for (let i = 0; i < 8; i++) { const u = ((i + t * 2) % 8) / 8, y = horizon + (H - horizon) * u * u; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
}
function starShape(g: G, x: number, y: number, r: number) { starPath(g, x, y, r); }

const POP_SAMPLES: Sample[] = [
  // Games
  { id: 'neon-hud', name: 'Neon City HUD', group: 'games', frames: 48, delayMs: 80, draw: (g, t) => {
    sunsetGrid(g, t, 170);
    // Palm silhouettes
    g.fillStyle = '#12021f';
    for (const [px, h] of [[14, 70], [118, 58]] as [number, number][]) {
      g.fillRect(px - 2, 170 - h, 4, h);
      for (let i = 0; i < 5; i++) { g.save(); g.translate(px, 170 - h); g.rotate(-1.2 + i * .6); g.beginPath(); g.ellipse(13, 0, 14, 3, .2, 0, TAU); g.fill(); g.restore(); }
    }
    // HUD panel
    const money = Math.floor(18000 + 2400 * arc(t, .55, .8));
    neon(g, `$${String(money).padStart(8, '0')}`, W / 2, 20, 18, '#7CFC9A', 8, 900, MONO);
    const hp = .35 + .55 * (.5 + .5 * Math.cos(t * TAU));
    g.fillStyle = 'rgba(0,0,0,.55)'; rr(g, 10, 36, W - 20, 10, 3); g.fill(); rr(g, 10, 50, W - 20, 10, 3); g.fill();
    g.fillStyle = hp < .45 && Math.floor(t * 12) % 2 ? '#ff8aa0' : '#ff2d6f'; rr(g, 11, 37, (W - 22) * hp, 8, 2); g.fill();
    g.fillStyle = '#4cc9ff'; rr(g, 11, 51, (W - 22) * .7, 8, 2); g.fill();
    const lvl = steps(t, 5, .55, .8);
    for (let i = 0; i < 5; i++) {
      const on = i < lvl, flash = on && lvl === 5 && Math.floor(t * 16) % 2;
      g.save(); if (on) { g.shadowColor = '#ffd23f'; g.shadowBlur = 8; }
      g.fillStyle = flash ? '#ffffff' : on ? '#ffd23f' : 'rgba(255,255,255,.18)'; starShape(g, 20 + i * 24, 78, 9); g.fill(); g.restore();
    }
  } },
  { id: 'wanted', name: 'Wanted Level', group: 'games', frames: 40, delayMs: 70, draw: (g, t) => {
    const siren = Math.floor(t * 8) % 2;
    g.fillStyle = '#05030a'; g.fillRect(0, 0, W, H);
    const gr = g.createRadialGradient(siren ? 0 : W, 0, 10, siren ? 0 : W, 0, 220);
    gr.addColorStop(0, siren ? 'rgba(255,40,60,.55)' : 'rgba(40,120,255,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const lvl = 1 + steps(t, 4, .5, .8);
    for (let i = 0; i < 5; i++) {
      const on = i < lvl, y = 44 + i * 38;
      g.save(); if (on) { g.shadowColor = '#ffd23f'; g.shadowBlur = 14; }
      g.fillStyle = on ? (lvl === 5 && siren ? '#fff' : '#ffd23f') : 'rgba(255,255,255,.12)'; starShape(g, W / 2, y, 16); g.fill(); g.restore();
    }
  } },
  { id: 'mission-complete', name: 'Mission Complete', group: 'games', frames: 48, delayMs: 70, draw: (g, t) => {
    bg(g, '#1b1028', '#07040d');
    const k = arc(t, .25, .86);
    g.globalAlpha = k;
    neon(g, 'MISSION', W / 2, 84 - (1 - k) * 30, 26, '#ffd23f', 10);
    neon(g, 'COMPLETE', W / 2, 114 - (1 - k) * 30, 26, '#ffd23f', 10);
    if (t > .25) neon(g, `+$${Math.floor(Math.min(1, (t - .25) / .35) * 5000).toLocaleString('en-US')}`, W / 2, 156, 24, '#7CFC9A', 8, 900, MONO);
    if (t > .62) { g.globalAlpha = k * Math.min(1, (t - .62) / .08); neon(g, 'RESPECT +', W / 2, 190, 14, '#ff8ad8', 6); }
    g.globalAlpha = 1;
  } },
  { id: 'game-over', name: 'Continue?', group: 'games', frames: 50, delayMs: 100, draw: (g, t) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    neon(g, 'GAME', W / 2, 70, 30, '#ff3b3b', 8, 900, MONO); neon(g, 'OVER', W / 2, 104, 30, '#ff3b3b', 8, 900, MONO);
    neon(g, 'CONTINUE?', W / 2, 150, 16, '#ffffff', 4, 800, MONO);
    neon(g, String(9 - Math.floor(t * 10) % 10), W / 2, 192, 40, '#ffd23f', 10, 900, MONO);
  } },
  { id: 'press-start', name: 'Press Start', group: 'games', frames: 24, delayMs: 80, draw: (g, t) => {
    g.fillStyle = '#0a0a23'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 20; i++) { g.fillStyle = '#ffffff55'; g.fillRect(Math.round(rnd(i) * W), Math.round(rnd(i + 30) * H), 2, 2); }
    neon(g, 'INSERT', W / 2, 78, 26, '#ff4dd8', 12, 900, MONO); neon(g, 'COIN', W / 2, 110, 26, '#38e1ff', 12, 900, MONO);
    if (Math.floor(t * 4) % 2 === 0) neon(g, 'PRESS START', W / 2, 176, 15, '#fff', 6, 800, MONO);
    neon(g, '1 PLAYER', W / 2, 206, 11, '#9aa0ff', 0, 700, MONO);
  } },
  { id: 'achievement', name: 'Achievement Unlocked', group: 'games', frames: 48, delayMs: 70, draw: (g, t) => {
    bg(g, '#0f172a', '#020617');
    const k = t < .2 ? ease(t / .2) : t > .85 ? 1 - ease((t - .85) / .15) : 1, y = 60 + (1 - k) * -90;
    g.fillStyle = '#1f2937'; rr(g, 8, y, W - 16, 86, 14); g.fill();
    g.strokeStyle = '#facc15'; g.lineWidth = 2; rr(g, 8, y, W - 16, 86, 14); g.stroke();
    g.save(); g.shadowColor = '#facc15'; g.shadowBlur = 10; g.fillStyle = '#facc15'; starShape(g, W / 2, y + 24, 14); g.fill(); g.restore();
    txt(g, 'ACHIEVEMENT', W / 2, y + 50, 13, '#facc15', 900); txt(g, 'UNLOCKED', W / 2, y + 68, 13, '#facc15', 900);
    if (k === 1) txt(g, 'Touched grass', W / 2, 190, 15, '#e5e7eb', 800);
  } },
  { id: 'low-hp', name: 'Low Health', group: 'games', frames: 24, delayMs: 60, draw: (g, t) => {
    g.fillStyle = '#0b0b0b'; g.fillRect(0, 0, W, H);
    const k = Math.max(0, Math.sin(t * TAU * 2));
    const v = g.createRadialGradient(W / 2, H / 2, 30, W / 2, H / 2, 150); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(220,20,40,${.35 + .45 * k})`);
    g.fillStyle = v; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#ff3b5c'; g.lineWidth = 2.5; g.beginPath();
    for (let x = 0; x <= W; x += 2) { const u = ((x / W) - t) * 2, p = ((u % 1) + 1) % 1; const y = 120 - (p > .45 && p < .5 ? -30 : p > .5 && p < .55 ? 24 : 0); x ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
    neon(g, 'LOW HP', W / 2, 180, 26, '#ff3b5c', 8 + 10 * k);
  } },
  { id: 'cheat-code', name: 'Cheat Code', group: 'games', frames: 60, delayMs: 80, draw: (g, t) => {
    g.fillStyle = '#111'; g.fillRect(0, 0, W, H);
    const seq = ['↑', '↑', '↓', '↓', '←', '→', '←', '→', 'B', 'A'], n = Math.min(10, Math.floor(t / .6 * 11)), out = 1 - ease((t - .88) / .12);
    g.globalAlpha = out;
    seq.slice(0, n).forEach((c, i) => neon(g, c, 30 + (i % 4) * 26, 48 + Math.floor(i / 4) * 40, 26, i >= 8 ? '#ff4d6d' : '#e5e7eb', 4, 900));
    if (n === 10 && Math.floor(t * 20) % 3) neon(g, '+30 LIVES', W / 2, 200, 18, '#7CFC9A', 10);
    g.globalAlpha = 1;
  } },
  { id: 'snake', name: 'Snake', group: 'games', frames: 48, delayMs: 90, draw: (g, t) => {
    g.fillStyle = '#9bbc0f'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#8bac0f'; for (let y = 0; y < H; y += 12) for (let x = (y / 12) % 2 ? 12 : 0; x < W; x += 24) g.fillRect(x, y, 12, 12);
    // A loop around a rectangle; the snake is 10 cells long and the fruit sits ahead of it.
    const path: [number, number][] = [];
    for (let x = 1; x < 9; x++) path.push([x, 3]); for (let y = 3; y < 16; y++) path.push([9, y]);
    for (let x = 9; x > 1; x--) path.push([x, 16]); for (let y = 16; y > 3; y--) path.push([1, y]);
    const head = Math.floor(t * path.length);
    g.fillStyle = '#0f380f';
    for (let i = 0; i < 10; i++) { const [cx, cy] = path[(head - i + path.length) % path.length]; g.fillRect(cx * 12 + 1, cy * 12 + 1, 10, 10); }
    const [fx, fy] = path[(head + 6) % path.length]; g.fillStyle = '#306230'; g.fillRect(fx * 12 + 3, fy * 12 + 3, 6, 6);
    txt(g, String(120 + head * 10).padStart(4, '0'), W / 2, 228, 14, '#0f380f', 900, true);
  } },

  // Code & tech
  { id: 'blue-screen', name: 'Blue Screen', group: 'code', frames: 60, delayMs: 100, draw: (g, t) => {
    g.fillStyle = '#0a5fd6'; g.fillRect(0, 0, W, H);
    txt(g, ':(', 34, 62, 54, '#fff', 300);
    g.textAlign = 'left'; g.font = `600 13px ${SANS}`; g.fillStyle = '#fff';
    ['Something went', 'wrong. Restarting', 'for you.'].forEach((l, i) => g.fillText(l, 12, 118 + i * 17));
    g.font = `600 14px ${SANS}`; g.fillText(`${t < .8 ? Math.floor(t / .8 * 100) : t < .9 ? 100 : 0}% complete`, 12, 190);
    // It restarts: the screen goes dark, then the same blue screen comes back.
    if (t > .8) { g.fillStyle = `rgba(0,0,0,${Math.sin((t - .8) / .2 * Math.PI)})`; g.fillRect(0, 0, W, H); }
  } },
  { id: 'loading-99', name: 'Stuck at 99%', group: 'code', frames: 60, delayMs: 80, draw: (g, t) => {
    bg(g, '#111827', '#030712');
    const p = Math.round(99 * (t < .4 ? ease(t / .4) : t < .84 ? 1 : 1 - ease((t - .84) / .16)));
    neon(g, `${p}%`, W / 2, 104, 40, '#60a5fa', 10, 900, MONO);
    g.fillStyle = '#1f2937'; rr(g, 12, 136, W - 24, 12, 6); g.fill();
    g.fillStyle = '#60a5fa'; rr(g, 12, 136, Math.max(12, (W - 24) * p / 100), 12, 6); g.fill();
    if (t > .4 && t < .84) txt(g, 'almost there' + '...'.slice(0, 1 + Math.floor(t * 12) % 3), W / 2, 172, 13, '#9ca3af', 600);
    if (t >= .84) txt(g, 'starting over', W / 2, 172, 13, '#9ca3af', 600);
  } },
  { id: 'error-404', name: '404', group: 'code', frames: 30, delayMs: 70, draw: (g, t) => {
    g.fillStyle = '#0b0b10'; g.fillRect(0, 0, W, H);
    const glitch = Math.floor(t * 30) % 7 === 0, dx = glitch ? 4 : 0;
    g.globalCompositeOperation = 'lighter';
    neon(g, '404', W / 2 - dx, 110, 52, '#ff0055', 0, 900, MONO); neon(g, '404', W / 2 + dx, 112, 52, '#00e5ff', 0, 900, MONO);
    g.globalCompositeOperation = 'source-over';
    if (glitch) for (let i = 0; i < 4; i++) { g.fillStyle = '#ffffff22'; g.fillRect(0, 80 + rnd(i + t) * 60, W, 3); }
    txt(g, 'NOT FOUND', W / 2, 156, 15, '#e5e7eb', 800, true);
  } },
  { id: 'hello-world', name: 'Hello, World!', group: 'code', frames: 40, delayMs: 90, draw: (g, t) => {
    g.fillStyle = '#0d1117'; g.fillRect(0, 0, W, H);
    const lines = ['Hello,', 'World!'], n = steps(t, 12, .5, .78);
    g.font = `800 26px ${MONO}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#7ee787';
    let left = n, cx = 12, cy = 100;
    lines.forEach((l, i) => { const shown = l.slice(0, Math.max(0, left)); left -= l.length; g.fillText(shown, 12, 100 + i * 34); if (shown.length) { cx = 12 + g.measureText(shown).width; cy = 100 + i * 34; } });
    if (Math.floor(t * 8) % 2) { g.fillStyle = '#e6edf3'; g.fillRect(cx + 2, cy - 12, 12, 24); }
    txt(g, '$ ./hello', W / 2, 40, 13, '#8b949e', 600, true);
  } },
  { id: 'no-signal', name: 'No Signal', group: 'code', frames: 24, delayMs: 80, draw: (g, t) => {
    const bars = ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0'], bw = W / 7;
    bars.forEach((c, i) => { g.fillStyle = c; g.fillRect(i * bw, 0, bw + 1, 170); });
    const low = ['#0000c0', '#131313', '#c000c0', '#131313', '#00c0c0', '#131313', '#c0c0c0'];
    low.forEach((c, i) => { g.fillStyle = c; g.fillRect(i * bw, 170, bw + 1, 20); });
    g.fillStyle = '#101010'; g.fillRect(0, 190, W, 50);
    for (let i = 0; i < 300; i++) { g.fillStyle = rnd(i + Math.floor(t * 24) * 300) > .5 ? '#ffffff30' : '#00000030'; g.fillRect(rnd(i * 3 + Math.floor(t * 24)) * W, rnd(i * 7 + Math.floor(t * 24)) * H, 2, 1); }
    g.fillStyle = 'rgba(0,0,0,.75)'; rr(g, 14, 70, W - 28, 32, 6); g.fill();
    txt(g, 'NO SIGNAL', W / 2, 87, 16, '#fff', 900, true);
  } },

  // AI
  { id: 'ai-orb', name: 'Voice Orb', group: 'code', frames: 48, delayMs: 60, draw: (g, t) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    for (let i = 3; i >= 0; i--) {
      const r = 34 + i * 8 + Math.sin(t * TAU * 2 + i) * 4;
      const gr = g.createRadialGradient(W / 2, H / 2 - 20, 4, W / 2, H / 2 - 20, r);
      gr.addColorStop(0, `hsla(${190 + i * 30 + Math.sin(t * TAU) * 30},90%,70%,.9)`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(W / 2, H / 2 - 20, r, 0, TAU); g.fill();
    }
    for (let i = 0; i < 9; i++) { const h = 6 + Math.abs(Math.sin(t * TAU * 2 + i * .9)) * 26; g.fillStyle = '#a5f3fc'; rr(g, 26 + i * 10, 196 - h / 2, 5, h, 2.5); g.fill(); }
  } },
  { id: 'robot-face', name: 'Robot Face', group: 'code', frames: 40, delayMs: 80, draw: (g, t) => {
    g.fillStyle = '#05070a'; g.fillRect(0, 0, W, H);
    const blink = t > .9 ? 3 : 26, look = Math.sin(t * TAU) * 8;
    g.save(); g.shadowColor = '#22d3ee'; g.shadowBlur = 16; g.fillStyle = '#67e8f9';
    rr(g, 26 + look, 96 - blink / 2, 26, blink, 8); g.fill(); rr(g, 83 + look, 96 - blink / 2, 26, blink, 8); g.fill();
    g.lineWidth = 4; g.strokeStyle = '#67e8f9'; g.lineCap = 'round'; g.beginPath(); g.arc(W / 2, 140, 18, .2 * Math.PI, .8 * Math.PI); g.stroke();
    g.restore();
  } },
  { id: 'tokens', name: 'Token Stream', group: 'code', frames: 56, delayMs: 60, draw: (g, t) => {
    g.fillStyle = '#0b0614'; g.fillRect(0, 0, W, H);
    const cols = ['#c084fc', '#f472b6', '#60a5fa', '#34d399'], ROWS = 14;
    // One row of tokens arrives at a time at the bottom; finished rows scroll up. Rows repeat every loop.
    const p = t * ROWS, cur = Math.floor(p), frac = p - cur, slide = ease(frac / .25);
    for (let k = cur - 13; k <= cur; k++) {
      const seed = ((k % ROWS) + ROWS) % ROWS, y = 10 + (13 - (cur - k) + 1 - slide) * 17;
      const shown = k < cur ? 6 : Math.floor(frac * 7);
      let x = 8;
      for (let j = 0; j < shown && x < W - 8; j++) {
        const w = 10 + rnd(seed * 7 + j) * 22; g.fillStyle = cols[(seed + j) % 4]; g.globalAlpha = .85; rr(g, x, y, Math.min(w, W - 8 - x), 11, 4); g.fill(); x += w + 4;
      }
    }
    g.globalAlpha = 1;
  } },

  // Movies and retro
  { id: 'two-pills', name: 'Red or Blue', group: 'films', frames: 40, delayMs: 80, draw: (g, t) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) { const y = (rnd(i) * H + t * H * 2) % H; g.fillStyle = '#00ff4122'; g.font = `12px ${MONO}`; g.fillText('01', 8 + i * 14, y); }
    const k = .5 + .5 * Math.sin(t * TAU), pill = (x: number, c: string, a: number) => {
      g.save(); g.translate(x, 120); g.rotate(a); g.shadowColor = c; g.shadowBlur = 8 + 12 * k; g.fillStyle = c; rr(g, -11, -26, 22, 52, 11); g.fill();
      g.fillStyle = 'rgba(255,255,255,.4)'; rr(g, -6, -20, 5, 18, 3); g.fill(); g.restore();
    };
    pill(42, '#ef4444', -.3); pill(93, '#3b82f6', .3);
    txt(g, 'CHOOSE', W / 2, 196, 16, '#e5e7eb', 900, true);
  } },
  { id: 'laser-sword', name: 'Laser Sword', group: 'films', frames: 40, delayMs: 60, draw: (g, t) => {
    g.fillStyle = '#020208'; g.fillRect(0, 0, W, H);
    const len = 150 * arc(t, .22, .84), hum = 1 + Math.sin(t * TAU * 6) * .12, x = W / 2;
    g.save(); g.shadowColor = '#22c55e'; g.shadowBlur = 22 * hum; g.strokeStyle = '#86efac'; g.lineCap = 'round'; g.lineWidth = 9 * hum;
    g.beginPath(); g.moveTo(x, 176); g.lineTo(x, 176 - len); if (len > 1) g.stroke();
    g.shadowBlur = 0; g.strokeStyle = '#f0fdf4'; g.lineWidth = 3; if (len > 1) g.stroke(); g.restore();
    g.fillStyle = '#9ca3af'; rr(g, x - 7, 176, 14, 44, 3); g.fill();
    g.fillStyle = '#374151'; for (let i = 0; i < 4; i++) g.fillRect(x - 7, 186 + i * 7, 14, 3);
  } },
  { id: 'red-eye', name: 'Red Eye', group: 'films', frames: 40, delayMs: 80, draw: (g, t) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const k = .5 + .5 * Math.sin(t * TAU);
    g.fillStyle = '#1f1f1f'; g.beginPath(); g.arc(W / 2, H / 2, 50, 0, TAU); g.fill();
    g.strokeStyle = '#6b7280'; g.lineWidth = 3; g.stroke();
    const gr = g.createRadialGradient(W / 2, H / 2, 2, W / 2, H / 2, 40);
    gr.addColorStop(0, '#fff3b0'); gr.addColorStop(.18, '#ff3b1f'); gr.addColorStop(.6, `rgba(160,0,0,${.6 + .4 * k})`); gr.addColorStop(1, 'rgba(40,0,0,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(W / 2, H / 2, 40, 0, TAU); g.fill();
    const ring = (t * 1) % 1; g.strokeStyle = `rgba(255,59,31,${.35 * Math.sin(ring * Math.PI)})`; g.lineWidth = 2;
    g.beginPath(); g.arc(W / 2, H / 2, 52 + ring * 60, 0, TAU); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(W / 2 - 16, H / 2 - 18, 10, 5, -.6, 0, TAU); g.fill();
  } },
  { id: 'film-countdown', name: 'Film Countdown', group: 'films', frames: 60, delayMs: 80, draw: (g, t) => {
    const n = 5 - Math.floor(t * 5), u = (t * 5) % 1;
    g.fillStyle = '#c8bfa8'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#8f8572'; g.beginPath(); g.moveTo(W / 2, H / 2); g.arc(W / 2, H / 2, 120, -Math.PI / 2, -Math.PI / 2 + u * TAU); g.fill();
    g.strokeStyle = '#2a2620'; g.lineWidth = 2;
    g.beginPath(); g.arc(W / 2, H / 2, 54, 0, TAU); g.stroke(); g.beginPath(); g.arc(W / 2, H / 2, 46, 0, TAU); g.stroke();
    g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke();
    txt(g, String(n), W / 2, H / 2 + 2, 64, '#1c1a16', 900);
    for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(40,30,20,.35)'; g.fillRect(rnd(i + Math.floor(t * 30)) * W, rnd(i * 5 + Math.floor(t * 30)) * H, 1.5, 6); }
  } },
  { id: 'synthwave', name: 'Synthwave Drive', group: 'films', frames: 48, delayMs: 70, draw: (g, t) => {
    sunsetGrid(g, t, 140);
    neon(g, 'NIGHT', W / 2, 46, 24, '#ff4fd8', 12); neon(g, 'DRIVE', W / 2, 74, 24, '#4fe3ff', 12);
  } },
];
SAMPLES.push(...POP_SAMPLES);

// ── Brand and tech-stack logos (simplified, trademarks of their owners) ──
const CX = W / 2, CY = H / 2 - 6;
function poly(g: G, pts: [number, number][], x = 0, y = 0) { g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(x + a, y + b) : g.moveTo(x + a, y + b))); g.closePath(); }
const rad = (d: number) => d * Math.PI / 180;
/** Grows in over the first part of the loop, holds, then eases out at the end. */
const intro = (t: number, len = .35) => (t < len ? ease(t / len) : t > .92 ? 1 - ease((t - .92) / .08) : 1);
/** Like intro, starting `d` later; every part leaves together at the end. */
const build = (t: number, d: number, len = .2) => (t > .92 ? 1 - ease((t - .92) / .08) : ease((t - d) / len));

const BRAND_SAMPLES: Sample[] = [
  { id: 'brand-google', name: 'Google', group: 'logos', frames: 48, delayMs: 60, draw: (g, t) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    const p = arc(t, .4, .8) * 324, r = 34, segs: [string, number, number][] = [['#4285F4', -2, 45], ['#34A853', 45, 150], ['#FBBC05', 150, 210], ['#EA4335', 210, 322]];
    g.lineWidth = 15; g.lineCap = 'butt';
    for (const [c, a, b] of segs) { const e = Math.min(b, -2 + p); if (e <= a) continue; g.strokeStyle = c; g.beginPath(); g.arc(CX, CY, r, rad(a), rad(e)); g.stroke(); }
    if (p > 300) { g.fillStyle = '#4285F4'; g.fillRect(CX, CY - 7.5, (r + 7.5) * Math.min(1, (p - 300) / 24), 15); }
  } },
  { id: 'brand-chrome', name: 'Chrome', group: 'logos', frames: 72, delayMs: 50, draw: (g, t) => {
    g.fillStyle = '#202124'; g.fillRect(0, 0, W, H);
    g.save(); g.translate(CX, CY); g.rotate(t * TAU);
    ([['#DB4437', -150], ['#F4B400', -30], ['#0F9D58', 90]] as [string, number][]).forEach(([c, a]) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 50, rad(a), rad(a + 120)); g.closePath(); g.fill(); });
    g.restore();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(CX, CY, 23, 0, TAU); g.fill();
    g.fillStyle = '#4285F4'; g.beginPath(); g.arc(CX, CY, 18, 0, TAU); g.fill();
  } },
  { id: 'brand-youtube', name: 'YouTube', group: 'logos', frames: 40, delayMs: 70, draw: (g, t) => {
    g.fillStyle = '#0f0f0f'; g.fillRect(0, 0, W, H);
    const press = t < .12 ? 1 - Math.sin(t / .12 * Math.PI) * .08 : 1;
    g.save(); g.translate(CX, CY); g.scale(press, press);
    g.fillStyle = '#FF0000'; rr(g, -48, -34, 96, 68, 20); g.fill();
    g.fillStyle = '#fff'; poly(g, [[-13, -19], [-13, 19], [20, 0]]); g.fill(); g.restore();
    g.fillStyle = '#3f3f3f'; g.fillRect(12, 200, W - 24, 4); g.fillStyle = '#FF0000'; g.fillRect(12, 200, (W - 24) * t, 4);
    g.beginPath(); g.arc(12 + (W - 24) * t, 202, 5, 0, TAU); g.fill();
    txt(g, `0:${String(Math.floor(t * 10)).padStart(2, '0')} / 0:10`, CX, 220, 11, '#aaa', 600);
  } },
  { id: 'brand-spotify', name: 'Spotify', group: 'logos', frames: 32, delayMs: 60, draw: (g, t) => {
    g.fillStyle = '#121212'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#1DB954'; g.beginPath(); g.arc(CX, CY, 50, 0, TAU); g.fill();
    g.strokeStyle = '#121212'; g.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const y = CY - 16 + i * 15, half = 32 - i * 6, beat = 1 + .25 * Math.max(0, Math.sin((t - i * .1) * TAU * 2));
      g.lineWidth = (9 - i * 1.6) * beat; g.beginPath(); g.moveTo(CX - half, y); g.quadraticCurveTo(CX, y - 13 + i * 2, CX + half, y + 4); g.stroke();
    }
    for (let i = 0; i < 7; i++) { const h = 6 + Math.abs(Math.sin(t * TAU * 2 + i * 1.3)) * 20; g.fillStyle = '#1DB954'; rr(g, 30 + i * 11, 200 - h, 6, h, 3); g.fill(); }
  } },
  { id: 'brand-netflix', name: 'Netflix', group: 'logos', frames: 40, delayMs: 60, draw: (g, t) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const a = build(t, 0), b = build(t, .1), c = build(t, .2), x = CX - 26, top = CY - 56, h = 112;
    g.fillStyle = '#B1060F'; g.fillRect(x, top + h * (1 - a), 17, h * a);
    g.fillStyle = '#B1060F'; g.fillRect(x + 35, top, 17, h * c);
    g.fillStyle = '#E50914'; poly(g, [[x, top], [x + 17, top], [x + 52, top + h * b], [x + 35, top + h * b]]); if (b > 0) g.fill();
    if (t > .35 && t < .9) for (let i = 0; i < 10; i++) { g.fillStyle = `hsla(${i * 36},90%,60%,${.15 * Math.sin((t - .35) / .55 * Math.PI)})`; g.fillRect(x - 10 + i * 7, 0, 4, H); }
  } },
  { id: 'brand-amazon', name: 'Amazon', group: 'logos', frames: 40, delayMs: 70, draw: (g, t) => {
    g.fillStyle = '#131921'; g.fillRect(0, 0, W, H);
    const bob = Math.abs(Math.sin(t * TAU * 2)) * -8;
    g.fillStyle = '#C8A26B'; rr(g, CX - 26, CY - 52 + bob, 52, 40, 3); g.fill();
    g.fillStyle = '#A9824D'; g.fillRect(CX - 26, CY - 52 + bob, 52, 6); g.fillStyle = '#e8d3a8'; g.fillRect(CX - 5, CY - 52 + bob, 10, 40);
    const p = intro(t, .4), pts: [number, number][] = [];
    for (let i = 0; i <= 30; i++) { const u = i / 30, x = (1 - u) ** 2 * (CX - 44) + 2 * (1 - u) * u * CX + u * u * (CX + 40), y = (1 - u) ** 2 * (CY + 10) + 2 * (1 - u) * u * (CY + 44) + u * u * (CY + 4); pts.push([x, y]); }
    const n = Math.max(1, Math.round(p * 30));
    g.strokeStyle = '#FF9900'; g.lineWidth = 8; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.slice(0, n + 1).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    if (n === 30) { g.beginPath(); g.moveTo(CX + 30, CY - 2); g.lineTo(CX + 41, CY + 4); g.lineTo(CX + 36, CY + 16); g.stroke(); }
  } },
  { id: 'brand-meta', name: 'Meta', group: 'logos', frames: 48, delayMs: 60, draw: (g, t) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    const pt = (u: number): [number, number] => { const s2 = Math.sin(u) ** 2; return [CX + 54 * Math.cos(u) / (1 + s2), CY + 54 * Math.sin(u) * Math.cos(u) / (1 + s2) * 1.5]; };
    const gr = g.createLinearGradient(CX - 54, 0, CX + 54, 0); gr.addColorStop(0, '#0064E0'); gr.addColorStop(1, '#0082FB');
    g.strokeStyle = gr; g.lineWidth = 12; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
    for (let i = 0; i <= 80; i++) { const [x, y] = pt(i / 80 * TAU); i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
    const [dx, dy] = pt(t * TAU); g.fillStyle = '#fff'; g.beginPath(); g.arc(dx, dy, 3.5, 0, TAU); g.fill();
  } },
  { id: 'brand-android', name: 'Android', group: 'logos', frames: 40, delayMs: 70, draw: (g, t) => {
    g.fillStyle = '#073042'; g.fillRect(0, 0, W, H);
    const bob = Math.sin(t * TAU) * 4, y = CY + 20 + bob, wig = Math.sin(t * TAU * 2) * .15;
    g.strokeStyle = '#3DDC84'; g.lineWidth = 5; g.lineCap = 'round';
    for (const sx of [-1, 1]) { g.save(); g.translate(CX + sx * 22, y - 34); g.rotate(sx * (.45 + wig)); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -18); g.stroke(); g.restore(); }
    g.fillStyle = '#3DDC84'; g.beginPath(); g.arc(CX, y, 46, Math.PI, 0); g.closePath(); g.fill();
    const blink = t > .86 && t < .92 ? 1 : 6;
    g.fillStyle = '#073042'; g.beginPath(); g.ellipse(CX - 20, y - 20, 6, blink, 0, 0, TAU); g.ellipse(CX + 20, y - 20, 6, blink, 0, 0, TAU); g.fill();
  } },
  { id: 'brand-instagram', name: 'Instagram', group: 'logos', frames: 40, delayMs: 60, draw: (g, t) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const a = t * TAU, gr = g.createLinearGradient(CX + Math.cos(a) * 50, CY + Math.sin(a) * 50, CX - Math.cos(a) * 50, CY - Math.sin(a) * 50);
    gr.addColorStop(0, '#FEDA75'); gr.addColorStop(.3, '#FA7E1E'); gr.addColorStop(.6, '#D62976'); gr.addColorStop(1, '#4F5BD5');
    g.strokeStyle = gr; g.fillStyle = gr; g.lineWidth = 9;
    rr(g, CX - 44, CY - 44, 88, 88, 26); g.stroke();
    g.beginPath(); g.arc(CX, CY, 21, 0, TAU); g.stroke();
    g.beginPath(); g.arc(CX + 26, CY - 26, 5.5, 0, TAU); g.fill();
    if (t > .5 && t < .6) { g.fillStyle = `rgba(255,255,255,${.7 * (1 - (t - .5) / .1)})`; g.fillRect(0, 0, W, H); }
  } },
  { id: 'brand-tesla', name: 'Tesla', group: 'logos', frames: 40, delayMs: 70, draw: (g, t) => {
    g.fillStyle = '#0b0b0b'; g.fillRect(0, 0, W, H);
    g.save(); g.shadowColor = '#E82127'; g.shadowBlur = 6 + 10 * (.5 + .5 * Math.sin(t * TAU)); g.fillStyle = '#E82127';
    g.beginPath(); g.moveTo(CX - 50, CY - 54); g.quadraticCurveTo(CX, CY - 70, CX + 50, CY - 54); g.lineTo(CX + 49, CY - 51); g.quadraticCurveTo(CX, CY - 64, CX - 49, CY - 51); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(CX - 48, CY - 44); g.quadraticCurveTo(CX, CY - 58, CX + 48, CY - 44); g.lineTo(CX + 40, CY - 34); g.quadraticCurveTo(CX + 16, CY - 40, CX + 10, CY - 38);
    g.lineTo(CX, CY + 58); g.lineTo(CX - 10, CY - 38); g.quadraticCurveTo(CX - 16, CY - 40, CX - 40, CY - 34); g.closePath(); g.fill(); g.restore();
    // Headlights passing: a bright band crosses the mark once, then it rests.
    const u = (t - .15) / .4;
    if (u > 0 && u < 1) {
      g.save(); g.globalCompositeOperation = 'source-atop';
      const bx = CX - 90 + u * 180, band = g.createLinearGradient(bx - 22, 0, bx + 22, 0);
      band.addColorStop(0, 'rgba(255,255,255,0)'); band.addColorStop(.5, 'rgba(255,230,230,.75)'); band.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = band; g.fillRect(CX - 60, CY - 80, 120, 150); g.restore();
    }
  } },
];

const STACK_SAMPLES: Sample[] = [
  { id: 'stack-react', name: 'React', group: 'code', frames: 48, delayMs: 60, draw: (g, t) => {
    g.fillStyle = '#20232a'; g.fillRect(0, 0, W, H);
    g.save(); g.translate(CX, CY); g.rotate(t * Math.PI / 3); g.strokeStyle = '#61dafb'; g.lineWidth = 3.5;
    for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * Math.PI / 3); g.beginPath(); g.ellipse(0, 0, 50, 19, 0, 0, TAU); g.stroke();
      const a = t * TAU * 2 + i * 2.1; g.fillStyle = '#fff'; g.beginPath(); g.arc(Math.cos(a) * 50, Math.sin(a) * 19, 3, 0, TAU); g.fill(); g.restore(); }
    g.fillStyle = '#61dafb'; g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.fill(); g.restore();
  } },
  { id: 'stack-js', name: 'JavaScript', group: 'code', frames: 32, delayMs: 90, draw: (g, t) => {
    g.fillStyle = '#111'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#F7DF1E'; g.fillRect(CX - 50, CY - 50, 100, 100);
    const n = steps(t, 2, .25, .84), str = 'JS'.slice(0, n);
    g.font = `800 44px ${SANS}`; g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.fillStyle = '#000'; g.fillText(str, CX + 44, CY + 42);
    if (n < 2 || Math.floor(t * 8) % 2) g.fillRect(CX + 46, CY + 10, 3, 32);
  } },
  { id: 'stack-ts', name: 'TypeScript', group: 'code', frames: 32, delayMs: 90, draw: (g, t) => {
    g.fillStyle = '#0d1117'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#3178C6'; rr(g, CX - 50, CY - 50, 100, 100, 8); g.fill();
    const n = steps(t, 2, .25, .84), str = 'TS'.slice(0, n);
    g.font = `800 44px ${SANS}`; g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; g.fillText(str, CX + 44, CY + 42);
    if (n < 2 || Math.floor(t * 8) % 2) g.fillRect(CX + 46, CY + 10, 3, 32);
  } },
  { id: 'stack-python', name: 'Python', group: 'code', frames: 60, delayMs: 60, draw: (g, t) => {
    g.fillStyle = '#14181d'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(rnd(i) * W, rnd(i + 40) * H, 2, 2); }
    // Two snakes, blue and yellow, chase each other round a wavy track. The body follows the
    // track the head has just taken, so they slither rather than wobble.
    const at = (a: number): [number, number] => { const r = 40 + Math.sin(a * 5) * 7; return [CX + Math.cos(a) * r, CY + Math.sin(a) * r * 1.3]; };
    const snake = (phase: number, body: string, dark: string) => {
      const head = t * TAU + phase, N = 40;
      for (let i = N; i >= 1; i--) {
        const s2 = i / N, [x, y] = at(head - s2 * 2.6), w = 3 + 6.5 * (1 - s2) ** .6;
        g.fillStyle = i % 5 === 0 ? dark : body; g.beginPath(); g.arc(x, y, w, 0, TAU); g.fill();
      }
      const [hx, hy] = at(head), [px, py] = at(head - .05), dir = Math.atan2(hy - py, hx - px);
      g.save(); g.translate(hx, hy); g.rotate(dir);
      if (Math.sin(t * TAU * 6 + phase) > .55) { g.strokeStyle = '#ef4444'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(10, 0); g.lineTo(19, 0); g.lineTo(23, -3); g.moveTo(19, 0); g.lineTo(23, 3); g.stroke(); }
      g.fillStyle = body; g.beginPath(); g.ellipse(2, 0, 12, 9, 0, 0, TAU); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(4, -4.5, 3, 0, TAU); g.arc(4, 4.5, 3, 0, TAU); g.fill();
      g.fillStyle = '#111'; g.beginPath(); g.arc(5, -4.5, 1.6, 0, TAU); g.arc(5, 4.5, 1.6, 0, TAU); g.fill();
      g.restore();
    };
    snake(0, '#3776AB', '#285580'); snake(Math.PI, '#FFD43B', '#d4a90f');
    txt(g, 'python', CX, H - 22, 15, '#9ca3af', 800, true);
  } },
  { id: 'stack-node', name: 'Node.js', group: 'code', frames: 40, delayMs: 70, draw: (g, t) => {
    g.fillStyle = '#0b1f0b'; g.fillRect(0, 0, W, H);
    const hex: [number, number][] = Array.from({ length: 6 }, (_, i) => [Math.cos(rad(-90 + i * 60)) * 52, Math.sin(rad(-90 + i * 60)) * 52]);
    g.save(); g.translate(CX, CY); g.scale(Math.cos(t * TAU) || .01, 1);
    g.shadowColor = '#5FA04E'; g.shadowBlur = 14; g.fillStyle = '#5FA04E'; poly(g, hex); g.fill(); g.shadowBlur = 0;
    if (Math.cos(t * TAU) > 0) txt(g, 'JS', 0, 2, 34, '#fff', 800); g.restore();
    txt(g, 'node', CX, CY + 82, 22, '#8CC84B', 800);
  } },
  { id: 'stack-docker', name: 'Docker', group: 'code', frames: 48, delayMs: 70, draw: (g, t) => {
    g.fillStyle = '#0b2a4a'; g.fillRect(0, 0, W, H);
    const y = CY + 24 + Math.sin(t * TAU) * 3, x = CX;
    const boxes: [number, number][] = [[-40, 0], [-26, 0], [-12, 0], [2, 0], [16, 0], [-26, -12], [-12, -12], [2, -12], [-12, -24]];
    const n = Math.min(boxes.length, Math.floor(intro(t, .5) * boxes.length + .001));
    g.fillStyle = '#2496ED';
    boxes.slice(0, n).forEach(([bx, by]) => { rr(g, x + bx, y - 14 + by, 12, 10, 1.5); g.fill(); });
    g.beginPath(); g.moveTo(x - 52, y); g.lineTo(x + 36, y); g.quadraticCurveTo(x + 46, y - 16, x + 58, y - 12); g.quadraticCurveTo(x + 52, y + 4, x + 42, y + 10);
    g.quadraticCurveTo(x + 10, y + 44, x - 30, y + 34); g.quadraticCurveTo(x - 52, y + 24, x - 52, y); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 32, y + 12, 2.5, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(36,150,237,.5)'; g.lineWidth = 2;
    for (let k = 0; k < 2; k++) { g.beginPath(); for (let i = 0; i <= W; i += 4) { const yy = 200 + k * 12 + Math.sin(i / 12 + t * TAU + k) * 3; i ? g.lineTo(i, yy) : g.moveTo(i, yy); } g.stroke(); }
  } },
  { id: 'stack-rust', name: 'Rust', group: 'code', frames: 32, delayMs: 70, draw: (g, t) => {
    g.fillStyle = '#1a1a1a'; g.fillRect(0, 0, W, H);
    g.save(); g.translate(CX, CY); g.rotate(t * TAU / 16); g.fillStyle = '#F74C00'; g.beginPath();
    for (let i = 0; i < 32; i++) { const a = i * TAU / 32, r = i % 2 ? 44 : 52; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    g.closePath(); g.fill(); g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(0, 0, 36, 0, TAU); g.fill(); g.restore();
    txt(g, 'R', CX, CY + 2, 46, '#F74C00', 900);
  } },
  { id: 'stack-go', name: 'Go', group: 'code', frames: 24, delayMs: 60, draw: (g, t) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 3; i++) { const len = 26 - i * 6, x = 8 + ((t * 40 + i * 13) % 20); g.fillStyle = '#00ADD8'; rr(g, x, CY - 12 + i * 10, len, 4, 2); g.fill(); }
    g.save(); g.translate(CX + 14, CY); g.transform(1, 0, -.22, 1, 0, 0);
    g.font = `900 52px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#00ADD8'; g.fillText('GO', 0, 2); g.restore();
  } },
  { id: 'stack-k8s', name: 'Kubernetes', group: 'code', frames: 28, delayMs: 70, draw: (g, t) => {
    g.fillStyle = '#0d1b33'; g.fillRect(0, 0, W, H);
    const hep: [number, number][] = Array.from({ length: 7 }, (_, i) => [Math.cos(rad(-90 + i * 360 / 7)) * 54, Math.sin(rad(-90 + i * 360 / 7)) * 54]);
    g.save(); g.translate(CX, CY); g.fillStyle = '#326CE5'; poly(g, hep); g.fill();
    g.rotate(t * TAU / 7); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.arc(0, 0, 22, 0, TAU); g.stroke();
    for (let i = 0; i < 7; i++) { const a = rad(-90 + i * 360 / 7); g.beginPath(); g.moveTo(Math.cos(a) * 6, Math.sin(a) * 6); g.lineTo(Math.cos(a) * 36, Math.sin(a) * 36); g.stroke(); g.beginPath(); g.arc(Math.cos(a) * 38, Math.sin(a) * 38, 4, 0, TAU); g.fill(); }
    g.beginPath(); g.arc(0, 0, 6, 0, TAU); g.fill(); g.restore();
  } },
  { id: 'stack-git', name: 'Git', group: 'code', frames: 36, delayMs: 70, draw: (g, t) => {
    g.fillStyle = '#1e1e1e'; g.fillRect(0, 0, W, H);
    g.save(); g.translate(CX, CY); g.rotate(Math.PI / 4); g.fillStyle = '#F05032'; rr(g, -42, -42, 84, 84, 12); g.fill(); g.restore();
    const nodes: [number, number][] = [[CX - 4, CY + 26], [CX - 4, CY - 26], [CX + 22, CY]];
    g.strokeStyle = '#fff'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(nodes[0][0], nodes[0][1]); g.lineTo(nodes[1][0], nodes[1][1] - 16); g.moveTo(CX - 4, CY - 10); g.lineTo(nodes[2][0], nodes[2][1]); g.stroke();
    // A commit leaves the bottom node, goes up the main line, comes back and takes the branch.
    const [a, b, c] = nodes, fork: [number, number] = [CX - 4, CY - 10];
    const along = (p: [number, number], q: [number, number], u: number): [number, number] => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
    const u = (t * 2) % 1, toBranch = t >= .5, travel = ease(Math.min(1, u / .7));
    const dot = toBranch ? (travel < .5 ? along(a, fork, travel * 2) : along(fork, c, travel * 2 - 1)) : along(a, b, travel);
    const arrived = u > .7 ? 1 - (u - .7) / .3 : 0;
    nodes.forEach(([x, y], i) => { const hit = (i === 1 && !toBranch) || (i === 2 && toBranch) ? arrived : i === 0 ? Math.max(0, 1 - u / .15) : 0; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 8 + hit * 3, 0, TAU); g.fill(); });
    if (u < .72) { g.fillStyle = '#F05032'; g.beginPath(); g.arc(dot[0], dot[1], 4, 0, TAU); g.fill(); }
  } },
  { id: 'stack-html', name: 'HTML5', group: 'code', frames: 36, delayMs: 70, draw: (g, t) => {
    g.fillStyle = '#1a1a1a'; g.fillRect(0, 0, W, H);
    const k = intro(t, .3), up = (1 - k) * 30; g.globalAlpha = k;
    g.fillStyle = '#E34F26'; poly(g, [[-46, -54], [46, -54], [38, 42], [0, 54], [-38, 42]], CX, CY + up); g.fill();
    g.fillStyle = '#F06529'; poly(g, [[0, -46], [38, -46], [31, 36], [0, 45]], CX, CY + up); g.fill();
    g.globalAlpha = k * build(t, .22, .12); txt(g, '5', CX, CY + 2 + up, 62, '#fff', 900); g.globalAlpha = 1;
  } },
  { id: 'stack-vue', name: 'Vue', group: 'code', frames: 36, delayMs: 70, draw: (g, t) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    const a = build(t, 0), b = build(t, .08), c = build(t, .16);
    g.globalAlpha = a; g.fillStyle = '#41B883'; poly(g, [[-54, -42], [54, -42], [0, 50]], CX, CY - (1 - a) * 40); if (a > 0) g.fill();
    g.globalAlpha = b; g.fillStyle = '#34495E'; poly(g, [[-31, -42], [31, -42], [0, 11]], CX, CY - (1 - b) * 40); if (b > 0) g.fill();
    g.globalAlpha = c; g.fillStyle = '#ffffff'; poly(g, [[-14, -42], [14, -42], [0, -18]], CX, CY - (1 - c) * 40); if (c > 0) g.fill(); g.globalAlpha = 1;
  } },
  { id: 'stack-figma', name: 'Figma', group: 'code', frames: 40, delayMs: 70, draw: (g, t) => {
    g.fillStyle = '#1e1e1e'; g.fillRect(0, 0, W, H);
    const s2 = 30, x0 = CX - s2, y0 = CY - s2 * 1.5;
    const half = (x: number, y: number, left: boolean) => { g.beginPath(); if (left) { g.arc(x + s2 / 2, y + s2 / 2, s2 / 2, Math.PI / 2, Math.PI * 1.5); g.lineTo(x + s2, y); g.lineTo(x + s2, y + s2); } else { g.arc(x + s2 / 2, y + s2 / 2, s2 / 2, -Math.PI / 2, Math.PI / 2); g.lineTo(x, y + s2); g.lineTo(x, y); } g.closePath(); g.fill(); };
    const parts: [string, (k: number) => void][] = [
      ['#F24E1E', (k) => half(x0 - (1 - k) * 60, y0, true)],
      ['#FF7262', (k) => half(x0 + s2 + (1 - k) * 60, y0, false)],
      ['#A259FF', (k) => half(x0 - (1 - k) * 60, y0 + s2, true)],
      ['#1ABCFE', (k) => { g.beginPath(); g.arc(x0 + s2 * 1.5 + (1 - k) * 60, y0 + s2 * 1.5, s2 / 2, 0, TAU); g.fill(); }],
      ['#0ACF83', (k) => { const x = x0 - (1 - k) * 60, y = y0 + s2 * 2; g.beginPath(); g.moveTo(x + s2, y); g.lineTo(x + s2, y + s2 / 2); g.arc(x + s2 / 2, y + s2 / 2, s2 / 2, 0, Math.PI * 1.5); g.closePath(); g.fill(); }],
    ];
    parts.forEach(([c, f], i) => { const k = build(t, i * .06, .25); if (k <= 0) return; g.fillStyle = c; g.globalAlpha = k; f(k); g.globalAlpha = 1; });
  } },
];
SAMPLES.push(...BRAND_SAMPLES, ...STACK_SAMPLES);

// ── More pixel art ──
const flip = (rows: string[]) => rows.map((r) => [...r].reverse().join(''));
const POTION = ['...ccc...', '...ccc...', '...g.g...', '...g.g...', '..g...g..', '.g.....g.', 'gpppppppg', 'gpppppppg', 'gpppppppg', '.gpppppg.', '..ggggg..'];
const CHEST_LID = ['.dddddddddd.', 'dwwwwwwwwwwd', 'dddddddddddd'];
const CHEST_BASE = ['dwwwwyywwwwd', 'dwwwwyywwwwd', 'dwwwwwwwwwwd', 'dddddddddddd'];
const SWORD = ['...w...', '..sws..', ...Array(11).fill('..sws..'), '.ggggg.', 'ggggggg', '...h...', '...h...', '...h...', '..ggg..'];
const UFO = ['.....cccccc.....', '....cccccccc....', '..ssssssssssss..', 'ssssssssssssssss', '.ssssssssssssss.', '...ssssssssss...'];
const COW = ['.wwwww.', 'wbwwbww', 'wwwwwwk', '.w.w.w.'];
const CACTUS = ['...gg...', '...gg...', 'g..gg...', 'g..gg..g', 'gg.gg..g', '.gggg.gg', '...ggggg', '...gg...', '...gg...', '...gg...', '...gg...'];
const DUCK = ['....yyy...', '...yyyyy..', '...yykyyoo', '....yyyy..', 'yy.yyyyyy.', 'yyyyyyyyyy', '.yyyyyyyy.', '..yyyyyy..'];
const FISH = ['..oo....', '.oooo.oo', 'ooookooo', '.oooo.oo', '..oo....'];
const PIXEL_SAMPLES: Sample[] = [
  { id: 'pixel-potion', name: 'Bubbling Potion', group: 'games', frames: 32, delayMs: 80, draw: (g, t) => {
    g.fillStyle = '#140f24'; g.fillRect(0, 0, W, H);
    const x = 23, y = 64, s2 = 10;
    g.save(); g.shadowColor = '#c026d3'; g.shadowBlur = 18 + 8 * Math.sin(t * TAU);
    pix(g, POTION, { c: '#a16207', g: '#e2e8f0', p: '#c026d3' }, x, y, s2); g.restore();
    for (let i = 0; i < 4; i++) { const u = (t * 2 + i / 4) % 1, bx = x + (2 + (i * 2) % 5) * s2, by = y + 9 * s2 - u * 3 * s2; g.fillStyle = '#f5d0fe'; g.fillRect(bx, Math.round(by / 5) * 5, 5, 5); }
    for (let i = 0; i < 3; i++) { const u = (t + i / 3) % 1; g.globalAlpha = 1 - u; g.fillStyle = '#f0abfc'; g.fillRect(x + 3.5 * s2 + (i - 1) * 12, y - u * 40, 5, 5); g.globalAlpha = 1; }
  } },
  { id: 'pixel-chest', name: 'Treasure Chest', group: 'games', frames: 40, delayMs: 70, draw: (g, t) => {
    g.fillStyle = '#1c1917'; g.fillRect(0, 0, W, H);
    const s2 = 9, x = (W - 12 * s2) / 2, y = 130, open = t > .2 && t < .85 ? 1 : 0;
    if (open) { g.save(); g.shadowColor = '#facc15'; g.shadowBlur = 30; g.fillStyle = '#fde68a'; g.fillRect(x + s2, y - 4, 10 * s2, 6); g.restore(); }
    pix(g, CHEST_BASE, { d: '#451a03', w: '#92400e', y: '#facc15' }, x, y, s2);
    pix(g, CHEST_LID, { d: '#451a03', w: '#b45309' }, x, y - 3 * s2 - open * 22, s2);
    if (open) for (let i = 0; i < 8; i++) { const u = ((t - .2) / .65 * 1.6 + i / 8) % 1, cx = W / 2 + (i - 3.5) * 9 * u * 1.6, cy = y - 10 - Math.sin(u * Math.PI) * 80; g.fillStyle = i % 2 ? '#facc15' : '#fde047'; g.fillRect(Math.round(cx), Math.round(cy), 6, 6); }
  } },
  { id: 'pixel-sword', name: 'Legendary Sword', group: 'games', frames: 32, delayMs: 70, draw: (g, t) => {
    g.fillStyle = '#0c1222'; g.fillRect(0, 0, W, H);
    const s2 = 9, x = (W - 7 * s2) / 2, y = 22 + Math.round(Math.sin(t * TAU) * 1.5) * 2;
    pix(g, SWORD, { w: '#f8fafc', s: '#94a3b8', g: '#eab308', h: '#78350f' }, x, y, s2);
    if (t < .45) { const sy = y + 13 * s2 - ease(t / .45) * 13 * s2; g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(x + 3 * s2, y + Math.round((sy - y) / s2) * s2, s2, s2 * 2); }
    for (let i = 0; i < 5; i++) { const k = Math.max(0, Math.sin((t + i / 5) * TAU)); if (k < .7) continue; g.fillStyle = '#fef08a'; const px = 20 + rnd(i) * 95, py = 30 + rnd(i + 7) * 150; g.fillRect(px, py, 4, 4); g.fillRect(px - 4, py, 3, 4); g.fillRect(px + 5, py, 3, 4); }
  } },
  { id: 'pixel-ufo', name: 'UFO Pickup', group: 'games', frames: 40, delayMs: 80, draw: (g, t) => {
    g.fillStyle = '#0b1026'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 18; i++) { g.fillStyle = '#ffffff88'; g.fillRect(Math.round(rnd(i) * W), Math.round(rnd(i + 4) * 120), 2, 2); }
    g.fillStyle = '#14532d'; g.fillRect(0, 210, W, 30);
    const s2 = 6, ux = (W - 16 * s2) / 2, uy = 40 + Math.sin(t * TAU) * 4;
    g.fillStyle = 'rgba(253,224,71,.22)'; poly(g, [[ux + 5 * s2, uy + 6 * s2], [ux + 11 * s2, uy + 6 * s2], [ux + 15 * s2, 212], [ux + s2, 212]]); g.fill();
    pix(g, COW, { w: '#f8fafc', b: '#111', k: '#fda4af' }, (W - 7 * 6) / 2, 186 - Math.sin(t * Math.PI) * 110, 6);
    pix(g, UFO, { c: '#67e8f9', s: '#94a3b8' }, ux, uy, s2);
    for (let i = 0; i < 4; i++) { g.fillStyle = (Math.floor(t * 12) + i) % 2 ? '#f43f5e' : '#fde047'; g.fillRect(ux + (3 + i * 3) * s2, uy + 4 * s2, s2, s2); }
  } },
  { id: 'pixel-desert', name: 'Desert Day', group: 'games', frames: 48, delayMs: 80, draw: (g, t) => {
    g.fillStyle = '#fbbf24'; g.fillRect(0, 0, W, H); g.fillStyle = '#fde68a'; g.fillRect(0, 0, W, 120);
    g.fillStyle = '#fff7ed'; g.fillRect(96, 22, 22, 22);
    g.fillStyle = '#f59e0b'; for (let x = 0; x < W; x += 5) { const h = 150 + Math.round(Math.sin((x + t * W) / W * TAU * 5) * 3) * 5; g.fillRect(x, h, 5, H - h); }
    pix(g, CACTUS, { g: '#15803d' }, 30, 96, 8);
    const tx = t * (W + 40) - 20, ty = 196 - Math.abs(Math.sin(t * TAU * 3)) * 10;
    g.strokeStyle = '#92400e'; g.lineWidth = 3; g.beginPath(); g.arc(tx, ty, 8, t * TAU * 3, t * TAU * 3 + 5); g.stroke(); g.beginPath(); g.arc(tx, ty, 4, -t * TAU * 3, -t * TAU * 3 + 4); g.stroke();
  } },
  { id: 'pixel-duck', name: 'Rubber Duck', group: 'games', frames: 48, delayMs: 80, draw: (g, t) => {
    g.fillStyle = '#7dd3fc'; g.fillRect(0, 0, W, H); g.fillStyle = '#0ea5e9'; g.fillRect(0, 150, W, H - 150);
    const s2 = 7, x = W / 2 - 5 * s2 + Math.sin(t * TAU) * 22, y = 100 + (Math.floor(t * 8) % 2) * 3;
    pix(g, Math.cos(t * TAU) > 0 ? DUCK : flip(DUCK), { y: '#facc15', k: '#111', o: '#f97316' }, x, y, s2);
    g.fillStyle = '#e0f2fe'; for (let i = 0; i < 5; i++) { const rx = ((i * 31 + t * (W + 20)) % (W + 20)) - 10; g.fillRect(Math.round(rx / 5) * 5, 160 + (i % 3) * 18, 15, 4); }
  } },
  { id: 'pixel-fishbowl', name: 'Fishbowl', group: 'games', frames: 48, delayMs: 80, draw: (g, t) => {
    g.fillStyle = '#1f2937'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#38bdf8'; g.globalAlpha = .55; g.beginPath(); g.arc(W / 2, 130, 56, rad(-20), rad(200)); g.closePath(); g.fill(); g.globalAlpha = 1;
    g.strokeStyle = '#e0f2fe'; g.lineWidth = 4; g.beginPath(); g.arc(W / 2, 130, 58, rad(-60), rad(240)); g.stroke();
    g.fillStyle = '#78716c'; g.fillRect(W / 2 - 40, 176, 80, 8);
    pix(g, ['.g.', 'gg.', '.gg', '.g.', 'gg.', '.g.'], { g: '#22c55e' }, W / 2 + 22 + Math.round(Math.sin(t * TAU)), 142, 5);
    const fx = W / 2 + Math.sin(t * TAU) * 30 - 20, fy = 130 + Math.sin(t * TAU * 2) * 8;
    pix(g, Math.cos(t * TAU) > 0 ? FISH : flip(FISH), { o: '#fb923c', k: '#111' }, fx, fy, 5);
    for (let i = 0; i < 3; i++) { const u = (t * 2 + i / 3) % 1; g.fillStyle = '#e0f2fe'; g.fillRect(Math.round(fx + 20 + i * 4), Math.round(fy - u * 50), 4, 4); }
  } },
  { id: 'pixel-plant', name: 'Growing Plant', group: 'games', frames: 60, delayMs: 90, draw: (g, t) => {
    g.fillStyle = '#fef3c7'; g.fillRect(0, 0, W, H);
    const s2 = 6, cx = W / 2, base = 176, grow = arc(t, .6, .86), h = Math.round(grow * 14);
    g.fillStyle = '#16a34a'; for (let i = 0; i < h; i++) g.fillRect(cx - s2 / 2, base - (i + 1) * s2, s2, s2);
    if (h > 5) pix(g, ['ll..', '.lll'], { l: '#22c55e' }, cx - 4 * s2, base - 6 * s2, s2);
    if (h > 9) pix(g, ['..ll', 'lll.'], { l: '#22c55e' }, cx + s2 / 2, base - 10 * s2, s2);
    if (grow === 1) pix(g, t > .7 ? ['.p.', 'pyp', '.p.'] : ['...', '.y.', '...'], { p: '#ec4899', y: '#facc15' }, cx - 1.5 * s2, base - 17 * s2, s2);
    pix(g, ['tttttttttt', '.tttttttt.', '.tttttttt.', '..tttttt..'], { t: '#c2410c' }, cx - 5 * s2, base, s2);
  } },
];
SAMPLES.push(...PIXEL_SAMPLES);

// ── Scenes from much-loved animated films (no characters, titles or logos) ──
const FILM_SAMPLES: Sample[] = [
  { id: 'film-balloon-house', name: 'Balloon House', group: 'films', frames: 60, delayMs: 90, draw: (g, t) => {
    bg(g, '#7dd3fc', '#e0f2fe');
    for (let i = 0; i < 4; i++) { const y = ((rnd(i) * H + t * (H + 40)) % (H + 40)) - 20; g.fillStyle = '#ffffffcc'; g.beginPath(); g.ellipse(rnd(i + 3) * W, y, 22, 8, 0, 0, TAU); g.fill(); }
    const hx = W / 2 + Math.sin(t * TAU) * 6, hy = 160 + Math.sin(t * TAU * 2) * 3;
    g.strokeStyle = '#ffffffaa'; g.lineWidth = .8;
    const cols = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', '#facc15', '#14b8a6'];
    for (let i = 0; i < 34; i++) { const a = rnd(i) * TAU, r = Math.sqrt(rnd(i + 40)) * 34, bx = hx + Math.cos(a) * r, by = hy - 92 + Math.sin(a) * r * .8; g.beginPath(); g.moveTo(hx + 8, hy - 34); g.lineTo(bx, by); g.stroke(); g.fillStyle = cols[i % 8]; g.beginPath(); g.ellipse(bx, by, 7, 8, 0, 0, TAU); g.fill(); }
    g.fillStyle = '#fca5a5'; g.fillRect(hx - 22, hy - 18, 44, 32); g.fillStyle = '#7c3aed'; poly(g, [[hx - 27, hy - 16], [hx, hy - 36], [hx + 27, hy - 16]]); g.fill();
    g.fillStyle = '#78350f'; g.fillRect(hx + 6, hy - 40, 5, 12); g.fillStyle = '#fef3c7'; g.fillRect(hx - 15, hy - 8, 10, 9); g.fillStyle = '#92400e'; g.fillRect(hx + 4, hy - 2, 9, 16);
  } },
  { id: 'film-sea-train', name: 'Train Across the Sea', group: 'films', frames: 60, delayMs: 90, draw: (g, t) => {
    const day = g.createLinearGradient(0, 0, 0, 130); day.addColorStop(0, '#93c5fd'); day.addColorStop(1, '#fde68a'); g.fillStyle = day; g.fillRect(0, 0, W, 130);
    g.fillStyle = '#60a5fa'; g.fillRect(0, 130, W, H - 130);
    for (let i = 0; i < 4; i++) { g.fillStyle = '#ffffffaa'; g.beginPath(); g.ellipse(((i * 50 + t * (W + 60)) % (W + 60)) - 30, 30 + i * 18, 26, 7, 0, 0, TAU); g.fill(); }
    g.fillStyle = '#334155'; g.fillRect(0, 128, W, 2);
    const tx = ((t * (W + 150)) % (W + 150)) - 140;
    for (let c = 0; c < 3; c++) { const x = tx + c * 46; g.fillStyle = '#1e3a8a'; rr(g, x, 104, 42, 22, 3); g.fill(); g.fillStyle = '#fde68a'; for (let w = 0; w < 4; w++) g.fillRect(x + 4 + w * 9.5, 110, 6, 7);
      g.globalAlpha = .25; g.fillStyle = '#1e3a8a'; g.fillRect(x, 132, 42, 20); g.globalAlpha = 1; }
    for (let i = 0; i < 10; i++) { g.fillStyle = '#bfdbfe'; g.fillRect(((i * 23 + t * W) % W), 160 + (i % 4) * 18, 14, 2); }
  } },
  { id: 'film-marigold', name: 'Marigold Bridge', group: 'films', frames: 60, delayMs: 90, draw: (g, t) => {
    bg(g, '#1e1b4b', '#4c1d95');
    for (let i = 0; i < 40; i++) { const u = i / 40, x = -10 + u * (W + 20), y = 210 - Math.sin(u * Math.PI) * 150; for (let k = -1; k <= 1; k++) { g.fillStyle = `hsl(${28 + rnd(i * 3 + k) * 15},95%,${55 + 10 * Math.sin(t * TAU + i)}%)`; g.beginPath(); g.arc(x, y + k * 5, 3.5, 0, TAU); g.fill(); } }
    for (let i = 0; i < 16; i++) { const u = (t + rnd(i)) % 1, x = rnd(i + 5) * W + Math.sin(u * TAU * 2 + i) * 6; g.fillStyle = '#fb923c'; g.beginPath(); g.ellipse(x, u * H, 2.5, 1.5, u * 6, 0, TAU); g.fill(); }
    const cols = ['#f472b6', '#facc15', '#22d3ee', '#a78bfa'];
    for (let i = 0; i < 9; i++) { const bw = 15, bh = 30 + rnd(i) * 40, x = i * 15; g.fillStyle = '#1e1b4b'; g.fillRect(x, H - bh, bw, bh); for (let w = 0; w < 4; w++) { g.fillStyle = cols[(i + w) % 4]; g.fillRect(x + 3 + (w % 2) * 6, H - bh + 6 + Math.floor(w / 2) * 10, 3, 4); } }
  } },
  { id: 'film-boot-sprout', name: 'Sprout in a Boot', group: 'films', frames: 48, delayMs: 100, draw: (g, t) => {
    bg(g, '#fdba74', '#9a3412');
    g.fillStyle = '#7c2d12'; for (let i = 0; i < 6; i++) { const bh = 60 + rnd(i) * 90; for (let k = 0; k < bh; k += 14) g.fillRect(i * 24 - 4, H - 60 - k - 12, 20, 12); }
    g.fillStyle = '#78350f'; g.fillRect(0, H - 60, W, 60);
    const x = W / 2;
    g.fillStyle = '#292524'; rr(g, x - 16, 130, 24, 46, 4); g.fill(); rr(g, x - 16, 162, 44, 16, 6); g.fill();
    const sway = Math.sin(t * TAU) * .12;
    g.save(); g.translate(x - 4, 132); g.rotate(sway); g.strokeStyle = '#4ade80'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -22); g.stroke();
    g.fillStyle = '#4ade80'; g.beginPath(); g.ellipse(-7, -22, 7, 3.5, -.4, 0, TAU); g.ellipse(7, -24, 7, 3.5, .4, 0, TAU); g.fill(); g.restore();
    for (let i = 0; i < 14; i++) { const u = (t + rnd(i)) % 1; g.fillStyle = '#fed7aa66'; g.fillRect(u * W, rnd(i + 2) * H, 2, 2); }
  } },
  { id: 'film-savanna', name: 'Savanna Sunrise', group: 'films', frames: 60, delayMs: 100, draw: (g, t) => {
    const k = (1 - Math.cos(t * TAU)) / 2;
    bg(g, `hsl(${20 + k * 15},90%,${45 + k * 15}%)`, '#7c2d12');
    g.fillStyle = '#fde047'; g.beginPath(); g.arc(W / 2, 150 - k * 30, 58, 0, TAU); g.fill();
    g.fillStyle = '#1c0a00';
    g.beginPath(); g.moveTo(0, 190); g.lineTo(20, 150); g.lineTo(60, 140); g.lineTo(112, 132); g.lineTo(118, 140); g.lineTo(70, 152); g.lineTo(60, 190); g.closePath(); g.fill();
    g.fillRect(0, 186, W, H - 186);
    g.fillRect(104, 160, 3, 28); g.beginPath(); g.ellipse(105, 158, 20, 5, 0, 0, TAU); g.fill();
    for (let i = 0; i < 4; i++) { const bx = ((t * 1.5 + i * .2) % 1) * (W + 20) - 10, by = 50 + i * 9; g.strokeStyle = '#1c0a00'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(bx - 4, by - 2); g.lineTo(bx, by); g.lineTo(bx + 4, by - 2); g.stroke(); }
  } },
  { id: 'film-cloud-wallpaper', name: 'Cloud Wallpaper', group: 'films', frames: 60, delayMs: 90, draw: (g, t) => {
    g.fillStyle = '#4a9fe8'; g.fillRect(0, 0, W, H);
    for (let r = -1; r < 6; r++) for (let c = -1; c < 3; c++) {
      const x = c * 70 + (r % 2) * 35 + t * 35, y = r * 50 + t * 50;
      g.fillStyle = '#ffffff'; [[0, 0, 14], [12, -6, 12], [24, 0, 13], [12, 4, 12]].forEach(([dx, dy, rr2]) => { g.beginPath(); g.arc(x + dx, y + dy, rr2, 0, TAU); g.fill(); });
    }
  } },
  { id: 'film-lanterns', name: 'Floating Lanterns', group: 'films', frames: 60, delayMs: 90, draw: (g, t) => {
    bg(g, '#0b1340', '#1e1b4b');
    g.fillStyle = '#0a0f2c'; g.fillRect(0, 170, W, H - 170);
    for (let i = 0; i < 22; i++) {
      const u = (t + rnd(i)) % 1, x = rnd(i + 9) * W + Math.sin(u * TAU + i) * 4, y = 170 - u * 190, s2 = 3 + rnd(i + 2) * 4;
      g.save(); g.shadowColor = '#fbbf24'; g.shadowBlur = 10; g.fillStyle = '#fcd34d'; rr(g, x - s2 / 2, y - s2, s2, s2 * 1.3, 1); g.fill(); g.restore();
      g.globalAlpha = .3; g.fillStyle = '#fcd34d'; g.fillRect(x - s2 / 2, 170 + (170 - y) * .3, s2, 2); g.globalAlpha = 1;
    }
    g.fillStyle = '#05081c'; poly(g, [[44, 196], [92, 196], [84, 206], [52, 206]]); g.fill();
  } },
];
SAMPLES.push(...FILM_SAMPLES);
SAMPLES.push(...FACE_SAMPLES);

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
