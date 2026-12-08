import { useState } from 'preact/hooks';
import { hidSupported, requestAnyDevice } from '../core/hid';
import { bluetoothReport, bluetoothVerdict, type BluetoothVerdict } from '../diag/bluetooth';
import { DeviceInfo } from './DeviceInfo';
import { REPO } from './BuildInfo';
import { Tip } from './tips';

const h4 = (n: number) => n.toString(16).padStart(4, '0');

/**
 * Finds out whether the keyboard offers a vendor channel over Bluetooth, which is what
 * settings would need. It only reads what the browser reports: the device is never opened.
 */
export function BluetoothCheck() {
  const [devices, setDevices] = useState<HIDDevice[] | null>(null);
  const [verdict, setVerdict] = useState<BluetoothVerdict | null>(null);
  const [msg, setMsg] = useState('');

  const run = async () => {
    setMsg('');
    try {
      const ds = await requestAnyDevice();
      if (!ds.length) { setMsg('Nothing was picked. If the keyboard wasn\'t in the list, see the note below.'); return; }
      setDevices(ds);
      setVerdict(bluetoothVerdict(ds));
    } catch (e) {
      setMsg((e as Error).message);
    }
  };

  const copy = async () => {
    if (!devices || !verdict) return;
    try {
      await navigator.clipboard.writeText(bluetoothReport(devices, verdict, navigator.userAgent));
      setMsg('Copied.');
    } catch {
      setMsg('Couldn\'t copy. Select the table and copy it by hand.');
    }
  };

  return (
    <section class="card">
      <header class="row wrap">
        <h2>Bluetooth check</h2>
        <Tip label="About the Bluetooth check">Settings need the keyboard's vendor channel. Over the cable and the receiver it has one. This check shows whether it also offers one over Bluetooth. It only reads what the browser reports and sends nothing to the keyboard.</Tip>
        <span class="spacer" />
        <button onClick={run} disabled={!hidSupported()}>Run Bluetooth check…</button>
      </header>
      <ol class="small">
        <li>Pair the keyboard over Bluetooth and unplug the cable and the receiver.</li>
        <li>Choose Run Bluetooth check and pick the keyboard from the list.</li>
      </ol>
      {!hidSupported() && <p class="muted small">This browser doesn't support WebHID. Use Chrome, Edge or another Chromium browser on a computer.</p>}

      {verdict?.kind === 'wired' && (
        <p class="banner small" role="status">That's the {verdict.model} connection, which already works with this app.
          Unplug it, check the keyboard is on Bluetooth, and pick the Bluetooth entry instead.</p>
      )}
      {verdict?.kind === 'vendor' && (
        <p class="banner rec small" role="status">The keyboard offers a vendor channel over Bluetooth
          (usage page <code>{verdict.pages.map(h4).join(', ')}</code>).
          Settings over Bluetooth might be possible, but the commands haven't been tested.
          Copy the result and <a href={`${REPO}/issues/new?title=${encodeURIComponent('Bluetooth check result')}`} target="_blank" rel="noopener noreferrer">open an issue</a> so support can be worked on.</p>
      )}
      {verdict?.kind === 'standard' && (
        <p class="small" role="status">Only standard channels (keys and media keys) are offered,
          so a browser can't change this keyboard's settings over Bluetooth. Use the cable or the receiver.
          {verdict.sharedIds && ' This is what the S75 Pro reports over Bluetooth: it reuses the receiver\'s IDs but leaves out the settings channel.'}</p>
      )}
      {msg && <p class="muted small" role="status">{msg}</p>}

      {devices && <>
        {devices.map((d, i) => <DeviceInfo key={i} device={d} />)}
        <div class="row"><button onClick={copy}>Copy result</button></div>
      </>}
      <p class="muted small">If the keyboard isn't in the list at all, the browser hides it because it has no channel a web page may use.
        That means the same thing as the standard-only result.</p>
    </section>
  );
}
