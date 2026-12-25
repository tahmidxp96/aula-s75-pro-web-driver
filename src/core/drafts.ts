/**
 * Edits that haven't been sent to the keyboard yet.
 *
 * Each editor keeps two copies in localStorage: the draft (saved on every change, so
 * switching tabs or reloading keeps your work) and the last copy sent to the keyboard.
 * A tab has unsent changes when any of its drafts differs from what was sent. This works
 * whether or not the editor is on screen, so the sidebar can show a dot on every tab.
 */

type Check = { tab: string; dirty: () => boolean };
const checks: Check[] = [];
const subs = new Set<() => void>();

const changed = () => subs.forEach((f) => f());

export function onDraftsChange(fn: () => void) { subs.add(fn); return () => { subs.delete(fn); }; }

/** Tabs that have at least one editor with unsent changes. */
export function unsentTabs(): Set<string> {
  const out = new Set<string>();
  for (const c of checks) { try { if (c.dirty()) out.add(c.tab); } catch {} }
  return out;
}

export interface Draft<T> {
  /** The draft if there is one, else what was last sent, else the default. */
  load(): T;
  /** What was last sent to the keyboard from this browser, else the default. */
  sent(): T;
  /** False until something has been sent from this browser, when sent() is only the default. */
  everSent(): boolean;
  save(v: T): void;
  /** Call after a successful write: the sent copy becomes v, and the draft becomes draftV (default v). */
  markSent(v: T, draftV?: T): void;
  dirty(): boolean;
  /** Turns untrusted JSON (a profile or backup) into a value, the same way stored copies are read. */
  parse(raw: unknown): T;
}

/**
 * norm turns stored JSON back into a value (filling defaults, dropping junk) so that
 * two copies with the same meaning compare equal.
 */
export function draft<T>(tab: string, draftKey: string, sentKey: string, fallback: () => T, norm: (raw: unknown) => T = (r) => r as T): Draft<T> {
  const read = (key: string): T | null => {
    try { const s = localStorage.getItem(key); return s == null ? null : norm(JSON.parse(s)); } catch { return null; }
  };
  const write = (key: string, v: T) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch {} };
  const d: Draft<T> = {
    load: () => read(draftKey) ?? read(sentKey) ?? fallback(),
    sent: () => read(sentKey) ?? fallback(),
    everSent: () => read(sentKey) !== null,
    save: (v) => { write(draftKey, v); changed(); },
    markSent: (v, draftV = v) => { write(sentKey, v); write(draftKey, draftV); changed(); },
    dirty: () => JSON.stringify(d.load()) !== JSON.stringify(d.sent()),
    parse: norm,
  };
  checks.push({ tab, dirty: d.dirty });
  return d;
}
