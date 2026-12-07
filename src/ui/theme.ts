/** Appearance: Auto follows the system (live), or the person picks Light or Dark. */
export type ThemePref = 'auto' | 'light' | 'dark';
const KEY = 'kbwd.theme';
const media = matchMedia('(prefers-color-scheme: dark)');

export function getThemePref(): ThemePref {
  try { const v = localStorage.getItem(KEY); return v === 'light' || v === 'dark' ? v : 'auto'; } catch { return 'auto'; }
}
const resolve = (p: ThemePref) => (p === 'dark' || (p === 'auto' && media.matches) ? 'dark' : 'light');

function apply(p: ThemePref) {
  const t = resolve(p);
  if (document.documentElement.dataset.theme === t) return false;
  document.documentElement.dataset.theme = t;
  document.querySelector<HTMLMetaElement>('meta[name=theme-color]')?.setAttribute('content', t === 'dark' ? '#101010' : '#ffffff');
  return true;
}

/**
 * Saves the choice and switches. When the appearance actually changes and
 * motion is allowed, the new theme spreads in a circle from the point the
 * person clicked (a View Transition; browsers without it just switch).
 */
export function setThemePref(p: ThemePref, from?: { x: number; y: number }) {
  try { p === 'auto' ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, p); } catch {}
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
  if (resolve(p) === document.documentElement.dataset.theme) return;
  if (!doc.startViewTransition || !from || matchMedia('(prefers-reduced-motion: reduce)').matches) { apply(p); return; }
  const r = Math.hypot(Math.max(from.x, innerWidth - from.x), Math.max(from.y, innerHeight - from.y));
  doc.startViewTransition(() => { apply(p); }).ready.then(() => {
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${from.x}px ${from.y}px)`, `circle(${r}px at ${from.x}px ${from.y}px)`] },
      { duration: 480, easing: 'cubic-bezier(.2, .7, .2, 1)', pseudoElement: '::view-transition-new(root)' },
    );
  }).catch(() => {});
}

/** Keeps Auto in step with the system while the page is open. */
export function watchSystemTheme() {
  apply(getThemePref());
  media.addEventListener('change', () => { if (getThemePref() === 'auto') apply('auto'); });
}
