// Faces: original characters, each filling the whole 135×240 screen. None is based on an
// existing character. The style is flat colour blocks with square corners, one shaded plane
// down the right side and a light print grain.
//
// Every face keeps moving for the whole loop (breathing, swaying, loose parts that follow
// through) and has one main action played with anticipation, overshoot and squash and
// stretch. All motion comes from the periodic helpers in faceKit, so the last frame runs
// straight into the first. The second set, inspired by game and film archetypes, is in
// archetypeFaces.ts.
import {
  TAU, MONO, W, H, rnd, clamp, pos, wrap, wave, spring, pop, kick, keys, blink, rig, part,
  rr, sq, sqc, bg, vgrad, poly, line, curve, circle, ring, spark, glow, text, eye, finish, type Face,
} from './faceKit';
import type { Sample } from './samples';
import { ARCHETYPE_FACES } from './archetypeFaces';

const FACES: Face[] = [
  ['face-prof-fizz', 'Professor Fizz', 60, 70, (g, t) => {
    bg(g, '#f2c9a0');
    const br = wave(t, 2), lift = pop(t, .14, .22, .26, .34, 0), down = pop(t, .26, .38, .62, .78, .3, 5);
    const boom = pop(t, .4, .46, .52, .66, 0, 5), jolt = kick(t, .34, .3, 2.5);
    const look = keys(t, [[0, 0], [.18, -5], [.62, 0]], .08);
    rig(g, { s: .012 * br + lift * .03 - jolt * .05, rot: jolt * .02 }, () => {
      sq(g, 10, -20, 115, 70, 30, '#f8dcc2');
      for (let i = 0; i < 7; i++) { const w = kick(t, .34 + i * .01, .35, 3) * 6 * (i % 2 ? 1 : -1); sqc(g, 8 + i * 20 + w, 10 + (i % 2) * 8, 30, 26, 12, i % 2 ? '#f5f5f4' : '#e7e5e4'); }
      sq(g, -12, 92, 22, 48, 8, '#e3ad82'); sq(g, 125, 92, 22, 48, 8, '#e3ad82');
      sq(g, -6, 104, 10, 22, 4, '#c98c62'); sq(g, 131, 104, 10, 22, 4, '#c98c62');
      const brow = 88 - lift * 10 - pos(boom) * 6;
      sq(g, 18, brow, 34, 8, 3, '#e5e5e5'); sq(g, 83, brow, 34, 8, 3, '#e5e5e5');
      if (lift > .2) for (let i = 0; i < 2; i++) line(g, [[44, 60 + i * 7], [91, 60 + i * 7]], 'rgba(163,94,56,.45)', 2);
      const o = blink(t, .88) * (1 + pos(boom) * .2);
      eye(g, 36, 112, 28, o, '#2563eb', 0, look, '#fff', 1 - pos(boom) * .4); eye(g, 100, 112, 28, o, '#2563eb', 0, look, '#fff', 1 - pos(boom) * .4);
      poly(g, [[62, 120], [74, 120], [80, 148], [56, 148]], '#e3ad82'); sq(g, 60, 142, 6, 4, 2, '#b9784f');
      sq(g, 18, 130, 18, 8, 4, 'rgba(244,114,182,.35)'); sq(g, 99, 130, 18, 8, 4, 'rgba(244,114,182,.35)');
      for (let i = 0; i < 6; i++) { const dy = kick(t, .36 + i * .015, .3, 2) * 4; sq(g, 8 + i * 20, 152 + Math.abs(i - 2.5) * 2 + dy, 24, 22, 9, i % 2 ? '#f5f5f4' : '#e7e5e4'); }
      const mo = pos(boom);
      sq(g, 52 + mo * 6, 180 - mo * 4, 32 - mo * 12, 8 + mo * 14, 4 + mo * 6, '#7c2d12');
      sq(g, 0, 206, W, 40, 0, '#f8fafc'); poly(g, [[48, 206], [67, 240], [86, 206]], '#0f766e'); poly(g, [[60, 206], [67, 222], [74, 206]], '#b91c1c');
      line(g, [[0, 214], [40, 230]], '#e2e8f0', 3); line(g, [[W, 214], [95, 230]], '#e2e8f0', 3);
      const gy = 46 + down * 64;
      sq(g, -4, gy - 7, W + 8, 14, 3, '#3f3f46'); for (let x = 2; x < W; x += 12) sq(g, x, gy - 2, 6, 4, 1, '#52525b');
      for (const x of [36, 100]) {
        sq(g, x - 22, gy - 17, 44, 34, 9, '#b45309'); sq(g, x - 17, gy - 12, 34, 24, 6, `rgba(251,191,36,${.55 + clamp(down) * .35})`);
        sq(g, x - 13, gy - 9, 9, 5, 2, 'rgba(255,255,255,.75)'); sq(g, x + 6, gy + 4, 5, 3, 1, 'rgba(255,255,255,.5)');
        for (const [bx, by] of [[-19, -14], [15, -14], [-19, 11], [15, 11]]) sq(g, x + bx, gy + by, 3, 3, 1, '#fcd34d');
      }
    });
    if (boom > 0) {
      const b = pos(boom); spark(g, 112, 22, 18 * b, '#fde047'); spark(g, 112, 22, 8 * b, '#fff');
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + t * 3, r = 14 + 26 * clamp(wrap(t - .4) / .26); sqc(g, 112 + Math.cos(a) * r, 22 + Math.sin(a) * r, 4 * b, 4 * b, 1, i % 2 ? '#fef08a' : '#fb923c'); }
      for (let i = 0; i < 3; i++) { const u = clamp(wrap(t - .44 - i * .03) / .2); circle(g, 100 - i * 14 - u * 10, 34 - u * 24, (5 + i * 2) * (1 - u), `rgba(161,161,170,${.7 * (1 - u)})`); }
    }
    finish(g);
  }],

  ['face-apprentice', 'Nervous Apprentice', 60, 70, (g, t) => {
    bg(g, '#fcd9b6');
    const dart = keys(t, [[0, 0], [.1, -7], [.2, 7], [.28, -7], [.36, 7], [.46, 0]], .05, 9);
    const gulp = pop(t, .56, .6, .62, .7, .3), shiver = Math.sin(t * TAU * 24) * .8, br = wave(t, 3);
    rig(g, { s: .01 * br - gulp * .03, dx: shiver * .6, rot: dart * .002 }, () => {
      sq(g, -10, 96, 18, 40, 8, '#f0c39b'); sq(g, 127, 96, 18, 40, 8, '#f0c39b');
      sq(g, -6, -10, W + 12, 84, 16, '#78350f');
      for (let x = 4, i = 0; x < W; x += 13, i++) { const w = Math.sin(t * TAU * 6 + i) * 1.5; poly(g, [[x, 74], [x + 13, 74], [x + 6.5 + w, 86 + (i % 3)]], '#78350f'); }
      for (let x = 10; x < W; x += 13) line(g, [[x, 20], [x + 3, 70]], '#92400e', 2);
      sq(g, 20, 4, 30, 10, 5, 'rgba(255,255,255,.15)');
      const worry = 4 + gulp * 4;
      poly(g, [[22, 96], [52, 92 - worry], [52, 98 - worry], [22, 101]], '#5b2a0b'); poly(g, [[113, 96], [83, 92 - worry], [83, 98 - worry], [113, 101]], '#5b2a0b');
      const o = blink(t, .9) * (1 + pos(gulp) * .15);
      eye(g, 38, 118, 34, o, '#16a34a', dart, 0, '#fff', .8); eye(g, 97, 118, 34, o, '#16a34a', dart, 0, '#fff', .8);
      sq(g, 60, 140, 14, 20, 6, '#efb98f'); sq(g, 61, 154, 5, 4, 2, '#d39a72');
      sq(g, 14, 146, 22, 10, 5, 'rgba(239,68,68,.25)'); sq(g, 99, 146, 22, 10, 5, 'rgba(239,68,68,.25)');
      const ph = t * TAU * 4, mo = pos(gulp);
      const mouth: [number, number][] = []; for (let i = 0; i <= 10; i++) mouth.push([44 + i * 5, 179 + Math.sin(ph + i * 1.4) * (3 - mo * 2) + mo * 2]);
      line(g, mouth, '#9a3412', 3.5);
      sq(g, 58, 192 + mo * 6, 18, 6, 3, `rgba(180,83,9,${.25 + mo * .4})`);
      for (let i = 0; i < 6; i++) sq(g, i * 23, 204, 24, 40, 0, i % 2 ? '#facc15' : '#dc2626');
      sq(g, 0, 204, W, 4, 0, 'rgba(0,0,0,.15)');
    });
    const sweat = wrap(t - .5);
    if (sweat < .42) {
      const grow = spring(sweat / .1, 5), slide = clamp((sweat - .12) / .26) ** 2, x = 122 - slide * 4, y = 92 + slide * 66;
      const sqz = kick(t, .5 + .38, .06, 1) * .4;
      g.globalAlpha = 1 - clamp((sweat - .36) / .06);
      g.beginPath(); g.moveTo(x, y - 12 * grow * (1 + slide * .4)); g.quadraticCurveTo(x + 8 * grow * (1 + sqz), y + 4, x, y + 6 * grow); g.quadraticCurveTo(x - 8 * grow * (1 + sqz), y + 4, x, y - 12 * grow * (1 + slide * .4));
      g.fillStyle = '#7dd3fc'; g.fill(); sq(g, x - 3, y - 2, 2, 3, 1, '#fff'); g.globalAlpha = 1;
    }
    finish(g);
  }],

  ['face-alien-tourist', 'Alien Tourist', 60, 70, (g, t) => {
    bg(g, '#4ade80');
    const lift = pop(t, .5, .62, .74, .88, .4, 5), fl = pop(t, .64, .68, .68, .82, 0, 6), br = wave(t, 2);
    const squint = pos(fl);
    rig(g, { s: .014 * br + lift * .02, dy: -lift * 3 }, () => {
      sq(g, 0, 0, W, 40, 0, '#22c55e');
      for (const s of [-1, 1]) {
        const lag = wave(t, 2, -.12) * 6 + kick(t, .66, .3, 2) * 10 * s, bx = 67 + s * 30 + lag, by = 8;
        curve(g, 67 + s * 14, 40, 67 + s * 22, 14, bx, by + 8, '#15803d', 4); circle(g, bx, by + 8, 7, '#facc15'); circle(g, bx - 2, by + 6, 2.5, '#fff');
      }
      for (let i = 0; i < 3; i++) {
        const x = 24 + i * 43, y = 62 + (i === 1 ? -8 : 0), o = blink(t, .12 + i * .08, .03) * (1 - squint * .7) * (1 + pos(-fl) * .2);
        sq(g, x - 20, y - 20, 40, 40, 12, '#16a34a'); sq(g, x - 20, y + 12, 40, 8, 4, '#15803d');
        eye(g, x, y, 30, o, '#a855f7', Math.sin(t * TAU + i) * 3, 0, '#fff', 1 + pos(lift) * .2);
      }
      sq(g, 30, 112, 75, 6, 3, '#15803d');
      sq(g, 58, 120, 6, 10, 2, '#14532d'); sq(g, 71, 120, 6, 10, 2, '#14532d');
      const grin = 1 + pos(lift) * .4;
      sq(g, 67 - 36 * grin, 142, 72 * grin, 20, 10, '#14532d'); sq(g, 67 - 28 * grin, 142, 56 * grin, 7, 3, '#f0fdf4');
      sq(g, 63, 155, 10, 6, 3, '#f472b6');
      for (let i = 0; i < 5; i++) sq(g, 14 + rnd(i) * 108, 86 + rnd(i + 4) * 20, 3, 3, 1.5, '#86efac');
      const cy = 186 - lift * 10;
      line(g, [[0, 176], [28, cy + 4]], '#e5e7eb', 4); line(g, [[W, 176], [107, cy + 4]], '#e5e7eb', 4);
      part(g, 67, cy + 27, { s: -pos(fl) * .08 + kick(t, .68, .14, 2) * .05 }, () => {
        sq(g, 18, cy, 99, 54, 10, '#e5e7eb'); sq(g, 18, cy, 99, 12, 6, '#cbd5e1');
        sq(g, 45, cy + 8, 46, 40, 20, '#1f2937'); sq(g, 54, cy + 17, 28, 22, 11, '#60a5fa'); sq(g, 58, cy + 20, 8, 5, 2, 'rgba(255,255,255,.7)');
        sq(g, 92, cy + 6, 18, 9, 3, fl > .1 ? '#fff' : '#f87171'); sq(g, 24, cy + 6, 12, 6, 2, '#94a3b8');
      });
    });
    finish(g);
    if (fl > 0) { glow(g, 101, 196 - lift * 10, 46 * clamp(fl), `rgba(255,255,255,${.85 * clamp(fl)})`); spark(g, 101, 196 - lift * 10, 12 * clamp(fl), '#fff'); }
  }],

  ['face-butler-bot', 'Butler Bot', 60, 60, (g, t) => {
    bg(g, '#cbd5e1');
    const hm = pop(t, .2, .3, .5, .64, .25), talk = pop(t, .58, .62, .84, .9, 0), br = wave(t, 2);
    rig(g, { s: .01 * br + hm * .02, rot: wave(t, 1) * .012, py: H * .9 }, () => {
      sq(g, 0, 0, W, 28, 0, '#e2e8f0');
      const spin = t * TAU * 4, sw = Math.abs(Math.cos(spin));
      sq(g, 63, -4, 9, 22, 2, '#64748b'); sq(g, 67 - sw * 22, 0, sw * 44 + 1, 6, 2, '#f59e0b'); sq(g, 64, -1, 7, 7, 3, '#fde68a');
      for (const [x, y] of [[8, 36], [127, 36], [8, 196], [127, 196]]) { sq(g, x - 3, y - 3, 6, 6, 3, '#64748b'); line(g, [[x - 2, y], [x + 2, y]], '#cbd5e1', 1); }
      line(g, [[0, 70], [W, 70]], '#94a3b8', 2); line(g, [[0, 160], [W, 160]], '#94a3b8', 2);
      for (let i = 0; i < 3; i++) sq(g, 10 + i * 8, 44, 4, 4, 2, i === Math.floor(t * 6) % 3 ? '#22c55e' : '#94a3b8');
      const o = blink(t, .94);
      const lid = [o, Math.min(o, 1 - hm * .5)];
      [36, 99].forEach((x, i) => { const oo = lid[i], yy = i ? -hm * 10 : 0; sq(g, x - 24, 100 - 10 * oo + yy, 48, Math.max(4, 20 * oo), 6, '#0e7490'); sq(g, x - 20, 102 - 8 * oo + yy, 40, Math.max(2, 14 * oo), 4, '#22d3ee'); if (oo > .5) sq(g, x - 16, 102 - 6 * oo + yy, 10, 3, 1, '#cffafe'); });
      sq(g, 74, 82 - hm * 12, 48, 6, 2, '#64748b');
      const my = -hm * 14 + kick(t, .3, .25, 2) * 4;
      rr(g, 72, 76 + my, 54, 50, 14); g.strokeStyle = '#ca8a04'; g.lineWidth = 4; g.stroke(); line(g, [[124, 120 + my], [132, 200]], '#ca8a04', 1.5);
      const gl = pop(t, .32, .4, .42, .5, 0, 9);
      if (gl > 0) { g.save(); rr(g, 72, 76 + my, 54, 50, 14); g.clip(); line(g, [[64 + clamp(gl) * 50, 70 + my], [80 + clamp(gl) * 50, 132 + my]], 'rgba(255,255,255,.85)', 6); g.restore(); }
      sq(g, 28, 168, 79, 26, 8, '#475569');
      for (let i = 0, x = 36; x < 104; x += 10, i++) { const h = 18 * (talk > 0 ? .3 + .7 * Math.abs(Math.sin(t * TAU * 8 + i * .9)) * clamp(talk) : 1); sq(g, x, 181 - h / 2, 4, h, 2, talk > .1 ? '#67e8f9' : '#94a3b8'); }
      const tie = kick(t, .22, .3, 2) * .25 + wave(t, 2) * .03;
      part(g, 67, 222, { rot: tie }, () => { poly(g, [[67, 222], [26, 204], [26, 240]], '#111'); poly(g, [[67, 222], [108, 204], [108, 240]], '#111'); sq(g, 58, 213, 18, 18, 5, '#1f2937'); line(g, [[34, 212], [52, 220]], '#374151', 2); });
    });
    finish(g, .1);
  }],

  ['face-old-hunter', 'Old Hunter', 60, 80, (g, t) => {
    bg(g, '#c08a62');
    const flick = .5 + .25 * wave(t, 5) + .15 * wave(t, 7, .2);
    const squint = pop(t, .38, .5, .7, .82, .2, 5), tilt = keys(t, [[0, 0], [.3, -.035], [.8, 0]], .18, 5), br = wave(t, 1);
    poly(g, [[W * .55, 0], [W, 0], [W, H], [W * .62, H]], `rgba(251,146,60,${.1 + flick * .12})`);
    rig(g, { s: .012 * br, rot: tilt, py: H }, () => {
      poly(g, [[0, 0], [W, 0], [W, 150], [116, 150], [112, 40], [67, 18], [22, 40], [18, 150], [0, 150]], '#3f4a3c');
      for (let i = 0; i < 5; i++) line(g, [[14 + i * 24, 4], [22 + i * 22, 30]], 'rgba(0,0,0,.18)', 2);
      sq(g, 0, 150, 18, 90, 0, '#3f4a3c'); sq(g, 117, 150, 18, 90, 0, '#3f4a3c');
      for (let i = 0; i < 3; i++) line(g, [[44, 52 + i * 6], [90, 52 + i * 6]], 'rgba(120,72,44,.35)', 1.5);
      const by = 76 + squint * 5;
      poly(g, [[26, by - 2], [60, by + 2], [60, by + 10], [26, by + 6]], '#4b5563'); poly(g, [[75, by + 2], [109, by - 2], [109, by + 6], [75, by + 10]], '#4b5563');
      const o = blink(t, .2) * (1 - pos(squint) * .55), glint = pop(t, .5, .56, .64, .72, 0);
      eye(g, 43, 98, 24, o, '#a16207', tilt * 60, 0, '#f5f5f4'); eye(g, 92, 98, 24, o, '#a16207', tilt * 60, 0, '#f5f5f4');
      if (glint > 0) { spark(g, 48, 92, 7 * pos(glint), '#fde68a'); spark(g, 97, 92, 7 * pos(glint), '#fde68a'); }
      sq(g, 34, 110, 18, 3, 1, 'rgba(120,72,44,.4)'); sq(g, 83, 110, 18, 3, 1, 'rgba(120,72,44,.4)');
      line(g, [[30, 66], [48, 118]], '#f1d3bd', 3);
      poly(g, [[60, 104], [75, 104], [80, 136], [55, 136]], '#a8714c'); sq(g, 56, 132, 8, 4, 2, '#8a5a3a');
      const sway = (k: number) => wave(t, 1, -.1 - k * .04) * (2 + k * 1.2);
      poly(g, [[20, 140], [115, 140], [104 + sway(2), 200], [80 + sway(4), 240], [55 + sway(4), 240], [31 + sway(2), 200]], '#9ca3af');
      for (let i = 0; i < 7; i++) line(g, [[30 + i * 12, 150], [36 + i * 10 + sway(3), 230]], 'rgba(255,255,255,.18)', 2);
      sq(g, 42, 142, 51, 10, 5, '#57534e');
      for (let i = 0; i < 6; i++) sq(g, 60 + sway(i * .6), 162 + i * 13, 15, 11, 4, i % 2 ? '#6b7280' : '#d1d5db');
    });
    for (let i = 0; i < 5; i++) { const u = wrap(t + i / 5), x = 118 + Math.sin(u * TAU * 2 + i) * 8; g.globalAlpha = Math.sin(u * Math.PI); sq(g, x, 230 - u * 200, 3, 3, 1, '#fdba74'); g.globalAlpha = 1; }
    finish(g);
  }],

  ['face-swamp-witch', 'Swamp Witch', 60, 70, (g, t) => {
    bg(g, '#86c06c');
    const cackle = pop(t, .18, .26, .56, .64, .35, 5), c = pos(cackle), laugh = c * Math.abs(Math.sin(t * TAU * 10));
    const lean = -.04 * Math.min(0, cackle) * 8 + c * .03, bounce = c * Math.sin(t * TAU * 10) * .015, br = wave(t, 2);
    for (let i = 0; i < 6; i++) { const u = wrap(t * 2 + i / 6); circle(g, 20 + rnd(i) * 100, 240 - u * 60, 3 + rnd(i + 2) * 4 * (1 - u), `rgba(190,242,100,${.6 * (1 - u)})`); }
    rig(g, { s: .012 * br + bounce, rot: lean }, () => {
      for (let i = 0; i < 5; i++) { const sw = wave(t, 1, -i * .05) * 3 + kick(t, .26, .4, 2) * 5; sq(g, -6 + i * 5 + sw, 50, 6, 150 + rnd(i) * 40, 3, '#18181b'); sq(g, 135 - i * 5 - sw, 50, 6, 150 + rnd(i + 9) * 40, 3, '#18181b'); }
      const o = blink(t, .8) * (1 - c * .6);
      eye(g, 42, 94, 26, o, '#dc2626', 3, 0, '#fef9c3'); eye(g, 93, 94, 26, o, '#dc2626', 3, 0, '#fef9c3');
      const bu = c * 6;
      poly(g, [[22, 72 - bu], [60, 80], [58, 86], [22, 80 - bu]], '#1a2e05'); poly(g, [[75, 82], [113, 68 - bu], [113, 76 - bu], [77, 88]], '#1a2e05');
      poly(g, [[67, 96], [56, 148 + c * 3], [84, 150 + c * 3]], '#6aa055'); sq(g, 84, 132, 7, 7, 3, '#4d7c0f'); sq(g, 86, 130, 2, 4, 1, '#1a2e05');
      sq(g, 18, 140, 16, 6, 3, 'rgba(22,101,52,.4)'); sq(g, 101, 140, 16, 6, 3, 'rgba(22,101,52,.4)');
      const jaw = laugh * 10;
      sq(g, 30, 168, 75, 10 + jaw * 2, 6, '#3f0d0d'); sq(g, 40, 172 + jaw * 1.2, 55, 6 + jaw * .6, 3, '#7f1d1d');
      sq(g, 64, 168, 9, 9 + jaw * .5, 2, '#facc15'); sq(g, 30, 166, 75, 5, 2, '#5f8f4c');
      const hat = kick(t, .26, .45, 3) * 6 + wave(t, 2, -.1) * 3;
      part(g, 67, 40, { rot: hat * .02, dy: -c * 4 }, () => {
        sq(g, -10, 40, W + 20, 18, 6, '#4c1d95');
        poly(g, [[16, 42], [118, 42], [84, -4], [100 + hat * 2, -12], [70, -14], [40, -4]], '#5b21b6');
        line(g, [[40, 30], [84, -2]], 'rgba(255,255,255,.12)', 4);
        sq(g, 18, 30, 99, 10, 2, '#a3e635'); sq(g, 58, 28, 16, 14, 3, '#facc15'); sq(g, 62, 32, 8, 6, 1, '#5b21b6');
      });
    });
    if (c > .2) for (let i = 0; i < 3; i++) { const u = wrap(t * 3 + i / 3); g.globalAlpha = c * (1 - u); text(g, 'ha', 114 + i * 3 + u * 6, 150 - u * 60 - i * 16, 14 + i * 3, '#3b0764'); g.globalAlpha = 1; }
    finish(g);
  }],

  ['face-dwarf-smith', 'Dwarf Smith', 60, 70, (g, t) => {
    bg(g, '#e0a878');
    const strikes = [.25, .75], hit = strikes.reduce((a, s) => a + kick(t, s, .22, 2), 0);
    const raise = strikes.reduce((a, s) => a + pop(t, wrap(s - .2), s - .02, s - .02, s, 0, 9), 0);
    const flash = strikes.reduce((a, s) => a + pos(pop(t, s, s + .02, s + .04, s + .14, 0, 9)), 0), br = wave(t, 2);
    rig(g, { s: .01 * br - hit * .05 + raise * .01, py: H }, () => {
      sq(g, -6, -20, W + 12, 76, 30, '#9ca3af'); sq(g, 10, -8, 40, 20, 10, 'rgba(255,255,255,.2)');
      sq(g, -6, 46, W + 12, 16, 4, '#6b7280'); sq(g, 62, -10, 11, 58, 4, '#d1d5db');
      for (let x = 6; x < W; x += 18) sq(g, x, 51, 6, 6, 3, '#e5e7eb');
      const o = blink(t, .5) * (1 - clamp(flash) * .6);
      const bd = -hit * 3;
      sq(g, 22, 70 + bd, 36, 10, 4, '#c2410c'); sq(g, 77, 70 + bd, 36, 10, 4, '#c2410c');
      eye(g, 40, 96, 22, o, '#1e3a8a'); eye(g, 95, 96, 22, o, '#1e3a8a');
      sq(g, 50, 104, 35, 32, 14, '#d08a5c'); sq(g, 52, 112, 14, 10, 4, 'rgba(30,30,30,.45)'); sq(g, 70, 108, 8, 6, 3, 'rgba(255,255,255,.3)');
      sq(g, 18, 112, 20, 10, 5, 'rgba(220,38,38,.3)'); sq(g, 97, 112, 20, 10, 5, 'rgba(220,38,38,.3)');
      const bb = hit * 6;
      poly(g, [[0, 132], [W, 132], [W, 240], [0, 240]], '#ea580c');
      for (let i = 0; i < 8; i++) line(g, [[10 + i * 16, 146], [12 + i * 15 + bb * (i % 2 ? 1 : -1) * .5, 240]], '#c2410c', 2);
      sq(g, 22, 132, 91, 18, 8, '#c2410c'); sq(g, 50, 150 - bb * .5, 35, 8 + bb * .4, 4, '#7c2d12');
      for (const [x, y] of [[34, 196], [101, 196], [67, 220]]) part(g, x, y + bb, { rot: hit * .3 }, () => { sq(g, x - 8, y - 8, 16, 16, 5, '#facc15'); sq(g, x - 3, y - 3, 6, 6, 2, '#ea580c'); });
    });
    for (const s of strikes) {
      const u = wrap(t - s);
      if (u < .3) for (let i = 0; i < 9; i++) { const k = u / .3, a = -Math.PI / 2 + (i - 4) * .32, sp = 20 + rnd(i + s * 10) * 40, sx = 67 + Math.cos(a) * sp * k * 1.4, sy = 40 + Math.sin(a) * sp * k + 120 * k * k; g.globalAlpha = 1 - k; spark(g, sx, sy, 5 - k * 2, i % 2 ? '#fde047' : '#fb923c'); g.globalAlpha = 1; }
    }
    if (flash > 0) { glow(g, 67, 40, 60 * clamp(flash), 'rgba(254,240,138,.9)'); }
    finish(g);
  }],

  ['face-sir-clank', 'Sir Clank', 60, 70, (g, t) => {
    bg(g, '#94a3b8');
    const open = pop(t, .14, .34, .56, .68, .2, 4.5), slam = kick(t, .68, .14, 2.5), br = wave(t, 2);
    const shake = Math.sin(wrap(t - .68) * 260) * 4 * Math.max(0, 1 - wrap(t - .68) / .12);
    rig(g, { s: .01 * br - slam * .05, dx: shake, py: H }, () => {
      sq(g, 0, 0, W, 40, 0, '#cbd5e1');
      const pl = kick(t, .68, .3, 2.5) * .5 + kick(t, .2, .3, 2) * -.3 + wave(t, 2, -.1) * .05;
      part(g, 67, 30, { rot: pl }, () => { for (let i = 0; i < 4; i++) sq(g, 58 + i * 3, -10 - i * 4, 19 - i * 4, 40, 8, ['#dc2626', '#ef4444', '#f87171', '#fecaca'][i]); });
      sq(g, 14, 54, 107, 150, 12, '#fcd9b6');
      const o = clamp(open), surprised = pos(kick(t, .64, .08, 1));
      eye(g, 42, 104, 26, (.75 + o * .25) * blink(t, .45) * (1 + surprised * .3), '#1d4ed8', 0, -surprised * 3); eye(g, 93, 104, 26, (.75 + o * .25) * blink(t, .45) * (1 + surprised * .3), '#1d4ed8', 0, -surprised * 3);
      sq(g, 24, 80 - o * 4, 30, 6, 3, '#b45309'); sq(g, 81, 80 - o * 4, 30, 6, 3, '#b45309');
      sq(g, 60, 122, 15, 22, 6, '#efb98f'); sq(g, 20, 134, 18, 8, 4, 'rgba(239,68,68,.3)'); sq(g, 97, 134, 18, 8, 4, 'rgba(239,68,68,.3)');
      const smile = o * 8; sq(g, 48 - smile * .5, 160 - smile * .2, 39 + smile, 6 + smile, 4, '#9a3412'); if (smile > 4) sq(g, 52, 160, 31, 4, 2, '#fff');
      const vy = 50 - open * 150;
      sq(g, 8, vy, 119, 160, 14, '#64748b'); sq(g, 8, vy, 119, 18, 8, '#7b8ba1'); sq(g, 14, vy + 4, 30, 140, 8, 'rgba(255,255,255,.12)');
      sq(g, 16, vy + 48, 103, 12, 4, '#0f172a');
      if (open < .3) { sq(g, 36, vy + 51, 10, 6, 2, '#e2e8f0'); sq(g, 89, vy + 51, 10, 6, 2, '#e2e8f0'); }
      for (let i = 0; i < 5; i++) sq(g, 24 + i * 20, vy + 90, 7, 44, 3, '#475569');
      for (const x of [14, 115]) sqc(g, x, vy + 76, 8, 8, 4, '#cbd5e1');
    });
    sq(g, 0, 210, W, 30, 0, '#475569'); for (let x = 0; x < W; x += 15) sq(g, x + 2, 214, 11, 4, 2, '#94a3b8');
    if (wrap(t - .68) < .1) { const k = wrap(t - .68) / .1; g.globalAlpha = 1 - k; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; line(g, [[67 + Math.cos(a) * (30 + k * 40), 110 + Math.sin(a) * (40 + k * 50)], [67 + Math.cos(a) * (40 + k * 50), 110 + Math.sin(a) * (52 + k * 60)]], '#f8fafc', 3); } g.globalAlpha = 1; }
    finish(g);
  }],

  ['face-wood-spirit', 'Wood Spirit', 72, 80, (g, t) => {
    bg(g, '#92400e');
    const wake = pop(t, .16, .42, .66, .86, .15, 4), w = clamp(wake), br = wave(t, 1), sway = wave(t, 1, .1) * .02;
    for (let i = 0; i < 9; i++) { rr(g, 67 - 70 + i * 8, 120 - 130 + i * 14, 140 - i * 16, 260 - i * 28, 40 - i * 3); g.strokeStyle = 'rgba(69,26,3,.4)'; g.lineWidth = 2; g.stroke(); }
    rig(g, { s: .015 * br + pos(wake) * .02, rot: sway, py: H }, () => {
      const mb = pos(wake) * 8;
      sq(g, 12, 66 - mb, 46, 16, 8, '#65a30d'); sq(g, 77, 66 - mb, 46, 16, 8, '#65a30d');
      sq(g, 8 + wave(t, 2) * 2, 60 - mb * 1.3, 18, 12, 6, '#a3e635'); sq(g, 109 - wave(t, 2) * 2, 60 - mb * 1.3, 18, 12, 6, '#a3e635');
      for (let i = 0; i < 4; i++) sq(g, 16 + i * 10, 80 - mb + (i % 2) * 3, 4, 6 + (i % 2) * 4, 2, '#4d7c0f');
      for (const x of [35, 100]) {
        const ow = pos(wake);
        sq(g, x - 20, 100 - 2 - ow * 10, 40, 4 + ow * 20, 6, '#1c0a04');
        if (w > .2) { glow(g, x, 100, 26 * w, 'rgba(134,239,172,.55)'); const p = 14 * (ow + .06 * wave(t, 4)); sqc(g, x, 100, p, p, 3, '#bbf7d0'); sqc(g, x - p * .2, 100 - p * .2, p * .3, p * .3, 1, '#fff'); }
      }
      sq(g, 58, 118, 19, 34, 8, '#7c2d12'); sq(g, 60, 120, 5, 20, 2, 'rgba(255,255,255,.12)');
      const mo = pos(wake) * (14 + 3 * wave(t, 3));
      sq(g, 46, 172 - mo * .3, 43, 10 + mo, 8, '#1c0a04');
      if (w > .3) glow(g, 67, 178, 18 * w, 'rgba(134,239,172,.35)');
      for (let i = 0; i < 4; i++) sq(g, 8 + i * 14, 210 - i * 8 + wave(t, 2, i * .1) * 2, 18, 12, 6, '#4d7c0f');
      for (let i = 0; i < 3; i++) sq(g, 98 + i * 10, 226 - i * 6, 14, 10, 5, '#65a30d');
    });
    finish(g);
    for (let i = 0; i < 7; i++) {
      const u = wrap(t + i / 7), x = (rnd(i) * W + u * 70 + Math.sin(u * TAU * 2 + i) * 12) % W, y = u * (H + 30) - 15;
      g.save(); g.translate(x, y); g.rotate(u * TAU * 2 + i); g.scale(1, .6 + .4 * Math.sin(u * TAU * 3 + i)); sq(g, -7, -3.5, 14, 7, 3.5, i % 2 ? '#84cc16' : '#f59e0b'); g.restore();
    }
  }],

  ['face-mr-badger', 'Mr. Badger', 60, 70, (g, t) => {
    bg(g, '#71717a');
    const paw = pop(t, .24, .36, .4, .54, .3, 5), push = pop(t, .32, .38, .38, .48, 0, 6), sniff = pos(Math.sin(t * TAU * 12)) * (wrap(t - .7) < .14 ? 1 : 0), br = wave(t, 2);
    rig(g, { s: .012 * br - pos(push) * .02, rot: wave(t, 1) * .01 }, () => {
      poly(g, [[0, 70], [52, 200], [26, 240], [0, 240]], '#18181b'); poly(g, [[W, 70], [83, 200], [109, 240], [W, 240]], '#18181b');
      for (let i = 0; i < 6; i++) line(g, [[4 + i * 6, 100 + i * 16], [10 + i * 6, 110 + i * 16]], 'rgba(255,255,255,.08)', 2);
      sq(g, 48, 40, 39, 200, 14, '#f4f4f5'); sq(g, 52, 44, 10, 150, 5, '#fff');
      const o = blink(t, .8) * (1 + pos(push) * .2), gy = 112 - push * 9 + kick(t, .4, .2, 2) * 3;
      eye(g, 30, 116, 22, o, '#78350f', 0, 0, '#d4d4d8'); eye(g, 105, 116, 22, o, '#78350f', 0, 0, '#d4d4d8');
      for (const x of [30, 105]) { rr(g, x - 20, gy - 17, 40, 34, 8); g.strokeStyle = '#ca8a04'; g.lineWidth = 4; g.stroke(); sq(g, x - 14, gy - 12, 8, 4, 2, 'rgba(255,255,255,.45)'); }
      line(g, [[50, gy], [85, gy]], '#ca8a04', 4);
      part(g, 67, 179, { s: sniff * .12 }, () => { sq(g, 52, 168, 31, 22, 10, '#18181b'); sq(g, 58, 172, 8, 5, 2, 'rgba(255,255,255,.35)'); });
      const tw = wave(t, 4) * 1.5 + kick(t, .7, .15, 3) * 5;
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) line(g, [[67 + s * 18, 184 + i * 5], [67 + s * 62, 176 + i * 9 + tw * s]], '#e4e4e7', 1.5);
      sq(g, -10, -10, W + 20, 60, 14, '#854d0e'); sq(g, -10, 40, W + 20, 14, 6, '#713f12');
      for (let x = 0; x < W; x += 10) line(g, [[x, 0], [x, 50]], 'rgba(253,230,138,.22)', 1.5);
      for (let y = 6; y < 50; y += 8) line(g, [[0, y], [W, y]], 'rgba(253,230,138,.18)', 1.5);
      if (Math.abs(paw) > .005) { const y = 236 - paw * 128; part(g, 113, y + 20, { rot: -.3 + clamp(paw) * .2 }, () => { sq(g, 98, y, 30, 60, 12, '#52525b'); for (let i = 0; i < 3; i++) sq(g, 100 + i * 9, y - 4, 7, 10, 3, '#3f3f46'); }); }
    });
    finish(g);
  }],

  ['face-jazz-cat', 'Jazz Cat', 64, 60, (g, t) => {
    bg(g, '#111');
    const nod = -kick(wrap(t * 8), 0, 1, 1, 3);
    const swing = keys(t, [[0, -5], [.25, 5], [.5, -5], [.75, 5]], .12, 5);
    poly(g, [[W * .64, 0], [W, 0], [W, H], [W * .5, H]], 'rgba(124,58,237,.18)');
    rig(g, { s: -nod * .03, dy: nod * 5, rot: swing * .006 }, () => {
      const ear = (s: number) => kick(t, s, .12, 2) * 6;
      poly(g, [[-4, 72], [6 + ear(.12), -10], [52, 44]], '#111'); poly(g, [[10, 56], [14 + ear(.12), 14], [42, 42]], '#7c3aed');
      poly(g, [[139, 72], [129 - ear(.62), -10], [83, 44]], '#111'); poly(g, [[125, 56], [121 - ear(.62), 14], [93, 42]], '#7c3aed');
      part(g, 80, 30, { rot: .25 + swing * .02 - nod * .06 }, () => { sq(g, 20, 12, 120, 30, 14, '#dc2626'); sq(g, 76, 2, 8, 12, 4, '#dc2626'); sq(g, 30, 16, 60, 6, 3, 'rgba(255,255,255,.15)'); });
      const o = blink(t, .44, .035);
      for (const x of [36, 99]) {
        sq(g, x - 24, 104, 48, 24, 8, '#facc15'); sq(g, x - 24, 120, 48, 8, 4, '#eab308');
        sq(g, x - 26, 100, 52, 15 + (1 - o) * 13, 4, '#111');
        if (o > .2) { sq(g, x - 3 + swing * .8, 108, 6, 20, 3, '#111'); sq(g, x + 4 + swing * .8, 116, 3, 3, 1, '#fff'); }
      }
      poly(g, [[58, 150], [77, 150], [67.5, 162]], '#f472b6');
      line(g, [[52, 176], [60, 170 - nod * 2], [67, 168], [75, 170 - nod * 2], [83, 176]], '#e5e7eb', 2.5);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) line(g, [[67 + s * 20, 166 + i * 6], [67 + s * 70, 156 + i * 12 + nod * 4 * s]], '#e5e7eb', 1.5);
      sq(g, 30, 190, 75, 60, 20, '#1f1f1f'); for (let i = 0; i < 3; i++) sq(g, 62, 200 + i * 12, 10, 6, 3, '#facc15');
    });
    for (let i = 0; i < 4; i++) {
      const u = wrap(t * 2 + i / 4), x = 112 + Math.sin(u * TAU * 2 + i) * 8, y = 230 - u * 210, k = 1 + kick(u, .02, .2, 2) * .5;
      g.globalAlpha = Math.sin(u * Math.PI); g.save(); g.translate(x, y); g.scale(k, 2 - k); sq(g, -5, -4, 10, 8, 4, '#fde68a'); sq(g, 3, -18, 3, 16, 1, '#fde68a'); if (i % 2) sq(g, 3, -18, 8, 3, 1, '#fde68a'); g.restore(); g.globalAlpha = 1;
    }
    finish(g, 0);
  }],

  ['face-detective-owl', 'Detective Owl', 60, 70, (g, t) => {
    bg(g, '#92400e');
    const zoom = pop(t, .3, .44, .6, .74, .25, 4.5), z = zoom, turn = keys(t, [[0, 0], [.12, -.06], [.24, .05], [.82, 0]], .1, 6), br = wave(t, 2);
    rig(g, { s: .012 * br, rot: turn, py: H * .7 }, () => {
      sq(g, 4, 58, 127, 150, 40, '#d6a575');
      for (let i = 0; i < 12; i++) poly(g, [[14 + (i % 6) * 18, 150 + Math.floor(i / 6) * 22], [23 + (i % 6) * 18, 160 + Math.floor(i / 6) * 22], [32 + (i % 6) * 18, 150 + Math.floor(i / 6) * 22]], '#c28f60');
      const o1 = blink(t, .9), o2 = blink(t, .93);
      sq(g, 8, 82, 56, 56, 18, '#fef3c7'); eye(g, 36, 110, 40, o1 * (1 - pos(z) * .3), '#f59e0b', turn * 40, 0);
      const r = 30 + z * 16; sq(g, 100 - r, 110 - r, r * 2, r * 2, r * .5, '#fef3c7'); eye(g, 100, 110, 40 + z * 24, o2, '#f59e0b', turn * 40, 0, '#fff', 1 - pos(z) * .3);
      rr(g, 100 - r - 3, 110 - r - 3, r * 2 + 6, r * 2 + 6, r * .55); g.strokeStyle = '#ca8a04'; g.lineWidth = 5; g.stroke();
      g.save(); rr(g, 100 - r, 110 - r, r * 2, r * 2, r * .5); g.clip(); line(g, [[100 - r + z * 20, 110 - r], [100 - r + 20 + z * 40, 110 + r]], 'rgba(255,255,255,.35)', 6); g.restore();
      line(g, [[100 + r * .8, 110 + r * .8], [140, 220]], '#78350f', 8);
      poly(g, [[56, 140], [79, 140], [67.5, 172 + pos(z) * 4]], '#f59e0b'); poly(g, [[56, 140], [67.5, 140], [67.5, 172]], '#fbbf24');
      for (let i = 0; i < 6; i++) line(g, [[18 + i * 18, 200], [26 + i * 18, 210], [34 + i * 18, 200]], '#a16207', 3);
      const tuft = kick(t, .32, .3, 2.5) * .3 + kick(t, .74, .2, 2) * -.2;
      part(g, 16, 60, { rot: -tuft }, () => poly(g, [[0, 66], [6, 30], [30, 60]], '#78350f'));
      part(g, 119, 60, { rot: tuft }, () => poly(g, [[W, 66], [129, 30], [105, 60]], '#78350f'));
      part(g, 67, 40, { dy: -pos(z) * 6 + kick(t, .3, .3, 2) * -3 }, () => {
        sq(g, -10, -10, W + 20, 62, 16, '#a8a29e'); sq(g, -10, 44, W + 20, 12, 4, '#78716c');
        for (let x = 0; x < W; x += 10) line(g, [[x, 0], [x, 50]], 'rgba(87,83,78,.45)', 1.5);
        for (let y = 6; y < 50; y += 8) line(g, [[0, y], [W, y]], 'rgba(87,83,78,.4)', 1.5);
      });
    });
    finish(g);
  }],

  ['face-capt-squawk', 'Captain Squawk', 60, 70, (g, t) => {
    bg(g, '#22c55e');
    const sq2 = pop(t, .14, .26, .32, .42, .5, 4.5), s2 = pos(sq2), br = wave(t, 2);
    rig(g, { s: .012 * br + sq2 * .05, rot: -Math.min(0, sq2) * .1 - s2 * .03, py: H }, () => {
      sq(g, 22, 150, 91, 90, 30, '#86efac'); for (let i = 0; i < 4; i++) line(g, [[34 + i * 20, 170], [40 + i * 20, 200]], '#4ade80', 3);
      eye(g, 38, 96, 32, blink(t, .64) * (1 + s2 * .25), '#facc15', 0, 0, '#fff', 1 - s2 * .5);
      sq(g, 76, 74, 46, 42, 12, '#111'); line(g, [[0, 64], [W, 64]], '#111', 3); sq(g, 82, 80, 10, 5, 2, 'rgba(255,255,255,.18)');
      poly(g, [[40, 128], [95, 128], [67.5, 186 - s2 * 8]], '#f59e0b'); poly(g, [[40, 128], [67.5, 128], [67.5, 160]], '#fbbf24');
      if (s2 > 0) { poly(g, [[46, 140 + s2 * 10], [89, 140 + s2 * 10], [67.5, 194 + s2 * 12]], '#b45309'); sq(g, 60, 146 + s2 * 12, 15, 8, 4, '#f472b6'); }
      const flap = wave(t, 3) * 6 + kick(t, .26, .3, 3) * 10;
      sq(g, -10, -10, W + 20, 58, 14, '#dc2626'); for (let x = 10; x < W; x += 22) sq(g, x, 18, 7, 7, 3.5, '#fff');
      poly(g, [[110, 40], [140, 30 + flap], [140, 70 + flap * .5]], '#dc2626'); poly(g, [[112, 46], [136, 52 + flap * .7], [138, 64 + flap * .6]], '#b91c1c');
    });
    const fu = wrap(t - .28) / .64;
    if (fu < 1) {
      const fx = 30 + Math.sin(fu * TAU * 2) * 22 + fu * 30, fy = 8 - spring(clamp(fu * 3), 5) * 30 + fu * fu * 230, rot = Math.sin(fu * TAU * 2) * .9;
      g.globalAlpha = 1 - clamp((fu - .8) / .2); g.save(); g.translate(fx, fy); g.rotate(rot); sq(g, -5, -16, 10, 32, 5, '#2563eb'); line(g, [[0, -14], [0, 18]], '#1e3a8a', 1.5); g.restore(); g.globalAlpha = 1;
    } else { g.globalAlpha = clamp((wrap(t - .28) - .64) / .1); g.save(); g.translate(30, 8); g.rotate(-.5 + wave(t, 3) * .15); sq(g, -5, -16, 10, 32, 5, '#2563eb'); g.restore(); g.globalAlpha = 1; }
    if (s2 > .3) { part(g, 67, 222, { s: kick(t, .26, .15, 2) * .3, k: .8 + clamp(s2) * .2 }, () => { text(g, 'SQUAWK!', 69, 224, 20, '#14532d'); text(g, 'SQUAWK!', 67, 222, 20, '#fde047'); }); }
    finish(g);
  }],

  ['face-sleepy-sloth', 'Sleepy Sloth', 72, 80, (g, t) => {
    bg(g, '#8b6a4a');
    const yawn = pop(t, .1, .26, .32, .44, .2, 4.5), y = pos(yawn), sleep = pop(t, .44, .56, .82, .9, 0, 9), jolt = kick(t, .86, .14, 2), droop = clamp(sleep);
    rig(g, { s: .01 * wave(t, 1) + y * .06 - jolt * .04, rot: droop * .08 * (1 + .2 * wave(t, 2)), dy: droop * 8, py: H }, () => {
      sq(g, 10, 40, 115, 180, 48, '#e7d3b5'); sq(g, 20, 48, 40, 30, 14, 'rgba(255,255,255,.25)');
      part(g, 36, 100, { rot: -.35 - y * .15 }, () => sq(g, 10, 86, 52, 28, 14, '#5b4636'));
      part(g, 99, 100, { rot: .35 + y * .15 }, () => sq(g, 73, 86, 52, 28, 14, '#5b4636'));
      const o = Math.max(.08, .55 * (1 - droop) - y * .45 + pos(jolt) * .8);
      eye(g, 36, 102, 20, o, '#3f2a1a', 0, 2, '#f5f5f4'); eye(g, 99, 102, 20, o, '#3f2a1a', 0, 2, '#f5f5f4');
      sq(g, 55, 128, 25, 16, 8, '#3f2a1a'); sq(g, 60, 130, 7, 4, 2, 'rgba(255,255,255,.35)');
      sq(g, 67 - 10 - y * 14, 160 - y * 4, 20 + y * 28, 6 + y * 34, 10, '#7f1d1d'); if (y > .3) sq(g, 60, 174 + y * 10, 15, 8 * y, 4, '#f87171');
      if (droop > .5 && t > .6 && t < .86) { const b = clamp((t - .6) / .2); circle(g, 84, 172, 4 + b * 8, 'rgba(186,230,253,.55)'); circle(g, 81, 168, 2 + b * 2, 'rgba(255,255,255,.7)'); }
      sq(g, 0, 222, W, 26, 0, '#78350f'); for (let x = 0; x < W; x += 12) line(g, [[x, 222], [x + 8, 240]], '#a16207', 2);
      for (let i = 0; i < 3; i++) sq(g, 10 + i * 46, 218, 26, 8, 4, '#4d7c0f');
    });
    if (sleep > .3) for (let i = 0; i < 3; i++) { const u = clamp((t - .5 - i * .07) / .3); g.globalAlpha = clamp(sleep) * Math.sin(u * Math.PI); g.save(); g.translate(100 + i * 10 + Math.sin(u * TAU) * 4, 64 - u * 40); g.rotate(Math.sin(u * TAU) * .2); text(g, 'z', 0, 0, 14 + i * 6, '#fef3c7'); g.restore(); g.globalAlpha = 1; }
    finish(g);
  }],

  ['face-coral-blob', 'Coral Blob', 60, 60, (g, t) => {
    bg(g, '#f472b6');
    const blow = clamp(wrap(t - .08) / .46), blowing = wrap(t - .08) < .46, flinch = kick(t, .54, .22, 2.5), wob = wave(t, 3);
    const shut = wrap(t - .54) < .08;
    rig(g, { s: .02 * wob - flinch * .08 + (blowing ? blow * .02 : 0), rot: flinch * .04 }, () => {
      sq(g, 10 + wob * 3, 20, 46, 26, 13, 'rgba(255,255,255,.3)'); sq(g, 62 - wob * 2, 26, 12, 8, 4, 'rgba(255,255,255,.25)');
      for (let i = 0; i < 14; i++) sq(g, 14 + rnd(i) * 104, 128 + rnd(i + 9) * 40, 4, 4, 2, '#be185d');
      if (shut) { for (const x of [38, 97]) line(g, [[x - 14, 90], [x + 6, 98], [x - 14, 106]], '#1e293b', 4); }
      else { const o = blink(t, .9) * (1 + pos(kick(t, .62, .1, 1)) * .3); eye(g, 38, 98 + wob * 2, 34, o, '#1e293b', 0, blowing ? 3 + blow * 4 : 0); eye(g, 97, 98 + wob * 2, 34, o, '#1e293b', 0, blowing ? 3 + blow * 4 : 0); }
      const puff = blowing ? blow * 8 : 0;
      sq(g, 24 - puff * .5, 130 - puff * .3, 18 + puff, 10 + puff * .6, 5 + puff * .3, 'rgba(190,24,93,.35)'); sq(g, 93 - puff * .5, 130 - puff * .3, 18 + puff, 10 + puff * .6, 5 + puff * .3, 'rgba(190,24,93,.35)');
      sq(g, 55 + puff * .4, 168, 25 - puff * .8, 16 - puff * .4, 8, '#9d174d');
    });
    if (blowing && blow > .03) {
      const r = 6 + blow * 46, wx = 1 + .06 * wave(t, 6), wy = 2 - wx, cy = 168 - r;
      rr(g, 67.5 - r * wx, cy - r * wy, r * 2 * wx, r * 2 * wy, r * .7); g.fillStyle = 'rgba(253,242,248,.22)'; g.fill(); g.strokeStyle = 'rgba(253,242,248,.9)'; g.lineWidth = 2.5; g.stroke();
      sq(g, 67.5 - r * .6, cy - r * .7, r * .35, r * .2, 3, '#fff'); sq(g, 67.5 + r * .4, cy + r * .3, r * .15, r * .1, 2, 'rgba(255,255,255,.6)');
      g.save(); rr(g, 67.5 - r * wx, cy - r * wy, r * 2 * wx, r * 2 * wy, r * .7); g.clip(); line(g, [[67 - r, cy + r * .4], [67 + r, cy - r * .2]], 'rgba(147,197,253,.35)', 4); line(g, [[67 - r, cy + r * .6], [67 + r, cy]], 'rgba(253,224,71,.3)', 3); g.restore();
    }
    const pu = wrap(t - .54);
    if (pu < .14) { const k = pu / .14; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r0 = 30 + k * 30; line(g, [[67 + Math.cos(a) * r0, 116 + Math.sin(a) * r0], [67 + Math.cos(a) * (r0 + 12 * (1 - k)), 116 + Math.sin(a) * (r0 + 12 * (1 - k))]], `rgba(253,242,248,${1 - k})`, 3); sqc(g, 67 + Math.cos(a + .3) * r0 * 1.2, 116 + Math.sin(a + .3) * r0 * 1.2, 4 * (1 - k), 4 * (1 - k), 1, '#fdf2f8'); } }
    finish(g);
    for (let i = 0; i < 5; i++) { const u = wrap(t + i / 5); sq(g, 6 + rnd(i) * 120 + Math.sin(u * TAU * 2 + i) * 4, H - u * (H + 10), 6, 6, 3, 'rgba(255,255,255,.4)'); }
  }],

  ['face-grumpy-puffer', 'Grumpy Puffer', 60, 70, (g, t) => {
    const puff = pop(t, .16, .3, .54, .74, .35, 4), p = clamp(puff), trem = p * Math.sin(t * TAU * 20) * .8;
    bg(g, '#facc15');
    rig(g, { s: -Math.min(0, puff) * -.08 + kick(t, .74, .2, 2.5) * .05, over: 1.04 + pos(puff) * .07, dx: trem, py: H * .5 }, () => {
      sq(g, 10, 150 - p * 10, 115, 100, 30, '#fef9c3');
      for (let i = 0; i < 6; i++) sq(g, 22 + i * 17, 36 + (i % 2) * 6, 5, 5, 2.5, '#ca8a04');
      for (let i = 0; i < 8; i++) sq(g, 14 + rnd(i) * 100, 20 + rnd(i + 3) * 30, 3, 3, 1.5, '#eab308');
      const ey = 96 - p * 4, es = 28 - pos(puff) * 6;
      eye(g, 38, ey, es, blink(t, .92) * (1 - p * .2), '#0f172a', p * 3, 0, '#fff', 1 - p * .4); eye(g, 97, ey, es, blink(t, .92) * (1 - p * .2), '#0f172a', -p * 3, 0, '#fff', 1 - p * .4);
      const bf = p * 4;
      poly(g, [[16, 72 - bf], [56, 82 + bf * .5], [56, 90 + bf * .5], [16, 80 - bf]], '#713f12'); poly(g, [[79, 82 + bf * .5], [119, 72 - bf], [119, 80 - bf], [79, 90 + bf * .5]], '#713f12');
      sq(g, 8, 120, 30 + p * 10, 30 + p * 10, 14, `rgba(234,88,12,${.2 + p * .2})`); sq(g, 97 - p * 10, 120, 30 + p * 10, 30 + p * 10, 14, `rgba(234,88,12,${.2 + p * .2})`);
      const cheek = Math.min(0, puff) * -20;
      sq(g, 54 + p * 6 - cheek * .2, 176 - p * 6, 27 - p * 12, 8 + (1 - p) * 4, 4, '#713f12');
    });
    const sp = pos(puff), spk = 4 + sp * 16 + kick(t, .26, .2, 2) * 6;
    for (let i = 0; i < 7; i++) { const y = 12 + i * 34; poly(g, [[0, y - 8], [spk, y], [0, y + 8]], '#a16207'); poly(g, [[W, y - 8], [W - spk, y], [W, y + 8]], '#a16207'); }
    for (let i = 0; i < 4; i++) { const x = 20 + i * 32, s = 4 + sp * 14; poly(g, [[x - 8, 0], [x, s], [x + 8, 0]], '#a16207'); }
    finish(g);
    const sigh = pop(t, .72, .78, .82, .94, 0); if (sigh > 0) for (let i = 0; i < 3; i++) { const u = clamp(wrap(t - .72 - i * .02) / .2); circle(g, 74 + i * 14 + u * 10, 200 - i * 16 - u * 16, 5 + i * 2 + u * 4, `rgba(224,242,254,${clamp(sigh) * .8})`); }
  }],

  ['face-starfish-surfer', 'Starfish Surfer', 60, 70, (g, t) => {
    bg(g, '#fb923c');
    for (let i = 0; i < 30; i++) sq(g, rnd(i) * W, rnd(i + 3) * 190, 4, 4, 2, '#fdba74');
    const wx = -40 + t * (W + 80), under = Math.exp(-((wx - 67) ** 2) / 900), ride = pop(t, .36, .48, .54, .7, .2, 4.5), r = pos(ride);
    const slide = keys(t, [[0, 0], [.44, 10], [.6, 0]], .08, 6);
    rig(g, { s: .012 * wave(t, 2) + r * .04, dy: -under * 14, rot: (wx - 67) / 900 * under * 2, py: H }, () => {
      poly(g, [[0, 0], [40, 0], [0, 50]], '#f97316'); poly(g, [[W, 0], [95, 0], [W, 50]], '#f97316');
      if (slide > 1) { eye(g, 34, 99, 26, blink(t, .5), '#0369a1', 0, -3); eye(g, 101, 99, 26, blink(t, .5), '#0369a1', 0, -3); }
      g.save(); g.translate(0, slide);
      sq(g, 6, 82, 56, 34, 10, '#111'); sq(g, 73, 82, 56, 34, 10, '#111'); sq(g, 58, 90, 19, 7, 3, '#111');
      sq(g, 10, 86, 18, 6, 3, 'rgba(255,255,255,.18)'); sq(g, 77, 86, 18, 6, 3, 'rgba(255,255,255,.18)');
      const gl = (t * 2) % 1; if (gl < .3) { g.save(); rr(g, 6, 82, 123, 34, 10); g.clip(); line(g, [[gl * 500 - 20, 120], [gl * 500, 78]], 'rgba(255,255,255,.75)', 5); g.restore(); }
      g.restore();
      const mw = 1 + r * .2;
      sq(g, 67 - 39.5 * mw, 136 - r * 4, 79 * mw, 36 + r * 14, 16, '#7c2d12'); sq(g, 67 - 31.5 * mw, 136 - r * 4, 63 * mw, 10, 3, '#fff'); if (r > .2) sq(g, 52, 160, 30, 10 + r * 6, 5, '#f87171');
    });
    g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 3) { const d = x - wx; g.lineTo(x, 214 - Math.exp(-(d * d) / 500) * 30 + Math.sin(x / 9 + t * TAU * 2) * 2); }
    g.lineTo(W, H); g.fillStyle = '#0ea5e9'; g.fill();
    g.beginPath(); for (let x = 0; x <= W; x += 3) { const d = x - wx; g.lineTo(x, 222 - Math.exp(-(d * d) / 500) * 20 + Math.sin(x / 7 - t * TAU * 3) * 2); } g.lineTo(W, H); g.lineTo(0, H); g.fillStyle = '#0284c7'; g.fill();
    if (wx > -20 && wx < W + 20) for (let i = 0; i < 8; i++) { const k = 1 + kick(t, .45, .2, 2) * .4; sqc(g, wx - 14 + i * 6, 184 - rnd(i) * 14 * k, 5, 5, 2.5, 'rgba(255,255,255,.9)'); }
    finish(g);
  }],

  ['face-shy-octopus', 'Shy Octopus', 72, 60, (g, t) => {
    vgrad(g, '#1e3a8a', '#0c1445');
    for (let i = 0; i < 8; i++) { const u = wrap(t + rnd(i)); ring(g, rnd(i + 3) * W + Math.sin(u * TAU * 2 + i) * 4, H - u * (H + 10), 2 + rnd(i) * 3, 'rgba(191,219,254,.6)', 1.5); }
    const hide = pop(t, .46, .58, .7, .86, .25, 4), y0 = hide * 70 + wave(t, 2) * 3, ink = pop(t, .5, .56, .62, .8, 0, 6);
    const look = keys(t, [[0, 0], [.28, 6], [.38, -6], [.46, 0]], .05, 8), blush = .5 + .3 * wave(t, 4) * (1 - clamp(hide)) + .4 * clamp(hide);
    g.save(); g.translate(0, y0);
    part(g, W / 2, 140, { s: kick(t, .86, .2, 2) * .08 + Math.min(0, hide) * .3 }, () => {
      bg(g, '#a855f7'); g.fillStyle = '#7e22ce'; g.fillRect(0, H, W, 90); sq(g, 0, -12, W, 62, 0, '#c084fc'); sq(g, 14, 10, 40, 22, 11, 'rgba(255,255,255,.25)'); sq(g, 62, 18, 12, 8, 4, 'rgba(255,255,255,.2)');
      for (let i = 0; i < 6; i++) sq(g, 14 + rnd(i) * 100, 50 + rnd(i + 3) * 20, 6, 6, 3, '#9333ea');
      const o = blink(t, .2) * (1 + pos(kick(t, .86, .12, 1)) * .3);
      eye(g, 38, 96, 36, o, '#1e1b4b', look, -3, '#fff', 1.2); eye(g, 97, 96, 36, o, '#1e1b4b', look, -3, '#fff', 1.2);
      sq(g, 16, 124, 22, 12, 6, `rgba(244,114,182,${blush})`); sq(g, 97, 124, 22, 12, 6, `rgba(244,114,182,${blush})`);
      sq(g, 58, 140, 19, 10 + 4 * wave(t, 3), 7, '#581c87');
      for (let i = 0; i < 5; i++) {
        const x0 = 4 + i * 27;
        for (let k = 0; k < 6; k++) { const wig = Math.sin(t * TAU * 2 + i - k * .5) * (2 + k * 1.6); sq(g, x0 + wig, 172 + k * 12, 22 - k, 14, 7, '#9333ea'); }
        for (let k = 0; k < 3; k++) sq(g, x0 + 6 + Math.sin(t * TAU * 2 + i - (k + 1) * .9) * (3 + k * 3), 186 + k * 16, 10, 10, 5, '#d8b4fe');
      }
      finish(g);
    });
    g.restore();
    if (ink > 0) { const k = clamp(ink), u = clamp(wrap(t - .5) / .3); for (let i = 0; i < 6; i++) { const r = 8 + rnd(i + 2) * 8 + u * 14; circle(g, 30 + rnd(i) * 80 + (rnd(i + 4) - .5) * u * 40, 236 - u * 50 - rnd(i + 7) * 20, r, `rgba(30,27,75,${k * .55})`); } }
  }],

  ['face-pixel-hero', 'Pixel Hero', 48, 80, (g, t) => {
    const hop = pop(t, .3, .44, .44, .6, .25, 6), up = Math.round(pos(hop) * 14) - Math.round(Math.max(0, -hop) * 20);
    const o = blink(t, .12, .03) > .5, look = Math.round(keys(t, [[0, 0], [.7, 1], [.86, -1], [.96, 0]], .02, 20));
    const smile = hop > .3;
    const eyeRow = (pupil: boolean) => { const r = 'ss' + (pupil ? 'wwkk' : 'wwww') + 'sssss' + (pupil ? 'wwkk' : 'wwww') + 's'; return look === 0 ? r : look > 0 ? r.replace(/wwkk/g, 'wkkw') : r.replace(/wwkk/g, 'kkww'); };
    const rows = [
      'hhhhhhhhhhhhhhhh', 'hhhhhhhhhhhhhhhh', 'hhhhhhhhhhhhhhhh', 'hhhhhhhhhhhhhhhh', 'hhhhhhhhhhhhhhhh', 'bbbbbbbbbbbbbbbb', 'bbbbbbbbbbbbbbbb',
      'hsssssssssssssh', 'ssssssssssssssss', smile ? 'sddddsssssddddss' : 'ssddddssssddddss', 'ssssssssssssssss',
      o ? eyeRow(false) : 'ssssssssssssssss', o ? eyeRow(true) : 'sskkkkssssskkkks', o ? eyeRow(true) : 'ssssssssssssssss',
      'ssssssssssssssss', 'sssssssnnsssssss', 'sssssssnnsssssss', 'ssssssssssssssss', smile ? 'sssmmmmmmmmmmsss' : 'ssssmmmmmmmmssss', smile ? 'ssssmmwwwwmmssss' : 'sssssmmmmmmsssss', 'ssssssssssssssss',
      'ssssssssssssssss', 'cccccccwwccccccc', 'ccccccccwccccccc', 'cccccccccccccccc', 'cccccccccccccccc', 'cccccccccccccccc', 'cccccccccccccccc', 'cccccccccccccccc',
      'cccccccccccccccc', 'cccccccccccccccc', 'cccccccccccccccc'];
    const pal: Record<string, string> = { h: '#92400e', b: '#dc2626', s: '#fcd34d', d: '#92400e', w: '#fff', k: '#111', n: '#f59e0b', m: '#7f1d1d', c: '#2563eb' };
    const pw = W / 16, ph = H / 29;
    g.fillStyle = '#38bdf8'; g.fillRect(0, 0, W, H);
    rows.forEach((r, j) => { for (let i = 0; i < 16; i++) { g.fillStyle = pal[r[i]] ?? pal.s; g.fillRect(Math.floor(i * pw), Math.floor(j * ph) - up, Math.ceil(pw), Math.ceil(ph)); } });
    const cu = wrap(t - .44);
    if (cu < .4) {
      const cy = 46 - Math.round(spring(cu / .2, 4) * 30), spin = Math.abs(Math.cos(cu * TAU * 3)), cw = Math.max(2, Math.round(16 * spin));
      g.globalAlpha = 1 - clamp((cu - .3) / .1); g.fillStyle = '#facc15'; g.fillRect(Math.round(W / 2 - cw / 2), cy, cw, 22); g.fillStyle = '#fef08a'; g.fillRect(Math.round(W / 2 - cw / 4), cy + 4, Math.max(1, Math.round(cw / 4)), 14); g.globalAlpha = 1;
      const tu = clamp(cu / .4); g.globalAlpha = Math.sin(tu * Math.PI); text(g, '+1UP', W / 2 + 2, 22 - tu * 10 + 2, 22, '#111', 900, MONO); text(g, '+1UP', W / 2, 22 - tu * 10, 22, '#4ade80', 900, MONO); g.globalAlpha = 1;
    }
    finish(g, .08);
  }],

  ['face-boss-skull', 'Boss Skull', 60, 60, (g, t) => {
    bg(g, '#e7e5e4');
    const chat = pop(t, .26, .32, .56, .62, .3, 5), c = pos(chat), jaw = c * pos(Math.sin(t * TAU * 12)) * 14, tilt = c * wave(t, 6) * .03 - Math.min(0, chat) * .2;
    const flare = .6 + .2 * wave(t, 3) + c * .35;
    rig(g, { s: .008 * wave(t, 2) + c * wave(t, 12) * .015, rot: tilt, py: H }, () => {
      line(g, [[96, 0], [86, 26], [98, 42], [88, 62]], '#78716c', 3); line(g, [[20, 20], [30, 40]], '#a8a29e', 2);
      if (c > 0) { line(g, [[96, 0], [86, 26], [98, 42], [88, 62]], `rgba(251,146,60,${c * .8})`, 1.5); }
      sq(g, 14, 30, 30, 16, 8, 'rgba(255,255,255,.4)');
      for (const x of [36, 99]) {
        sq(g, x - 26, 78, 52, 52, 18, '#1c1917');
        glow(g, x, 104, 30 * flare, 'rgba(249,115,22,.55)');
        for (let k = 0; k < 3; k++) { const fh = (14 + k * 4) * flare * (1 + .25 * wave(t, 5 + k, k * .3)); poly(g, [[x - 10 + k * 5, 118], [x - 6 + k * 5 + wave(t, 4, k * .2) * 2, 118 - fh], [x - 2 + k * 5, 118]], k === 1 ? '#fdba74' : '#f97316'); }
        sq(g, x - 4, 104, 8, 9, 3, '#fef08a');
      }
      poly(g, [[67.5, 140], [56, 162], [79, 162]], '#1c1917');
      sq(g, 0, 176, W, 70, 0, '#1c1917');
      for (let i = 0; i < 7; i++) sq(g, 4 + i * 18.5, 176, 16, 16, 3, '#fafaf9');
      g.save(); g.translate(0, jaw); sq(g, 0, 196, W, 50, 0, '#d6d3d1'); sq(g, 0, 196, W, 6, 0, '#a8a29e'); for (let i = 0; i < 7; i++) sq(g, 4 + i * 18.5, 196, 16, 14, 3, '#fafaf9'); g.restore();
    });
    finish(g);
    for (let i = 0; i < 8; i++) { const u = wrap(t * 2 + i / 8); g.globalAlpha = 1 - u; sq(g, 10 + rnd(i) * 110 + Math.sin(u * TAU + i) * 6, 80 - u * 70, 4, 4, 2, '#fb923c'); g.globalAlpha = 1; }
  }],

  ['face-moody-cactus', 'Moody Cactus', 60, 70, (g, t) => {
    vgrad(g, '#fde68a', '#fb923c');
    circle(g, 104, 36, 18, 'rgba(255,255,255,.5)');
    const bloom = pop(t, .32, .46, .68, .8, .3, 4), b = pos(bloom), sway = wave(t, 1) * .03 + kick(t, .32, .3, 2) * .05;
    rig(g, { s: .012 * wave(t, 2) + b * .03, rot: sway, py: H * .86 }, () => {
      const tip = (k: number) => wave(t, 1, -k * .08) * (2 + k * 2);
      sq(g, 22 + tip(1), 40, 91, 180, 44, '#16a34a'); sq(g, 28 + tip(1), 48, 24, 150, 12, 'rgba(255,255,255,.18)');
      for (let i = 0; i < 4; i++) line(g, [[38 + i * 20 + tip(1), 52], [38 + i * 20, 196]], 'rgba(20,83,45,.4)', 3);
      for (let i = 0; i < 16; i++) { const x = 30 + (i % 4) * 25 + tip(1), y = 60 + Math.floor(i / 4) * 36 + (i % 2) * 6; line(g, [[x, y], [x - 4, y - 5]], '#fefce8', 1.5); line(g, [[x, y], [x + 4, y - 5]], '#fefce8', 1.5); }
      for (const [s, y] of [[-1, 130], [1, 112]] as [number, number][]) { const k = kick(t, .32, .4, 2) * 6 * s; sq(g, 67 + s * 46 - 11 + k, y, 22, 40, 11, '#15803d'); sq(g, 67 + s * 54 - 9 + k * 1.4, y - 26, 18, 34, 9, '#16a34a'); }
      const o = blink(t, .12) * (.6 + b * .5), look = keys(t, [[0, -4], [.22, 4], [.5, 0], [.88, -4]], .08, 7);
      poly(g, [[34, 98 + b * 6], [58, 92 - b * 4], [58, 98 - b * 4], [34, 104 + b * 6]], '#14532d'); poly(g, [[101, 98 + b * 6], [77, 92 - b * 4], [77, 98 - b * 4], [101, 104 + b * 6]], '#14532d');
      eye(g, 46, 116, 24, o, '#713f12', look, 0, '#fff', 1 + b * .3); eye(g, 89, 116, 24, o, '#713f12', look, 0, '#fff', 1 + b * .3);
      sq(g, 28, 132, 18, 8, 4, `rgba(244,114,182,${.25 + b * .5})`); sq(g, 89, 132, 18, 8, 4, `rgba(244,114,182,${.25 + b * .5})`);
      const sm = b * 10; g.beginPath(); g.moveTo(54, 150); g.quadraticCurveTo(67, 150 + 2 - 6 + sm * 1.4, 81, 150); g.strokeStyle = '#14532d'; g.lineWidth = 4; g.lineCap = 'round'; g.stroke();
      part(g, 67, 40, { s: kick(t, .4, .3, 2.5) * .2, rot: wave(t, 2, -.1) * .1 }, () => {
        const r = 6 + b * 14;
        for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; sqc(g, 67 + Math.cos(a) * r, 46 + Math.sin(a) * r, 8 + b * 10, 8 + b * 10, 5 + b * 4, i % 2 ? '#f472b6' : '#ec4899'); }
        circle(g, 67, 46, 4 + b * 4, '#facc15');
      });
      poly(g, [[14, 196], [121, 196], [110, 248], [25, 248]], '#c2410c'); sq(g, 8, 188, 119, 16, 4, '#ea580c'); sq(g, 14, 191, 40, 4, 2, 'rgba(255,255,255,.3)');
      for (let i = 0; i < 3; i++) sq(g, 36 + i * 24, 216, 12, 6, 3, '#9a3412');
    });
    if (b > .2) for (let i = 0; i < 5; i++) { const u = wrap(t * 2 + i / 5); g.globalAlpha = b * Math.sin(u * Math.PI); spark(g, 30 + rnd(i) * 80 + Math.sin(u * TAU + i) * 6, 50 - u * 40, 4, '#fdf2f8'); g.globalAlpha = 1; }
    finish(g);
  }],

  ['face-mech-pilot', 'Mech Pilot', 60, 60, (g, t) => {
    bg(g, '#e2e8f0');
    const lock = pop(t, .5, .58, .78, .86, 0, 5), l = clamp(lock), jolt = kick(t, .58, .14, 2);
    rig(g, { s: .008 * wave(t, 2) - jolt * .03, rot: wave(t, 1) * .01, py: H }, () => {
      sq(g, 0, 0, W, 44, 0, '#f8fafc'); sq(g, 56, 0, 23, 64, 6, '#f97316'); sq(g, 60, 4, 6, 50, 3, 'rgba(255,255,255,.3)');
      sq(g, 0, 150, 10, 60, 0, '#f97316'); sq(g, 125, 150, 10, 60, 0, '#f97316');
      for (let i = 0; i < 3; i++) sq(g, 10 + i * 10, 24, 6, 6, 3, (Math.floor(t * 12) + i) % 3 === 0 ? '#22c55e' : '#94a3b8');
      sq(g, 100, 24, 24, 6, 3, l > .5 ? '#ef4444' : '#64748b');
      sq(g, 8, 70, 119, 100, 26, '#0b1220');
      g.save(); rr(g, 8, 70, 119, 100, 26); g.clip();
      g.fillStyle = 'rgba(34,211,238,.04)'; for (let y = 72; y < 170; y += 4) g.fillRect(8, y, 119, 1);
      const cx = 46, cy = 120, a = wrap(t * 2) * TAU;
      for (const r of [12, 24, 36]) { g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.strokeStyle = 'rgba(34,211,238,.35)'; g.lineWidth = 1.5; g.stroke(); }
      line(g, [[cx - 40, cy], [cx + 40, cy]], 'rgba(34,211,238,.2)', 1); line(g, [[cx, cy - 40], [cx, cy + 40]], 'rgba(34,211,238,.2)', 1);
      g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 40, a - .7, a); g.closePath(); g.fillStyle = 'rgba(34,211,238,.25)'; g.fill();
      line(g, [[cx, cy], [cx + Math.cos(a) * 40, cy + Math.sin(a) * 40]], '#67e8f9', 2);
      for (let i = 0; i < 3; i++) { const ba = i * 2.1 + .5, d = ((a - ba) % TAU + TAU) % TAU, k = Math.max(0, 1 - d / 2.5); sqc(g, cx + Math.cos(ba) * (14 + i * 9), cy + Math.sin(ba) * (14 + i * 9), 6, 6, 3, `rgba(248,113,113,${i === 0 ? Math.max(k, l) : k})`); }
      if (lock > 0) { const tx = cx + Math.cos(.5) * 14, ty = cy + Math.sin(.5) * 14, bs = 30 - pos(lock) * 18; g.strokeStyle = '#f87171'; g.lineWidth = 2; for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(tx + sx * bs, ty + sy * (bs - 5)); g.lineTo(tx + sx * bs, ty + sy * bs); g.lineTo(tx + sx * (bs - 5), ty + sy * bs); g.stroke(); } if (l > .9) text(g, 'LOCK', cx, 158, 10, '#f87171', 800, MONO); }
      eye(g, 98, 116, 28, blink(t, .2) * (1 - l * .45), '#16a34a', -l * 5, 0, '#e2e8f0', 1 - l * .3);
      sq(g, 84, 96 + l * 6, 30, 4, 2, 'rgba(226,232,240,.6)');
      if (t > .05 && t < .95) line(g, [[0, -100 + t * 300], [W, -20 + t * 300]], 'rgba(255,255,255,.08)', 16);
      g.restore();
      sq(g, 24, 186, 87, 30, 10, '#94a3b8'); for (let x = 32; x < 108; x += 11) sq(g, x, 191, 5, 20, 2.5, '#475569');
      sq(g, 30, 220, 75, 20, 6, '#cbd5e1'); text(g, '07', 67, 230, 12, '#f97316', 900, MONO);
    });
    finish(g, .1);
  }],
];

export const FACE_SAMPLES: Sample[] = [...FACES, ...ARCHETYPE_FACES].map(([id, name, frames, delayMs, draw]) => ({ id, name, group: 'faces', frames, delayMs, draw }));
