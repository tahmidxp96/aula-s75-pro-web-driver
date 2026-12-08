import { useEffect, useState } from 'preact/hooks';

// Browser shortcuts (Ctrl+W, ⌘T, Ctrl+Tab…) normally go to the browser, in a tab and in the
// installed app alike. In full screen, the Keyboard Lock API (Chrome, Edge, Opera) hands
// them to the page instead, so the key tester and macro recorder can see them.
// Leaving: hold Esc (the browser shows how).

interface KeyboardLock { lock?: () => Promise<void>; unlock?: () => void }
const kb = () => (navigator as Navigator & { keyboard?: KeyboardLock }).keyboard;

export const canCaptureShortcuts = () => typeof document !== 'undefined' && !!document.documentElement.requestFullscreen && !!kb()?.lock;

export async function enterCapture(el: Element) {
  await el.requestFullscreen();
  await kb()?.lock?.().catch(() => {});
}
export async function exitCapture() {
  kb()?.unlock?.();
  if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
}

/** True while some element is full screen (and shortcuts are captured). */
export function useFullscreen() {
  const [on, setOn] = useState(() => typeof document !== 'undefined' && !!document.fullscreenElement);
  useEffect(() => {
    const f = () => { setOn(!!document.fullscreenElement); if (!document.fullscreenElement) kb()?.unlock?.(); };
    document.addEventListener('fullscreenchange', f);
    return () => document.removeEventListener('fullscreenchange', f);
  }, []);
  return on;
}
