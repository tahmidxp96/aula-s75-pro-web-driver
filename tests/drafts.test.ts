import { beforeEach, describe, expect, it } from 'vitest';
import { draft, onDraftsChange, unsentTabs } from '../src/core/drafts';

// The test environment is Node, so give the module a small in-memory localStorage.
const mem = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => { mem.set(k, String(v)); },
  removeItem: (k: string) => { mem.delete(k); },
};

interface S { a: number; b: string }
const DEF: S = { a: 1, b: 'x' };
const norm = (r: unknown): S => ({ ...DEF, ...(r && typeof r === 'object' ? r : {}) });
const one = draft<S>('t1', 'd1', 's1', () => DEF, norm);
const two = draft<{ base: number; fn: number }>('t2', 'd2', 's2', () => ({ base: 0, fn: 0 }));

describe('drafts', () => {
  beforeEach(() => mem.clear());

  it('starts clean, with the default', () => {
    expect(one.load()).toEqual(DEF);
    expect(one.dirty()).toBe(false);
    expect(unsentTabs().size).toBe(0);
  });

  it('marks a tab when its draft differs from what was sent', () => {
    one.save({ a: 2, b: 'x' });
    expect(one.dirty()).toBe(true);
    expect([...unsentTabs()]).toEqual(['t1']);
    one.markSent({ a: 2, b: 'x' });
    expect(one.dirty()).toBe(false);
    expect(unsentTabs().has('t1')).toBe(false);
  });

  it('treats a saved copy equal to the default as clean', () => {
    one.save({ b: 'x', a: 1 } as S); // same meaning, different key order
    expect(one.dirty()).toBe(false);
  });

  it('falls back to the sent copy when there is no draft (older saves)', () => {
    mem.set('s1', JSON.stringify({ a: 5 }));
    expect(one.load()).toEqual({ a: 5, b: 'x' });
    expect(one.dirty()).toBe(false);
  });

  it('can keep other unsent edits when part of the draft is sent', () => {
    two.save({ base: 1, fn: 2 });
    two.markSent({ base: 1, fn: 0 }, { base: 1, fn: 2 }); // only the base layer was written
    expect(two.load()).toEqual({ base: 1, fn: 2 });
    expect(two.dirty()).toBe(true);
  });

  it('ignores unreadable storage', () => {
    mem.set('d1', '{not json');
    expect(one.load()).toEqual(DEF);
  });

  it('tells listeners about changes', () => {
    let n = 0;
    const off = onDraftsChange(() => { n++; });
    one.save({ a: 3, b: 'y' });
    one.markSent({ a: 3, b: 'y' });
    off();
    one.save({ a: 4, b: 'y' });
    expect(n).toBe(2);
  });
});
