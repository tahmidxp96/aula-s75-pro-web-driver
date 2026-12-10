import { useEffect, useState } from 'preact/hooks';
import { Tip } from './tips';
import { askLockPermission, getLockDark, lockBlockedHelp, lockDarkSupported, lockUnsupportedHelp, onLockDarkChange, setLockDark } from './lockDark';

export function LockDarkCard() {
  const [on, setOn] = useState(getLockDark);
  const [msg, setMsg] = useState('');
  useEffect(() => onLockDarkChange(() => setOn(getLockDark())), []);
  const supported = lockDarkSupported();

  const toggle = async (v: boolean, box: HTMLInputElement) => {
    setMsg('');
    if (!v) { setLockDark(false); return; }
    // Ask straight from the click: browsers only show the prompt during one. A browser that
    // blocks it (Brave can) answers "denied" at once without showing anything. The switch is
    // controlled by `on`, which doesn't change here, so put the box back by hand; otherwise
    // it would stay ticked while nothing is watching the lock.
    const asked = askLockPermission();
    if (!(await asked)) {
      box.checked = false;
      setMsg(lockBlockedHelp());
      return;
    }
    setLockDark(true);
    setMsg('On. The key lights go off when you lock the computer (not when the screen just dims or sleeps) and come back when you unlock. Keep this app open and connected.');
  };

  return (
    <section class="card">
      <header class="row">
        <h2>Lights while locked</h2>
        <span class="badge" title="New, and not yet checked on a real keyboard">experimental</span>
        <Tip label="About lights off when locked">The browser tells the app when the computer locks. The app then turns the key lighting off, and puts back the effect or per-key colours you last applied when you unlock. It only works while this app is open and connected. Music and screen lighting stop at lock and don't restart by themselves.</Tip>
      </header>
      <label class="check">
        <input type="checkbox" role="switch" checked={on} disabled={!supported} onChange={(e) => { const box = e.target as HTMLInputElement; void toggle(box.checked, box); }} />
        <span>Turn the key lights off while the computer is locked<br />
          <span class="muted small">{supported ? 'The browser asks once for permission to see when the computer is locked.' : lockUnsupportedHelp()}</span></span>
      </label>
      {msg && <p class="banner" role="status">{msg}</p>}
    </section>
  );
}
