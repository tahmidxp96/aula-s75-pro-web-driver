// When the receiver gets no reply (keyboard asleep), wait for the user to press
// any key; the browser sees that keypress, which tells us the keyboard is awake.
type Listener = (waiting: boolean) => void;
const listeners = new Set<Listener>();
let waiting = false;

export function onWakeWait(fn: Listener) { listeners.add(fn); fn(waiting); return () => void listeners.delete(fn); }
const set = (v: boolean) => { waiting = v; listeners.forEach((f) => f(v)); };

export function waitForKeypress(timeoutMs = 15000, target: Pick<EventTarget, 'addEventListener' | 'removeEventListener'> = window): Promise<boolean> {
  set(true);
  return new Promise((res) => {
    const done = (ok: boolean) => { clearTimeout(timer); target.removeEventListener('keydown', onKey, true); set(false); res(ok); };
    const onKey = () => setTimeout(() => done(true), 150); // give the radio link a moment
    const timer = setTimeout(() => done(false), timeoutMs);
    target.addEventListener('keydown', onKey, true);
  });
}
