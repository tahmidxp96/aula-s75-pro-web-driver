import { useEffect, useState } from 'preact/hooks';

export type OS = 'windows' | 'mac' | 'linux';
export const OS_NAMES: Record<OS, string> = { windows: 'Windows', mac: 'macOS', linux: 'Linux' };

export function detectOS(): OS {
  const nav = globalThis.navigator as (Navigator & { userAgentData?: { platform?: string } }) | undefined;
  const p = `${nav?.userAgentData?.platform ?? ''} ${nav?.platform ?? ''} ${nav?.userAgent ?? ''}`.toLowerCase();
  if (/mac|iphone|ipad/.test(p)) return 'mac';
  if (/linux|x11|cros|android/.test(p)) return 'linux';
  return 'windows';
}

const KEY = 'kbwd.os';
const listeners = new Set<(o: OS) => void>();
let current: OS = (() => {
  try { const v = localStorage.getItem(KEY); if (v === 'windows' || v === 'mac' || v === 'linux') return v; } catch {}
  return detectOS();
})();

export const getOS = () => current;
export function setOS(o: OS) {
  current = o;
  try { localStorage.setItem(KEY, o); } catch {}
  listeners.forEach((f) => f(o));
}

/** Re-renders when the user changes the OS selector. */
export function useOS(): OS {
  const [o, set] = useState(current);
  useEffect(() => { listeners.add(set); return () => void listeners.delete(set); }, []);
  return o;
}

/** Keycap legends for modifier keys, per OS. */
const MAC_KEYS: Record<string, string> = {
  MetaLeft: '⌘', MetaRight: '⌘', AltLeft: '⌥', AltRight: '⌥', ControlLeft: '⌃', ControlRight: '⌃',
};
export const keycapLabel = (code: string | undefined, label: string | undefined, os: OS) =>
  (os === 'mac' && code && MAC_KEYS[code]) || (os === 'linux' && code?.startsWith('Meta') ? 'Super' : label);

export const modNames = (os: OS) =>
  os === 'mac' ? ['⌃ Ctrl', '⇧ Shift', '⌥ Option', '⌘ Cmd'] : ['Ctrl', 'Shift', 'Alt', os === 'linux' ? 'Super' : 'Win'];
