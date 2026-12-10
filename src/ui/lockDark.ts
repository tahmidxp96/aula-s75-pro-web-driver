// Lights off while the computer is locked, back on when it unlocks. Uses Chrome's Idle
// Detection API, which reports whether the screen is locked; the browser asks once for
// permission. Only works while this app is open, like music lighting.
import type { Transport } from '../transport/types';
import { runUsb } from '../protocol/s75pro/session';
import { dongleLightingFrame, usbLightingPackets } from '../protocol/s75pro/lighting';
import { donglePerKeyFrames, usbPerKeyPackets } from '../protocol/s75pro/perkey';
import { stopLive } from '../core/live';
import { lightOn } from '../core/lightOn';
import { lightingStore, perKeyStore } from './storage';

const KEY = 'kbwd.lockDark';
const subs = new Set<() => void>();
export const getLockDark = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
export function setLockDark(on: boolean) { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch {} subs.forEach((f) => f()); }
export function onLockDarkChange(fn: () => void) { subs.add(fn); return () => { subs.delete(fn); }; }

interface Detector extends EventTarget { screenState: 'locked' | 'unlocked' | null; start(o: { threshold: number; signal: AbortSignal }): Promise<void> }
type DetectorCtor = { new (): Detector; requestPermission(): Promise<'granted' | 'denied'> };
const Ctor = () => (globalThis as { IdleDetector?: DetectorCtor }).IdleDetector;

export const lockDarkSupported = () => !!Ctor();

/** Must run from a click: asks the browser for permission to see whether the screen is locked. */
export async function askLockPermission(): Promise<boolean> {
  const C = Ctor();
  if (!C) return false;
  return (await C.requestPermission().catch(() => 'denied')) === 'granted';
}

/** The site's idle-detection permission, or null when the browser won't say. */
export async function lockPermissionState(): Promise<PermissionState | null> {
  const st = await navigator.permissions?.query({ name: 'idle-detection' as PermissionName }).catch(() => null);
  return st?.state ?? null;
}

export async function lockPermissionGranted(): Promise<boolean> {
  return (await lockPermissionState()) === 'granted';
}

/** Brave says it is Brave only through this; its user agent reads as Chrome. */
export const isBrave = () => !!(navigator as Navigator & { brave?: { isBrave?: unknown } }).brave?.isBrave;

/** What to tell someone whose browser refused, or never asked. */
export function lockBlockedHelp(brave = isBrave()): string {
  return brave
    ? 'Brave refused without asking. Brave can block sites from seeing when the computer is locked until you allow it. Open brave://settings/content/idleDetection (paste it into the address bar), add this site to the allowed list, reload this page and turn this on again. Or use Chrome or Edge.'
    : 'The browser didn\'t allow it. Click the icon at the left of the address bar, open the site settings, allow "Your device use" for this site, reload this page and turn this on again.';
}

/** Why this browser can't do it at all. */
export function lockUnsupportedHelp(brave = isBrave()): string {
  return brave
    ? 'This copy of Brave doesn\'t let pages see when the computer is locked (the Idle Detection API is turned off). Chrome and Edge can.'
    : 'This browser can\'t tell when the computer is locked. Chrome and Edge can.';
}

/** Lighting payloads for the two states: off, and what was last applied from this browser. */
export async function darken(t: Transport) {
  const off = { ...lightingStore.sent(), mode: 0 };
  if (t.kind === 'dongle') await t.request(dongleLightingFrame(off));
  else await runUsb(t, usbLightingPackets(off));
}
export async function restore(t: Transport) {
  if (lightOn() === 'perkey') {
    const p = perKeyStore.sent();
    if (t.kind === 'dongle') for (const f of donglePerKeyFrames(p.colors, p.brightness)) await t.request(f);
    else await runUsb(t, usbPerKeyPackets(p.colors, p.brightness));
  } else {
    const l = lightingStore.sent();
    if (t.kind === 'dongle') await t.request(dongleLightingFrame(l));
    else await runUsb(t, usbLightingPackets(l));
  }
}

/**
 * Watches the lock state and switches the lights. Returns a stop function. Nothing the pages
 * show changes: turning the lights off isn't recorded as an applied effect, so unlocking puts
 * back exactly what was applied before. Live lighting is stopped at lock and not restarted.
 */
export async function watchLock(t: Transport, log: (text: string) => void): Promise<() => void> {
  const C = Ctor();
  if (!C) throw new Error("This browser can't tell when the computer is locked");
  const det = new C();
  const ac = new AbortController();
  let dark = false;
  let queue = Promise.resolve();
  det.addEventListener('change', () => {
    const locked = det.screenState === 'locked';
    if (locked === dark) return;
    dark = locked;
    queue = queue.then(async () => {
      try {
        if (locked) { await stopLive(); await darken(t); log('Computer locked: keyboard lights off.'); }
        else { await restore(t); log('Computer unlocked: keyboard lights back on.'); }
      } catch (e) { log(`Couldn't switch the lights after ${locked ? 'locking' : 'unlocking'}: ${(e as Error).message}`); }
    });
  });
  await det.start({ threshold: 60_000, signal: ac.signal });
  return () => ac.abort();
}
