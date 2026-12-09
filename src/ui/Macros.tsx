import { Tip } from './tips';
import { Status } from './Status';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Transport } from '../transport/types';
import { canCaptureShortcuts, enterCapture, exitCapture, useFullscreen } from '../core/capture';
import { byCode, kbLabel } from '../protocol/keycodes';
import { MACRO_CAPACITY, MAX_DELAY, MAX_MACROS, MIN_DELAY, MOUSE_BUTTONS, macroBytes, mouseClick, tidy, unbalanced, type Macro, type MouseButton, type Step } from '../protocol/s75pro/macros';
import { writeMacros } from '../core/macroWrite';
import { loadMacros, macroStore, saveMacros } from './storage';

/** True when the step after i isn't already a delay (so offering “+⏱” makes sense). */
const nextIsKey = (steps: Step[], i: number) => steps[i + 1]?.t !== 'delay' && i < steps.length - 1;

export function Macros({ transport, onBind }: { transport: Transport; onBind?: () => void }) {
  const [macros, setMacrosState] = useState<Macro[]>(loadMacros);
  const [sel, setSel] = useState(0);
  const [recording, setRecording] = useState(false);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [btn, setBtn] = useState<MouseButton>(1);
  const lastT = useRef(0);
  const dongle = transport.kind === 'dongle';

  const card = useRef<HTMLElement>(null);
  const full = useFullscreen();
  // Leave full screen when recording stops.
  useEffect(() => { if (!recording && full) void exitCapture(); }, [recording]);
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
    try {
      const clean = macros.map((m) => ({ ...m, steps: tidy(m.steps) }));
      setMacros(clean);
      await writeMacros(transport, clean);
      macroStore.markSent(clean);
      setMsg(dongle ? 'Sent over 2.4 GHz. Bind a macro to a key and try it; if it does nothing, write again over USB.' : 'Macros written. Now bind them to keys.');
    }
    catch (e) { setMsg('Failed: ' + (e as Error).message); }
    finally { setBusy(false); }
  };

  const over = used > MACRO_CAPACITY;
  // Problems worth fixing before writing; held keys are released automatically on write.
  const issues = macros.flatMap((m, i) => {
    const out: string[] = [], u = unbalanced(m.steps);
    if (!m.steps.length) out.push(`M${i + 1} is empty, so its key will do nothing.`);
    if (u.heldButtons.length) out.push(`M${i + 1} presses a mouse button without releasing; a release is added when you write.`);
    if (u.held.length) out.push(`M${i + 1} presses ${u.held.map(kbLabel).join(', ')} without releasing; a release is added when you write.`);
    if (u.orphanUps) out.push(`M${i + 1} has ${u.orphanUps} release${u.orphanUps > 1 ? 's' : ''} of keys it never pressed; ${u.orphanUps > 1 ? 'they are' : 'it is'} dropped when you write.`);
    return out;
  });
  const blocked = recording ? 'Stop recording first.'
    : over ? `Too big: ${used - MACRO_CAPACITY} bytes over. Shorten or delete a macro.` : !macros.length ? 'Create a macro first.' : '';
  const setDelay = (i: number, v: number) => update(cur.steps.map((x, j) => (j === i ? { t: 'delay', ms: Math.min(MAX_DELAY, Math.max(MIN_DELAY, Math.round(v) || MIN_DELAY)) } : x)));
  const addDelayAfter = (i: number) => update([...cur.steps.slice(0, i + 1), { t: 'delay', ms: 50 }, ...cur.steps.slice(i + 1)]);

  const buttonName = (b: MouseButton) => MOUSE_BUTTONS.find(([v]) => v === b)?.[1] ?? 'Mouse';
  const stepLabel = (s: Step) => (s.t === 'delay' ? ''
    : s.t === 'mdown' || s.t === 'mup' ? `${s.t === 'mdown' ? '↓' : '↑'} ${buttonName(s.btn)} mouse button`
    : `${s.t === 'down' ? '↓' : '↑'} ${kbLabel(s.hid)}`);
  const hasMouse = macros.some((m) => m.steps.some((s) => s.t === 'mdown' || s.t === 'mup'));

  return (
    <section class="card capture-host" ref={card}>
      <header class="row wrap">
        <h2>Macros</h2>
        <Tip label="About macros">A macro replays key presses with the pauses between them. The keyboard stores up to 100, and the byte counter shows how much space they use.</Tip>
        <span class="badge" title="Encoding comes from the reverse-engineered vendor driver and hasn't been confirmed on hardware">experimental</span>
        <span class="spacer" />
        <span class={`small ${over ? 'err-text' : 'muted'}`}>{used.toLocaleString()} / {MACRO_CAPACITY.toLocaleString()} bytes · {macros.length}/{MAX_MACROS} macros</span>
      </header>
      {dongle && <p class="banner">Writing macros over 2.4 GHz is experimental: the command comes from AULA's driver and hasn't been confirmed with this app yet. If a macro doesn't play afterwards, write it again over the USB cable.</p>}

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
              <input class="text macro-name" value={cur.name} aria-label="Macro name" disabled={recording}
                onInput={(e) => setMacros(macros.map((m, i) => (i === sel ? { ...m, name: (e.target as HTMLInputElement).value } : m)))} />
              <button class={recording ? 'primary' : ''} onClick={() => setRecording(!recording)}>{recording ? '■ Stop recording' : '● Record'}</button>
              <button onClick={() => update([...cur.steps, { t: 'delay', ms: 50 }])} disabled={recording}>+ Delay</button>
              <span class="row" title="Experimental: the mouse events come from AULA's driver and haven't been confirmed on a real keyboard">
                <select value={btn} aria-label="Mouse button" disabled={recording} onChange={(e) => setBtn(Number((e.target as HTMLSelectElement).value) as MouseButton)}>
                  {MOUSE_BUTTONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
                <button onClick={() => update([...cur.steps, ...(cur.steps.length ? [{ t: 'delay', ms: 50 } as Step] : []), ...mouseClick(btn)])} disabled={recording}>+ Click</button>
              </span>
              <button onClick={() => update([])} disabled={recording || !cur.steps.length}>Clear</button>
              <button onClick={remove} disabled={recording}>Delete</button>
            </div>
            {recording && <p class="banner rec" role="status">● Recording. Type the sequence now; each press, release and the time between them is added to the end. Click Stop when done.{full ? ' Browser shortcuts such as ⌘W or Ctrl+W are recorded too. Hold Esc to leave full screen.' : ' Browser shortcuts such as ⌘W or Ctrl+W still reach the browser.'}{' '}{!full && canCaptureShortcuts() && <button onClick={() => card.current && enterCapture(card.current)}>Record in full screen</button>}</p>}
            <ol class="steps">
              {cur.steps.length === 0 && <li class="muted">No steps yet. Click Record and type.</li>}
              {cur.steps.map((s, i) => (
                <li key={i} class={s.t}>
                  {s.t === 'delay' ? (
                    <span>⏱ <input type="number" min={MIN_DELAY} max={MAX_DELAY} value={s.ms} style="width:6em" aria-label="Delay in milliseconds" disabled={recording}
                      onChange={(e) => setDelay(i, Number((e.target as HTMLInputElement).value))} /> ms</span>
                  ) : <span>{stepLabel(s)}</span>}
                  <span class="spacer" />
                  {s.t !== 'delay' && nextIsKey(cur.steps, i) && <button class="x" title="Insert a delay after this step" aria-label="Insert delay after" onClick={() => addDelayAfter(i)} disabled={recording}>+⏱</button>}
                  <button class="x" aria-label="Remove step" onClick={() => update(cur.steps.filter((_, j) => j !== i))} disabled={recording}>×</button>
                </li>
              ))}
            </ol>
          </div>
        ) : <p class="muted">Create a macro to start.</p>}
      </div>

      <div class="row apply-bar">
        {onBind && <button onClick={onBind}>Bind to a key in Keymap →</button>}
        <span class="spacer" />
        <Status msg={msg} fallback={blocked || 'Writing replaces every macro on the keyboard.'} />
        <button class="primary big" onClick={write} disabled={busy || !!blocked}>Write macros to keyboard</button>
      </div>
      {hasMouse && <p class="muted small"><span class="badge">experimental</span> Mouse clicks in macros come from AULA's driver and haven't been confirmed on a real keyboard yet. If a click does nothing, please open an issue.</p>}
      {issues.length > 0 && <ul class="issues small">{issues.map((t) => <li key={t}>{t}</li>)}</ul>}
      <p class="muted small">After writing, open Keymap, click a key and choose “Macro” to run it from that key.</p>
    </section>
  );
}
