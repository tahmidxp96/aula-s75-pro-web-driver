import type { ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';

/** A lazily loaded page component, plus a way to fetch its code ahead of time. */
export type LazyPage<P extends object> = ((props: P) => preact.JSX.Element) & { preload(): Promise<unknown> };

/**
 * A page component whose code downloads the first time it is shown, or earlier through
 * preload(). Once the code is in, the page renders straight away with no loading step.
 */
export function lazyPage<P extends object>(load: () => Promise<ComponentType<P>>): LazyPage<P> {
  let loaded: ComponentType<P> | null = null;
  let pending: Promise<ComponentType<P>> | null = null;
  const get = () => (pending ??= load().then((c) => (loaded = c)).catch((e) => { pending = null; throw e; }));
  function Lazy(props: P) {
    const [C, setC] = useState<ComponentType<P> | null>(() => loaded);
    const [err, setErr] = useState('');
    useEffect(() => {
      if (C) return;
      get().then((c) => setC(() => c)).catch((e) => setErr((e as Error).message));
    }, []);
    if (err) return <p class="notice small" role="alert">Couldn't load this page ({err}). Check your connection and reload.</p>;
    if (!C) return <p class="muted small" role="status"><span class="spinner" aria-hidden="true" /> Loading…</p>;
    return <C {...props} />;
  }
  // A failed preload is forgotten, so the page tries again (and can show the error) when opened.
  return Object.assign(Lazy, { preload: () => get().catch(() => undefined) });
}
