import type { KeyDef, Layout } from '../devices/layouts/types';
import { keycapLabel, useOS } from '../core/platform';

interface Props {
  layout: Layout;
  classFor?: (d: KeyDef) => string;
  labelFor?: (d: KeyDef) => string | undefined;
  titleFor?: (d: KeyDef) => string | undefined;
  onKey?: (d: KeyDef) => void;
  /** Extra CSS custom properties per key; x/y are the key centre in 0–1 board coordinates. */
  varsFor?: (d: KeyDef, x: number, y: number) => string;
}

/** Renders a layout on a quarter-unit grid. Spacers have neither code nor label. */
export function KeyboardView({ layout, classFor, labelFor, titleFor, onKey, varsFor }: Props) {
  const os = useOS();
  return (
    <div class="kb" style={`--cols:${layout.units * 4}`} aria-label={`${layout.name} layout`}>
      {layout.rows.map((row, i) => { let u = 0; return (
        <div class="kb-row" key={i}>
          {row.map((d, j) => {
            const w = d.w ?? 1, x0 = u; u += w;
            const spacer = !d.code && !d.label;
            const cls = spacer ? 'gap' : ['key', d.round && 'round', d.silent && 'silent', classFor?.(d)].filter(Boolean).join(' ');
            let style = `grid-column: span ${Math.round(w * 4)}`;
            if (spacer) return <div key={j} class={cls} style={style} />;
            if (varsFor) style += ';' + varsFor(d, (x0 + w / 2) / layout.units, (i + .5) / layout.rows.length);
            const label = labelFor?.(d) ?? keycapLabel(d.code, d.label, os);
            // Keys with a blank cap (the space bar) still need a name for screen readers.
            const name = label ? undefined : d.code === 'Space' ? 'Space' : d.code;
            return onKey
              ? <button key={j} type="button" class={cls} style={style} title={titleFor?.(d)} aria-label={name} data-idx={d.idx} onClick={() => onKey(d)}>{label}</button>
              : <div key={j} class={cls} style={style} title={titleFor?.(d)} data-idx={d.idx}>{label}</div>;
          })}
        </div>
      ); })}
    </div>
  );
}
