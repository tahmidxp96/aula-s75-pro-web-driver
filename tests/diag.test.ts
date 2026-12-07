import { describe, expect, it } from 'vitest';
import { DiagEngine, estimatePollingHz } from '../src/diag/engine';
import { ANSI75, layoutCodes } from '../src/devices/layouts/ansi75';

describe('DiagEngine', () => {
  it('tracks tested keys and rollover, ignores auto-repeat', () => {
    const e = new DiagEngine();
    e.keyDown('KeyA', 0); e.keyDown('KeyS', 5); e.keyDown('KeyA', 30, true); e.keyDown('KeyD', 10);
    expect(e.maxRollover).toBe(3);
    expect(e.stats.get('KeyA')!.presses).toBe(1);
    e.keyUp('KeyA', 50); e.keyUp('KeyS', 60);
    expect([...e.down]).toEqual(['KeyD']);
    expect(e.tested.size).toBe(3);
  });

  it('flags chatter only under the threshold', () => {
    const e = new DiagEngine(30);
    e.keyDown('KeyA', 0); e.keyUp('KeyA', 80);
    e.keyDown('KeyA', 95);  // 15 ms after release → chatter
    e.keyUp('KeyA', 150);
    e.keyDown('KeyA', 300); // 150 ms → normal
    expect(e.chatter).toHaveLength(1);
    expect(e.chatter[0].gapMs).toBe(15);
  });

  it('releaseAll clears stuck keys (macOS ⌘ quirk)', () => {
    const e = new DiagEngine();
    e.keyDown('MetaLeft', 0); e.keyDown('KeyC', 10);
    e.releaseAll(20);
    expect(e.down.size).toBe(0);
  });
});

describe('estimatePollingHz', () => {
  const gen = (period: number) => Array.from({ length: 200 }, (_, i) => period * (1 + (i % 4)));
  it('recognises common rates', () => {
    expect(estimatePollingHz(gen(1))?.hz).toBe(1000);
    expect(estimatePollingHz(gen(8))?.hz).toBe(125);
    expect(estimatePollingHz(gen(4))?.hz).toBe(250);
  });
  it('needs enough samples and ignores same-poll gaps', () => {
    expect(estimatePollingHz([1, 2, 3])).toBeNull();
    expect(estimatePollingHz([...Array(100).fill(0.05), ...gen(8)])?.hz).toBe(125);
  });
});

describe('ANSI75 layout', () => {
  it('every row is 16 units wide', () => {
    ANSI75.rows.forEach((r) => expect(r.reduce((s, k) => s + (k.w ?? 1), 0)).toBe(16));
  });
  it('has unique codes', () => {
    const c = layoutCodes(ANSI75);
    expect(new Set(c).size).toBe(c.length);
  });
});
