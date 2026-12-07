import type { Macro } from '../protocol/s75pro/macros';

export function loadJson<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem(key); return v ? { ...fallback, ...JSON.parse(v) } : fallback; } catch { return fallback; }
}
export function saveJson(key: string, v: unknown) { try { localStorage.setItem(key, JSON.stringify(v)); } catch {} }

const MACROS = 'kbwd.macros';
export const loadMacros = (): Macro[] => { try { return JSON.parse(localStorage.getItem(MACROS) ?? '[]'); } catch { return []; } };
export const saveMacros = (m: Macro[]) => saveJson(MACROS, m);
