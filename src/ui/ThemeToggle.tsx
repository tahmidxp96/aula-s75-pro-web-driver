import { useState } from 'preact/hooks';
import { getThemePref, setThemePref, type ThemePref } from './theme';
import { Icon } from './icons';

const OPTIONS: { id: ThemePref; label: string }[] = [
  { id: 'auto', label: 'Auto (follow system)' },
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
];

/** Header appearance switch: Auto / Light / Dark. */
export function ThemeToggle() {
  const [pref, setPref] = useState<ThemePref>(getThemePref);
  const pick = (id: ThemePref, e: MouseEvent) => {
    setPref(id);
    const b = (e.currentTarget as HTMLElement).getBoundingClientRect();
    // Keyboard activation reports 0,0: start the reveal from the button instead.
    setThemePref(id, { x: b.left + b.width / 2, y: b.top + b.height / 2 });
  };
  const onKey = (e: KeyboardEvent) => {
    const i = OPTIONS.findIndex((o) => o.id === pref);
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = OPTIONS[(i + d + OPTIONS.length) % OPTIONS.length];
    const el = (e.currentTarget as HTMLElement).querySelector<HTMLButtonElement>(`[data-id=${next.id}]`);
    el?.focus(); el?.click();
  };
  return (
    <div class="theme" role="radiogroup" aria-label="Appearance" onKeyDown={onKey}>
      {OPTIONS.map((o) => (
        <button key={o.id} data-id={o.id} role="radio" aria-checked={pref === o.id} aria-label={o.label} title={o.label}
          tabIndex={pref === o.id ? 0 : -1} onClick={(e) => pick(o.id, e)}>
          <Icon name={o.id === 'auto' ? 'contrast' : o.id === 'light' ? 'sun' : 'moon'} size={16} />
        </button>
      ))}
    </div>
  );
}
