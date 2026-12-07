import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';

// Tips mode: a header switch that shows a short how-to at the top of each page and
// small "?" bubbles next to the main controls. On by default for new visitors; the
// choice is remembered in this browser.
const KEY = 'kbwd.tips';
let on = (() => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } })();
const subs = new Set<() => void>();

export function setTips(v: boolean) {
  on = v;
  try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch {}
  subs.forEach((f) => f());
}

export function useTips() {
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick((n) => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
  return on;
}

export function TipsToggle() {
  const v = useTips();
  return (
    <button class={`tips-toggle${v ? ' on' : ''}`} aria-pressed={v} aria-label="Tips" onClick={() => setTips(!v)}
      title={v ? 'Hide tips' : 'Show tips that explain each page'}>
      <span class="tips-dot" aria-hidden="true">?</span><span class="long">tips</span>
    </button>
  );
}

/** How-to steps shown under a page title while tips are on. */
export function PageTips({ steps }: { steps: readonly string[] }) {
  if (!useTips() || !steps.length) return null;
  return (
    <aside class="page-tips" aria-label="How this page works">
      <ol>{steps.map((s) => <li key={s}>{s}</li>)}</ol>
      <button class="x" onClick={() => setTips(false)}>Hide tips</button>
    </aside>
  );
}

/** A small "?" that explains the control next to it. Hover, focus or tap to open; Esc closes. */
export function Tip({ children, label }: { children: ComponentChildren; /** Names what the bubble explains, e.g. "About macros". */ label: string }) {
  const visible = useTips();
  const [open, setOpen] = useState(false);
  const bubble = useRef<HTMLSpanElement>(null);
  const id = useRef(`tip-${Math.random().toString(36).slice(2, 8)}`).current;

  // Keep the bubble inside the window.
  useLayoutEffect(() => {
    const b = bubble.current;
    if (!open || !b) return;
    b.style.setProperty('--dx', '0px');
    const r = b.getBoundingClientRect(), pad = 8;
    const dx = r.left < pad ? pad - r.left : r.right > innerWidth - pad ? innerWidth - pad - r.right : 0;
    b.style.setProperty('--dx', `${dx}px`);
  }, [open]);

  if (!visible) return null;
  return (
    <span class="tip" onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(true)} onPointerLeave={(e) => e.pointerType === 'mouse' && setOpen(false)}>
      <button type="button" class="tip-btn" aria-label={label} aria-describedby={open ? id : undefined} aria-expanded={open}
        onClick={() => setOpen(true)} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}
        onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}>?</button>
      {open && <span class="tip-bubble" role="tooltip" id={id} ref={bubble}>{children}</span>}
    </span>
  );
}
