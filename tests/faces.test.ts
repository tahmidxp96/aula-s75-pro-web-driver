import { describe, expect, it } from 'vitest';
import { FACE_SAMPLES } from '../src/media/faces';
import { kick, keys, pop, spring, blink } from '../src/media/faceKit';
import type { G } from '../src/media/samples';

/** A stand-in 2D context that records every call and property write as text. */
function recorder() {
  const log: string[] = [];
  const grad = { addColorStop: (o: number, c: string) => log.push(`stop ${o} ${c}`) };
  const target: Record<string, unknown> = {
    createLinearGradient: (...a: number[]) => { log.push(`lin ${a.join(' ')}`); return grad; },
    createRadialGradient: (...a: number[]) => { log.push(`rad ${a.join(' ')}`); return grad; },
    getImageData: () => ({}),
  };
  const g = new Proxy(target, {
    get: (o, k) => (k in o ? o[k as string] : (...a: unknown[]) => { log.push(`${String(k)} ${a.map(String).join(' ')}`); }),
    set: (_o, k, v) => { log.push(`${String(k)}=${String(v)}`); return true; },
  }) as unknown as G;
  return { g, log };
}

const NUM = /-?\d*\.?\d+(?:e-?\d+)?/g;
/** Same drawing, allowing a pixel or so of drift in coordinates and a few percent in alpha. */
const HEX = /#[0-9a-f]{3,8}\b/gi;
function close(a: string, b: string) {
  if ((a.match(HEX) ?? []).join() !== (b.match(HEX) ?? []).join()) return false;
  a = a.replace(HEX, '#'); b = b.replace(HEX, '#');
  if (a.replace(NUM, '#') !== b.replace(NUM, '#')) return false;
  const x = a.match(NUM) ?? [], y = b.match(NUM) ?? [];
  return x.every((v, i) => { const p = +v, q = +y[i]; return Math.abs(p - q) <= (Math.abs(p) <= 1 && Math.abs(q) <= 1 ? .08 : 1.6); });
}

describe('face animations', () => {
  it('has 42 faces with unique ids, within what uploads reliably', () => {
    expect(FACE_SAMPLES).toHaveLength(42);
    expect(new Set(FACE_SAMPLES.map((s) => s.id)).size).toBe(42);
    for (const s of FACE_SAMPLES) {
      expect(s.frames, s.id).toBeGreaterThanOrEqual(40);
      expect(s.frames, s.id).toBeLessThanOrEqual(72); // half the keyboard's 141: quick, dependable uploads
      expect(s.delayMs % 2, s.id).toBe(0); // the header stores delay / 2
      expect(s.frames * s.delayMs, s.id).toBeGreaterThanOrEqual(3000); // slow enough to read
    }
  });

  it.each(FACE_SAMPLES.map((s) => [s.id, s] as const))('%s loops without a jump', (_id, s) => {
    const a = recorder(), b = recorder();
    s.draw(a.g, 0); s.draw(b.g, 1);
    expect(b.log.length).toBe(a.log.length);
    const bad = a.log.findIndex((l, i) => !close(l, b.log[i]));
    expect(bad === -1 ? '' : `${a.log[bad]}  ≠  ${b.log[bad]}`).toBe('');
  });
});

describe('motion kit', () => {
  it('springs overshoot and land exactly', () => {
    expect(spring(0)).toBe(0); expect(spring(1)).toBe(1);
    expect(Math.max(...Array.from({ length: 100 }, (_, i) => spring(i / 100)))).toBeGreaterThan(1.1);
  });
  it('pop anticipates, overshoots, and is zero outside its window', () => {
    const v = Array.from({ length: 1000 }, (_, i) => pop(i / 1000, .2, .4, .6, .8));
    expect(Math.min(...v)).toBeLessThan(0);
    expect(Math.max(...v)).toBeGreaterThan(1);
    expect(v[100]).toBe(0); expect(v[900]).toBe(0); expect(v[500]).toBe(1);
  });
  it('kick, keys and blink are periodic', () => {
    expect(keys(0, [[0, 0], [.5, 4]])).toBeCloseTo(keys(1 - 1e-9, [[0, 0], [.5, 4]]));
    for (const t of [0, .1, .37, .9]) {
      expect(kick(t, .95, .2)).toBeCloseTo(kick(t + 1, .95, .2));
      expect(blink(t, .98)).toBeCloseTo(blink(t + 1, .98));
    }
  });
});
