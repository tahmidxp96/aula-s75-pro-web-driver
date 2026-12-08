import { useEffect, useState } from 'preact/hooks';
import { dataKept, keepData } from '../core/pwa';
import { getOS } from '../core/platform';
import { isInstalled } from './install';
import { Tip } from './tips';

type State = PermissionState | 'unsupported';

/** Reads a permission's state and follows changes. Microphone and notifications only. */
function usePermission(name: 'microphone' | 'notifications'): State {
  const [s, setS] = useState<State>('prompt');
  useEffect(() => {
    let st: PermissionStatus | null = null, alive = true;
    const on = () => st && setS(st.state);
    navigator.permissions?.query({ name: name as PermissionName }).then((x) => { if (!alive) return; st = x; on(); x.addEventListener('change', on); })
      .catch(() => alive && setS('unsupported'));
    return () => { alive = false; st?.removeEventListener('change', on); };
  }, [name]);
  return s;
}

const where = () => (isInstalled()
  ? 'open the app menu (⋮ or ⋯ at the top of this window), then App info or Site settings'
  : 'click the icon at the left end of the address bar');

/** Help for the microphone when it's blocked; also shown by the music lighting card. */
export const micBlockedHelp = () => `The microphone is blocked for this app. To allow it, ${where()}, set Microphone to Allow, then start again.`;

const fmt = (b: number) => (b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

/** Advanced tab: what this app may use, why, and how to change it. */
export function Permissions() {
  const mic = usePermission('microphone');
  const notif = usePermission('notifications');
  const [devices, setDevices] = useState<HIDDevice[]>([]);
  const [kept, setKept] = useState<boolean | null>(null);
  const [usage, setUsage] = useState<number | null>(null);
  const [msg, setMsg] = useState('');
  const hid = 'hid' in navigator;

  const refresh = () => { if (hid) navigator.hid.getDevices().then(setDevices).catch(() => {}); };
  useEffect(() => {
    refresh();
    dataKept().then(setKept);
    navigator.storage?.estimate?.().then((e) => setUsage(e.usage ?? null)).catch(() => {});
    if (!hid) return;
    navigator.hid.addEventListener('connect', refresh);
    navigator.hid.addEventListener('disconnect', refresh);
    return () => { navigator.hid.removeEventListener('connect', refresh); navigator.hid.removeEventListener('disconnect', refresh); };
  }, []);

  // One entry per physical device: the keyboard shows up as several HID interfaces.
  const named = [...new Map(devices.map((d) => [`${d.vendorId}:${d.productId}`, d])).values()];
  const forget = async (d: HIDDevice) => {
    if (!confirm(`Remove this app's access to ${d.productName || 'this device'}? You can allow it again with Connect.`)) return;
    for (const x of devices.filter((y) => y.vendorId === d.vendorId && y.productId === d.productId)) await x.forget().catch(() => {});
    refresh();
    setMsg('Access removed. If the keyboard was connected, it is disconnected now.');
  };
  const keep = async () => { const ok = await keepData(); setKept(ok); setMsg(ok ? 'The browser will keep this app\'s data.' : 'The browser said no for now. It usually agrees once the app is installed or used often.'); };
  const allowNotifications = async () => { await Notification.requestPermission().catch(() => {}); };

  const micText: Record<State, string> = {
    granted: 'Allowed. Used only while music lighting runs with the microphone as its source.',
    prompt: 'Not asked yet. The browser asks the first time you start music lighting with the microphone.',
    denied: micBlockedHelp(),
    unsupported: 'Asked when you start music lighting with the microphone.',
  };
  const mac = getOS() === 'mac';

  return (
    <section class="card">
      <header class="row">
        <h2>Permissions</h2>
        <Tip label="About permissions">Web apps can't ask for permissions when they're installed. This app asks for each one only when you use the feature that needs it, and you can take it back here or in the browser's site settings.</Tip>
      </header>
      <p class="muted small">What this app may use, why it needs it, and how to change it. It never asks for location, camera, contacts or your clipboard.</p>
      <dl class="perms">
        <dt>Keyboard (USB devices)</dt>
        <dd>
          {!hid ? 'This browser can\'t reach USB devices.'
            : named.length ? <>Allowed for:
              <ul>{named.map((d) => <li key={`${d.vendorId}:${d.productId}`}>{d.productName || 'Unnamed device'}{' '}
                <span class="muted">({d.vendorId.toString(16).padStart(4, '0')}:{d.productId.toString(16).padStart(4, '0')})</span>{' '}
                <button class="x" onClick={() => forget(d)}>Remove access</button></li>)}</ul></>
            : 'No devices yet. You choose the keyboard in the browser\'s list when you click Connect, and only that device is shared.'}
        </dd>

        <dt>Microphone</dt>
        <dd>{micText[mic]}</dd>

        <dt>Screen and tab sound</dt>
        <dd>The browser asks every time you start screen colours or tab sound, and shows that sharing is on. It isn't remembered. Nothing you share leaves this computer.</dd>

        <dt>Saved data</dt>
        <dd>
          Macros, colours, drawings and settings are stored in this browser{usage !== null && ` (${fmt(usage)} used)`}.{' '}
          {kept ? 'The browser has agreed to keep them.' : <>The browser may clear them if the disk runs low.{' '}
            <button onClick={keep}>Ask to keep my data</button></>}
        </dd>

        {isInstalled() && mac && 'Notification' in window && <>
          <dt>Notifications</dt>
          <dd>
            Only used to show a low battery level on the app icon (receiver only); macOS shows icon badges only for apps allowed to notify.{' '}
            {notif === 'granted' ? 'Allowed.' : notif === 'denied' ? `Blocked. To allow it, ${where()}.` : <button onClick={allowNotifications}>Allow</button>}
          </dd>
        </>}
      </dl>
      {msg && <p class="status small" role="status">{msg}</p>}
    </section>
  );
}
