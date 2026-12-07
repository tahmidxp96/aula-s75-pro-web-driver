import { Tip } from './tips';
import { useState } from 'preact/hooks';
import type { Transport } from '../transport/types';
import { S75PRO } from '../devices/layouts/s75pro';
import { KeyboardView } from './KeyboardView';
import { ColorField } from './ColorField';
import { Status } from './Status';
import { runUsb } from '../protocol/s75pro/session';
import {
  DEFAULT_LIGHTING, DIRECTIONS, EFFECTS, LIGHT_MAX, dongleLightingFrame, DEFAULT_SIDE_EXTRAS, dongleSideLightFrame, hexColor, parseColor, usbLightingPackets, usbSideLightPackets, type Lighting as L, type SideExtras,
} from '../protocol/s75pro/lighting';

const KEY = 'kbwd.lighting';
const load = (): L => { try { return { ...DEFAULT_LIGHTING, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return DEFAULT_LIGHTING; } };
const save = (l: L) => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch {} };

// How each firmware effect is suggested on screen. An approximation: the point is to
// see colour, brightness, speed and direction change before anything is sent.
const FAMILY: Record<number, string> = {
  0: 'off', 1: 'static', 2: 'react', 3: 'react', 4: 'sparkle', 5: 'sparkle', 6: 'spectrum', 7: 'breath', 8: 'spectrum',
  9: 'radial', 10: 'wave', 11: 'wave', 12: 'spectrum', 13: 'radial', 14: 'wave', 15: 'radial', 16: 'wave', 17: 'breath', 18: 'wave', 19: 'wave',
};
// The keyboard's built-in colours (Fn + Tab / knob → Light Color), so app and keyboard agree.
const PRESETS: [string, string][] = [['#ff0000', 'Red'], ['#ff8000', 'Orange'], ['#ffff00', 'Yellow'], ['#00ff00', 'Green'],
  ['#00ffff', 'Cyan'], ['#0000ff', 'Blue'], ['#8000ff', 'Purple'], ['#ffffff', 'White']];
const hash = (n: number) => ((Math.sin(n * 12.9898) * 43758.5453) % 1 + 1) % 1;

function Preview({ l }: { l: L }) {
  const fam = FAMILY[l.mode] ?? 'static';
  const rainbow = l.rainbow || l.mode === 6 || l.mode === 12;
  const dur = (0.8 + (LIGHT_MAX - l.speed) * 0.5).toFixed(2);
  const vars = (_: unknown, x: number, y: number) => {
    const p = [x, 1 - x, y, 1 - y][l.direction] ?? x;
    const r = Math.hypot(x - .5, (y - .5) * .4) * 1.6;
    return `--x:${x.toFixed(3)};--p:${p.toFixed(3)};--r:${r.toFixed(3)};--n:${hash(x * 97 + y * 13).toFixed(3)}`;
  };
  return (
    <figure class={`deck ${fam}${rainbow ? ' rainbow' : ''}`} aria-hidden="true"
      style={`--lc:${hexColor(l.color)};--lb:${(0.25 + 0.75 * l.brightness / LIGHT_MAX).toFixed(2)};--dur:${dur}s`}>
      <KeyboardView layout={S75PRO} varsFor={vars} />
    </figure>
  );
}

export function Lighting({ transport }: { transport: Transport }) {
  const [l, setL] = useState<L>(load);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (p: Partial<L>) => setL((x) => ({ ...x, ...p }));
  const off = l.mode === 0;
  const dongle = transport.kind === 'dongle';

  const apply = async () => {
    setBusy(true); setMsg('Sending…');
    try {
      if (dongle) await transport.request(dongleLightingFrame(l));
      else await runUsb(transport, usbLightingPackets(l));
      save(l);
      setMsg('Applied.');
    } catch (e) {
      const m = (e as Error).message;
      setMsg(dongle && m.startsWith('No reply')
        ? 'Sent, but the receiver didn\'t confirm. Check the keyboard; if nothing changed, try again over USB.'
        : 'Failed: ' + m);
    } finally { setBusy(false); }
  };

  const slider = (label: string, k: 'brightness' | 'speed') => (
    <label class="field">
      <span>{label} <b>{l[k]}</b>/{LIGHT_MAX}</span>
      <input type="range" min={0} max={LIGHT_MAX} value={l[k]} disabled={off}
        onInput={(e) => set({ [k]: Number((e.target as HTMLInputElement).value) })} />
    </label>
  );

  return (
    <section class="card">
      <header class="row">
        <h2>Lighting</h2>
        <Tip>The keyboard can't tell the page what lighting it has now, so this starts from whatever you last applied in this browser.</Tip>
      </header>
      <p class="muted small">Starts from what you last applied in this browser; the keyboard can't report its current lighting.</p>
      <div class="deck-pin">
        <Preview l={l} />
        <p class="deck-caption"><span>Preview · {EFFECTS[l.mode]?.name}{l.rainbow ? ' · rainbow' : ''}</span><span>Approximate; nothing is sent until you apply.</span></p>
      </div>

      <div class="effects" role="radiogroup" aria-label="Effect">
        {EFFECTS.map((e) => (
          <button key={e.id} role="radio" aria-checked={l.mode === e.id} class={l.mode === e.id ? 'sel' : ''}
            onClick={() => set({ mode: e.id })}>{e.name}</button>
        ))}
      </div>

      <div class="controls">
        <div class="field">
          <span>Colour</span>
          <span class="row wrap">
            <ColorField label="Colour" value={hexColor(l.color)} disabled={off} onChange={(h) => set({ color: parseColor(h), rainbow: false })} />
          </span>
        </div>
        <div class="field"><span>Keyboard colours <Tip>The same eight colours you get with Fn + Tab on the keyboard. The first swatch is rainbow, which cycles through every colour.</Tip></span>
          <span class="swatches">
            <button class={`swatch rgb${l.rainbow ? ' on' : ''}`} aria-label="RGB (rainbow)" title="RGB (rainbow)" aria-pressed={l.rainbow}
              disabled={off} onClick={() => set({ rainbow: true })} />
            {PRESETS.map(([h, name]) => (
              <button key={h} class={`swatch${hexColor(l.color) === h && !l.rainbow ? ' on' : ''}`} style={`--sw:${h}`} aria-label={name} title={name}
                aria-pressed={hexColor(l.color) === h && !l.rainbow} disabled={off} onClick={() => set({ color: parseColor(h), rainbow: false })} />
            ))}
          </span>
        </div>
        {slider('Brightness', 'brightness')}
        {slider('Speed', 'speed')}
        <label class="field">
          <span>Direction</span>
          <select value={l.direction} disabled={off} onChange={(e) => set({ direction: Number((e.target as HTMLSelectElement).value) })}>
            {DIRECTIONS.map((d, i) => <option key={d} value={i}>{d}</option>)}
          </select>
        </label>
      </div>
      <p class="muted small">Some effects ignore some settings. Static, for example, has no speed or direction.</p>

      <div class="row">
        <button onClick={() => setL(DEFAULT_LIGHTING)}>Reset form</button>
        <span class="spacer" />
        <Status msg={msg} />
        <Tip>Sends the effect and every setting above in one go. Over the receiver it can take a second to show.</Tip>
        <button class="primary big" onClick={apply} disabled={busy}>Apply to keyboard</button>
      </div>
    </section>
  );
}

const SIDE_KEY = 'kbwd.side';
const loadSide = (): SideExtras => { try { return { ...DEFAULT_SIDE_EXTRAS, ...JSON.parse(localStorage.getItem(SIDE_KEY) ?? '{}') }; } catch { return DEFAULT_SIDE_EXTRAS; } };

/**
 * Experimental side and bottom light control. On and Off are confirmed on a real S75 Pro.
 * Colour, brightness and speed are an untested guess (see SideExtras), so the card asks
 * the user to check the keyboard and offers the Fn shortcuts if nothing changes.
 */
export function SideLight({ transport }: { transport: Transport }) {
  const [state, setState] = useState<'on' | 'off' | null>(null);
  const [x, setX] = useState<SideExtras>(loadSide);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const dongle = transport.kind === 'dongle';
  const setx = (p: Partial<SideExtras>) => setX((v) => ({ ...v, ...p }));

  const send = async (code: number, extras?: SideExtras, done = 'Sent.') => {
    setBusy(true); setMsg('Sending…');
    try {
      if (dongle) await transport.request(dongleSideLightFrame(code, 0, extras));
      else await runUsb(transport, usbSideLightPackets(code, extras));
      setState(code === 0x24 ? 'off' : 'on');
      setMsg(done);
    } catch (e) {
      const m = (e as Error).message;
      setMsg(dongle && m.startsWith('No reply') ? 'Sent, but the receiver didn\'t confirm. Check the side and bottom lights.' : 'Failed: ' + m);
    } finally { setBusy(false); }
  };
  const sendLook = () => {
    try { localStorage.setItem(SIDE_KEY, JSON.stringify(x)); } catch {}
    send(0x20, x, 'Sent. If the lights only restarted their effect, the keyboard ignores these settings; use the Fn shortcuts below.');
  };
  const slider = (label: string, k: 'brightness' | 'speed') => (
    <label class="field">
      <span>{label} <b>{x[k]}</b>/{LIGHT_MAX}</span>
      <input type="range" min={0} max={LIGHT_MAX} value={x[k]} onInput={(e) => setx({ [k]: Number((e.target as HTMLInputElement).value) })} />
    </label>
  );

  return (
    <section class="card">
      <header class="row">
        <h2>Side and bottom lights</h2>
        <Tip>The lights along the sides and bottom of the case. AULA's own app hides them for the S75 Pro, so this uses a command found by reverse engineering.</Tip>
        <span class="badge" title="Command comes from the reverse-engineered vendor driver; AULA turns this feature off for the S75 Pro">experimental</span>
      </header>

      <div class="row wrap">
        <div class="seg" role="radiogroup" aria-label="Side and bottom lights">
          <button role="radio" aria-checked={state === 'on'} class={state === 'on' ? 'sel' : ''} disabled={busy} onClick={() => send(0x20)}>On</button>
          <button role="radio" aria-checked={state === 'off'} class={state === 'off' ? 'sel' : ''} disabled={busy} onClick={() => send(0x24)}>Off</button>
        </div>
        <span class="spacer" />
        <Status msg={msg} />
      </div>

      <div class="side-look">
        <h3>Colour, brightness and speed <span class="badge" title="Not yet confirmed on a real keyboard">test</span>
          <Tip>Nobody has confirmed the keyboard reads these for the side lights. Send once and look: if the colour or brightness changes, it works.</Tip></h3>
        <div class="controls">
          <div class="field"><span>Colour</span>
            <span class="swatches">
              <button class={`swatch rgb${x.rainbow ? ' on' : ''}`} aria-label="RGB (rainbow)" title="RGB (rainbow)" aria-pressed={x.rainbow} onClick={() => setx({ rainbow: true })} />
              {PRESETS.map(([h, name]) => (
                <button key={h} class={`swatch${hexColor(x.color) === h && !x.rainbow ? ' on' : ''}`} style={`--sw:${h}`} aria-label={name} title={name}
                  aria-pressed={hexColor(x.color) === h && !x.rainbow} onClick={() => setx({ color: parseColor(h), rainbow: false })} />
              ))}
              <ColorField label="Custom side light colour" value={hexColor(x.color)} onChange={(h) => setx({ color: parseColor(h), rainbow: false })} />
            </span>
          </div>
          {slider('Brightness', 'brightness')}
          {slider('Speed', 'speed')}
        </div>
        <div class="row"><span class="spacer" /><button class="primary" disabled={busy} onClick={sendLook}>Send to side lights</button></div>
      </div>

      <p class="muted small">The lights have 5 effects, and On always starts at effect 1. On the keyboard: <kbd>Fn</kbd> + <kbd>Right Shift</kbd> next effect,
        <kbd>Fn</kbd> + <kbd>/</kbd> colour (only in effect 3), <kbd>Fn</kbd> + <kbd>Right Alt</kbd> brightness, <kbd>Fn</kbd> + <kbd>Right Ctrl</kbd> speed.</p>
    </section>
  );
}

/** The light bar has no known command, so this card only explains its shortcut. */
export function LightBar() {
  return (
    <section class="card">
      <header class="row"><h2>Light bar</h2>
        <Tip>AULA's driver has no command for the light bar, and none has been found, so the page can't change it.</Tip></header>
      <p class="muted small">Press <kbd>Fn</kbd> + <kbd>Z</kbd> on the keyboard to step through the light bar modes. No command for it is known, so it can't be set from here.</p>
    </section>
  );
}
