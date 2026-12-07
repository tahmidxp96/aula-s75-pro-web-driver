import { Tip } from './tips';
import { Status } from './Status';
import { useState } from 'preact/hooks';
import type { Transport } from '../transport/types';
import { runUsb } from '../protocol/s75pro/session';
import { DEFAULT_SETTINGS, SLEEP_OPTIONS, dongleSettingsFrame, usbSettingsPackets, type Settings as S } from '../protocol/s75pro/settings';
import { loadJson, saveJson } from './storage';

const KEY = 'kbwd.settings';

export function Settings({ transport }: { transport: Transport }) {
  const [s, setS] = useState<S>(() => loadJson(KEY, DEFAULT_SETTINGS));
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (p: Partial<S>) => setS((x) => ({ ...x, ...p }));

  const apply = async () => {
    setBusy(true); setMsg('Sending…');
    try {
      if (transport.kind === 'dongle') await transport.request(dongleSettingsFrame(s), { replyOptional: true });
      else await runUsb(transport, usbSettingsPackets(s));
      saveJson(KEY, s); setMsg('Applied.');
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
        <h2>Settings</h2>
        <Tip label="About these settings">Labelled experimental because these fields come from the vendor driver and haven't all been checked on a real keyboard.</Tip>
        <span class="badge" title="Fields come from the reverse-engineered vendor driver and haven't been confirmed on hardware">experimental</span>
      </header>
      <p class="muted small">Starts from what you last applied in this browser, since the keyboard can't report its settings. Apply sends all of them together.</p>
      <div class="controls">
        {toggle('winLock', 'Lock Win/⌘ key', 'Stops accidental presses while gaming')}
        {toggle('altF4', 'Block Alt+F4', '')}
        {toggle('altTab', 'Block Alt+Tab', '')}
        {toggle('fnToggle', 'Fn latches', 'Tap Fn to switch layers instead of holding it')}
        <label class="field"><span>Sleep after</span>
          <select value={s.sleep} onChange={(e) => set({ sleep: Number((e.target as HTMLSelectElement).value) })}>
            {SLEEP_OPTIONS.map((o, i) => <option key={o} value={i}>{o}</option>)}
          </select>
        </label>
        <label class="field"><span>Key response <b>{s.response}</b>/5</span>
          <input type="range" min={1} max={5} value={s.response} onInput={(e) => set({ response: Number((e.target as HTMLInputElement).value) })} />
          <span class="muted small">Debounce level; the exact timing per step isn't documented.</span>
        </label>
      </div>
      <div class="row" style="margin-top:12px">
        <button onClick={() => setS(DEFAULT_SETTINGS)}>Reset form</button>
        <span class="spacer" />
        <Status msg={msg} />
        <button class="primary big" onClick={apply} disabled={busy}>Apply to keyboard</button>
      </div>
    </section>
  );
}
