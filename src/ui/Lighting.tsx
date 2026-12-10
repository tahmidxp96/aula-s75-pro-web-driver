import { Tip } from './tips';
import { useEffect, useState } from 'preact/hooks';
import type { Transport } from '../transport/types';
import { S75PRO } from '../devices/layouts/s75pro';
import { KeyboardView } from './KeyboardView';
import { ColorField } from './ColorField';
import { Status } from './Status';
import { runUsb } from '../protocol/s75pro/session';
import { stopLive } from '../core/live';
import { lightingStore as store } from './storage';
import { setLightOn } from '../core/lightOn';
import {
  DEFAULT_LIGHTING, DIRECTIONS, EFFECTS, LIGHT_MAX, dongleLightingFrame, dongleSideLightFrame, hexColor, parseColor, usbLightingPackets, usbSideLightPackets, type Lighting as L,
} from '../protocol/s75pro/lighting';


// How each firmware effect is suggested on screen. An approximation: the point is to
// see colour, brightness, speed and direction change before anything is sent.
const FAMILY: Record<number, string> = {
  0: 'off', 1: 'static', 2: 'react', 3: 'react-off', 4: 'sparkle', 5: 'sparkle', 6: 'spectrum', 7: 'breath', 8: 'spectrum',
  9: 'radial', 10: 'wave', 11: 'wave', 12: 'spectrum', 13: 'radial', 14: 'wave', 15: 'radial', 16: 'wave', 17: 'breath', 18: 'wave', 19: 'wave',
};
// The keyboard's built-in colours (Fn + Tab / knob → Light Color), so app and keyboard agree.
const PRESETS: [string, string][] = [['#ff0000', 'Red'], ['#ff8000', 'Orange'], ['#ffff00', 'Yellow'], ['#00ff00', 'Green'],
  ['#00ffff', 'Cyan'], ['#0000ff', 'Blue'], ['#8000ff', 'Purple'], ['#ffffff', 'White']];
/** Effects that only show something while you type, so they look like another effect at rest. */
const TYPING_NOTE: Record<number, string> = {
  2: 'Single on reacts to typing: the keys stay dark, and each key lights up when you press it, then fades out. Speed sets how fast it fades.',
  3: 'Single off reacts to typing: every key stays lit, which looks just like Static until you type. Each key you press goes dark, then fades back in. Speed sets how fast it comes back; if the dark flash is too quick to notice, lower Speed.',
};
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
  const cls = `${fam}${rainbow ? ' rainbow' : ''}`;
  const style = `--lc:${hexColor(l.color)};--lb:${(0.25 + 0.75 * l.brightness / LIGHT_MAX).toFixed(2)};--dur:${dur}s`;
  return (
    <figure class={`deck ${cls}`} aria-hidden="true" style={style}>
      <KeyboardView layout={S75PRO} varsFor={vars} />
    </figure>
  );
}

export function Lighting({ transport }: { transport: Transport }) {
  const [l, setL] = useState<L>(store.load);
  const [sent, setSent] = useState<L>(store.sent);
  const [msg, setMsg] = useState('');
  // Once the form changes, an old "Applied." no longer describes it.
  useEffect(() => { store.save(l); setMsg((m) => (m === 'Applied.' ? '' : m)); }, [l]);
  const dirty = JSON.stringify(l) !== JSON.stringify(sent);
  const [busy, setBusy] = useState(false);
  const set = (p: Partial<L>) => setL((x) => ({ ...x, ...p }));
  const off = l.mode === 0;
  const dongle = transport.kind === 'dongle';

  const apply = async () => {
    setBusy(true); setMsg('Sending…');
    try {
      await stopLive();
      if (dongle) await transport.request(dongleLightingFrame(l));
      else await runUsb(transport, usbLightingPackets(l));
      store.markSent(l); setSent(l); setLightOn('effect');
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
        <h2>Effect</h2>
        <Tip label="About the lighting form">The keyboard can't tell the page what lighting it has now, so this starts from whatever you last applied in this browser.</Tip>
      </header>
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
        <div class="field"><span>Keyboard colours <Tip label="About keyboard colours">The same eight colours you get with Fn + Tab on the keyboard. The first swatch is rainbow, which cycles through every colour.</Tip></span>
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
      {TYPING_NOTE[l.mode] && <p class="notice small" role="note">{TYPING_NOTE[l.mode]}</p>}
      <p class="muted small">Some effects ignore some settings. Static, for example, has no speed or direction.</p>

      <div class="row apply-bar">
        <button onClick={() => setL(DEFAULT_LIGHTING)}>Reset form</button>
        {dirty && <button onClick={() => setL(sent)} title="Go back to what you last applied">Undo changes</button>}
        <span class="spacer" />
        <Status msg={msg} fallback={dirty ? 'Not sent yet' : ''} />
        <Tip label="About Apply to keyboard">Sends the effect and every setting above in one go. Over the receiver it can take a second to show.</Tip>
        <button class="primary big" onClick={apply} disabled={busy}>Apply to keyboard</button>
      </div>
    </section>
  );
}

const NOT_READY = 'Control of these lights doesn\'t work correctly yet. It might in a future update; until then, use the shortcuts on the keyboard.';

/**
 * Side and bottom lights. Only On and Off are confirmed on a real S75 Pro, and On always
 * restarts at effect 1. Colour, brightness and speed sent with the side code were tried
 * and the keyboard ignored them, so they were removed.
 */
export function SideLight({ transport }: { transport: Transport }) {
  const [state, setState] = useState<'on' | 'off' | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const dongle = transport.kind === 'dongle';

  const send = async (code: number) => {
    setBusy(true); setMsg('Sending…');
    try {
      await stopLive();
      if (dongle) await transport.request(dongleSideLightFrame(code));
      else await runUsb(transport, usbSideLightPackets(code));
      setState(code === 0x24 ? 'off' : 'on');
      setMsg('Sent.');
    } catch (e) {
      const m = (e as Error).message;
      setMsg(dongle && m.startsWith('No reply') ? 'Sent, but the receiver didn\'t confirm. Check the side and bottom lights.' : 'Failed: ' + m);
    } finally { setBusy(false); }
  };

  return (
    <section class="card">
      <header class="row">
        <h2>Light bar and side lights</h2>
        <Tip label="About the side and bottom lights">The lights along the sides and bottom of the case. AULA's own app hides them for the S75 Pro, so this uses a command found by reverse engineering.</Tip>
        <span class="badge" title="Command comes from the reverse-engineered vendor driver; AULA turns this feature off for the S75 Pro">experimental</span>
      </header>
      <p class="notice small" role="note">{NOT_READY}</p>

      <div class="row wrap">
        <span class="muted small">Side and bottom lights</span>
        <div class="seg" role="radiogroup" aria-label="Side and bottom lights">
          <button role="radio" aria-checked={state === 'on'} class={state === 'on' ? 'sel' : ''} disabled={busy} onClick={() => send(0x20)}>On</button>
          <button role="radio" aria-checked={state === 'off'} class={state === 'off' ? 'sel' : ''} disabled={busy} onClick={() => send(0x24)}>Off</button>
        </div>
        <span class="spacer" />
        <Status msg={msg} />
      </div>

      <p class="muted small">On always starts at effect 1 of 5. On the keyboard: <kbd>Fn</kbd> + <kbd>Right Shift</kbd> next effect,
        <kbd>Fn</kbd> + <kbd>/</kbd> colour (only in effect 3), <kbd>Fn</kbd> + <kbd>Right Alt</kbd> brightness, <kbd>Fn</kbd> + <kbd>Right Ctrl</kbd> speed.</p>
      {/* The top light bar has no known command, so only its shortcut is listed. */}
      <p class="muted small">Top light bar: press <kbd>Fn</kbd> + <kbd>Z</kbd> on the keyboard to step through its modes.</p>
    </section>
  );
}
