import { useEffect, useState } from 'preact/hooks';

/**
 * "Support" button for the project's SupportKori page, built in instead of loading
 * supportkori.com/widget.js. A remote script would run with this page's full access,
 * including the keyboard; here their page only runs in a cross-origin iframe, which can't
 * reach this page or WebHID. It is preloaded, hidden, once the app is idle, so it opens
 * instantly (see shouldPreload and SupportButton).
 * Same flow as their widget: the iframe gets this page's address so the payment gateway
 * can send the visitor back with ?sk_payment=<id>, and the panel reopens to show the result.
 */
export const SUPPORT_ID = 'tahmidxp96';
export const SUPPORT_PAGE = `https://www.supportkori.com/${SUPPORT_ID}`;
// www directly: supportkori.com answers with a redirect to www, which costs a round trip.
const BASE = 'https://www.supportkori.com';
const PAYMENT_ID = /^SKR-\d{10,17}-\d{1,4}$/;

/** Reads and removes ?sk_payment from the address; returns the payment id if it looks valid. */
export function takePaymentReturn(): string | null {
  try {
    const url = new URL(location.href);
    const id = url.searchParams.get('sk_payment');
    if (!url.searchParams.has('sk_payment')) return null;
    url.searchParams.delete('sk_payment');
    history.replaceState(null, '', url.href);
    return id && PAYMENT_ID.test(id) ? id : null;
  } catch { return null; }
}

export function supportFrameUrl(parent: string, paymentId: string | null) {
  return `${BASE}/widget/${encodeURIComponent(SUPPORT_ID)}?parent=${encodeURIComponent(parent)}`
    + (paymentId ? `&payment_id=${encodeURIComponent(paymentId)}` : '');
}

/** Delay after the app starts before preloading, so it never competes with the app itself. */
export const PRELOAD_DELAY_MS = 2000;

/**
 * Preload unless the browser asks to save data, the connection is 2G, or it is offline.
 * Then the panel loads when someone points at or opens the button instead.
 */
export function shouldPreload(nav: { onLine?: boolean; connection?: { saveData?: boolean; effectiveType?: string } }) {
  if (nav.onLine === false) return false;
  const c = nav.connection;
  return !(c?.saveData || /(^|-)2g$/.test(c?.effectiveType ?? ''));
}

const fromSupportKori = (origin: string) => { try { return /(^|\.)supportkori\.com$/.test(new URL(origin).hostname); } catch { return false; } };

export function SupportButton() {
  const [paymentId] = useState(takePaymentReturn);
  const [open, setOpen] = useState(!!paymentId);
  // The iframe is created hidden once the app is idle (the usual "preload iframe" approach
  // for widgets that must open instantly), or earlier if someone heads for the button
  // (pointer over it, keyboard focus or a touch). Once created it stays, so opening is
  // instant: SupportKori's own loading spinner has finished long before anyone clicks.
  const [mounted, setMounted] = useState(!!paymentId);
  const [ready, setReady] = useState(false);
  const warm = () => setMounted(true);

  useEffect(() => {
    if (mounted || !shouldPreload(navigator as Parameters<typeof shouldPreload>[0])) return;
    const w = window as Window & { requestIdleCallback?: (fn: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    let idle: number | undefined;
    const t = setTimeout(() => {
      if (w.requestIdleCallback) idle = w.requestIdleCallback(warm, { timeout: 3000 }); else warm();
    }, PRELOAD_DELAY_MS);
    return () => { clearTimeout(t); if (idle !== undefined) w.cancelIdleCallback?.(idle); };
  }, []);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => { if (e.data === 'close-sk-widget' && fromSupportKori(e.origin)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    addEventListener('message', onMsg); addEventListener('keydown', onKey);
    return () => { removeEventListener('message', onMsg); removeEventListener('keydown', onKey); };
  }, []);

  const toggle = () => { setMounted(true); setOpen(!open); };
  // Only the page address goes to SupportKori: no query string or hash.
  const parent = location.origin + location.pathname;

  return (
    <>
      <button class="support-btn" aria-expanded={open} aria-controls="support-panel" onClick={toggle} title="Support tahmidxp96 on SupportKori"
        onPointerEnter={warm} onFocus={warm} onTouchStart={warm}>
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M18 8h1a4 4 0 0 1 0 8h-1" /><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" /><path d="M6 1v3M10 1v3M14 1v3" />
        </svg>
        <span class="long">support</span>
      </button>
      {mounted && (
        <div id="support-panel" class={`support-panel${open ? ' open' : ''}${ready ? ' ready' : ''}`} role="dialog" aria-label="Support tahmidxp96" aria-hidden={!open}
          aria-busy={!ready}>
          {/* Shown until SupportKori's page has loaded, instead of a blank white frame. */}
          {!ready && <div class="support-loading" role="status"><span class="spinner" />Loading SupportKori…</div>}
          {/* Sandboxed to what a payment needs: its own scripts and cookies, forms, the gateway's
              popups, and sending you back to this page after paying (only after a click).
              allow-scripts with allow-same-origin is only unsafe for a same-origin frame, which
              could lift its own sandbox; this frame is supportkori.com, a different origin. */}
          <iframe src={supportFrameUrl(parent, paymentId)} title="Support tahmidxp96 on SupportKori" referrerpolicy="strict-origin-when-cross-origin"
            onLoad={() => setReady(true)}
            // oxlint-disable-next-line react/iframe-missing-sandbox
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation" />
          <div class="support-foot row">
            <a class="small" href={SUPPORT_PAGE} target="_blank" rel="noopener noreferrer">Open in a new tab</a>
            <span class="spacer" />
            <button class="ghost small" onClick={() => setOpen(false)}>Close</button>
          </div>
        </div>
      )}
    </>
  );
}
