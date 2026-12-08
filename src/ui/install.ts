import { useEffect, useState } from 'preact/hooks';

// Chrome and Edge fire beforeinstallprompt when the page can be installed as an app.
// We keep the event so an "Install app" button can show the browser's own prompt.
interface InstallEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
let deferred: InstallEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((f) => f());

export const isInstalled = () => matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: window-controls-overlay)').matches;

// A new deploy installs in the background and waits; this is the waiting worker.
let waiting: ServiceWorker | null = null;
let registration: ServiceWorkerRegistration | null = null;

/** How long to wait for the new version to take over before reloading anyway. */
export const RELOAD_FALLBACK_MS = 4000;

/**
 * What the Reload button does. It asks the worker waiting *now* to take over; the one seen
 * earlier may be gone (a newer deploy replaced it) or already active (Reload was pressed in
 * another window of the app). With nothing waiting, the new version is already running, so
 * reload straight away. Otherwise reload after a few seconds even if the switch never comes.
 */
export function reloadToUpdate(reg: { waiting: ServiceWorker | null } | null, reload: () => void,
  later: (fn: () => void, ms: number) => unknown = setTimeout) {
  const w = reg?.waiting;
  if (!w) { reload(); return null; }
  w.postMessage('activate-update');
  return later(reload, RELOAD_FALLBACK_MS);
}

export function startInstall() {
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e as InstallEvent; notify(); });
  addEventListener('appinstalled', () => { deferred = null; notify(); });
  // Register the offline cache in production builds only; the dev server serves no sw.js.
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('./sw.js').then((reg) => {
    registration = reg;
    // A worker that is waiting while this page is already controlled is an update. (On a
    // first visit the page gains a controller only after the first worker activates, so
    // checking here, not once at load, also catches updates in a tab left open since then.)
    const found = (w: ServiceWorker | null) => { if (w && navigator.serviceWorker.controller) { waiting = w; notify(); } };
    found(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => { if (w.state === 'installed') found(w); });
    });
    // Look for a new deploy every 30 minutes and whenever the window regains focus.
    setInterval(() => reg.update().catch(() => {}), 30 * 60 * 1000);
    addEventListener('focus', () => reg.update().catch(() => {}));
  }).catch(() => {});
  // Reload once the new worker takes over, but only after the user asked for it. When another
  // window starts the new version, this one keeps its banner; its Reload then reloads at once.
  let asked = false;
  let fallback: ReturnType<typeof setTimeout> | null = null;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!asked) return;
    if (fallback) clearTimeout(fallback);
    location.reload();
  });
  applyUpdate = () => {
    asked = true;
    if (fallback) clearTimeout(fallback);
    fallback = reloadToUpdate(registration, () => location.reload()) as ReturnType<typeof setTimeout> | null;
  };
}

let applyUpdate = () => {};

/** True when a new version is downloaded and waiting for a reload. */
export function useUpdate() {
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick((n) => n + 1); listeners.add(f); return () => { listeners.delete(f); }; }, []);
  return { ready: !!waiting, apply: () => applyUpdate() };
}

/** 'ready' when the browser offers an install prompt, 'installed' inside the app window. */
export function useInstall() {
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick((n) => n + 1); listeners.add(f); return () => { listeners.delete(f); }; }, []);
  const state: 'installed' | 'ready' | 'unavailable' = isInstalled() ? 'installed' : deferred ? 'ready' : 'unavailable';
  const install = async () => { if (!deferred) return; await deferred.prompt(); await deferred.userChoice; deferred = null; notify(); };
  return { state, install };
}
