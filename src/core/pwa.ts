// Things only an installed app (or a page that can become one) can do: open a tab from a
// dock shortcut, receive pictures opened from the file manager, badge the app icon, and
// keep its saved data from being cleared. Everything degrades to nothing in a plain tab.

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((f) => f());
export const onPwaChange = (fn: () => void) => { listeners.add(fn); return () => void listeners.delete(fn); };

let wantedTab: string | null = null;
let pendingImage: File | null = null;

/** Tab asked for in the address (?tab=screen), used by dock shortcuts and opened files. */
export const tabFromUrl = (href = location.href) => new URL(href).searchParams.get('tab');

/** Takes the tab a launch asked for, once. */
export function takeWantedTab() { const t = wantedTab; wantedTab = null; return t; }
/** Takes a picture opened from the file manager, once. */
export function takePendingImage() { const f = pendingImage; pendingImage = null; return f; }

interface LaunchParams { targetURL?: string; files: FileSystemFileHandle[] }
interface LaunchQueue { setConsumer(fn: (p: LaunchParams) => void): void }

/** Listens for launches: a dock shortcut or a file opened with the app (installed app only). */
export function startLaunchHandling() {
  const lq = (window as unknown as { launchQueue?: LaunchQueue }).launchQueue;
  if (!lq) return;
  lq.setConsumer(async (p) => {
    if (p.targetURL) wantedTab = tabFromUrl(p.targetURL);
    const handle = p.files?.[0];
    if (handle) {
      try { pendingImage = await handle.getFile(); wantedTab = 'screen'; } catch { /* file gone or unreadable */ }
    }
    notify();
  });
}

type BadgeNav = Navigator & { setAppBadge?: (n?: number) => Promise<void>; clearAppBadge?: () => Promise<void> };

/** Puts the battery level on the app icon when it's low (≤ 20 %), clears it otherwise. */
export function batteryBadge(level: number | null) {
  const n = navigator as BadgeNav;
  if (!n.setAppBadge || !n.clearAppBadge) return;
  (level !== null && level <= 20 ? n.setAppBadge(level) : n.clearAppBadge()).catch(() => {});
}

/** Asks the browser not to clear this app's saved data under storage pressure. Chrome decides without a prompt. */
export async function keepData(): Promise<boolean> {
  try { return (await navigator.storage?.persist?.()) ?? false; } catch { return false; }
}
export async function dataKept(): Promise<boolean> {
  try { return (await navigator.storage?.persisted?.()) ?? false; } catch { return false; }
}

// Long jobs (live lighting, screen uploads) ask the browser to confirm before the page is
// closed or reloaded, so the job isn't cut off by accident.
const busy = new Set<string>();
if (typeof addEventListener === 'function') addEventListener('beforeunload', (e) => { if (busy.size) e.preventDefault(); });
export function setBusy(job: string, on: boolean) { if (on) busy.add(job); else busy.delete(job); }
