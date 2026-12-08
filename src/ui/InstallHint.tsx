import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { useInstall } from './install';
import { Icon } from './icons';

const key = (id: string) => `kbwd.hint.${id}`;

/**
 * A suggestion to install the app, for features that work better in their own window.
 * Shown only when the browser can install right now, never inside the installed app,
 * and never again once dismissed. The feature works the same either way.
 */
export function InstallHint({ id, children }: { id: string; children: ComponentChildren }) {
  const { state, install } = useInstall();
  const [hidden, setHidden] = useState(() => { try { return localStorage.getItem(key(id)) === '1'; } catch { return false; } });
  if (state !== 'ready' || hidden) return null;
  const dismiss = () => { setHidden(true); try { localStorage.setItem(key(id), '1'); } catch {} };
  return (
    <aside class="install-hint small" aria-label="Suggestion">
      <Icon name="download" size={16} />
      <span>{children}</span>
      <span class="row">
        <button class="primary" onClick={install}>Install app</button>
        <button onClick={dismiss}>Not now</button>
      </span>
    </aside>
  );
}
