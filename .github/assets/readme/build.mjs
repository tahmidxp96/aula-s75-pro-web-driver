// Builds the README artwork: an abstract S75 Pro drawn from its key layout (no AULA artwork).
// Run: node .github/assets/readme/build.mjs
// Pure SVG + CSS, no scripts or web fonts, so the animations play inside a GitHub README <img>.
import { writeFileSync } from 'node:fs';

const OUT = new URL('./', import.meta.url);

// ---------- layout (same rows as src/devices/layouts/s75pro.ts, in key units) ----------
const K = (id, w = 1, extra = {}) => ({ id, w, ...extra });
const G = (w) => ({ gap: true, w });
const ks = (ids) => ids.map((id) => K(id));
const ROWS = [
  [K('Esc'), G(0.25), ...ks(['F1', 'F2', 'F3', 'F4']), G(0.25), ...ks(['F5', 'F6', 'F7', 'F8']), G(0.25),
    ...ks(['F9', 'F10', 'F11', 'F12']), G(0.25), K('Del'), K('Knob', 1, { round: true })],
  [...ks(['`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=']), K('Bksp', 2), K('Home')],
  [K('Tab', 1.5), ...ks([...'QWERTYUIOP[]']), K('\\', 1.5), K('End')],
  [K('Caps', 1.75), ...ks([...'ASDFGHJKL;\'']), K('Enter', 2.25), G(1)],
  [K('ShiftL', 2.25), ...ks([...'ZXCVBNM,./']), K('ShiftR', 1.75), K('Up'), G(1)],
  [K('Ctrl', 1.25), K('Win', 1.25), K('Alt', 1.25), K('Space', 6.25), K('AltR'), K('Fn'), K('CtrlR'),
    K('Left'), K('Down'), K('Right')],
];
const ROW_Y = [0, 1.25, 2.25, 3.25, 4.25, 5.25]; // a small gap under the F row
const SCREEN = { x: 15, y: 3.25, w: 1, h: 2 };
const KEYS = [];
ROWS.forEach((row, r) => {
  let x = 0;
  for (const d of row) {
    if (!d.gap) KEYS.push({ ...d, x, y: ROW_Y[r], h: 1 });
    x += d.w;
  }
});
const BOARD = { x0: -0.45, y0: -0.45, x1: 16.45, y1: 6.7 };

// ---------- helpers ----------
const MONO = `ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace`;
const f = (n) => +n.toFixed(2);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 1000) / 1000; };
const RAINBOW = ['#ef5b50', '#f0954f', '#f0d552', '#5fbf8d', '#4fc3e8', '#6a7cff', '#c46ae8'];
const rainbowAt = (t) => RAINBOW[Math.floor(((t % 1) + 1) % 1 * RAINBOW.length)];

/** Plane → screen: turn the board a little and tip it back, like a keyboard on a desk. */
function proj(deg, k) {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  const m = [c, k * s, -s, k * c];
  return { m, at: (x, y) => [m[0] * x + m[2] * y, m[1] * x + m[3] * y], attr: `matrix(${m.map(f).join(' ')} 0 0)` };
}

const STYLE_BASE = `
  .cap { fill: #1d1d1f; stroke: #2e2e31; stroke-width: 1; }
  .side { fill: #070708; }
  .wave { animation: wave 7s linear infinite; }
  .press { animation: press var(--cy, 3.6s) ease-in-out infinite; }
  .lit { animation: lit var(--cy, 3.6s) ease-in-out infinite; }
  @keyframes wave { ${RAINBOW.concat(RAINBOW[0]).map((c, i, a) => `${f((i / (a.length - 1)) * 100)}% { fill: ${c}; }`).join(' ')} }
  @keyframes press { 0%, 8%, 30%, 100% { transform: translateY(0); } 14%, 22% { transform: translateY(var(--pd, 3px)); } }
  @keyframes lit { 0%, 6%, 34%, 100% { opacity: 0; } 12%, 24% { opacity: 1; } }
  @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }`;

/**
 * One abstract board. `U` is the key unit in px, (ox, oy) where the board's plane origin lands,
 * `look(key)` returns { glow, cls, cap, press, lit } for each key.
 */
function board({ U, ox, oy, deg = -9, k = 0.56, depth = 0.34, look = () => ({}), screen = '', id = 'b' }) {
  const P = proj(deg, k);
  const inset = U * 0.075, r = U * 0.16;
  const D = U * depth; // plate thickness on screen
  const KD = U * 0.12; // key skirt height on screen
  const rect = (x, y, w, h, extra = '', rad = r) =>
    `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${f(rad)}" ${extra}/>`;
  const keyRect = (key, extra = '', grow = 0) => key.round
    ? `<circle cx="${f((key.x + 0.5) * U)}" cy="${f((key.y + 0.5) * U)}" r="${f(U * 0.42 + grow)}" ${extra}/>`
    : rect(key.x * U + inset - grow, key.y * U + inset - grow, key.w * U - 2 * inset + 2 * grow, U - 2 * inset + 2 * grow, extra);
  const plate = (cls) => rect(BOARD.x0 * U, BOARD.y0 * U, (BOARD.x1 - BOARD.x0) * U, (BOARD.y1 - BOARD.y0) * U, `class="${cls}"`, U * 0.42);

  const looks = KEYS.map((key) => ({ key, ...look(key) }));
  const glows = looks.filter((l) => l.glow).map(({ key, glow, glowCls = '', delay = 0 }) =>
    keyRect(key, `fill="${glow}" class="${glowCls}" style="animation-delay:${f(delay)}s"`, U * 0.05)).join('');
  const sides = KEYS.map((key) => keyRect(key, 'class="side"')).join('');
  const caps = looks.map(({ key, cap, press, lit, delay = 0, cycle }) => {
    const vars = `animation-delay:${f(delay)}s;${cycle ? `--cy:${cycle}s;` : ''}--pd:${f(KD * 0.8)}px`;
    const fill = cap ? ` style="fill:${cap}"` : '';
    const top = keyRect(key, `class="cap"${fill}`);
    const glowTop = lit ? keyRect(key, `fill="${lit}" class="lit" style="${vars}"`) : '';
    const body = `<g transform="${P.attr}">${top}${glowTop}</g>`;
    return press ? `<g class="press" style="${vars}">${body}</g>` : body;
  }).join('');

  return `
  <g transform="translate(${f(ox)} ${f(oy)})">
    <g transform="translate(0 ${f(D)})"><g transform="${P.attr}">${plate('side')}</g></g>
    <g transform="${P.attr}">${plate('plate')}</g>
    <g transform="${P.attr}" filter="url(#${id}-blur)">${glows}</g>
    <g transform="${P.attr}" opacity=".9">${glows}</g>
    <g transform="translate(0 ${f(KD)})"><g transform="${P.attr}">${sides}</g></g>
    ${caps}
    <g transform="${P.attr}">${screen}</g>
  </g>`;
}

const defsFor = (id, U) => `
  <filter id="${id}-blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${f(U * 0.22)}"/></filter>
  <linearGradient id="${id}-plate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#232326"/><stop offset="1" stop-color="#161618"/></linearGradient>`;

/** Screen in the 1×2 gap: dark glass with whatever is drawn on it. */
function screenGlass(U, inner) {
  const x = SCREEN.x * U + U * 0.1, y = SCREEN.y * U + U * 0.08, w = SCREEN.w * U - U * 0.2, h = SCREEN.h * U - U * 0.16;
  return `<rect x="${f(x - 3)}" y="${f(y - 3)}" width="${f(w + 6)}" height="${f(h + 6)}" rx="${f(U * 0.12)}" fill="#050506"/>
    <svg x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" viewBox="0 0 135 240" preserveAspectRatio="xMidYMid slice">${inner}</svg>
    <rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${f(U * 0.06)}" fill="url(#glass)" opacity=".5"/>`;
}
const GLASS = `<linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></linearGradient>`;

/** An original pixel animation for the screen: equalizer bars over a dusk gradient. */
function eqScreen() {
  const bars = Array.from({ length: 7 }, (_, i) => {
    const x = 8 + i * 17.5, d = -(hash('eq' + i) * 1.4);
    return `<rect x="${f(x)}" y="60" width="13" height="150" fill="${RAINBOW[i]}" class="eq" style="animation-delay:${f(d)}s"/>`;
  }).join('');
  return `<defs><linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1036"/><stop offset="1" stop-color="#3a1716"/></linearGradient></defs>
    <rect width="135" height="240" fill="url(#dusk)"/>${bars}
    <rect y="214" width="135" height="26" fill="#0b0b0c"/>
    <text x="67.5" y="232" fill="#ececec" font-family="${MONO}" font-size="15" font-weight="700" text-anchor="middle">10:09</text>`;
}
const EQ_CSS = `.eq { transform-box: fill-box; transform-origin: 50% 100%; animation: eq 1.4s ease-in-out infinite; }
  @keyframes eq { 0%, 100% { transform: scaleY(.25); } 30% { transform: scaleY(.9); } 55% { transform: scaleY(.45); } 80% { transform: scaleY(.7); } }`;

// ---------- hero ----------
function hero() {
  const W = 1280, H = 640, U = 46;
  const P = proj(-9, 0.56);
  // Put the board's middle at the lower right, partly off the edge.
  const [cx, cy] = P.at(8 * U, 3.2 * U);
  const ox = 870 - cx, oy = 455 - cy;
  const look = (key) => ({
    glow: rainbowAt((key.x + key.y * 0.6) / 22), glowCls: 'wave',
    delay: -((key.x * 0.32 + key.y * 0.18) % 7),
  });
  const press = new Set(['W', 'E', 'B']);
  const lookP = (key) => ({ ...look(key), ...(press.has(key.id) ? { press: true, cycle: 4.2, delay: ['W', 'E', 'B'].indexOf(key.id) * 0.35 } : {}) });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="t d">
  <title id="t">AULA S75 Pro Web Driver</title>
  <desc id="d">An abstract keyboard with a rainbow light wave and a lit screen, beside the project name.</desc>
  <style>${STYLE_BASE}
  .plate { fill: url(#h-plate); stroke: #2c2c30; stroke-width: 1.5; }
  ${EQ_CSS}
  .shine { animation: shine 7s ease-in-out infinite; }
  @keyframes shine { 0%, 100% { opacity: .55; } 50% { opacity: .9; } }
  </style>
  <defs>${defsFor('h', U)}${GLASS}
    <radialGradient id="aura" cx=".66" cy=".72" r=".55"><stop offset="0" stop-color="#ef5b50" stop-opacity=".28"/><stop offset=".5" stop-color="#6a7cff" stop-opacity=".1"/><stop offset="1" stop-color="#101010" stop-opacity="0"/></radialGradient>
    <linearGradient id="fade" x1="0" y1="0" x2="1" y2="0"><stop offset=".33" stop-color="#000"/><stop offset=".56" stop-color="#fff"/></linearGradient>
    <mask id="m"><rect width="${W}" height="${H}" fill="url(#fade)"/></mask>
    <clipPath id="clip"><rect width="${W}" height="${H}" rx="28"/></clipPath>
  </defs>
  <g clip-path="url(#clip)">
    <rect width="${W}" height="${H}" fill="#0e0e0f"/>
    <rect width="${W}" height="${H}" fill="url(#aura)" class="shine"/>
    <g mask="url(#m)">${board({ U, ox, oy, look: lookP, id: 'h', screen: screenGlass(U, eqScreen()) })}</g>
    <g font-family="${MONO}">
      <text x="72" y="118" fill="#ef5b50" font-size="19" font-weight="700" letter-spacing="2">UNOFFICIAL · OPEN SOURCE · FREE</text>
      <text x="68" y="206" fill="#f4f4f4" font-size="74" font-weight="800" letter-spacing="-3">AULA S75 Pro</text>
      <text x="68" y="290" fill="#f4f4f4" font-size="74" font-weight="800" letter-spacing="-3">Web Driver</text>
      <text x="72" y="356" fill="#a2a2a2" font-size="24">Lighting, keys, macros and the</text>
      <text x="72" y="390" fill="#a2a2a2" font-size="24">screen GIF, from a browser tab.</text>
      <g transform="translate(72 450)">
        <rect width="290" height="54" rx="27" fill="#c9211e"/>
        <text x="145" y="34" fill="#fff" font-size="19" font-weight="700" text-anchor="middle">Open the app  →</text>
      </g>
      <text x="72" y="560" fill="#707070" font-size="17">macOS · Windows · Linux  /  Chrome · Edge · Opera</text>
    </g>
  </g>
  <rect x=".75" y=".75" width="${W - 1.5}" height="${H - 1.5}" rx="27.5" fill="none" stroke="#2a2a2d" stroke-width="1.5"/>
</svg>`;
}

// ---------- feature cards ----------
const CW = 640, CH = 400, ART_H = 268;
function card({ name, eyebrow, title, line, focus, zoom = 1, look, extraCss = '', overlay = '', screen = '', deg = -9 }) {
  const U = 58 * zoom;
  const P = proj(deg, 0.56);
  const [px, py] = P.at(focus.x * U, focus.y * U);
  const ox = CW / 2 - px, oy = (focus.cy ?? ART_H * 0.56) - py;
  const id = name;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CW}" height="${CH}" viewBox="0 0 ${CW} ${CH}" role="img" aria-labelledby="t d">
  <title id="t">${esc(title)}</title>
  <desc id="d">${esc(line)}</desc>
  <style>${STYLE_BASE}
  .plate { fill: url(#${id}-plate); stroke: #2c2c30; stroke-width: 1.5; }
  ${extraCss}
  </style>
  <defs>${defsFor(id, U)}${GLASS}
    <linearGradient id="${id}-fy" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
    <radialGradient id="${id}-fx" cx=".5" cy=".5" r=".62"><stop offset=".55" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>
    <mask id="${id}-m"><rect width="${CW}" height="${ART_H}" fill="url(#${id}-fx)"/></mask>
    <mask id="${id}-m2"><rect width="${CW}" height="${ART_H}" fill="url(#${id}-fy)"/></mask>
    <clipPath id="${id}-c"><rect width="${CW}" height="${CH}" rx="26"/></clipPath>
  </defs>
  <g clip-path="url(#${id}-c)">
    <rect width="${CW}" height="${CH}" fill="#141415"/>
    <g mask="url(#${id}-m2)"><g mask="url(#${id}-m)">${board({ U, ox, oy, look, id, screen, deg })}</g></g>
    ${overlay}
    <g font-family="${MONO}">
      <text x="36" y="${ART_H + 32}" fill="#ef5b50" font-size="14" font-weight="700" letter-spacing="1.6">${esc(eyebrow.toUpperCase())}</text>
      <text x="35" y="${ART_H + 72}" fill="#f4f4f4" font-size="32" font-weight="800" letter-spacing="-1">${esc(title)}</text>
      <text x="36" y="${ART_H + 104}" fill="#a2a2a2" font-size="17">${esc(line)}</text>
    </g>
  </g>
  <rect x=".75" y=".75" width="${CW - 1.5}" height="${CH - 1.5}" rx="25.5" fill="none" stroke="#2a2a2d" stroke-width="1.5"/>
</svg>`;
}

/** A row of small labels at the top left of a card: keys filled, everything else outlined. */
function chips(items, ink, fill) {
  let x = 0;
  const parts = items.map((t, i) => {
    const key = t.length <= 2 && t !== '+';
    const w = t === '+' ? 18 : Math.max(32, t.length * 9.5 + 20);
    const out = t === '+'
      ? `<text x="${x + w / 2}" y="20" text-anchor="middle" fill="#707070">+</text>`
      : `<rect x="${x}" y="0" width="${w}" height="30" rx="8" fill="${key ? fill : 'none'}" stroke="${key ? ink : '#333'}"/><text x="${x + w / 2}" y="20" text-anchor="middle" fill="${key ? ink : '#a2a2a2'}">${esc(t)}</text>`;
    x += w + 8;
    return out;
  });
  return `<g font-family="${MONO}" font-size="15" font-weight="700" transform="translate(36 30)">${parts.join('')}</g>`;
}

const DARK = '#141416';
const seq = (ids, cycle, step, color) => (key) => {
  const i = ids.indexOf(key.id);
  return i < 0 ? {} : { press: true, lit: color, glow: color, cycle, delay: i * step };
};

const CARDS = [
  {
    name: 'lighting', eyebrow: 'USB · 2.4 GHz', title: 'Lighting',
    line: 'Every built-in effect, per-key colour, music.',
    focus: { x: 6.5, y: 2.6 }, zoom: 1.05,
    look: (key) => ({ glow: rainbowAt((key.x + key.y * 0.6) / 22), glowCls: 'wave', delay: -((key.x * 0.32 + key.y * 0.18) % 7) }),
  },
  {
    name: 'screen', eyebrow: 'USB', title: 'Screen',
    line: 'Any GIF on the 135×240 screen, plus an editor.',
    focus: { x: 14.6, y: 4.1, cy: 150 }, zoom: 2.1, extraCss: EQ_CSS,
    look: (key) => ({ cap: DARK, glow: ['Enter', 'Up', 'ShiftR', 'Bksp', 'Home', 'End', '\\'].includes(key.id) ? '#6a7cff' : undefined }),
    screen: true,
  },
  {
    name: 'keymap', eyebrow: 'USB · 2.4 GHz (experimental)', title: 'Keymap',
    line: 'Remap any key on the base or the Fn layer.',
    focus: { x: 7.4, y: 1.1, cy: 140 }, zoom: 1.45,
    look: (key) => /^F\d+$/.test(key.id)
      ? { press: true, lit: '#ef5b50', glow: '#ef5b50', cycle: 7.2, delay: (Number(key.id.slice(1)) - 1) * 0.5 }
      : { cap: key.y === 0 ? undefined : DARK },
  },
  {
    name: 'macros', eyebrow: 'USB', title: 'Macros',
    line: 'Record key sequences with their delays.',
    focus: { x: 8.4, y: 3.6, cy: 150 }, zoom: 2,
    look: (key) => ({ cap: DARK, ...seq(['J', 'K', 'L'], 3.2, 0.42, '#ef5b50')(key) }),
    overlay: chips(['J', '40 ms', 'K', '40 ms', 'L'], '#ef5b50', '#3a1716'),
  },
  {
    name: 'guide', eyebrow: 'No keyboard needed', title: 'Guide',
    line: 'Every Fn shortcut from the manual, clickable.',
    focus: { x: 10.6, y: 4.2, cy: 150 }, zoom: 1.7,
    look: (key) => ({ cap: DARK, ...seq(['Fn', '/'], 3.6, 0.35, '#f0d552')(key) }),
    overlay: chips(['Fn', '+', '/'], '#f0d552', '#33290a'),
  },
  {
    name: 'settings', eyebrow: 'USB · 2.4 GHz', title: 'Settings',
    line: 'Sleep, system keys, and a clock set for you.',
    focus: { x: 14.6, y: 0.9, cy: 140 }, zoom: 2.1,
    look: (key) => key.id === 'Knob' ? { glow: '#ececec', knob: true } : { cap: DARK },
    extraCss: `.knob { transform-box: fill-box; transform-origin: 50% 50%; animation: turn 6s ease-in-out infinite; }
      @keyframes turn { 0%, 100% { transform: rotate(-40deg); } 50% { transform: rotate(80deg); } }`,
  },
  {
    name: 'diagnostics', eyebrow: 'Any keyboard', title: 'Diagnostics',
    line: 'Switch tester, rollover and polling rate.',
    focus: { x: 5, y: 3, cy: 150 }, zoom: 1.25,
    look: (key) => {
      const h = hash(key.id);
      if (h < 0.5) return { cap: '#163024', glow: '#5fbf8d' };
      if (h < 0.7) return { cap: DARK, press: true, lit: '#5fbf8d', glow: '#5fbf8d', cycle: 5.4, delay: h * 9 };
      return { cap: DARK };
    },
  },
  {
    name: 'app', eyebrow: 'Chrome · Edge · Opera', title: 'Install it as an app',
    line: 'Its own window, works offline, no installer.',
    focus: { x: 8, y: 3.1, cy: 162 }, zoom: 0.5, deg: -3,
    look: (key) => ({ glow: '#ef5b50', glowCls: '', delay: 0 }),
    overlay: '',
    window: true,
  },
];

function buildCard(c) {
  let screen = '';
  let svg;
  const U = 58 * (c.zoom ?? 1);
  if (c.screen) screen = screenGlass(U, eqScreen());
  // Knob: add a pointer line on top that turns.
  if (c.name === 'settings') {
    const kx = 15.5 * U, ky = 0.5 * U;
    screen = `<g class="knob"><circle cx="${f(kx)}" cy="${f(ky)}" r="${f(U * 0.42)}" fill="#2a2a2e" stroke="#4a4a50"/>
      <circle cx="${f(kx)}" cy="${f(ky)}" r="${f(U * 0.3)}" fill="#202023"/>
      <rect x="${f(kx - 2.5)}" y="${f(ky - U * 0.38)}" width="5" height="${f(U * 0.2)}" rx="2.5" fill="#ef5b50"/></g>`;
  }
  svg = card({ ...c, screen });
  if (c.window) {
    // Wrap the board in a simple window frame drawn over the art area.
    const frame = `<g transform="translate(70 24)">
      <rect width="500" height="230" rx="16" fill="none" stroke="#3a3a3e" stroke-width="2"/>
      <path d="M0 16 A16 16 0 0 1 16 0 H484 A16 16 0 0 1 500 16 V34 H0 Z" fill="#202023"/>
      <circle cx="22" cy="17" r="6" fill="#ef5b50"/><circle cx="42" cy="17" r="6" fill="#f0b552"/><circle cx="62" cy="17" r="6" fill="#5fbf8d"/>
      <rect x="150" y="9" width="200" height="16" rx="8" fill="#2c2c30"/>
    </g>`;
    svg = svg.replace('<g font-family', frame + '\n    <g font-family');
  }
  return svg;
}

writeFileSync(new URL('hero.svg', OUT), hero());
for (const c of CARDS) writeFileSync(new URL(`${c.name}.svg`, OUT), buildCard(c));
console.log('wrote hero.svg and', CARDS.map((c) => c.name + '.svg').join(', '));
