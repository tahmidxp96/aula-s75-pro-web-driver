import { useEffect, useState } from 'preact/hooks';
import { Tip } from './tips';
import { askLockPermission, getLockDark, lockDarkSupported, onLockDarkChange, setLockDark } from './lockDark';

export function LockDarkCard() {
  const [on, setOn] = useState(getLockDark);
  const [msg, setMsg] = useState('');
  useEffect(() => onLockDarkChange(() => setOn(getLockDark())), []);
  const supported = lockDarkSupported();

  const toggle = async (v: boolean) => {
    setMsg('');
    if (v && !(await askLockPermission())) {
      setMsg('The browser didn\'t allow it. Allow "Your device use" for this site in the address bar\'s site settings, then try again.');
      return;
    }
    setLockDark(v);
  };

  return (
    <section class="card">
      <header class="row">
        <h2>Lights while locked</h2>
        <span class="badge" title="New, and not yet checked on a real keyboard">experimental</span>
        <Tip label="About lights off when locked">The browser tells the app when the computer locks. The app then turns the key lighting off, and puts back the effect or per-key colours you last applied when you unlock. It only works while this app is open and connected. Music and screen lighting stop at lock and don't restart by themselves.</Tip>
      </header>
      <label class="check">
        <input type="checkbox" role="switch" checked={on} disabled={!supported} onChange={(e) => void toggle((e.target as HTMLInputElement).checked)} />
        <span>Turn the key lights off while the computer is locked<br />
          <span class="muted small">{supported ? 'The browser asks once for permission to see when the computer is locked.' : 'This browser can\'t tell when the computer is locked. Chrome and Edge can.'}</span></span>
      </label>
      {msg && <p class="banner">{msg}</p>}
    </section>
  );
}
