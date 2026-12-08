import { hexColor, type Lighting } from '../protocol/s75pro/lighting';

export interface KeyLight { color: string; rainbow: boolean; off: boolean }

/**
 * The lighting last applied from this browser, for decoration (the nav glow, the
 * power-on sweep). Null when nothing has been applied yet.
 */
export function keyLight(): KeyLight | null {
  try {
    const raw = localStorage.getItem('kbwd.lighting');
    if (!raw) return null;
    const l = JSON.parse(raw) as Partial<Lighting>;
    const c = Array.isArray(l.color) && l.color.length === 3 && l.color.every((v) => typeof v === 'number') ? l.color : [255, 255, 255];
    return { color: hexColor(c), rainbow: !!l.rainbow || l.mode === 6 || l.mode === 12, off: l.mode === 0 };
  } catch { return null; }
}
