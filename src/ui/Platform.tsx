import { useState } from 'preact/hooks';
import type { Transport } from '../transport/types';
import { OS_NAMES, detectOS, setOS, useOS, type OS } from '../core/platform';
import { writeKeymap } from '../core/keymapWrite';
import { hasMacModifiers, withMacModifiers } from '../protocol/s75pro/keymap';
import { keymapStore } from './storage';

export const UDEV_RULES = `# AULA S75 Pro: let the signed-in user's browser use the keyboard (WebHID)
# USB cable
KERNEL=="hidraw*", ATTRS{idVendor}=="0c45", ATTRS{idProduct}=="800a", TAG+="uaccess"
# 2.4 GHz receiver (this ID is also used by some other brands' receivers)
KERNEL=="hidraw*", ATTRS{idVendor}=="05ac", ATTRS{idProduct}=="024f", TAG+="uaccess"
`;

const UDEV_CMDS = `sudo cp 99-aula-s75.rules /etc/udev/rules.d/
sudo udevadm control --reload-rules && sudo udevadm trigger`;

/** Per-OS setup notes; shown in Advanced and when connecting fails. */
export function PlatformHelp({ os }: { os: OS }) {
  const download = () => {
    const url = URL.createObjectURL(new Blob([UDEV_RULES], { type: 'text/plain' }));
    Object.assign(document.createElement('a'), { href: url, download: '99-aula-s75.rules' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  if (os === 'linux') return (
    <div class="help small">
      <p><b>Linux needs a one-time permission rule</b>, otherwise the browser can see the keyboard but can't open it ("Failed to open the device").</p>
      <ol>
        <li><button onClick={download}>Download 99-aula-s75.rules</button></li>
        <li>In a terminal, in the download folder:<pre>{UDEV_CMDS}</pre></li>
        <li>Unplug and replug the cable or receiver, then reload this page.</li>
      </ol>
      <details><summary>Show rule contents</summary><pre>{UDEV_RULES}</pre></details>
      <p class="muted">Use Chrome, Edge or Chromium installed as a regular package. Snap or Flatpak builds may be sandboxed away from USB devices.</p>
    </div>
  );
  if (os === 'windows') return (
    <div class="help small">
      <p><b>Windows works without setup</b> in Chrome or Edge.</p>
      <ul>
        <li>Quit AULA's own driver app first; it can keep the keyboard busy so the browser can't talk to it.</li>
        <li>If the picker is empty, unplug and replug the cable or receiver.</li>
      </ul>
    </div>
  );
  return (
    <div class="help small">
      <p><b>macOS works without setup</b> in Chrome, Edge or Opera. Safari and Firefox don't support WebHID.</p>
    </div>
  );
}

/** OS selector + Mac-style modifiers (via remapping). */
export function Platform({ transport }: { transport?: Transport }) {
  const os = useOS();
  const detected = detectOS();
  // What was last written to the keyboard; the remap starts from that, not from unsent edits.
  const [maps, setMaps] = useState(keymapStore.sent);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const macOn = hasMacModifiers(maps.base);

  const applyMac = async (on: boolean) => {
    if (!transport) return;
    setBusy(true); setMsg('Writing base layer…');
    try {
      const base = withMacModifiers(maps.base, on);
      await writeKeymap(transport, 'base', base);
      const next = { ...maps, base };
      // Keep unsent Keymap edits, with the same modifier swap applied to them.
      const d = keymapStore.load();
      setMaps(next); keymapStore.markSent(next, { ...d, base: withMacModifiers(d.base, on) });
      setMsg(on ? 'Done: ⌘ is now next to the space bar, ⌥ outside it.' : 'Standard Windows modifiers restored.');
    } catch (e) { setMsg('Failed: ' + (e as Error).message); }
    finally { setBusy(false); }
  };

  return (
    <section class="card">
      <h2>Your computer</h2>
      <div class="row wrap">
        <div class="seg" role="radiogroup" aria-label="Your computer's operating system">
          {(['windows', 'mac', 'linux'] as OS[]).map((o) => (
            <button key={o} role="radio" aria-checked={os === o} aria-selected={os === o} onClick={() => setOS(o)}>{OS_NAMES[o]}</button>
          ))}
        </div>
        <span class="muted small">{os === detected ? 'Detected automatically' : `This computer looks like ${OS_NAMES[detected]}`}</span>
      </div>
      <p class="muted small">The system on this computer. It sets the key labels in this app (⌘ ⌥ on macOS) and the setup tips. The keyboard has its own mode, set below.</p>

      <div class="assign">
        <p class="small" style="margin:0"><b>Recommended: switch the keyboard itself.</b> Turn the knob to <b>System Switch</b> on its
          screen and choose WIN, MAC, iOS or Android. MAC and iOS swap Win/Alt into Option/Command and stop locking the Win key.
          Nothing needs to be written from here.</p>
        {os === 'mac' && transport && (
          <div class="row wrap">
            <span><b>Alternative: Mac layout by remapping</b><br /><span class="muted small">Swaps Alt and Win in the keymap so ⌘ sits next to the
              space bar, while the keyboard stays in WIN mode. Other remaps are kept.</span></span>
            <span class="spacer" />
            {macOn
              ? <button onClick={() => applyMac(false)} disabled={busy}>Remove Remap</button>
              : <button onClick={() => setConfirm(true)} disabled={busy || confirm}>Remap for Mac…</button>}
          </div>
        )}
        {confirm && (
          <div class="banner" role="alert">
            <b>Is the keyboard's System Switch set to WIN?</b> If it's already on MAC or iOS, this remap swaps the keys a second time
            and puts ⌘ and ⌥ back where they started.
            <div class="row" style="margin-top:10px">
              <button onClick={() => setConfirm(false)}>Cancel</button>
              <button class="primary" onClick={() => { setConfirm(false); applyMac(true); }}>It's on WIN, Remap</button>
            </div>
          </div>
        )}
        {macOn && <p class="small muted" style="margin:0">The remap is active. Keep the keyboard on WIN mode, or remove the remap before switching to MAC.</p>}
      </div>
      {msg && <p>{msg}</p>}
      <PlatformHelp os={os} />
    </section>
  );
}
