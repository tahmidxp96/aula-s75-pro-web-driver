import { useEffect, useState } from 'preact/hooks';

/** Accepts #rgb or #rrggbb, with or without '#'. Returns lower-case #rrggbb or null. */
export function normalizeHex(v: string): string | null {
  const m = v.trim().replace(/^#/, '').toLowerCase();
  if (/^[0-9a-f]{6}$/.test(m)) return '#' + m;
  if (/^[0-9a-f]{3}$/.test(m)) return '#' + [...m].map((c) => c + c).join('');
  return null;
}

interface Props { value: string; onChange: (hex: string) => void; disabled?: boolean; label: string }

/** Swatch picker plus an editable hex code; the code commits once it's a valid colour. */
export function ColorField({ value, onChange, disabled, label }: Props) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  const bad = normalizeHex(text) === null;
  return (
    <span class="color-field">
      <input type="color" value={value} disabled={disabled} aria-label={`${label} picker`}
        onInput={(e) => onChange((e.target as HTMLInputElement).value)} />
      <input class={`text hex${bad ? ' invalid' : ''}`} value={text} disabled={disabled} spellcheck={false} maxLength={7}
        aria-label={`${label} hex code`} aria-invalid={bad}
        onInput={(e) => { const v = (e.target as HTMLInputElement).value; setText(v); const h = normalizeHex(v); if (h) onChange(h); }}
        onBlur={() => setText(value)} />
    </span>
  );
}
