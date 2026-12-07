import type { ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';

/** A page component whose code downloads the first time it is shown. */
export function lazyPage<P extends object>(load: () => Promise<ComponentType<P>>) {
  let loaded: ComponentType<P> | null = null;
  let pending: Promise<ComponentType<P>> | null = null;
  return function Lazy(props: P) {
    const [C, setC] = useState<ComponentType<P> | null>(() => loaded);
    const [err, setErr] = useState('');
    useEffect(() => {
      if (C) return;
      pending ??= load().then((c) => (loaded = c));
      pending.then((c) => setC(() => c)).catch((e) => { pending = null; setErr((e as Error).message); });
    }, []);
    if (err) return <p class="notice small" role="alert">Couldn't load this page ({err}). Check your connection and reload.</p>;
    if (!C) return <p class="muted small" role="status"><span class="spinner" aria-hidden="true" /> Loading…</p>;
    return <C {...props} />;
  };
}
