import type { KeyDef, Layout } from './types';

export interface KeyPos { idx: number; def: KeyDef; x: number; y: number; row: number }

/** Every key with a firmware index, with its centre in 0–1 board coordinates (same maths as KeyboardView). */
export function keyPositions(layout: Layout): KeyPos[] {
  const out: KeyPos[] = [];
  layout.rows.forEach((row, r) => {
    let u = 0;
    for (const d of row) {
      const w = d.w ?? 1;
      if (d.idx !== undefined) out.push({ idx: d.idx, def: d, x: (u + w / 2) / layout.units, y: (r + 0.5) / layout.rows.length, row: r });
      u += w;
    }
  });
  return out;
}
