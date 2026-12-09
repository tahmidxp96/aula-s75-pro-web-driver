// Twenty more faces, each an original character that borrows a mood or archetype from games,
// film and animation (the stoic hero, the trickster, the robot booting up, the old don, the
// kaiju) without copying any real character, costume, logo or likeness. Same flat block style
// and the same motion kit as faces.ts: everything loops seamlessly and every main action has
// anticipation, overshoot and follow-through.
import {
  TAU, MONO, W, H, rnd, clamp, pos, wrap, wave, spring, pop, kick, keys, blink, rig, part,
  rr, sq, sqc, bg, vgrad, poly, line, curve, circle, ring, spark, glow, text, eye, finish, type Face,
} from './faceKit';

export const ARCHETYPE_FACES: Face[] = [
  ['face-stoic-ranger', 'Stoic Ranger', 60, 70, (g, t) => {
    bg(g, '#1f2b2a');
    const glare = pop(t, .36, .48, .72, .84, .2, 5), gl = clamp(glare), turn = keys(t, [[0, 0], [.3, -.03], [.86, 0]], .14, 5), gust = kick(t, .3, .4, 3);
    rig(g, { s: .008 * wave(t, 1), rot: turn, py: H }, () => {
      sq(g, 18, 30, 99, 190, 30, '#d9a27a'); sq(g, 22, 36, 30, 150, 14, 'rgba(255,255,255,.12)'); sq(g, 90, 40, 27, 170, 12, 'rgba(120,60,30,.2)');
      for (let i = 0; i < 6; i++) { const w = wave(t, 2, -i * .08) * 4 + gust * 10; curve(g, 30 + i * 12, 30, 40 + i * 12 + w, 50, 46 + i * 12 + w * 1.6, 70 + (i % 2) * 6, '#2a1a10', 5); }
      const by = 86 + gl * 4;
      poly(g, [[26, by - 4], [62, by + 2], [62, by + 9], [26, by + 4]], '#2a1a10'); poly(g, [[73, by + 2], [109, by - 4], [109, by + 4], [73, by + 9]], '#2a1a10');
      const o = blink(t, .16) * (.62 - gl * .28), lx = keys(t, [[0, 0], [.3, -5], [.6, 4], [.86, 0]], .06, 8);
      eye(g, 44, 104, 24, o, '#4d7c6f', lx, 0, '#f1ece4'); eye(g, 91, 104, 24, o, '#4d7c6f', lx, 0, '#f1ece4');
      sq(g, 32, 114, 24, 3, 1, 'rgba(90,40,20,.35)'); sq(g, 79, 114, 24, 3, 1, 'rgba(90,40,20,.35)');
      line(g, [[34, 80], [52, 124]], '#f1c6a6', 3); line(g, [[35, 82], [51, 122]], 'rgba(140,60,40,.35)', 1);
      poly(g, [[62, 110], [73, 110], [78, 146], [57, 146]], '#c58b63'); sq(g, 58, 142, 19, 6, 3, '#a8704c');
      const clench = gl * 3 + pos(kick(t, .5, .2, 2)) * 2;
      sq(g, 22, 150 - clench, 8, 18, 4, 'rgba(140,70,40,.3)'); sq(g, 105, 150 - clench, 8, 18, 4, 'rgba(140,70,40,.3)');
      sq(g, 50, 172, 35 - gl * 6, 5, 2, '#7a3b26');
      for (let i = 0; i < 40; i++) sq(g, 30 + rnd(i) * 75, 160 + rnd(i + 7) * 44, 2, 2, 1, 'rgba(60,30,20,.35)');
      const flap = (k: number) => wave(t, 2, -k * .1) * 3 + gust * (8 + k * 4);
      poly(g, [[0, 0], [W, 0], [W, 240], [118 + flap(2), 240], [122 + flap(1), 120], [112, 40], [67, 16], [23, 40], [13 - flap(1), 120], [17 - flap(2), 240], [0, 240]], '#2f4f3e');
      poly(g, [[23, 40], [67, 16], [112, 40], [100, 30], [67, 10], [35, 30]], '#3e6450');
      for (let i = 0; i < 4; i++) line(g, [[6 + i * 3, 60 + i * 40], [10 + i * 3 - flap(i) * .3, 90 + i * 40]], 'rgba(0,0,0,.25)', 2);
      sq(g, 18, 214, 99, 30, 6, '#5a3a22'); sqc(g, 67, 222, 14, 14, 3, '#c0a062'); sqc(g, 67, 222, 6, 6, 1, '#5a3a22');
    });
    for (let i = 0; i < 10; i++) { const u = wrap(t * 2 + rnd(i)), x = u * (W + 40) - 20, y = 20 + rnd(i + 3) * 200 + Math.sin(u * TAU + i) * 10; line(g, [[x, y], [x - 8 - gust * 10, y + 1]], 'rgba(226,232,240,.55)', 1.5); }
    finish(g, .12);
  }],

  ['face-trickster', 'Grinning Trickster', 60, 60, (g, t) => {
    bg(g, '#701a75');
    const grin = pop(t, .3, .44, .7, .82, .3, 4), gr = pos(grin), wig = kick(t, .12, .16, 3), wig2 = kick(t, .5, .16, 3), ting = pop(t, .48, .5, .52, .6, 0, 9);
    const side = keys(t, [[0, 0], [.2, 7], [.62, -4], [.84, 0]], .06, 8);
    rig(g, { s: .015 * wave(t, 2) + gr * .03, rot: wave(t, 1) * .03 + Math.min(0, grin) * .2 }, () => {
      for (const s of [-1, 1]) part(g, 67 + s * 40, 30, { rot: s * (.2 + kick(t, .44, .3, 2) * .2) }, () => { poly(g, [[67 + s * 28, 40], [67 + s * 56, -6], [67 + s * 50, 46]], '#facc15'); poly(g, [[67 + s * 40, 30], [67 + s * 56, -6], [67 + s * 48, 34]], '#ca8a04'); });
      sq(g, 6, 34, 123, 200, 40, '#4ade80'); sq(g, 16, 44, 40, 60, 20, 'rgba(255,255,255,.18)');
      for (let i = 0; i < 8; i++) sq(g, 20 + rnd(i) * 90, 130 + rnd(i + 3) * 20, 3, 3, 1.5, '#16a34a');
      const b1 = -10 * wig - gr * 6, b2 = -10 * wig2 - gr * 3;
      poly(g, [[18, 82 + b1], [58, 72 + b1], [58, 80 + b1], [20, 90 + b1]], '#14532d'); poly(g, [[77, 76 + b2], [117, 86 + b2], [115, 94 + b2], [77, 84 + b2]], '#14532d');
      const o = blink(t, .9) * (.75 - gr * .25);
      eye(g, 40, 104, 30, o, '#f59e0b', side, 0, '#fefce8', .7); eye(g, 95, 104, 30, o, '#f59e0b', side, 0, '#fefce8', .7);
      poly(g, [[60, 120], [75, 120], [70, 140], [64, 140]], '#22c55e');
      const w = 54 + gr * 46, h = 14 + gr * 24, cy = 168;
      g.beginPath(); g.moveTo(67 - w / 2, cy - gr * 10); g.quadraticCurveTo(67, cy + h * 1.6, 67 + w / 2, cy - gr * 12); g.quadraticCurveTo(67, cy + h * .4, 67 - w / 2, cy - gr * 10); g.fillStyle = '#3b0764'; g.fill();
      if (gr > .2) { g.save(); g.clip(); for (let i = 0; i < 9; i++) sq(g, 67 - w / 2 + i * w / 9, cy - 14, w / 9 - 1.5, 14 + h * .5, 2, '#fefce8'); g.restore(); }
      sq(g, 67 - w / 2 - 6, cy - gr * 12 - 4, 8, 8, 4, '#16a34a'); sq(g, 67 + w / 2 - 2, cy - gr * 14 - 4, 8, 8, 4, '#16a34a');
      if (ting > 0) spark(g, 67 + w * .3, cy + 2, 12 * pos(ting), '#fff');
      for (let i = 0; i < 5; i++) sq(g, 20 + i * 22, 216, 16, 20, 4, i % 2 ? '#a21caf' : '#facc15');
    });
    for (let i = 0; i < 6; i++) { const u = wrap(t + i / 6), a = u * TAU + i; spark(g, 67 + Math.cos(a) * 60, 120 + Math.sin(a * 2) * 100, 3 + 2 * Math.sin(u * TAU * 3), 'rgba(250,204,21,.7)'); }
    finish(g);
  }],

  ['face-boot-bot', 'Boot-Up Bot', 72, 60, (g, t) => {
    bg(g, '#94a3b8');
    const on = pop(t, .1, .2, .84, .96, 0, 5), o = clamp(on), boot = clamp((t - .18) / .2), eyesOn = pop(t, .38, .48, .82, .9, .3, 4.5), e = pos(eyesOn);
    const ant = kick(t, .12, .3, 3) + kick(t, .42, .25, 2) * .6;
    rig(g, { s: .01 * wave(t, 2) + kick(t, .4, .2, 2) * .04, py: H }, () => {
      part(g, 67, 30, { rot: ant * .4 }, () => { line(g, [[67, 30], [67, 14]], '#475569', 4); circle(g, 67, 13, 7, o > .5 ? '#22d3ee' : '#ef4444'); circle(g, 65, 11, 2, '#fff'); });
      sq(g, 4, 26, 127, 170, 22, '#e2e8f0'); sq(g, 4, 26, 127, 18, 10, '#f8fafc'); sq(g, 10, 180, 115, 10, 4, '#cbd5e1');
      for (const [x, y] of [[14, 36], [121, 36], [14, 186], [121, 186]]) { sqc(g, x, y, 6, 6, 3, '#94a3b8'); }
      sq(g, -4, 90, 12, 50, 4, '#64748b'); sq(g, 127, 90, 12, 50, 4, '#64748b');
      sq(g, 16, 44, 103, 126, 16, '#0f172a');
      g.save(); rr(g, 16, 44, 103, 126, 16); g.clip();
      if (o <= 0.01) { const led = wave(t, 3) > 0; sqc(g, 108, 160, 4, 4, 2, led ? '#ef4444' : '#450a0a'); }
      else {
        const sx = Math.min(1, pos(on) * 1.2), sy = clamp((pos(on) - .5) * 2);
        g.fillStyle = `rgba(34,211,238,${.12 * sy})`; g.fillRect(16, 44, 103, 126);
        sqc(g, 67, 107, 103 * sx, Math.max(2, 126 * sy), 4, `rgba(165,243,252,${.9 - sy * .75})`);
        if (sy > .5 && e < .1 && boot < 1) { text(g, 'BOOT', 67, 96, 14, '#67e8f9', 800, MONO); sq(g, 30, 112, 75, 8, 2, '#164e63'); sq(g, 31, 113, 73 * boot, 6, 2, '#22d3ee'); }
        if (e > 0) {
          for (const x of [44, 91]) part(g, x, 98, { s: kick(t, .44, .2, 2) * .3 }, () => { const h = 30 * Math.min(1.3, e) * blink(t, .7), w = 20 / Math.max(.6, Math.min(1.3, e)); sqc(g, x, 98, w, Math.max(3, h), 5, '#22d3ee'); sqc(g, x - 3, 92, 5, 6, 2, '#ecfeff'); });
          const sm = clamp(pop(t, .5, .58, .8, .86, 0, 5)) * 12;
          line(g, [[46, 136], [56, 136 + sm], [79, 136 + sm], [89, 136]], '#22d3ee', 4);
          sq(g, 22, 120, 16, 6, 3, `rgba(244,114,182,${e * .6})`); sq(g, 97, 120, 16, 6, 3, `rgba(244,114,182,${e * .6})`);
        }
        for (let y = 44; y < 170; y += 3) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(16, y, 103, 1); }
      }
      g.restore();
      line(g, [[20, 48], [50, 48]], 'rgba(255,255,255,.12)', 3);
      sq(g, 26, 200, 83, 40, 8, '#cbd5e1'); for (let i = 0; i < 4; i++) sq(g, 34 + i * 18, 210, 12, 6, 2, o > .5 && Math.floor(t * 16 + i) % 4 === 0 ? '#22c55e' : '#94a3b8');
    });
    finish(g, .1);
  }],

  ['face-visor-sergeant', 'Visor Sergeant', 60, 60, (g, t) => {
    bg(g, '#1e293b');
    const scan = clamp(wrap(t - .1) / .4) * (wrap(t - .1) < .4 ? 1 : 0), nod = pop(t, .56, .62, .64, .76, .2, 5), lock = pop(t, .42, .5, .7, .78, 0, 6);
    rig(g, { s: .008 * wave(t, 2), rot: wave(t, 1) * .01, dy: nod * 8, py: H * .6 }, () => {
      sq(g, 2, 10, 131, 220, 44, '#475569'); sq(g, 8, 14, 50, 120, 28, 'rgba(255,255,255,.12)');
      sq(g, 52, 4, 31, 90, 10, '#334155'); for (let y = 12; y < 90; y += 12) sq(g, 58, y, 19, 4, 2, '#64748b');
      line(g, [[20, 60], [36, 50]], 'rgba(15,23,42,.5)', 2); line(g, [[104, 180], [116, 196]], 'rgba(15,23,42,.5)', 2); line(g, [[100, 40], [108, 54]], 'rgba(226,232,240,.3)', 1.5);
      sq(g, 10, 82, 115, 70, 22, '#0f172a');
      g.save(); rr(g, 14, 86, 107, 62, 18); g.clip();
      const vg = g.createLinearGradient(0, 86, 0, 148); vg.addColorStop(0, '#0e7490'); vg.addColorStop(1, '#083344'); g.fillStyle = vg; g.fillRect(14, 86, 107, 62);
      line(g, [[0, 120], [W, 98]], 'rgba(165,243,252,.25)', 10); line(g, [[0, 140], [W, 114]], 'rgba(165,243,252,.12)', 4);
      const swp = wrap(t * 2) * 200 - 40; line(g, [[swp, 86], [swp - 30, 148]], 'rgba(255,255,255,.35)', 8);
      if (scan > 0) { const sy = 90 + scan * 54; line(g, [[14, sy], [121, sy]], 'rgba(103,232,249,.9)', 2); }
      for (let i = 0; i < 4; i++) sq(g, 22 + i * 6, 138, 4, 4 + ((Math.floor(t * 12) + i) % 3) * 2, 1, '#67e8f9');
      if (lock > 0) { const b = 20 - pos(lock) * 8; g.strokeStyle = '#fbbf24'; g.lineWidth = 2; rr(g, 86 - b, 116 - b * .7, b * 2, b * 1.4, 3); g.stroke(); sqc(g, 86, 116, 3, 3, 1, '#fbbf24'); }
      g.restore();
      rr(g, 10, 82, 115, 70, 22); g.strokeStyle = '#94a3b8'; g.lineWidth = 3; g.stroke();
      sq(g, 26, 166, 83, 40, 12, '#334155'); for (let x = 34; x < 104; x += 10) sq(g, x, 174, 5, 24, 2, '#1e293b');
      for (const x of [18, 117]) { sqc(g, x, 186, 14, 30, 5, '#334155'); sqc(g, x, 186, 6, 6, 3, wave(t, 4) > 0 ? '#22c55e' : '#14532d'); }
      sq(g, 0, 216, W, 30, 6, '#3f4d5f'); sq(g, 50, 222, 35, 10, 3, '#fbbf24'); text(g, '7-K', 67, 227, 8, '#1e293b', 900, MONO);
    });
    finish(g, .12);
  }],

  ['face-old-don', 'The Old Don', 60, 80, (g, t) => {
    bg(g, '#3b2a20');
    const brow = pop(t, .14, .28, .48, .6, .2, 4), b = pos(brow), smirk = pop(t, .4, .52, .78, .9, .2, 4.5), sm = pos(smirk), tilt = keys(t, [[0, 0], [.36, .045], [.86, 0]], .2, 5);
    rig(g, { s: .008 * wave(t, 1), rot: tilt, py: H }, () => {
      sq(g, 14, 20, 107, 200, 34, '#c99a78'); sq(g, 18, 24, 34, 140, 16, 'rgba(255,255,255,.1)');
      sq(g, 10, 10, 115, 46, 22, '#9ca3af'); for (let i = 0; i < 7; i++) line(g, [[18 + i * 15, 16], [26 + i * 15, 50]], 'rgba(55,65,81,.5)', 2); sq(g, 14, 40, 20, 30, 8, '#9ca3af'); sq(g, 101, 40, 20, 30, 8, '#9ca3af');
      for (let i = 0; i < 3; i++) line(g, [[38, 64 + i * 6 - b * 2], [97, 64 + i * 6 - b * 2]], `rgba(110,70,50,${.3 + b * .3})`, 1.5);
      poly(g, [[22, 84], [58, 82], [58, 90], [22, 92]], '#4b5563'); poly(g, [[77, 82 - b * 10], [113, 84 - b * 6], [113, 92 - b * 6], [77, 90 - b * 10]], '#4b5563');
      const o = blink(t, .94, .04) * .5;
      eye(g, 42, 104, 24, o, '#3f2a1a', 2, 1, '#efe6da'); eye(g, 94, 104, 24, o + b * .3, '#3f2a1a', 2, 1, '#efe6da');
      sq(g, 28, 110, 28, 8, 4, 'rgba(110,60,40,.35)'); sq(g, 80, 110, 28, 8, 4, 'rgba(110,60,40,.35)');
      poly(g, [[60, 104], [75, 104], [82, 144], [53, 144]], '#b9845f'); sq(g, 55, 140, 25, 7, 3, '#94603e');
      const jw = kick(t, .52, .3, 2) * 4 + wave(t, 1, -.1) * 1.5;
      sq(g, 10, 148 + jw, 30, 50, 14, '#b9845f'); sq(g, 95, 148 + jw, 30, 50, 14, '#b9845f');
      poly(g, [[44, 158], [91, 158], [94, 166], [41, 166]], '#6b7280');
      line(g, [[50, 178], [67, 178 + sm * 2], [86, 176 - sm * 8]], '#5a2a1a', 3.5);
      if (sm > .3) sq(g, 84, 170 - sm * 6, 4, 4, 2, 'rgba(90,42,26,.5)');
      sq(g, 0, 206, W, 40, 0, '#111827'); for (let x = 4; x < W; x += 10) line(g, [[x, 206], [x, 240]], 'rgba(156,163,175,.25)', 1);
      poly(g, [[38, 206], [67, 240], [96, 206]], '#e5e7eb'); poly(g, [[58, 206], [67, 240], [76, 206]], '#7f1d1d'); poly(g, [[60, 206], [74, 206], [67, 214]], '#991b1b');
      sq(g, 102, 214, 12, 12, 3, '#d4af37');
    });
    for (let i = 0; i < 4; i++) poly(g, [[0, 40 + i * 50], [W, 70 + i * 50], [W, 82 + i * 50], [0, 52 + i * 50]], `rgba(253,230,138,${.08 + .02 * wave(t, 1)})`);
    for (let i = 0; i < 4; i++) { const u = wrap(t + i / 4); circle(g, 10 + Math.sin(u * TAU + i) * 6 + u * 20, 230 - u * 200, 6 + u * 8, `rgba(203,213,225,${.12 * Math.sin(u * Math.PI)})`); }
    finish(g, .18);
  }],

  ['face-night-mask', 'Night Mask', 60, 60, (g, t) => {
    const lit = clamp(pop(t, .28, .32, .34, .5, 0, 6)), narrow = pop(t, .44, .54, .76, .88, .25, 5), n = pos(narrow);
    bg(g, '#0b1220');
    if (lit > 0) { glow(g, 104, 50, 70 * lit, `rgba(191,219,254,${.6 * lit})`); line(g, [[110, 0], [98, 40], [112, 56], [96, 110]], `rgba(255,255,255,${lit})`, 3); }
    rig(g, { s: .006 * wave(t, 1), rot: -n * .02 + kick(t, .3, .2, 2) * .02, py: H }, () => {
      const skin = '#38414f', dark = '#05070d';
      sq(g, 22, 40, 91, 180, 30, skin); sq(g, 26, 44, 26, 130, 12, 'rgba(255,255,255,.04)');
      poly(g, [[-10, 60], [W + 10, 60], [W + 10, 0], [-10, 0]], dark); sq(g, -10, 48, W + 20, 20, 10, dark);
      sq(g, -10, 22, W + 20, 34, 6, '#0a0f19'); sq(g, -10, 50, W + 20, 6, 2, '#7f1d1d');
      poly(g, [[16, 84], [119, 84], [124, 98], [110, 122], [67, 116], [24, 122], [10, 98]], dark);
      for (const x of [42, 93]) { const h = 10 * (1 - n * .55) * blink(t, .92); if (h > 1.5) sqc(g, x, 102, 24 - n * 2, h, 3, '#e2e8f0'); else sqc(g, x, 102, 24, 2, 1, '#e2e8f0'); }
      poly(g, [[62, 120], [73, 120], [78, 150], [57, 150]], '#2c333f');
      sq(g, 50, 174, 35, 4, 2, dark);
      poly(g, [[0, 180], [40, 200], [67, 240], [0, 240]], dark); poly(g, [[W, 180], [95, 200], [67, 240], [W, 240]], dark);
      poly(g, [[0, 120], [22, 170], [0, 210]], dark); poly(g, [[W, 120], [113, 170], [W, 210]], dark);
    });
    g.strokeStyle = 'rgba(148,163,184,.45)'; g.lineWidth = 1;
    for (let i = 0; i < 26; i++) { const u = wrap(t * 3 + rnd(i)), x = rnd(i + 9) * (W + 20) - u * 20, y = u * (H + 30) - 20; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 4, y + 14); g.stroke(); }
    if (lit > 0) { g.fillStyle = `rgba(191,219,254,${lit * .14})`; g.fillRect(0, 0, W, H); }
    finish(g, .12);
  }],

  ['face-ronin', 'Wandering Ronin', 60, 80, (g, t) => {
    vgrad(g, '#fde68a', '#f97316');
    const tip = pop(t, .26, .4, .6, .74, .25, 4.5), tp = pos(tip), glint = pop(t, .44, .46, .48, .56, 0, 9);
    circle(g, 104, 40, 30, 'rgba(255,255,255,.35)');
    rig(g, { s: .008 * wave(t, 1), rot: wave(t, 1) * .01, py: H }, () => {
      sq(g, 24, 50, 87, 170, 28, '#c48a62'); sq(g, 28, 56, 24, 120, 12, 'rgba(255,255,255,.12)');
      const shade = .75 - tp * .5;
      const o = blink(t, .54) * (.55 + tp * .2), lx = keys(t, [[0, -3], [.4, 3], [.8, -3]], .08, 8);
      eye(g, 46, 112, 22, o, '#451a03', lx, 0, '#f5efe6'); eye(g, 90, 112, 22, o, '#451a03', lx, 0, '#f5efe6');
      poly(g, [[32, 98], [58, 96], [58, 102], [32, 104]], '#1c1917'); poly(g, [[77, 96], [103, 98], [103, 104], [77, 102]], '#1c1917');
      g.fillStyle = `rgba(28,25,23,${shade})`; g.fillRect(20, 60, 95, 60 + (1 - tp) * 10);
      poly(g, [[60, 118], [74, 118], [79, 150], [56, 150]], '#ad7550');
      sq(g, 50, 176, 35, 4, 2, '#5a2a1a'); for (let i = 0; i < 30; i++) sq(g, 36 + rnd(i) * 64, 160 + rnd(i + 4) * 46, 2, 2, 1, 'rgba(40,20,10,.35)');
      const sw = (k: number) => wave(t, 2, -k * .1) * (3 + k * 2) + kick(t, .3, .4, 2) * (4 + k * 3);
      line(g, [[28, 70], [26 + sw(1), 140], [30 + sw(2), 200], [24 + sw(3), 236]], '#7c2d12', 3); line(g, [[107, 70], [109 + sw(1), 140], [105 + sw(2), 200], [111 + sw(3), 236]], '#7c2d12', 3);
      part(g, 67, 64, { rot: -tp * .1, dy: -tp * 18 }, () => {
        poly(g, [[-30, 78], [67, 14], [165, 78], [150, 84], [-15, 84]], '#d6b370'); poly(g, [[-30, 78], [67, 14], [67, 84], [-15, 84]], '#e5c88a');
        for (let i = 1; i < 8; i++) line(g, [[67, 16], [-28 + i * 24, 80]], 'rgba(120,80,30,.35)', 1.5);
        sq(g, -16, 80, 167, 6, 3, '#a07b3a');
      });
      poly(g, [[0, 206], [W, 206], [W, 240], [0, 240]], '#1e3a5f'); poly(g, [[40, 206], [67, 240], [95, 206]], '#e7e5e4'); poly(g, [[48, 206], [67, 236], [86, 206]], '#1e3a5f');
      line(g, [[100, 240], [128, 200]], '#18181b', 6); sq(g, 122, 196, 10, 8, 2, '#a16207');
    });
    if (glint > 0) { const g2 = pos(glint); line(g, [[0, 228], [W, 196]], `rgba(255,255,255,${clamp(g2) * .9})`, 2); spark(g, 60 + clamp(wrap(t - .44) / .12) * 60, 214 - clamp(wrap(t - .44) / .12) * 14, 10 * g2, '#fff'); }
    for (let i = 0; i < 8; i++) { const u = wrap(t + i / 8), x = W + 10 - u * (W + 30), y = 30 + rnd(i) * 180 + Math.sin(u * TAU * 2 + i) * 14; g.save(); g.translate(x, y); g.rotate(u * TAU * 2 + i); g.scale(1, .5 + .5 * Math.abs(Math.sin(u * TAU * 2 + i))); sq(g, -4, -3, 8, 6, 3, '#fbcfe8'); g.restore(); }
    finish(g, .12);
  }],

  ['face-berserker', 'Frost Berserker', 60, 60, (g, t) => {
    vgrad(g, '#475569', '#1e293b');
    const roar = pop(t, .26, .4, .58, .7, .45, 4), r = pos(roar), shake = r * Math.sin(t * TAU * 22) * 2.5;
    rig(g, { s: .01 * wave(t, 2) + Math.min(0, roar) * .1 + r * .05, dx: shake, rot: -Math.min(0, roar) * .06, py: H }, () => {
      sq(g, -10, -10, W + 20, 120, 40, '#e5e7eb'); for (let i = 0; i < 14; i++) sq(g, rnd(i) * W, rnd(i + 3) * 90, 10, 14, 5, i % 2 ? '#d1d5db' : '#f3f4f6');
      sq(g, 22, 44, 91, 150, 26, '#e8b48f');
      for (const x of [26, 86]) for (let i = 0; i < 3; i++) sq(g, x + i * 8, 94, 5, 40, 2, '#2563eb');
      const by = 84 + r * 4 - Math.min(0, roar) * 10;
      poly(g, [[26, by - 6], [60, by + 4], [60, by + 12], [26, by + 2]], '#b45309'); poly(g, [[75, by + 4], [109, by - 6], [109, by + 2], [75, by + 12]], '#b45309');
      const o = blink(t, .84) * (1 - r * .4) * (1 - pos(-roar * 4) * .5);
      eye(g, 44, 104, 24, o, '#0ea5e9', 0, 0, '#fff', 1 - r * .5); eye(g, 91, 104, 24, o, '#0ea5e9', 0, 0, '#fff', 1 - r * .5);
      poly(g, [[60, 110], [75, 110], [80, 142], [55, 142]], '#d29a74'); sq(g, 56, 138, 8, 4, 2, '#8a4b2a'); sq(g, 71, 138, 8, 4, 2, '#8a4b2a');
      const jaw = r * 36;
      const swing = (k: number) => wave(t, 2, -k * .1) * 3 + kick(t, .4, .4, 2.5) * (6 + k * 3);
      poly(g, [[16, 140], [119, 140], [112, 200 + jaw * .5], [67, 214 + jaw], [23, 200 + jaw * .5]], '#c2410c');
      sq(g, 40, 150, 55, 12 + jaw, 8, '#3f0d0d');
      if (jaw > 4) { for (let i = 0; i < 5; i++) sq(g, 44 + i * 10, 150, 8, 6, 2, '#fef3c7'); sq(g, 50, 158 + jaw * .6, 35, 6 + jaw * .3, 4, '#b91c1c'); }
      sq(g, 30, 140, 75, 8, 4, '#c2410c');
      for (const [x, k] of [[36, 1], [67, 2], [99, 1]] as [number, number][]) { const dx = swing(k); line(g, [[x, 196 + jaw * .6], [x + dx * .5, 216 + jaw * .7], [x + dx, 238]], '#9a3412', 8); for (let i = 0; i < 3; i++) sqc(g, x + dx * (i / 3), 206 + jaw * .6 + i * 10, 10, 4, 2, '#7c2d12'); sqc(g, x + dx, 238, 10, 8, 3, '#94a3b8'); }
    });
    if (r > .1) for (let i = 0; i < 6; i++) { const u = wrap(t * 3 + i / 6), a = Math.PI / 2 + (i - 2.5) * .25; circle(g, 67 + Math.cos(a) * u * 70, 200 + Math.sin(a) * u * 30 - u * 20, 6 + u * 14, `rgba(255,255,255,${r * .5 * (1 - u)})`); }
    for (let i = 0; i < 16; i++) { const u = wrap(t + rnd(i)), x = rnd(i + 2) * W + Math.sin(u * TAU * 2 + i) * 6, y = u * (H + 10) - 5; sqc(g, x, y, 3, 3, 1.5, 'rgba(255,255,255,.9)'); }
    finish(g, .12);
  }],

  ['face-fiery-chef', 'Fiery Chef', 60, 60, (g, t) => {
    bg(g, '#fef3c7');
    for (let i = 0; i < 6; i++) sq(g, (i % 3) * 46, Math.floor(i / 3) * 46 + 150, 44, 44, 2, i % 2 ? '#e0f2fe' : '#bae6fd');
    const fu = wrap(t - .2), flip = fu < .5 ? fu / .5 : -1, toss = pop(t, .16, .22, .22, .3, .4, 6), fume = pop(t, .62, .7, .84, .94, .3, 4), f = pos(fume);
    const shake = f * Math.sin(t * TAU * 20) * 1.5;
    rig(g, { s: .012 * wave(t, 2) + f * .04 + Math.min(0, toss) * .05, dx: shake, py: H }, () => {
      const puff = 1 + f * .12 + kick(t, .62, .3, 2.5) * .08;
      part(g, 67, 40, { k: puff, rot: wave(t, 1, -.1) * .03 }, () => {
        for (let i = 0; i < 4; i++) circle(g, 30 + i * 25, 26 + (i % 2) * -6, 24, '#fff');
        sq(g, 16, 30, 103, 34, 6, '#fff'); for (let i = 0; i < 4; i++) line(g, [[30 + i * 24, 34], [30 + i * 24, 60]], '#e5e7eb', 2);
        sq(g, 14, 56, 107, 12, 4, '#f3f4f6');
      });
      sq(g, 20, 68, 95, 140, 26, f > .3 ? '#f0a07a' : '#eab38c'); sq(g, 24, 72, 26, 100, 12, 'rgba(255,255,255,.15)');
      if (f > .1) { sq(g, 24, 120, 20, 10, 5, `rgba(239,68,68,${.5 * f})`); sq(g, 91, 120, 20, 10, 5, `rgba(239,68,68,${.5 * f})`); }
      const by = 86 + f * 4;
      poly(g, [[26, by - 4], [60, by + 2 + f * 6], [60, by + 9 + f * 6], [26, by + 3]], '#3f2a1a'); poly(g, [[75, by + 2 + f * 6], [109, by - 4], [109, by + 3], [75, by + 9 + f * 6]], '#3f2a1a');
      const follow = fu < .5 ? -Math.sin(fu / .5 * Math.PI) * 6 : 0;
      const o = blink(t, .08) * (1 - f * .3);
      eye(g, 44, 104, 24, o, '#1d4ed8', 0, follow, '#fff', 1 - f * .4); eye(g, 91, 104, 24, o, '#1d4ed8', 0, follow, '#fff', 1 - f * .4);
      poly(g, [[60, 112], [75, 112], [80, 142], [55, 142]], '#d99a74');
      const tw = wave(t, 2) * 3 + kick(t, .62, .3, 2) * 6;
      poly(g, [[67, 146], [40, 150 + tw], [18, 140 + tw * 1.6], [30, 156 + tw], [67, 158]], '#3f2a1a'); poly(g, [[68, 146], [95, 150 - tw], [117, 140 - tw * 1.6], [105, 156 - tw], [68, 158]], '#3f2a1a');
      const m = 4 + f * 14; sqc(g, 67, 170 + m * .3, 26 + f * 8, m, 4, '#7c2d12'); if (f > .3) sq(g, 56, 168, 22, 4, 1, '#fff');
      sq(g, 10, 208, 115, 40, 8, '#fff'); for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) circle(g, 44 + k * 46, 218 + i * 14, 3, '#d1d5db');
      poly(g, [[50, 208], [67, 226], [84, 208]], '#dc2626');
    });
    const px = 112, py = 200 - pos(toss) * 6;
    line(g, [[px + 6, py + 4], [px + 26, py + 14]], '#292524', 5); g.beginPath(); g.ellipse(px - 8, py, 20, 6, 0, 0, TAU); g.fillStyle = '#44403c'; g.fill();
    if (flip >= 0) {
      const h = Math.sin(flip * Math.PI) * 120, x = px - 8 - Math.sin(flip * Math.PI) * 20, y = py - 4 - h, sy = Math.cos(flip * TAU), land = flip > .9 ? kick(flip, .9, .1, 1) : 0;
      g.save(); g.translate(x, y); g.scale(1 + land * .3, Math.max(.15, Math.abs(sy)) * (1 - land * .3)); g.beginPath(); g.ellipse(0, 0, 14, 5 + Math.abs(sy) * 3, 0, 0, TAU); g.fillStyle = sy > 0 ? '#f59e0b' : '#d97706'; g.fill(); g.restore();
    } else { g.beginPath(); g.ellipse(px - 8, py - 4, 14, 4, 0, 0, TAU); g.fillStyle = '#f59e0b'; g.fill(); }
    if (f > .1) for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) { const u = wrap(t * 4 + k / 3), sx = i ? 120 : 15; circle(g, sx + (i ? 1 : -1) * u * 10, 90 - u * 40, 4 + u * 6, `rgba(255,255,255,${f * .8 * (1 - u)})`); }
    finish(g, .1);
  }],

  ['face-astronaut', 'Lost Astronaut', 60, 70, (g, t) => {
    bg(g, '#020617');
    for (let i = 0; i < 30; i++) sqc(g, rnd(i) * W, rnd(i + 4) * H, 2, 2, 1, `rgba(255,255,255,${.4 + .4 * wave(t, 2, rnd(i + 1))})`);
    const bonk = kick(t, .46, .3, 2.5), hit = pop(t, .46, .5, .56, .7, 0, 6), fog = pop(t, .74, .8, .84, .98, 0, 5);
    const sx = -20 + clamp(wrap(t - .3) / .16) * 92, starY = 40 + clamp(wrap(t - .3) / .16) * 40;
    rig(g, { s: .01 * wave(t, 1) - bonk * .05, rot: wave(t, 1) * .05 + bonk * .08, dy: wave(t, 1, .25) * 5, over: 1, py: H * .5 }, () => {
      sq(g, 2, 20, 131, 210, 56, '#f1f5f9'); sq(g, 8, 26, 40, 150, 26, 'rgba(255,255,255,.6)'); sq(g, 98, 40, 30, 170, 16, 'rgba(100,116,139,.2)');
      sq(g, 18, 56, 99, 120, 40, '#0f172a');
      g.save(); rr(g, 18, 56, 99, 120, 40); g.clip();
      sq(g, 30, 70, 75, 110, 30, '#e8b48f'); sq(g, 30, 64, 75, 28, 14, '#3f2a1a');
      const h = pos(hit), o = blink(t, .16) * (1 + h * .3);
      eye(g, 50, 110, 22, o, '#2563eb', h * 4, 0, '#fff', 1 - h * .5); eye(g, 85, 110, 22, o, '#2563eb', -h * 4, 0, '#fff', 1 - h * .5);
      sq(g, 62, 120, 11, 14, 5, '#d29a74'); sq(g, 38, 128, 14, 7, 3, 'rgba(244,114,182,.5)'); sq(g, 83, 128, 14, 7, 3, 'rgba(244,114,182,.5)');
      const m = 4 + h * 10; sqc(g, 67, 148, 16 - h * 4, m, m / 2, '#7c2d12');
      const fv = clamp(fog); if (fv > 0) { glow(g, 67, 150, 40 * fv, `rgba(226,232,240,${.7 * fv})`); }
      g.fillStyle = 'rgba(56,189,248,.12)'; g.fillRect(18, 56, 99, 120);
      for (let i = 0; i < 5; i++) sqc(g, 30 + rnd(i) * 80 - wave(t, 1) * 4, 64 + rnd(i + 2) * 30, 2, 2, 1, 'rgba(255,255,255,.7)');
      circle(g, 96 + wave(t, 1) * 6, 74, 10, 'rgba(251,146,60,.35)');
      line(g, [[24, 140], [60, 60]], 'rgba(255,255,255,.25)', 8);
      g.restore();
      rr(g, 18, 56, 99, 120, 40); g.strokeStyle = '#94a3b8'; g.lineWidth = 4; g.stroke();
      sqc(g, 112, 40, 10, 10, 3, wave(t, 4) > 0 ? '#ef4444' : '#7f1d1d'); sqc(g, 24, 40, 14, 8, 3, '#cbd5e1');
      sq(g, 20, 186, 95, 30, 10, '#cbd5e1'); for (let i = 0; i < 3; i++) sq(g, 32 + i * 26, 194, 18, 12, 3, ['#ef4444', '#3b82f6', '#facc15'][i]);
    });
    const su = wrap(t - .3);
    if (su < .16) spark(g, sx, starY, 8, '#fde047');
    else if (su < .5) { const k = (su - .16) / .34; spark(g, 72 - k * 100, 80 - k * 80 + k * k * 30, 8 - k * 4, '#fde047'); }
    if (wrap(t - .46) < .24) for (let i = 0; i < 3; i++) { const a = wrap(t - .46) * TAU * 3 + i * TAU / 3; spark(g, 67 + Math.cos(a) * 30, 40 + Math.sin(a) * 8, 5, '#fef08a'); }
    finish(g, .1);
  }],

  ['face-shambler', 'Shambler', 60, 80, (g, t) => {
    bg(g, '#3f3f46');
    const loll = pop(t, .2, .4, .5, .66, .15, 3.5), l = loll, snap = kick(t, .5, .25, 2.5), chat = pop(t, .7, .72, .86, .9, 0) > .1;
    rig(g, { s: .006 * wave(t, 1) - snap * .03, rot: l * .22 + snap * .04, dy: l * 10, py: H * .9 }, () => {
      sq(g, 12, 24, 111, 196, 34, '#8fa58a'); sq(g, 16, 30, 30, 130, 12, 'rgba(255,255,255,.1)');
      for (let i = 0; i < 6; i++) sq(g, 20 + rnd(i) * 90, 30 + rnd(i + 3) * 30, 14, 6, 3, '#3f3f46');
      line(g, [[20, 70], [56, 60]], '#4d5c49', 2); for (let i = 0; i < 5; i++) line(g, [[24 + i * 7, 64], [26 + i * 7, 72]], '#27272a', 1.5);
      sq(g, 22, 88, 40, 34, 10, '#5b6b57'); sq(g, 74, 92, 40, 30, 10, '#5b6b57');
      const wand = keys(t, [[0, 0], [.14, 5], [.3, -4], [.6, 3], [.8, -2]], .1, 5);
      eye(g, 42, 104, 26, .75 * blink(t, .9, .05), '#a3e635', wand, wand * .5, '#e7e5c4', .6);
      eye(g, 94, 108, 22, .5, '#d4d4d8', 0, 3, '#d6d3c4', .2);
      poly(g, [[58, 120], [76, 120], [78, 148], [56, 148]], '#7a8f75'); sq(g, 60, 142, 5, 5, 2, '#27272a'); sq(g, 70, 142, 5, 5, 2, '#27272a');
      const jaw = 8 + pos(l) * 16 + (chat ? Math.abs(Math.sin(t * TAU * 14)) * 6 : 0) + wave(t, 1, -.1) * 2;
      sq(g, 34, 162, 67, 10 + jaw, 6, '#1c1917');
      for (let i = 0; i < 6; i++) if (i !== 2) sq(g, 38 + i * 10, 162, 8, 7 + rnd(i) * 3, 2, '#d6d3c4');
      for (let i = 0; i < 5; i++) if (i !== 3) sq(g, 42 + i * 11, 166 + jaw, 8, 6, 2, '#d6d3c4');
      line(g, [[100, 150], [116, 150]], '#4d5c49', 2); for (let i = 0; i < 3; i++) line(g, [[102 + i * 6, 146], [102 + i * 6, 154]], '#27272a', 1.5);
      sq(g, 0, 208, W, 40, 0, '#57534e'); for (let i = 0; i < 4; i++) poly(g, [[i * 36, 208], [i * 36 + 18, 222], [i * 36 + 36, 208]], '#44403c');
    });
    for (let i = 0; i < 3; i++) { const a = t * TAU * (2 + i) + i * 2, x = 67 + Math.cos(a) * (40 + i * 6), y = 40 + Math.sin(a * 2) * 14 + i * 8; sqc(g, x, y, 4, 3, 1, '#111'); g.globalAlpha = .5; sqc(g, x - 2, y - 3 + Math.sin(t * TAU * 30) * 1, 4, 2, 1, '#e5e7eb'); g.globalAlpha = 1; }
    finish(g, .14);
  }],

  ['face-sheet-ghost', 'Sheet Ghost', 60, 60, (g, t) => {
    vgrad(g, '#312e81', '#0f0a2e');
    for (let i = 0; i < 10; i++) sqc(g, rnd(i) * W, rnd(i + 3) * 120, 2, 2, 1, 'rgba(255,255,255,.5)');
    circle(g, 108, 30, 16, '#fef9c3'); circle(g, 102, 26, 16, '#312e81');
    const boo = pop(t, .32, .44, .58, .7, .45, 4), b = pos(boo), float = wave(t, 2) * 6;
    rig(g, { s: Math.min(0, boo) * .15 + b * .08, dy: float - b * 6, over: .95 + b * .12, py: H * .7 }, () => {
      g.beginPath(); g.moveTo(10, 240); g.lineTo(10, 90); g.bezierCurveTo(10, 10, 125, 10, 125, 90); g.lineTo(125, 240);
      for (let x = 125; x >= 10; x -= 5) g.lineTo(x, 226 + Math.sin(x / 10 + t * TAU * 3) * 6);
      g.closePath(); g.fillStyle = '#f8fafc'; g.fill();
      g.save(); g.clip(); sq(g, 92, 20, 50, 230, 20, 'rgba(148,163,184,.25)'); sq(g, 18, 40, 28, 90, 14, 'rgba(255,255,255,.8)'); for (let i = 0; i < 3; i++) curve(g, 30 + i * 30, 150, 36 + i * 30 + wave(t, 2, i * .1) * 4, 190, 30 + i * 30, 226, 'rgba(148,163,184,.3)', 3); g.restore();
      const o = blink(t, .86) * (1 + b * .4);
      for (const x of [44, 91]) { const h = Math.max(3, 26 * o); sqc(g, x, 96, 22 - b * 2, h, 10, '#1e1b4b'); if (o > .4) sqc(g, x - 4, 90, 5, 5, 2, 'rgba(255,255,255,.6)'); }
      sq(g, 22, 118, 16, 7, 3, 'rgba(244,114,182,.35)'); sq(g, 97, 118, 16, 7, 3, 'rgba(244,114,182,.35)');
      const m = 8 + b * 30; sqc(g, 67, 138 + m * .3, 14 + b * 12, m, 10, '#1e1b4b');
    });
    if (b > .2) part(g, 67, 210, { s: kick(t, .4, .2, 2) * .3, k: clamp(b) }, () => { text(g, 'BOO!', 69, 212, 30, '#4c1d95'); text(g, 'BOO!', 67, 210, 30, '#fde047'); });
    finish(g, .1);
  }],

  ['face-ember-whelp', 'Ember Whelp', 60, 60, (g, t) => {
    bg(g, '#7c2d12');
    const ah = pop(t, .2, .42, .42, .46, 0, 20), choo = pop(t, .44, .48, .54, .66, 0, 5), c = pos(choo), recoil = kick(t, .44, .3, 2.5);
    rig(g, { s: .012 * wave(t, 2) + clamp(ah) * .05 - recoil * .07, rot: -clamp(ah) * .08 + recoil * .04, py: H }, () => {
      for (const s of [-1, 1]) part(g, 67 + s * 36, 36, { rot: s * (kick(t, .44, .3, 2) * .3) }, () => { poly(g, [[67 + s * 22, 50], [67 + s * 48, -4], [67 + s * 44, 52]], '#fef3c7'); poly(g, [[67 + s * 36, 30], [67 + s * 48, -4], [67 + s * 44, 34]], '#fde68a'); });
      sq(g, 8, 36, 119, 190, 40, '#dc2626'); sq(g, 14, 42, 36, 120, 18, 'rgba(255,255,255,.14)');
      for (let i = 0; i < 5; i++) poly(g, [[46 + i * 9, 36], [50 + i * 9, 26 - (i % 2) * 4], [54 + i * 9, 36]], '#facc15');
      for (let i = 0; i < 10; i++) sq(g, 16 + rnd(i) * 100, 50 + rnd(i + 3) * 40, 6, 4, 2, '#b91c1c');
      const sh = clamp(ah) > .3 || c > .2, o = blink(t, .8) * (1 - clamp(ah) * .5);
      if (sh) for (const x of [38, 97]) line(g, [[x - 14, 90], [x + 6, 98], [x - 14, 106]].map(([px, py]) => [x === 97 ? 2 * x - px : px, py]) as [number, number][], '#450a0a', 5);
      else { eye(g, 38, 98, 34, o, '#f59e0b', 0, 0, '#fef3c7', 1.1); eye(g, 97, 98, 34, o, '#f59e0b', 0, 0, '#fef3c7', 1.1); }
      sq(g, 26, 132, 83, 70, 26, '#ef4444'); sq(g, 30, 136, 30, 20, 10, 'rgba(255,255,255,.15)');
      const nf = clamp(ah) * 4; sqc(g, 50, 150, 10 + nf, 8 + nf, 4, '#450a0a'); sqc(g, 85, 150, 10 + nf, 8 + nf, 4, '#450a0a');
      const m = c * 26; sq(g, 40, 178, 55, 6 + m, 6, '#450a0a'); sq(g, 46, 176, 6, 8, 2, '#fff'); sq(g, 83, 176, 6, 8, 2, '#fff');
      if (m > 6) sq(g, 52, 184 + m * .4, 31, m * .4, 4, '#f97316');
      for (let i = 0; i < 3; i++) sq(g, 30 - i * 6, 206 + i * 12, 75 + i * 12, 9, 4, i % 2 ? '#fcd34d' : '#fde68a');
    });
    if (c > 0) { const u = clamp(wrap(t - .44) / .22); glow(g, 67, 186, 70 * c, `rgba(253,186,116,${.8 * (1 - u)})`); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + rnd(i) * .4, r = 10 + spring(u, 5) * (40 + rnd(i + 2) * 40); circle(g, 67 + Math.cos(a) * r, 186 + Math.sin(a) * r * .8 - u * 20, (6 + rnd(i + 5) * 9) * (1 - u * .6), `rgba(${['253,224,71', '249,115,22', '239,68,68'][i % 3]},${1 - u})`); } }
    const ring2 = wrap(t - .5); if (ring2 < .3) { const k = ring2 / .3; ring(g, 67, 200 - k * 60, 8 + k * 26, `rgba(214,211,209,${.7 * (1 - k)})`, 6 * (1 - k) + 1); }
    for (let i = 0; i < 2; i++) { const u = wrap(t * 2 + i / 2); circle(g, (i ? 88 : 47) + Math.sin(u * TAU) * 3, 140 - u * 50, 3 + u * 6, `rgba(214,211,209,${.5 * (1 - u)})`); }
    if (clamp(ah) > .3) text(g, 'ah..', 104, 30, 12, '#fef3c7');
    finish(g);
  }],

  ['face-kaiju', 'City Kaiju', 60, 60, (g, t) => {
    vgrad(g, '#7c2d12', '#1c1917');
    const roar = pop(t, .3, .42, .6, .72, .5, 4), r = pos(roar), shake = r * Math.sin(t * TAU * 24) * 3, pulse = .5 + .5 * wave(t, 2);
    rig(g, { s: .01 * wave(t, 1) + Math.min(0, roar) * .1 + r * .04, dx: shake, rot: -Math.min(0, roar) * .1 + r * .03, py: H, over: 1.06 }, () => {
      for (let i = 0; i < 5; i++) poly(g, [[16 + i * 24, 40], [28 + i * 24, 4 - (i === 2 ? 14 : 0)], [40 + i * 24, 40]], '#365314');
      sq(g, 4, 30, 127, 200, 30, '#3f6212'); for (let i = 0; i < 24; i++) sq(g, 8 + (i % 6) * 21 + (Math.floor(i / 6) % 2) * 10, 40 + Math.floor(i / 6) * 22, 14, 10, 4, '#4d7c0f');
      const cr = `rgba(251,146,60,${.4 + pulse * .4 + r * .3})`;
      line(g, [[20, 60], [34, 90], [26, 120]], cr, 3); line(g, [[116, 64], [104, 96], [114, 130]], cr, 3); line(g, [[60, 40], [66, 62], [58, 80]], cr, 2);
      poly(g, [[14, 82], [60, 92 + r * 4], [60, 100], [14, 92]], '#1a2e05'); poly(g, [[75, 92 + r * 4], [121, 82], [121, 92], [75, 100]], '#1a2e05');
      const o = blink(t, .86) * (.7 - r * .25);
      eye(g, 38, 110, 28, o, '#facc15', 0, 0, '#fef08a', .5); eye(g, 97, 110, 28, o, '#facc15', 0, 0, '#fef08a', .5);
      sq(g, 30, 130, 75, 30, 12, '#4d7c0f'); sqc(g, 54, 138, 8, 5, 2, '#1a2e05'); sqc(g, 81, 138, 8, 5, 2, '#1a2e05');
      const jaw = r * 50;
      sq(g, 18, 160, 99, 14 + jaw, 10, '#1c0a04');
      if (jaw > 4) { glow(g, 67, 168 + jaw * .6, 40 * r, 'rgba(251,146,60,.8)'); sq(g, 40, 170 + jaw * .4, 55, jaw * .4, 6, '#9a3412'); }
      for (let i = 0; i < 7; i++) { poly(g, [[22 + i * 13, 160], [28 + i * 13, 172], [34 + i * 13, 160]], '#fef3c7'); poly(g, [[22 + i * 13, 174 + jaw], [28 + i * 13, 162 + jaw], [34 + i * 13, 174 + jaw]], '#fef3c7'); }
      sq(g, 10, 176 + jaw, 115, 60, 14, '#3f6212');
    });
    const bh = (i: number) => kick(t, .42 + i * .01, .3, 2.5) * 6;
    for (let i = 0; i < 9; i++) { const x = i * 16 - 4, h = 14 + rnd(i) * 22, y = 240 - h - pos(bh(i)); sq(g, x, y, 14, h + 10, 1, '#1e293b'); for (let k = 0; k < 3; k++) sq(g, x + 3 + (k % 2) * 6, y + 4 + Math.floor(k / 2) * 8, 3, 3, 0, rnd(i * 3 + k) > .4 ? '#fde68a' : '#334155'); }
    if (r > .2) for (let i = 0; i < 4; i++) { const u = wrap(t * 4 + i / 4); ring(g, 67, 180, 20 + u * 80, `rgba(254,215,170,${r * .4 * (1 - u)})`, 3); }
    finish(g, .1);
  }],

  ['face-star-wizard', 'Star Wizard', 60, 70, (g, t) => {
    bg(g, '#1e1b4b');
    const wink = pop(t, .44, .5, .58, .66, .2, 6), w = clamp(wink), brow = kick(t, .44, .3, 2.5), twinkle = pop(t, .5, .54, .56, .66, 0, 6);
    rig(g, { s: .01 * wave(t, 2) + w * .02, rot: wave(t, 1) * .02 + w * .03, py: H }, () => {
      sq(g, 22, 60, 91, 120, 28, '#f1c8a8');
      const bs = (k: number) => wave(t, 1, -k * .08) * (2 + k * 1.5) + kick(t, .5, .4, 2) * (2 + k);
      g.beginPath(); g.moveTo(14, 130); for (let i = 0; i <= 8; i++) { const x = 14 + i * 13.375; g.lineTo(x + bs(3), 130 + 40 + Math.abs(4 - i) * -6 + 70); } g.lineTo(121, 130); g.closePath(); g.fillStyle = '#f8fafc'; g.fill();
      for (let i = 0; i < 6; i++) curve(g, 30 + i * 15, 150, 26 + i * 15 + bs(2), 190, 32 + i * 15 + bs(3), 228, 'rgba(148,163,184,.4)', 2);
      const mo = 150 + w * 2; poly(g, [[20, mo], [67, mo - 12], [115, mo], [100, mo + 10 + bs(1)], [67, mo - 2], [35, mo + 10 + bs(1)]], '#e2e8f0');
      if (w > .2) sq(g, 56, mo + 2, 23, 6, 3, '#7c2d12');
      poly(g, [[60, 110], [75, 110], [82, 140], [53, 140]], '#e2a985'); sq(g, 56, 134, 23, 8, 4, '#d0906c');
      const bl = -brow * 8;
      poly(g, [[16, 92 + bl], [60, 86 + bl], [58, 94 + bl], [8, 106 + bl]], '#f8fafc'); poly(g, [[75, 86 - w * 6], [119, 92 - w * 6], [127, 106 - w * 6], [77, 94 - w * 6]], '#f8fafc');
      eye(g, 42, 110, 22, blink(t, .12) * .9, '#3b82f6', 0, 0, '#fff', 1.1);
      if (w > .3) line(g, [[82, 112], [94, 106], [106, 112]], '#3f2a1a', 4); else eye(g, 94, 110, 22, blink(t, .12) * .9 * (1 - w), '#3b82f6', 0, 0, '#fff', 1.1);
      sq(g, 24, 118, 14, 6, 3, 'rgba(244,114,182,.4)'); sq(g, 97, 118, 14, 6, 3, 'rgba(244,114,182,.4)');
      const tip = kick(t, .44, .5, 2) * 12 + wave(t, 1, -.1) * 4;
      poly(g, [[-10, 72], [W + 10, 72], [96 + tip, -10], [50 + tip * .3, -6]], '#3730a3'); sq(g, -10, 64, W + 20, 16, 6, '#4338ca');
      poly(g, [[96 + tip, -10], [120 + tip * 1.5, -4], [100 + tip, 8]], '#3730a3');
      for (const [x, y, s] of [[40, 30, 6], [70, 46, 5], [86, 20, 4], [24, 54, 4]]) spark(g, x + tip * (y < 30 ? .5 : .2), y, s * (1 + .3 * wave(t, 3, x / 50)), '#fde047');
      sq(g, -10, 68, W + 20, 4, 2, '#facc15');
    });
    if (twinkle > 0) { spark(g, 112, 96, 14 * pos(twinkle), '#fef08a'); spark(g, 112, 96, 6 * pos(twinkle), '#fff'); }
    for (let i = 0; i < 6; i++) { const a = t * TAU + i * TAU / 6; spark(g, 67 + Math.cos(a) * 62, 40 + Math.sin(a) * 18, 3, `rgba(253,224,71,${.4 + .4 * Math.sin(a)})`); }
    finish(g, .12);
  }],

  ['face-gunslinger', 'Dusty Gunslinger', 60, 70, (g, t) => {
    vgrad(g, '#fcd34d', '#c2410c');
    const flip = pop(t, .3, .4, .64, .74, .4, 4), f = flip, squint = .42 + .06 * wave(t, 1);
    circle(g, 106, 30, 22, 'rgba(255,255,255,.55)');
    rig(g, { s: .008 * wave(t, 1), rot: wave(t, 1) * .012, py: H }, () => {
      sq(g, 22, 48, 91, 170, 26, '#c9875c'); sq(g, 26, 54, 26, 120, 12, 'rgba(255,255,255,.12)');
      g.fillStyle = 'rgba(80,40,20,.35)'; g.fillRect(22, 62, 91, 30);
      poly(g, [[26, 92], [60, 96], [60, 102], [26, 98]], '#3f2a1a'); poly(g, [[75, 96], [109, 92], [109, 98], [75, 102]], '#3f2a1a');
      const lx = keys(t, [[0, 0], [.2, -4], [.5, 4], [.8, 0]], .06, 8);
      eye(g, 44, 108, 24, squint * blink(t, .9), '#57534e', lx, 0, '#f5efe6'); eye(g, 91, 108, 24, squint * blink(t, .9), '#57534e', lx, 0, '#f5efe6');
      for (const x of [26, 100]) for (let i = 0; i < 3; i++) line(g, [[x, 104 + i * 4], [x + 8, 106 + i * 4]], 'rgba(80,40,20,.35)', 1);
      poly(g, [[60, 112], [74, 112], [79, 146], [56, 146]], '#b07048');
      for (let i = 0; i < 50; i++) sq(g, 30 + rnd(i) * 75, 150 + rnd(i + 4) * 52, 2, 2, 1, 'rgba(50,25,10,.4)');
      sq(g, 46, 170, 43, 5, 2, '#5a2a1a');
      const ang = Math.PI + .25 - f * (Math.PI - .5), px = 67 + f * 14 - 8, py = 172;
      g.save(); g.translate(px, py); g.rotate(ang); sq(g, -2, -2, 26, 4, 2, '#e7c98a'); g.restore();
      poly(g, [[0, 206], [W, 206], [W, 240], [0, 240]], '#991b1b'); for (let i = 0; i < 8; i++) sqc(g, 8 + i * 17, 222, 5, 5, 2.5, '#fef2f2');
      const flap = wave(t, 3) * 4; poly(g, [[96, 210], [124 + flap, 236], [110, 240]], '#7f1d1d');
      part(g, 67, 50, { rot: kick(t, .16, .3, 2) * .04, dy: -kick(t, .16, .3, 2) * 4 }, () => {
        sq(g, -30, 38, W + 60, 18, 9, '#57351f'); sq(g, 22, -10, 91, 54, 18, '#6b4226'); sq(g, 22, 30, 91, 10, 3, '#3f2a1a'); for (let i = 0; i < 4; i++) sqc(g, 34 + i * 22, 35, 5, 5, 2, '#d6d3d1');
        line(g, [[30, 0], [52, 0]], 'rgba(255,255,255,.15)', 4);
      });
    });
    const tw = wrap(t), tx = -30 + tw * (W + 60), ty = 214 - Math.abs(Math.sin(tw * TAU * 3)) * 18;
    g.save(); g.translate(tx, ty); g.rotate(tw * TAU * 3); for (let i = 0; i < 6; i++) ring(g, rnd(i) * 4 - 2, rnd(i + 3) * 4 - 2, 7 + i * 1.5, 'rgba(120,80,40,.8)', 1.5); g.restore();
    for (let i = 0; i < 6; i++) { const u = wrap(t * 2 + i / 6); sqc(g, u * W, 230 - rnd(i) * 20 - Math.sin(u * TAU) * 4, 3, 2, 1, 'rgba(254,215,170,.7)'); }
    finish(g, .12);
  }],

  ['face-netrunner', 'Neon Netrunner', 60, 60, (g, t) => {
    bg(g, '#0f0a1e');
    for (let c = 0; c < 6; c++) for (let k = 0; k < 8; k++) { const u = wrap(t * 2 + rnd(c * 9 + k)), x = c < 3 ? 2 + c * 6 : W - 4 - (c - 3) * 6; sqc(g, x, u * H, 3, 5, 1, `rgba(${c % 2 ? '244,114,182' : '34,211,238'},${.6 * (1 - u)})`); }
    const up = pop(t, .3, .44, .66, .78, .3, 4), u = pos(up), wink = pop(t, .5, .53, .56, .6, 0, 9) > .4, pulse = .5 + .5 * wave(t, 2);
    rig(g, { s: .01 * wave(t, 2), rot: wave(t, 1) * .015 + u * .02, py: H }, () => {
      sq(g, 22, 32, 91, 190, 28, '#8d5a3b'); sq(g, 26, 38, 26, 140, 12, 'rgba(255,255,255,.1)');
      sq(g, 18, 16, 99, 40, 18, '#18181b'); for (let x = 22; x < 113; x += 6) sq(g, x, 20, 3, 30, 1, '#27272a'); line(g, [[18, 30], [117, 30]], `rgba(244,114,182,${.5 + pulse * .5})`, 2);
      const tc = `rgba(34,211,238,${.3 + pulse * .6})`;
      line(g, [[28, 130], [36, 130], [40, 140], [40, 170]], tc, 2); circle(g, 40, 172, 3, tc); line(g, [[107, 126], [100, 136], [100, 160]], tc, 2); circle(g, 100, 162, 3, tc);
      const o = blink(t, .12);
      eye(g, 44, 102, 24, o, '#22d3ee', 0, 0, '#fff'); if (wink) line(g, [[80, 104], [91, 98], [102, 104]], '#18181b', 4); else eye(g, 91, 102, 24, o, '#22d3ee', 0, 0, '#fff');
      poly(g, [[60, 112], [74, 112], [79, 146], [56, 146]], '#7a4a2e');
      sq(g, 48, 170, 39, 8 + u * 4, 4, '#4a1d2e'); sq(g, 52, 170, 31, 3, 1, '#f472b6');
      sqc(g, 110, 110, 6, 6, 3, '#f472b6'); line(g, [[110, 113], [110, 124]], '#f472b6', 1.5);
      part(g, 67, 80, { rot: -u * .15, dy: -u * 44 }, () => {
        sq(g, 12, 86, 111, 30, 8, '#18181b'); sq(g, 16, 90, 103, 22, 6, '#831843');
        g.save(); rr(g, 16, 90, 103, 22, 6); g.clip(); for (let i = 0; i < 6; i++) { const x = wrap(t * 2 + i / 6) * 140 - 10; text(g, i % 2 ? '01' : '<>', x, 101, 9, '#f9a8d4', 800, MONO); } g.restore();
        line(g, [[16, 92], [119, 92]], 'rgba(255,255,255,.3)', 2);
      });
      sq(g, 8, 206, 119, 40, 8, '#18181b'); line(g, [[8, 210], [127, 210]], '#22d3ee', 2); sq(g, 56, 218, 23, 8, 2, '#f472b6');
    });
    finish(g, .08);
  }],

  ['face-ace-pilot', 'Ace Pilot', 60, 60, (g, t) => {
    vgrad(g, '#38bdf8', '#e0f2fe');
    for (let i = 0; i < 3; i++) { const u = wrap(t + i / 3); sq(g, W + 30 - u * (W + 90), 20 + i * 60, 40 + i * 10, 14, 7, 'rgba(255,255,255,.8)'); }
    const lift = pop(t, .3, .42, .66, .78, .35, 4.5), l = pos(lift), grin = pop(t, .4, .5, .7, .8, .2, 5), gr = pos(grin), ting = pop(t, .52, .54, .56, .64, 0, 9);
    const gust = wave(t, 4) * .5 + wave(t, 7, .3) * .3;
    rig(g, { s: .01 * wave(t, 2) + l * .02, rot: wave(t, 1) * .015, py: H }, () => {
      sq(g, 20, 40, 95, 176, 30, '#e3a77c'); sq(g, 24, 46, 28, 130, 12, 'rgba(255,255,255,.14)');
      for (const x of [14, 121]) { sqc(g, x, 116, 14, 30, 6, '#d39568'); sqc(g, x + (x < 67 ? 6 : -6), 116, 3, 12, 1, '#b97a52'); }
      const wr = gust * 1.5;
      for (const x of [26, 109]) sq(g, x - 4 + wr, 130, 8, 22, 4, 'rgba(190,80,60,.25)');
      const o = blink(t, .86) * (1 + l * .15) * (1 - gr * .25);
      poly(g, [[28, 94 - l * 5], [60, 90 - l * 7], [60, 96 - l * 7], [28, 100 - l * 5]], '#5a3416'); poly(g, [[75, 90 - l * 7], [107, 94 - l * 5], [107, 100 - l * 5], [75, 96 - l * 7]], '#5a3416');
      eye(g, 44, 110, 24, o, '#0369a1', 0, 0, '#fff'); eye(g, 91, 110, 24, o, '#0369a1', 0, 0, '#fff');
      poly(g, [[61, 114], [74, 114], [79, 146], [56, 146]], '#cf9168'); sq(g, 57, 142, 21, 6, 3, '#b97a52');
      const w = 40 + gr * 22, h = 8 + gr * 14;
      g.beginPath(); g.moveTo(67 - w / 2, 170 - gr * 4); g.quadraticCurveTo(67, 170 + h * 1.4, 67 + w / 2, 170 - gr * 4); g.quadraticCurveTo(67, 172, 67 - w / 2, 170 - gr * 4); g.fillStyle = '#7c2d12'; g.fill();
      if (gr > .2) { g.save(); g.clip(); sq(g, 67 - w / 2, 168, w, 8, 2, '#fff'); g.restore(); }
      if (ting > 0) spark(g, 67 + w * .3, 172, 10 * pos(ting), '#fff');
      sq(g, 0, 204, W, 40, 0, '#7c3f1d'); poly(g, [[0, 204], [40, 204], [20, 240], [0, 240]], '#e7d3b5'); poly(g, [[W, 204], [95, 204], [115, 240], [W, 240]], '#e7d3b5');
      for (let k = 0; k < 7; k++) { const fl = Math.sin(t * TAU * 4 - k * .8) * (2 + k * 2.2); sq(g, 70 + k * 10, 206 + fl, 14, 12, 4, k % 2 ? '#dc2626' : '#ef4444'); }
      sq(g, 40, 204, 40, 14, 5, '#ef4444');
      sq(g, -10, 20, W + 20, 56, 22, '#6b3a1e'); sq(g, -10, 64, W + 20, 10, 4, '#4a2812'); for (let x = 6; x < W; x += 16) line(g, [[x, 24], [x + 4, 60]], 'rgba(255,255,255,.1)', 2);
      const gy = 76 - l * 42, gk = kick(t, .42, .3, 2.5) * 4;
      sq(g, -6, gy - 4 + gk, W + 12, 8, 3, '#3f2a1a');
      for (const x of [42, 93]) { sqc(g, x, gy + gk, 40, 28, 12, '#a16207'); sqc(g, x, gy + gk, 31, 20, 9, '#7dd3fc'); sqc(g, x - 7, gy - 4 + gk, 9, 5, 2, 'rgba(255,255,255,.85)'); line(g, [[x - 12, gy + 8 + gk], [x + 10, gy - 8 + gk]], 'rgba(255,255,255,.35)', 3); }
    });
    for (let i = 0; i < 8; i++) { const u = wrap(t * 3 + rnd(i)), y = 20 + rnd(i + 5) * 200; line(g, [[W - u * (W + 40), y], [W - u * (W + 40) + 18, y]], 'rgba(255,255,255,.6)', 1.5); }
    finish(g, .12);
  }],

  ['face-goat-master', 'Kung Fu Goat Master', 60, 70, (g, t) => {
    vgrad(g, '#7f1d1d', '#f59e0b');
    glow(g, 67, 70, 90 + 4 * wave(t, 2), 'rgba(254,240,138,.45)'); for (let i = 0; i < 5; i++) line(g, [[0, 150 + i * 18], [W, 140 + i * 18]], 'rgba(127,29,29,.18)', 2);
    const bow = pop(t, .18, .3, .38, .5, .3, 4.5), bw = pos(bow), wake = pop(t, .52, .6, .8, .9, .2, 5), w = clamp(wake), salute = pop(t, .14, .26, .44, .54, .2, 5);
    rig(g, { s: .01 * wave(t, 2) - bw * .04, dy: bw * 14, rot: wave(t, 1) * .012, py: H }, () => {
      for (const s of [-1, 1]) part(g, 67 + s * 40, 52, { rot: s * kick(t, .3, .3, 2) * .1 }, () => {
        g.beginPath(); g.arc(67 + s * 46, 44, 18, 0, TAU); g.strokeStyle = '#78716c'; g.lineWidth = 10; g.stroke();
        g.beginPath(); g.arc(67 + s * 46, 44, 18, s > 0 ? -2.5 : -.6, s > 0 ? .4 : 2.5); g.strokeStyle = '#a8a29e'; g.lineWidth = 4; g.stroke();
      });
      for (const s of [-1, 1]) poly(g, [[67 + s * 30, 70], [67 + s * 66, 84 + kick(t, .3, .3, 2) * 6], [67 + s * 36, 96]], '#e7d8c0');
      sq(g, 26, 50, 83, 130, 34, '#f5ead6'); sq(g, 30, 56, 24, 90, 12, 'rgba(255,255,255,.4)');
      const sway = (k: number) => wave(t, 1, -k * .08) * (2 + k * 2) + kick(t, .3, .45, 2) * (4 + k * 3);
      for (const s of [-1, 1]) { const pts: [number, number][] = []; for (let k = 0; k <= 4; k++) pts.push([67 + s * (14 + k * 10) + sway(k) * .5, 92 + k * 9 + sway(k) * .3]); line(g, pts, '#fff', 5); }
      if (w > .3) { eye(g, 46, 108, 20, w, '#92400e', 0, 0, '#fff', .8); line(g, [[80, 110], [90, 106], [100, 110]], '#57534e', 3); spark(g, 52, 100, 6 * w, '#fff'); }
      else for (const x of [46, 89]) line(g, [[x - 10, 106], [x, 111], [x + 10, 106]], '#57534e', 3);
      sq(g, 52, 126, 31, 22, 10, '#e7cfb4'); sqc(g, 59, 138, 6, 4, 2, '#57534e'); sqc(g, 76, 138, 6, 4, 2, '#57534e');
      line(g, [[56, 156], [67, 160 + w * 3], [78, 156]], '#a16207', 2.5);
      g.beginPath(); g.moveTo(44, 158); for (let k = 0; k <= 6; k++) { const y = 166 + k * 10; g.lineTo(67 - (22 - k * 3.4) + sway(k), y); } for (let k = 6; k >= 0; k--) { const y = 166 + k * 10; g.lineTo(67 + (22 - k * 3.4) + sway(k), y); } g.lineTo(90, 158); g.closePath(); g.fillStyle = '#fff'; g.fill();
      for (let k = 0; k < 4; k++) line(g, [[58 + k * 6 + sway(1), 170], [60 + k * 5 + sway(5), 218]], 'rgba(148,163,184,.4)', 1.5);
      poly(g, [[0, 196], [44, 196], [67, 240], [0, 240]], '#b91c1c'); poly(g, [[W, 196], [90, 196], [67, 240], [W, 240]], '#b91c1c');
      for (const x of [14, 121]) { line(g, [[x - 8, 206], [x + 8, 206]], '#fbbf24', 3); line(g, [[x - 8, 222], [x + 8, 222]], '#fbbf24', 3); }
    });
    if (salute > -.05) { const p = pos(salute), y = 250 - p * 64; sqc(g, 58, y, 26, 26, 10, '#e7d8c0'); sqc(g, 78, y - 4, 16, 34, 6, '#f5ead6'); sq(g, 40, y + 10, 56, 40, 8, '#b91c1c'); }
    for (let i = 0; i < 7; i++) { const u = wrap(t + i / 7), x = W + 10 - u * (W + 30) + Math.sin(u * TAU * 2 + i) * 8, y = 20 + rnd(i) * 200 + u * 30; g.save(); g.translate(x, y); g.rotate(u * TAU * 2 + i); g.scale(1, .5 + .5 * Math.abs(Math.sin(u * TAU * 3 + i))); sq(g, -4, -3, 8, 6, 3, '#fbcfe8'); g.restore(); }
    finish(g, .12);
  }],

  ['face-count-nocturne', 'Count Nocturne', 60, 70, (g, t) => {
    vgrad(g, '#4c0519', '#0c0a09');
    circle(g, 104, 34, 20, '#fef3c7');
    const grin = pop(t, .4, .52, .7, .8, .25, 4.5), gr = pos(grin), brow = pop(t, .3, .4, .74, .82, .2, 5), b = pos(brow), ting = pop(t, .54, .56, .58, .66, 0, 9);
    rig(g, { s: .008 * wave(t, 1) + gr * .02, rot: wave(t, 1) * .012 - b * .02, py: H }, () => {
      poly(g, [[-10, 240], [-10, 90], [30, 150], [20, 240]], '#7f1d1d'); poly(g, [[W + 10, 240], [W + 10, 90], [105, 150], [115, 240]], '#7f1d1d');
      poly(g, [[-10, 90], [30, 150], [14, 80]], '#450a0a'); poly(g, [[W + 10, 90], [105, 150], [121, 80]], '#450a0a');
      sq(g, 24, 36, 87, 176, 30, '#d8d4e6'); sq(g, 28, 42, 24, 130, 12, 'rgba(255,255,255,.3)');
      poly(g, [[20, 70], [20, 20], [115, 20], [115, 70], [96, 46], [67, 74], [38, 46]], '#0c0a09');
      line(g, [[40, 30], [60, 40]], 'rgba(148,163,184,.4)', 2);
      poly(g, [[26, 88 - b * 4], [60, 96 - b * 2], [60, 102 - b * 2], [26, 94 - b * 4]], '#0c0a09'); poly(g, [[75, 96 - b * 10], [109, 84 - b * 14], [109, 90 - b * 14], [75, 102 - b * 10]], '#0c0a09');
      const o = blink(t, .9) * (.7 + b * .2);
      eye(g, 44, 110, 24, o, '#dc2626', 0, 0, '#fff7ed', .6); eye(g, 91, 110, 24, o, '#dc2626', 0, 0, '#fff7ed', .6);
      glow(g, 44, 110, 16, 'rgba(220,38,38,.2)'); glow(g, 91, 110, 16, 'rgba(220,38,38,.2)');
      sq(g, 30, 122, 18, 8, 4, 'rgba(100,80,140,.25)'); sq(g, 87, 122, 18, 8, 4, 'rgba(100,80,140,.25)');
      poly(g, [[62, 112], [73, 112], [78, 148], [57, 148]], '#c4bfd6');
      const w = 38 + gr * 16;
      g.beginPath(); g.moveTo(67 - w / 2, 172); g.quadraticCurveTo(67, 172 + 6 + gr * 16, 67 + w / 2, 172 - gr * 4); g.quadraticCurveTo(67, 176, 67 - w / 2, 172); g.fillStyle = '#4c0519'; g.fill();
      if (gr > .2) { poly(g, [[56, 174], [60, 174 + gr * 12], [62, 174]], '#fff'); poly(g, [[73, 174], [75, 174 + gr * 12], [79, 173]], '#fff'); if (ting > 0) spark(g, 77, 180, 9 * pos(ting), '#fff'); }
      poly(g, [[24, 196], [67, 220], [111, 196], [111, 240], [24, 240]], '#0c0a09'); poly(g, [[50, 206], [67, 240], [84, 206]], '#f5f5f4'); sqc(g, 67, 222, 10, 10, 3, '#b91c1c');
    });
    for (let i = 0; i < 3; i++) {
      const u = wrap(t - .4 - i * .04), k = clamp(u / .4);
      if (u < .4) { const x = 67 + (i - 1) * 20 + k * (i - 1) * 60, y = 180 - k * 170 + Math.sin(k * TAU * 2 + i) * 10, f = Math.abs(Math.sin(t * TAU * 12 + i)); poly(g, [[x, y], [x - 12, y - 6 * f], [x - 6, y + 2], [x, y + 4], [x + 6, y + 2], [x + 12, y - 6 * f]], '#0c0a09'); }
    }
    finish(g, .12);
  }],
];

