import { Tip } from './tips';
import { Status } from './Status';
import { useEffect, useState } from 'preact/hooks';
import type { Transport } from '../transport/types';
import { writeSettings } from '../core/settingsWrite';
import { SPECS } from '../devices/s75pro-manual';
import { DEFAULT_SETTINGS, SLEEP_OPTIONS, type Settings as S } from '../protocol/s75pro/settings';
import { settingsStore as store } from './storage';


export function Settings({ transport }: { transport: Transport }) {
  const [s, setS] = useState<S>(store.load);
  const [sent, setSent] = useState<S>(store.sent);
  const [everSent, setEverSent] = useState(store.everSent);
  const [msg, setMsg] = useState('');
  useEffect(() => { store.save(s); setMsg((m) => (m === 'Applied.' || m.startsWith('Sent,') ? '' : m)); }, [s]);
  const dirty = JSON.stringify(s) !== JSON.stringify(sent);
  const [busy, setBusy] = useState(false);
  const set = (p: Partial<S>) => setS((x) => ({ ...x, ...p }));

  const apply = async () => {
    setBusy(true); setMsg('Sending…');
    try {
      const confirmed = await writeSettings(transport, s);
      store.markSent(s); setSent(s); setEverSent(true);
      setMsg(confirmed ? 'Applied.' : "Sent, but the keyboard didn't confirm it. If nothing changed, apply again over the USB cable.");
    } catch (e) { setMsg('Failed: ' + (e as Error).message); }
    finally { setBusy(false); }
  };

  const toggle = (k: keyof S, label: string, hint: string) => (
    <label class="check">
      <input type="checkbox" role="switch" checked={!!s[k]} onChange={(e) => set({ [k]: (e.target as HTMLInputElement).checked })} />
      <span>{label}<br /><span class="muted small">{hint}</span></span>
    </label>
  );

  return (
    <section class="card">
      <header class="row">
        <h2>Keys and sleep</h2>
        <Tip label="About these settings">Labelled experimental because these fields come from the vendor driver and haven't all been checked on a real keyboard. The keyboard can't report its settings, so this starts from what you last applied in this browser.</Tip>
        <span class="badge" title="Fields come from the reverse-engineered vendor driver and haven't been confirmed on hardware">experimental</span>
      </header>
      <p class="muted small">Apply sends all of these together.</p>
      <div class="controls">
        {toggle('winLock', 'Lock Win/⌘ key', 'Stops accidental presses while gaming')}
        {toggle('altF4', 'Block Alt+F4', '')}
        {toggle('altTab', 'Block Alt+Tab', '')}
        {toggle('fnToggle', 'Fn latches', 'Tap Fn to switch layers instead of holding it')}
        <label class="field"><span>Sleep after</span>
          <select value={s.sleep} onChange={(e) => set({ sleep: Number((e.target as HTMLSelectElement).value) })}>
            {SLEEP_OPTIONS.map((o, i) => <option key={o} value={i}>{o}</option>)}
          </select>
          <span class="muted small">{everSent ? 'Only matters on battery. Never uses more of it.'
            : `Not set from this browser yet, so the keyboard keeps its own time (${SPECS.idleSleepSeconds / 60} minute from the factory) until you click Apply.`}</span>
        </label>
        <label class="field"><span>Key response <b>{s.response}</b>/5</span>
          <input type="range" min={1} max={5} value={s.response} onInput={(e) => set({ response: Number((e.target as HTMLInputElement).value) })} />
          <span class="muted small">Debounce level; the exact timing per step isn't documented.</span>
        </label>
      </div>
      <div class="row apply-bar">
        <button onClick={() => setS(DEFAULT_SETTINGS)}>Reset form</button>
        {dirty && <button onClick={() => setS(sent)} title="Go back to what you last applied">Undo changes</button>}
        <span class="spacer" />
        <Status msg={msg} fallback={dirty || !everSent ? 'Not sent yet' : ''} />
        <button class="primary big" onClick={apply} disabled={busy}>Apply to keyboard</button>
      </div>
    </section>
  );
}
