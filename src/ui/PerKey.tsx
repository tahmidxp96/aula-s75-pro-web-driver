import { useEffect, useRef, useState } from 'preact/hooks';
import type { Transport } from '../transport/types';
import { S75PRO } from '../devices/layouts/s75pro';
import { keyPositions } from '../devices/layouts/positions';
import { KeyboardView } from './KeyboardView';
import { ColorField } from './ColorField';
import { Status } from './Status';
import { Tip } from './tips';
import { runUsb } from '../protocol/s75pro/session';
import { hexColor, LIGHT_MAX, parseColor } from '../protocol/s75pro/lighting';
import { donglePerKeyFrames, parseKeyColors, usbPerKeyPackets, type KeyColors, type Rgb } from '../protocol/s75pro/perkey';
import { stopLive } from '../core/live';
import { perKeyStore as store, rainbowColors, type PerKeySaved as Saved } from './storage';
import { readKeyColors } from '../core/readColors';
import { setLightOn } from '../core/lightOn';

const KEYS = keyPositions(S75PRO);
const SWATCHES = ['#ff0000', '#ff8000', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#8000ff', '#ff00ff', '#ffffff'];

/** HSL (h 0–360, s and l 0–1) to RGB bytes. */
export function hsl(h: number, s: number, l: number): Rgb {
  const f = (n: number) => { const k = (n + h / 30) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return [f(0), f(8), f(4)].map((v) => Math.round(v * 255)) as Rgb;
}
const mix = (a: Rgb, b: Rgb, t: number): Rgb => a.map((v, i) => Math.round(v + (b[i] - v) * t)) as Rgb;
const all = (fn: (k: (typeof KEYS)[number]) => Rgb | null): KeyColors => {
  const out: KeyColors = {};
  for (const k of KEYS) { const c = fn(k); if (c) out[k.idx] = c; }
  return out;
};
const rainbow = rainbowColors;
const GAMING = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Escape', 'Space']);

export function PerKey({ transport }: { transport: Transport }) {
  const [s, setS] = useState<Saved>(store.load);
  const [sent, setSent] = useState<Saved>(store.sent);
  const [brush, setBrush] = useState('#ff0000');
  const [second, setSecond] = useState('#0000ff');
  const [tool, setTool] = useState<'paint' | 'erase' | 'pick'>('paint');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const history = useRef<KeyColors[]>([]);
  const painting = useRef(false);
  const stroked = useRef(false);
  const dongle = transport.kind === 'dongle';
  useEffect(() => { store.save(s); setMsg((m) => (m === 'Applied.' ? '' : m)); }, [s]);
  const dirty = JSON.stringify(s) !== JSON.stringify(sent);

  const commit = (colors: KeyColors) => setS((x) => { history.current = [...history.current.slice(-29), x.colors]; return { ...x, colors }; });
  const undo = () => { const prev = history.current.pop(); if (prev) setS((x) => ({ ...x, colors: prev })); };

  // Applies the current tool to one key. Strokes record one undo step at pointer-down.
  const touch = (idx: number) => {
    if (tool === 'pick') { const c = s.colors[idx]; if (c) { setBrush(hexColor(c)); setTool('paint'); } return; }
    setS((x) => {
      const colors = { ...x.colors };
      if (tool === 'erase') delete colors[idx]; else colors[idx] = parseColor(brush);
      return { ...x, colors };
    });
  };
  const idxAt = (el: Element | null) => { const v = el?.closest('[data-idx]')?.getAttribute('data-idx'); return v ? Number(v) : null; };

  const onDown = (e: PointerEvent) => {
    const i = idxAt(e.target as Element);
    if (i === null) return;
    e.preventDefault();
    painting.current = true; stroked.current = true;
    if (tool !== 'pick') history.current = [...history.current.slice(-29), s.colors];
    touch(i);
  };
  const onMove = (e: PointerEvent) => {
    if (!painting.current || tool === 'pick') return;
    const i = idxAt(document.elementFromPoint(e.clientX, e.clientY));
    if (i !== null) touch(i);
  };
  // The click that follows a stroke is skipped (see onKey); clear the flag once it has passed.
  const onUp = () => { painting.current = false; setTimeout(() => { stroked.current = false; }, 0); };
  // Keyboard users press Enter or Space on a key; a pointer stroke already handled the click.
  const onKey = (d: { idx?: number }) => {
    if (stroked.current) { stroked.current = false; return; }
    if (d.idx === undefined) return;
    if (tool !== 'pick') history.current = [...history.current.slice(-29), s.colors];
    touch(d.idx);
  };

  const save = async () => {
    setBusy(true); setMsg('Sending…');
    try {
      await stopLive();
      if (dongle) for (const f of donglePerKeyFrames(s.colors, s.brightness)) await transport.request(f);
      else await runUsb(transport, usbPerKeyPackets(s.colors, s.brightness));
      store.markSent(s); setSent(s); setLightOn('perkey');
      setMsg('Applied.');
    } catch (e) {
      const m = (e as Error).message;
      setMsg(dongle && m.startsWith('No reply')
        ? 'Sent, but the receiver didn\'t confirm. If the keys didn\'t change, try again over USB.'
        : 'Failed: ' + m);
    } finally { setBusy(false); }
  };

  const readBack = async () => {
    setBusy(true); setMsg('Reading…');
    try {
      const colors = await readKeyColors(transport, new Set(KEYS.map((k) => k.idx)));
      commit(colors);
      setMsg('Loaded what the keys show right now. Edit, then apply.');
    } catch (e) { setMsg('Failed: ' + (e as Error).message); }
    finally { setBusy(false); }
  };

  const exportJson = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ kind: 'kbwd-per-key', ...s }, null, 1)], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: 's75pro-per-key.json' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const importJson = async (f: File) => {
    try {
      const v = JSON.parse(await f.text());
      const colors = parseKeyColors(v?.colors);
      if (!Object.keys(colors).length) throw new Error('no key colours found');
      commit(colors);
      setMsg('Loaded. Apply to keyboard to use it.');
    } catch (e) { setMsg('Failed: couldn\'t read that file (' + (e as Error).message + ').'); }
  };

  const vars = (d: { idx?: number }) => {
    const c = d.idx !== undefined ? s.colors[d.idx] : undefined;
    return `--kc:${c ? hexColor(c) : '#000'}`;
  };
  const b = parseColor(brush), b2 = parseColor(second);

  return (
    <section class="card">
      <header class="row">
        <h2>Per-key colours</h2>
        <Tip label="About per-key colours">Give every key its own colour. Applying switches the keyboard to its per-key mode and stores the colours on the keyboard, so they stay after you unplug it. Applying an effect, here or with the keyboard's shortcuts, replaces them until you apply them again.</Tip>
        <span class="badge" title="Bytes read from AULA's driver; not yet confirmed on a real keyboard">experimental</span>
      </header>
      <p class="muted small">Pick a colour, then click or drag across keys to paint them.</p>

      <div class="row wrap perkey-tools">
        <div class="seg" role="radiogroup" aria-label="Tool">
          {(['paint', 'erase', 'pick'] as const).map((t) => (
            <button key={t} role="radio" aria-checked={tool === t} onClick={() => setTool(t)}>
              {t === 'paint' ? 'Paint' : t === 'erase' ? 'Turn off' : 'Pick colour'}</button>
          ))}
        </div>
        <ColorField label="Brush colour" value={brush} onChange={(h) => { setBrush(h); if (tool !== 'paint') setTool('paint'); }} />
        <span class="swatches">
          {SWATCHES.map((h) => <button key={h} class={`swatch${brush === h ? ' on' : ''}`} style={`--sw:${h}`} aria-label={h} title={h}
            aria-pressed={brush === h} onClick={() => { setBrush(h); setTool('paint'); }} />)}
        </span>
      </div>

      <figure class="deck static perkey" aria-label="Per-key colour editor" style={`--lb:${(0.25 + 0.75 * s.brightness / LIGHT_MAX).toFixed(2)}`}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerLeave={onUp} onPointerCancel={onUp}>
        <KeyboardView layout={S75PRO} varsFor={vars} onKey={onKey}
          titleFor={(d) => { const c = d.idx !== undefined ? s.colors[d.idx] : undefined; return c ? hexColor(c) : 'Off'; }} />
      </figure>

      <div class="row wrap">
        <span class="muted small">Quick fills:</span>
        <button onClick={() => commit(all(() => b))}>Fill all</button>
        <button onClick={() => commit(rainbow())}>Rainbow</button>
        <button onClick={() => commit(all((k) => hsl(k.row * 60, 1, 0.5)))}>Rows</button>
        <button onClick={() => commit(all((k) => mix(b, b2, k.x)))}>Gradient</button>
        <ColorField label="Gradient end colour" value={second} onChange={setSecond} />
        <button onClick={() => commit(all((k) => (GAMING.has(k.def.code ?? '') ? b : s.colors[k.idx] ?? null)))}>Highlight WASD and arrows</button>
        <button onClick={() => commit({})}>All off</button>
        <button onClick={undo} disabled={!history.current.length}>Undo</button>
        <button onClick={readBack} disabled={busy || dongle} title={dongle ? 'Needs the USB cable' : 'Copy the colours the keys show right now into the editor'}>Load from keyboard</button>
        <span class="badge" title="Read command from open-aula and AulaToolkit, not yet checked with this app on a real keyboard">experimental</span>
        <Tip label="About Load from keyboard">Copies the colour each key shows at this moment into the editor (USB only). With an effect running you get one frame of it, and the colours come back as bright as the keys are, so lower brightness gives darker colours.</Tip>
      </div>

      <div class="controls">
        <label class="field">
          <span>Brightness <b>{s.brightness}</b>/{LIGHT_MAX}</span>
          <input type="range" min={0} max={LIGHT_MAX} value={s.brightness} onInput={(e) => setS((x) => ({ ...x, brightness: Number((e.target as HTMLInputElement).value) }))} />
        </label>
      </div>

      <div class="row wrap apply-bar">
        <button onClick={exportJson}>Export</button>
        <label class="button">Import…<input type="file" accept="application/json,.json" hidden
          onChange={(e) => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) importJson(f); (e.target as HTMLInputElement).value = ''; }} /></label>
        {dirty && <button onClick={() => { history.current = [...history.current.slice(-29), s.colors]; setS(sent); }} title="Go back to what you last applied">Undo changes</button>}
        <span class="spacer" />
        <Status msg={msg} fallback={dirty ? 'Not sent yet' : 'Edits are kept in this browser. Nothing changes on the keyboard until you apply.'} />
        <button class="primary big" onClick={save} disabled={busy}>Apply to keyboard</button>
      </div>
    </section>
  );
}
