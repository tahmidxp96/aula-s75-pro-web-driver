import { Tip } from './tips';
import { useEffect, useMemo, useReducer, useRef, useState } from 'preact/hooks';
import { canCaptureShortcuts, enterCapture, exitCapture, useFullscreen } from '../core/capture';
import { DiagEngine, estimatePollingHz } from '../diag/engine';
import { ANSI75, EXTRA_LABELS, layoutCodes } from '../devices/layouts/ansi75';
import type { KeyDef } from '../devices/layouts/types';
import { KeyboardView } from './KeyboardView';
import { BluetoothCheck } from './BluetoothCheck';
import { SPECS } from '../devices/s75pro-manual';
import type { TransportKind } from '../transport/types';

// Block only keys that would scroll the page or trigger browser behaviour while testing;
// leave Tab (focus) and any ⌘/Ctrl shortcut alone so the page stays usable.
const shouldBlock = (e: KeyboardEvent) => e.code !== 'Tab' && !e.metaKey && !e.ctrlKey;
const isField = (t: EventTarget | null) => t instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
const layout = ANSI75;
const allCodes = layoutCodes(layout);
const known = new Set([...allCodes, ...layout.rows.flat().map((d) => d.code).filter(Boolean)]);

export function Diagnostics({ connection }: { connection?: TransportKind }) {
  const engine = useMemo(() => new DiagEngine(), []);
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  const [capture, setCapture] = useState(true);
  const card = useRef<HTMLElement>(null);
  const full = useFullscreen();
  const fullRef = useRef(full);
  fullRef.current = full;

  useEffect(() => {
    if (!capture) return;
    // In full screen the keyboard is locked to the page, so every key is the tester's.
    const block = (e: KeyboardEvent) => fullRef.current ? e.code !== 'Escape' : shouldBlock(e);
    const down = (e: KeyboardEvent) => {
      if (isField(e.target)) return;
      if (block(e)) e.preventDefault();
      engine.keyDown(e.code || e.key, e.timeStamp, e.repeat);
      rerender(0);
    };
    const up = (e: KeyboardEvent) => {
      if (isField(e.target)) return;
      if (block(e)) e.preventDefault();
      const code = e.code || e.key;
      engine.keyUp(code, e.timeStamp);
      // macOS drops key-ups for other keys while ⌘ is held.
      if (code.startsWith('Meta')) engine.releaseAll(e.timeStamp);
      rerender(0);
    };
    const blur = () => { engine.releaseAll(performance.now()); rerender(0); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, [capture]);

  const tested = allCodes.filter((c) => engine.tested.has(c)).length;
  const poll = estimatePollingHz(engine.intervals);
  // Manual: 1000 Hz wired and 2.4 GHz, 125 Hz Bluetooth. Browsers time key events coarsely,
  // so the estimate is a sanity check (e.g. spotting Bluetooth), not a measurement.
  const expected = connection ? SPECS.pollingHz[connection === 'usb' ? 'usb' : 'dongle'] : null;
  const expectText = expected ? `Spec: ${expected} Hz.` : `Spec: ${SPECS.pollingHz.usb} Hz wired/2.4 GHz, ${SPECS.pollingHz.bluetooth} Hz Bluetooth.`;
  const verdict = poll && (expected
    ? poll.hz >= expected * .5 ? { text: `matches the ${expected} Hz spec`, low: false }
      : { text: `below the ${expected} Hz spec; the browser may be limiting it`, low: true }
    : poll.hz <= SPECS.pollingHz.bluetooth * 1.5 ? { text: 'about Bluetooth speed (125 Hz)', low: false }
      : { text: 'about wired / 2.4 GHz speed', low: false });
  const extras = [...engine.tested].filter((c) => !known.has(c));

  const keyClass = (d: KeyDef) => {
    const c = d.code ?? '';
    return [engine.down.has(c) && 'down',
      engine.tested.has(c) && 'tested', (engine.stats.get(c)?.chatter ?? 0) > 0 && 'chatter'].filter(Boolean).join(' ');
  };

  return (
    <>
      <section class="card capture-host" ref={card}>
        <header class="row wrap">
          <h2>Key tester</h2>
          <Tip label="About the key tester">This reads key presses through the browser, so it tests any keyboard, connected to this page or not.</Tip>
          <span class="spacer" />
          <label><input type="checkbox" checked={capture} onChange={(e) => setCapture((e.target as HTMLInputElement).checked)} /> Capture keys</label>
          <label class="small">Chatter under{' '}
            <input type="number" min={5} max={200} value={engine.chatterMs} style="width:4.5em"
              onInput={(e) => { engine.chatterMs = Number((e.target as HTMLInputElement).value) || 30; rerender(0); }} /> ms
          </label>
          <button onClick={() => { engine.reset(); rerender(0); }}>Reset</button>
          {canCaptureShortcuts() && (full
            ? <button onClick={exitCapture}>Exit full screen</button>
            : <button onClick={() => card.current && enterCapture(card.current)} title="Lets the tester see browser shortcuts such as Ctrl+W">Full screen</button>)}
        </header>
        {full && <p class="banner small" role="status">Full screen: browser shortcuts such as Ctrl+W and ⌘W go to the tester too. Hold Esc to leave.</p>}
        <p class="muted small">Works with any keyboard, and you don't need to connect it. Press every key: green means tested, blue means held, and a red outline means chatter.</p>

        <KeyboardView layout={layout} classFor={keyClass}
          titleFor={(d) => (d.silent ? 'Handled inside the keyboard; browsers never see it' : d.code)} />
        {extras.length > 0 && (
          <p class="small">Other keys seen: {extras.map((c) => <code key={c} class="chip">{EXTRA_LABELS[c] ?? c}</code>)}</p>
        )}
      </section>

      <section class="tiles">
        <Tile label="Keys tested" value={`${tested} / ${allCodes.length}`} />
        <Tile label="Max keys at once" value={String(engine.maxRollover)} hint="Hold many keys. 6 = 6KRO; higher = NKRO" />
        <Tile label="Polling rate (est.)" value={poll ? `~${poll.hz} Hz` : '—'} warn={!!verdict?.low}
          hint={poll ? `${poll.samples} samples · ${verdict!.text}` : `Roll fingers fast across many keys. ${expectText}`} />
        <Tile label="Chatter events" value={String(engine.chatter.length)} warn={engine.chatter.length > 0} />
      </section>

      {engine.chatter.length > 0 && (
        <section class="card">
          <h2>Chatter</h2>
          <p class="muted small">A key registered again within {engine.chatterMs} ms of being released, which usually means a worn or dirty switch.</p>
          <table>
            <thead><tr><th>Key</th><th>Gap</th><th>Count</th></tr></thead>
            <tbody>
              {engine.chatter.slice(-10).reverse().map((c, i) => (
                <tr key={i}><td><code>{c.code}</code></td><td>{c.gapMs.toFixed(1)} ms</td><td>{engine.stats.get(c.code)?.chatter}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <BluetoothCheck />

      <section class="card small muted">
        <b>Limits of browser testing:</b> Fn never reaches the computer. macOS may keep media keys and the knob for itself,
        and drops other key-ups while ⌘ is held (the tester compensates). The polling estimate depends on fast input and the OS,
        so treat it as a rough check.
      </section>
    </>
  );
}

function Tile({ label, value, hint, warn }: { label: string; value: string; hint?: string; warn?: boolean }) {
  return (
    <div class="card stat">
      <div class="muted small">{label}</div>
      <div class={`tile-v${warn ? ' error' : ''}`}>{value}</div>
      {hint && <div class="muted small">{hint}</div>}
    </div>
  );
}
