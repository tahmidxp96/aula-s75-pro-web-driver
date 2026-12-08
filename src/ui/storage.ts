import type { Macro } from '../protocol/s75pro/macros';
import type { Keymap, Layer } from '../protocol/s75pro/keymap';
import { draft } from '../core/drafts';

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
export const macroStore = draft<Macro[]>('macros', 'kbwd.macros', 'kbwd.macros.sent', () => [], (r) => (Array.isArray(r) ? r : []));
export const loadMacros = (): Macro[] => macroStore.load();
export const saveMacros = (m: Macro[]) => macroStore.save(m);

// kbwd.keymap holds what was last written; the draft keeps edits across tabs and reloads.
// Shared by Keymap and the Mac-layout remap in Settings, which both write the keymap.
export type SavedKeymap = Record<Layer, Keymap>;
export const keymapStore = draft<SavedKeymap>('keymap', 'kbwd.keymap.draft', 'kbwd.keymap', () => ({ base: {}, fn: {} }),
  (r) => ({ base: {}, fn: {}, ...(r && typeof r === 'object' ? r : {}) }));
