import { beforeEach, describe, expect, it } from 'vitest';
import { loadJson, saveJson } from '../src/ui/storage';

const mem = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => { mem.set(k, String(v)); },
  removeItem: (k: string) => { mem.delete(k); },
};

describe('loadJson', () => {
  beforeEach(() => mem.clear());
  it('returns saved strings as they are', () => {
    saveJson('k', 'file');
    expect(loadJson('k', 'builtin')).toBe('file');
  });
  it('fills new fields into saved objects', () => {
    saveJson('k', { a: 5 });
    expect(loadJson('k', { a: 1, b: 2 })).toEqual({ a: 5, b: 2 });
  });
  it('falls back when the saved type is wrong or missing', () => {
    saveJson('k', [1, 2]);
    expect(loadJson('k', { a: 1 })).toEqual({ a: 1 });
    expect(loadJson('k', 'x')).toBe('x');
    expect(loadJson('missing', false)).toBe(false);
    saveJson('b', true);
    expect(loadJson('b', false)).toBe(true);
  });
});
