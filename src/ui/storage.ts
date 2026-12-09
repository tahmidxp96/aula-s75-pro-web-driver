import { parseMacros, type Macro } from '../protocol/s75pro/macros';
import { parseKeymap, type Keymap, type Layer } from '../protocol/s75pro/keymap';
import { draft } from '../core/drafts';
import { DEFAULT_LIGHTING, LIGHT_MAX, parseLighting, type Lighting } from '../protocol/s75pro/lighting';
import { parseKeyColors, type KeyColors } from '../protocol/s75pro/perkey';
import { DEFAULT_SETTINGS, parseSettings, type Settings } from '../protocol/s75pro/settings';
import { S75PRO } from '../devices/layouts/s75pro';
import { keyPositions } from '../devices/layouts/positions';

export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const v = JSON.parse(raw);
    // Objects pick up fields added since they were saved; strings, numbers and lists come back as they are.
    const obj = (x: unknown) => typeof x === 'object' && x !== null && !Array.isArray(x);
    if (obj(fallback)) return obj(v) ? { ...fallback, ...v } : fallback;
    return typeof v === typeof fallback && Array.isArray(v) === Array.isArray(fallback) ? v : fallback;
  } catch { return fallback; }
}
export function saveJson(key: string, v: unknown) { try { localStorage.setItem(key, JSON.stringify(v)); } catch {} }

// kbwd.macros is the draft (saved on every change); kbwd.macros.sent is what was last written.
export const macroStore = draft<Macro[]>('macros', 'kbwd.macros', 'kbwd.macros.sent', () => [], parseMacros);
export const loadMacros = (): Macro[] => macroStore.load();
export const saveMacros = (m: Macro[]) => macroStore.save(m);

// kbwd.keymap holds what was last written; the draft keeps edits across tabs and reloads.
// Shared by Keymap and the Mac-layout remap in Settings, which both write the keymap.
export type SavedKeymap = Record<Layer, Keymap>;
export const keymapStore = draft<SavedKeymap>('keymap', 'kbwd.keymap.draft', 'kbwd.keymap', () => ({ base: {}, fn: {} }),
  (r) => { const o = (r && typeof r === 'object' ? r : {}) as Record<string, unknown>; return { base: parseKeymap(o.base).map, fn: parseKeymap(o.fn).map }; });

// kbwd.lighting holds what was last applied; the draft keeps edits across tabs and reloads.
export const lightingStore = draft<Lighting>('lighting', 'kbwd.lighting.draft', 'kbwd.lighting', () => DEFAULT_LIGHTING, parseLighting);

// kbwd.settings holds what was last applied; the draft keeps edits across tabs and reloads.
export const settingsStore = draft<Settings>('settings', 'kbwd.settings.draft', 'kbwd.settings', () => DEFAULT_SETTINGS, parseSettings);

export interface PerKeySaved { colors: KeyColors; brightness: number }
/** A rainbow across the board, the per-key editor's starting point. */
export function rainbowColors(): KeyColors {
  const out: KeyColors = {};
  for (const k of keyPositions(S75PRO)) {
    const h = k.x * 330, f = (n: number) => { const q = (n + h / 30) % 12; return 0.5 - 0.5 * Math.max(-1, Math.min(q - 3, 9 - q, 1)); };
    out[k.idx] = [f(0), f(8), f(4)].map((v) => Math.round(v * 255)) as [number, number, number];
  }
  return out;
}
function normPerKey(v: unknown): PerKeySaved {
  const o = (v && typeof v === 'object' ? v : {}) as { colors?: unknown; brightness?: unknown };
  const br = o.brightness;
  return { colors: parseKeyColors(o.colors), brightness: Number.isInteger(br) ? Math.min(LIGHT_MAX, Math.max(0, br as number)) : LIGHT_MAX };
}
// kbwd.perKey is the draft (saved on every stroke); kbwd.perKey.sent is what was last applied.
export const perKeyStore = draft<PerKeySaved>('lighting', 'kbwd.perKey', 'kbwd.perKey.sent', () => ({ colors: rainbowColors(), brightness: LIGHT_MAX }), normPerKey);
