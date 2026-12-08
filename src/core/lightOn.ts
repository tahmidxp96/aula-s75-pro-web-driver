/**
 * Which kind of lighting this browser last put on the keyboard. The keyboard can't report
 * it, so this is only what was sent from here; the shortcuts on the keyboard can change it.
 */
export type LightKind = 'effect' | 'perkey' | 'live';

const KEY = 'kbwd.lightOn';
const subs = new Set<() => void>();
let live = false;

const stored = (): LightKind | null => {
  try { const v = localStorage.getItem(KEY); return v === 'effect' || v === 'perkey' ? v : null; } catch { return null; }
};

/** Live lighting wins while it runs. After it stops this shows what was sent before (not checked on a real keyboard). */
export const lightOn = (): LightKind | null => (live ? 'live' : stored());

export function setLightOn(k: 'effect' | 'perkey') {
  try { localStorage.setItem(KEY, k); } catch {}
  subs.forEach((f) => f());
}
export function setLiveOn(on: boolean) { live = on; subs.forEach((f) => f()); }

export function onLightOn(fn: () => void) { subs.add(fn); return () => { subs.delete(fn); }; }
