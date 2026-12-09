import { useState } from 'preact/hooks';
import type { Transport } from '../transport/types';
import { dongleBatteryFrame } from '../protocol/s75pro/clock';
import { fmtTime, getAutoClock, getClockFormat, setAutoClock, setClockFormat, syncClock, type ClockFormat } from '../core/clock';

export function Actions({ transport }: { transport: Transport }) {
  const [msg, setMsg] = useState('');
  const [auto, setAuto] = useState(getAutoClock);
  const [format, setFormat] = useState<ClockFormat>(getClockFormat);
  const run = (fn: () => Promise<string>) => async () => {
    setMsg('Working…');
    try { setMsg(await fn()); } catch (e) { setMsg('Failed: ' + (e as Error).message); }
  };

  const sync = run(async () => {
    const now = await syncClock(transport);
    return `Clock set to ${now.toLocaleDateString()} ${fmtTime(now)}`;
  });

  const battery = run(async () => {
    const r = await transport.request(dongleBatteryFrame());
    return r[3] ? `Battery: ${r[3]}%` : 'Battery: no reading (0 can mean unknown)';
  });

  return (
    <section class="card">
      <h2>Clock &amp; battery</h2>
      <p class="muted small">Sets the clock on the keyboard's screen. Turning the keyboard's power switch off resets it. Setting it sends the screen back to its home page and stops a GIF, so it isn't set on connect unless you turn that on below. Battery is only reported over the 2.4 GHz receiver.</p>
      <label class="check" style="margin:12px 0">
        <input type="checkbox" role="switch" checked={auto} onChange={(e) => { const v = (e.target as HTMLInputElement).checked; setAuto(v); setAutoClock(v); }} />
        <span>Set clock automatically when the keyboard connects</span>
      </label>
      <label class="field" style="margin:0 0 12px">
        <span>Time format in this app</span>
        <select value={format} onChange={(e) => { const v = (e.target as HTMLSelectElement).value as ClockFormat; setFormat(v); setClockFormat(v); }}>
          <option value="24h">24-hour (21:05)</option>
          <option value="12h">12-hour (9:05 PM)</option>
        </select>
        <span class="muted small">For times shown here. The keyboard's own screen shows 24-hour time, and no known setting changes it.</span>
      </label>
      <div class="row">
        <button onClick={sync}>Sync Clock Now</button>
        {transport.kind === 'dongle' && <button onClick={battery}>Read battery</button>}
      </div>
      {msg && <p>{msg}</p>}
    </section>
  );
}
