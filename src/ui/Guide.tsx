import { useState } from 'preact/hooks';
import { S75PRO } from '../devices/layouts/s75pro';
import type { KeyDef } from '../devices/layouts/types';
import { F_INDEX, MODE_NAMES, SPECS, fRow, fnShortcuts, modeForOS, type FirmwareMode, type Fx } from '../devices/s75pro-manual';
import { useOS } from '../core/platform';
import { KeyboardView } from './KeyboardView';

const keyId = (d: KeyDef) => (d.label === 'Knob' ? 'Knob' : d.label === 'Fn' ? 'Fn' : d.code ?? '');

/** Interactive cheat sheet built from the printed manual. Works without a keyboard. */
export function Guide() {
  const os = useOS();
  const [mode, setMode] = useState<FirmwareMode>(modeForOS(os));
  const [fn, setFn] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const row = fRow(mode), sc = fnShortcuts(mode);

  const info = (d: KeyDef): Fx | null => {
    const id = keyId(d);
    if (id in F_INDEX) return fn ? { short: d.label!, long: `Sends ${d.label}` } : row[F_INDEX[id]];
    if (id === 'Fn') return { short: 'Fn', long: 'Hold for the second function of each key' };
    return fn ? sc[id] ?? null : null;
  };
  const selected = S75PRO.rows.flat().find((d) => keyId(d) === sel);
  const selInfo = selected ? info(selected) : null;

  return (
    <>
      <section class="card guide">
        <header class="row wrap">
          <h2>Shortcuts</h2>
          <span class="spacer" />
          <span class="muted small">Keyboard mode</span>
          <div class="seg" role="radiogroup" aria-label="Keyboard mode">
            {(Object.keys(MODE_NAMES) as FirmwareMode[]).map((m) => (
              <button key={m} role="radio" aria-checked={mode === m} onClick={() => setMode(m)}>{MODE_NAMES[m]}</button>
            ))}
          </div>
        </header>
        <p class="muted small">What each key does in the keyboard's {MODE_NAMES[mode]} mode. Choose the mode on the keyboard itself:
          turn the knob to <b>System Switch</b> on its screen. Tap a key for details.</p>
        <div class="row wrap" style="margin-top:10px">
          <div class="seg" role="radiogroup" aria-label="Layer">
            <button role="radio" aria-checked={!fn} onClick={() => setFn(false)}>Normal press</button>
            <button role="radio" aria-checked={fn} onClick={() => setFn(true)}>Holding Fn</button>
          </div>
        </div>
        <KeyboardView layout={S75PRO}
          classFor={(d) => [info(d) && 'has-fx', keyId(d) === sel && 'selected', fn && keyId(d) === 'Fn' && 'down'].filter(Boolean).join(' ')}
          labelFor={(d) => info(d)?.short ?? (keyId(d) in F_INDEX ? '' : undefined)}
          titleFor={(d) => info(d)?.long}
          onKey={(d) => setSel(keyId(d))} />
        <p class="guide-detail" role="status">
          {selected ? <><b>{fn && keyId(selected) !== 'Fn' ? 'Fn + ' : ''}{selected.label || 'Space'}</b> · {selInfo?.long ?? 'No special function.'}</>
            : <span class="muted">Highlighted keys have a function in this layer.</span>}
        </p>
        <details class="small">
          <summary>All shortcuts as a list</summary>
          <table>
            <thead><tr><th>Keys</th><th>Does</th></tr></thead>
            <tbody>
              {row.map((f, i) => f && <tr key={'f' + i}><td>F{i + 1}</td><td>{f.long} <span class="muted">(Fn + F{i + 1} sends F{i + 1})</span></td></tr>)}
              {Object.entries(sc).map(([code, f]) => (
                <tr key={code}><td>Fn + {S75PRO.rows.flat().find((d) => keyId(d) === code)?.label || code}</td><td>{f.long}</td></tr>
              ))}
            </tbody>
          </table>
        </details>
      </section>

      <div class="guide-grid">
        <section class="card">
          <h2>Pair Bluetooth</h2>
          <ol class="steps-list">
            <li>Slide the switch on the back to <b>BT</b>.</li>
            <li>Hold <kbd>Fn</kbd> + <kbd>1</kbd> (or 2, 3) for 3 seconds. The green light flashes.</li>
            <li>On your device, choose <b>AULA-S75Pro-1</b> (or -2, -3).</li>
            <li>Later, tap <kbd>Fn</kbd> + <kbd>1</kbd>/<kbd>2</kbd>/<kbd>3</kbd> to switch devices.</li>
          </ol>
          <p class="muted small">Bluetooth works for typing, but the keyboard has no settings channel over Bluetooth, so a browser can't configure it that way. Use the cable or the receiver here.</p>
        </section>
        <section class="card">
          <h2>Pair the 2.4 GHz receiver</h2>
          <ol class="steps-list">
            <li>Slide the switch to <b>2.4G</b>.</li>
            <li>Hold <kbd>Fn</kbd> + <kbd>=</kbd> for 3 seconds. The screen shows “2.4G reconnecting”.</li>
            <li>Plug the receiver into your computer. The screen shows “2.4G pairing successful”.</li>
          </ol>
          <p class="muted small">The supplied receiver is already paired at the factory; you only need this for a replacement.</p>
        </section>
        <section class="card">
          <h2>USB cable</h2>
          <ol class="steps-list">
            <li>Slide the switch to the wired position.</li>
            <li>Plug the cable into the keyboard's USB-C port.</li>
          </ol>
          <p class="muted small">Wired is the only way to upload screen GIFs, and it charges the battery (about {SPECS.chargeHours} hours from empty).</p>
        </section>
        <section class="card">
          <h2>Good to know</h2>
          <ul class="steps-list">
            <li><b>Factory reset:</b> <kbd>Fn</kbd> + <kbd>Esc</kbd> restores the default lighting. Pairings stay.</li>
            <li><b>Sleep:</b> on battery the keyboard sleeps after {SPECS.idleSleepSeconds / 60} minute without use. Press any key to wake it. Change the time under Settings, Sleep after.</li>
            <li><b>Battery:</b> {SPECS.batteryMah} mAh, about {SPECS.hoursLit} h with lighting, {SPECS.hoursDark} h without.</li>
            <li><b>Polling:</b> {SPECS.pollingHz.usb} Hz wired and 2.4 GHz, {SPECS.pollingHz.bluetooth} Hz Bluetooth.</li>
            <li><b>Knob:</b> turn for volume or the screen menu; press to confirm. Hold <kbd>Fn</kbd> and long-press it to switch modes.</li>
          </ul>
        </section>
      </div>
    </>
  );
}
