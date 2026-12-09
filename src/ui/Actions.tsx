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
      <label class="check" style="margin:0 0 12px">
        <input type="checkbox" role="switch" checked={format === '12h'} onChange={(e) => { const v: ClockFormat = (e.target as HTMLInputElement).checked ? '12h' : '24h'; setFormat(v); setClockFormat(v); }} />
        <span>12-hour clock on the keyboard <span class="badge" title="Not confirmed on hardware">experimental</span><br />
          <span class="muted small">Sent with the next clock sync. It uses an unconfirmed setting, so the keyboard may keep showing 24-hour time. If it does, turn this off and sync again.</span></span>
      </label>
      <div class="row">
        <button onClick={sync}>Sync Clock Now</button>
        {transport.kind === 'dongle' && <button onClick={battery}>Read battery</button>}
      </div>
      {msg && <p>{msg}</p>}
    </section>
  );
}
