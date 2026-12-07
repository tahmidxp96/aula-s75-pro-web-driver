import { Status } from './Status';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Transport } from '../transport/types';
import { byCode, kbLabel } from '../protocol/keycodes';
import { MACRO_CAPACITY, MAX_MACROS, MIN_DELAY, macroBytes, tidy, usbMacroPackets, type Macro, type Step } from '../protocol/s75pro/macros';
import { runUsb } from '../protocol/s75pro/session';
import { loadMacros, saveMacros } from './storage';

export function Macros({ transport, onBind }: { transport: Transport; onBind?: () => void }) {
  const [macros, setMacrosState] = useState<Macro[]>(loadMacros);
  const [sel, setSel] = useState(0);
  const [recording, setRecording] = useState(false);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const lastT = useRef(0);
  const dongle = transport.kind === 'dongle';

  const setMacros = (m: Macro[]) => { setMacrosState(m); saveMacros(m); };
  const cur = macros[sel];
  const update = (steps: Step[]) => setMacros(macros.map((m, i) => (i === sel ? { ...m, steps } : m)));
  const used = macroBytes(macros);

  useEffect(() => {
    if (!recording || !cur) return;
    let steps = [...cur.steps];
    lastT.current = 0;
    const rec = (t: 'down' | 'up') => (e: KeyboardEvent) => {
      if (e.repeat) return;
      e.preventDefault(); e.stopPropagation();
      const kc = byCode.get(e.code);
      if (!kc) return;
      if (lastT.current) steps.push({ t: 'delay', ms: Math.max(MIN_DELAY, Math.round(e.timeStamp - lastT.current)) });
      lastT.current = e.timeStamp;
      steps.push({ t, hid: kc.hid });
      update(steps);
    };
    const d = rec('down'), u = rec('up');
    window.addEventListener('keydown', d, true);
    window.addEventListener('keyup', u, true);
    return () => {
      window.removeEventListener('keydown', d, true);
      window.removeEventListener('keyup', u, true);
      update(tidy(steps));
    };
  }, [recording]);

  const add = () => {
    if (macros.length >= MAX_MACROS) return;
    setMacros([...macros, { name: `Macro ${macros.length + 1}`, steps: [] }]);
    setSel(macros.length);
  };
  const remove = () => {
    if (!cur || !confirm(`Delete "${cur.name}"? Keys bound to later macros will shift by one; re-check the keymap.`)) return;
    setMacros(macros.filter((_, i) => i !== sel));
    setSel(Math.max(0, sel - 1));
  };

  const write = async () => {
    setBusy(true); setMsg('Writing…');
    try { await runUsb(transport, usbMacroPackets(macros)); setMsg('Macros written. Now bind them to keys.'); }
    catch (e) { setMsg('Failed: ' + (e as Error).message); }
    finally { setBusy(false); }
  };

  const stepLabel = (s: Step) => (s.t === 'delay' ? '' : `${s.t === 'down' ? '↓' : '↑'} ${kbLabel(s.hid)}`);

  return (
    <section class="card">
      <header class="row wrap">
        <h2>Macros</h2>
        <span class="badge" title="Encoding comes from the reverse-engineered vendor driver and hasn't been confirmed on hardware">experimental</span>
        <span class="spacer" />
        <span class="muted small">{used} / {MACRO_CAPACITY} bytes · {macros.length}/{MAX_MACROS}</span>
      </header>
      {dongle && <p class="banner">Writing macros needs the USB cable for now. You can still build them here; the 2.4 GHz macro command isn't reliable enough to use yet.</p>}

      <div class="macro-grid">
        <div class="macro-list">
          {macros.map((m, i) => (
            <button key={i} class={i === sel ? 'sel' : ''} onClick={() => { setSel(i); setRecording(false); }}>
              <b>M{i + 1}</b> {m.name} <span class="muted small">{m.steps.filter((s) => s.t === 'down').length} keys</span>
            </button>
          ))}
          <button onClick={add} disabled={macros.length >= MAX_MACROS}>+ New macro</button>
        </div>

        {cur ? (
          <div>
            <div class="row wrap">
              <input class="text" value={cur.name} aria-label="Macro name"
                onInput={(e) => setMacros(macros.map((m, i) => (i === sel ? { ...m, name: (e.target as HTMLInputElement).value } : m)))} />
              <button class={recording ? 'primary' : ''} onClick={() => setRecording(!recording)}>{recording ? '■ Stop recording' : '● Record'}</button>
              <button onClick={() => update([...cur.steps, { t: 'delay', ms: 50 }])} disabled={recording}>+ Delay</button>
              <button onClick={() => update([])} disabled={recording || !cur.steps.length}>Clear</button>
              <button onClick={remove} disabled={recording}>Delete</button>
            </div>
            {recording && <p class="muted small">Type the sequence now; key presses and the time between them are recorded. Click Stop when done.</p>}
            <ol class="steps">
              {cur.steps.length === 0 && <li class="muted">No steps yet. Click Record and type.</li>}
              {cur.steps.map((s, i) => (
                <li key={i} class={s.t}>
                  {s.t === 'delay' ? (
                    <span>⏱ <input type="number" min={MIN_DELAY} max={65535} value={s.ms} style="width:6em"
                      onInput={(e) => update(cur.steps.map((x, j) => (j === i ? { t: 'delay', ms: Number((e.target as HTMLInputElement).value) || MIN_DELAY } : x)))} /> ms</span>
                  ) : <span>{stepLabel(s)}</span>}
                  <button class="x" aria-label="Remove step" onClick={() => update(cur.steps.filter((_, j) => j !== i))} disabled={recording}>×</button>
                </li>
              ))}
            </ol>
          </div>
        ) : <p class="muted">Create a macro to start.</p>}
      </div>

      <div class="row" style="margin-top:12px">
        {onBind && <button onClick={onBind}>Bind to a key in Keymap →</button>}
        <span class="spacer" />
        <Status msg={msg} fallback="Writing replaces every macro on the keyboard." />
        <button class="primary big" onClick={write} disabled={busy || dongle || recording || used > MACRO_CAPACITY}>Write macros to keyboard</button>
      </div>
      <p class="muted small">After writing, open Keymap, click a key and choose “Macro” to run it from that key.</p>
    </section>
  );
}
