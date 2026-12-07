export interface ChatterEvent { code: string; gapMs: number; t: number }
export interface KeyStat { presses: number; chatter: number; lastUp?: number }

/**
 * Pure keyboard diagnostics. Feed it key events with timestamps (ms);
 * it tracks tested keys, rollover, chatter, and inter-event intervals
 * used to estimate the USB polling rate.
 */
export class DiagEngine {
  down = new Set<string>();
  tested = new Set<string>();
  stats = new Map<string, KeyStat>();
  chatter: ChatterEvent[] = [];
  maxRollover = 0;
  intervals: number[] = [];
  private lastT?: number;

  constructor(public chatterMs = 30) {}

  private stat(code: string) {
    let s = this.stats.get(code);
    if (!s) this.stats.set(code, (s = { presses: 0, chatter: 0 }));
    return s;
  }

  private tick(t: number) {
    if (this.lastT !== undefined) {
      const d = t - this.lastT;
      if (d > 0 && d <= 20) this.intervals.push(d);
      if (this.intervals.length > 2000) this.intervals.splice(0, 1000);
    }
    this.lastT = t;
  }

  keyDown(code: string, t: number, repeat = false) {
    if (repeat || this.down.has(code)) return; // OS auto-repeat is not a press
    this.tick(t);
    const s = this.stat(code);
    if (s.lastUp !== undefined && t - s.lastUp < this.chatterMs) {
      s.chatter++;
      this.chatter.push({ code, gapMs: t - s.lastUp, t });
      if (this.chatter.length > 200) this.chatter.shift();
    }
    s.presses++;
    this.down.add(code);
    this.tested.add(code);
    this.maxRollover = Math.max(this.maxRollover, this.down.size);
  }

  keyUp(code: string, t: number) {
    this.tick(t);
    this.stat(code).lastUp = t;
    this.down.delete(code);
  }

  /** Window lost focus, or macOS swallowed key-ups while ⌘ was held. */
  releaseAll(t: number) {
    this.down.forEach((c) => (this.stat(c).lastUp = t));
    this.down.clear();
  }

  reset() {
    this.down.clear(); this.tested.clear(); this.stats.clear();
    this.chatter = []; this.maxRollover = 0; this.intervals = []; this.lastT = undefined;
  }
}

const PERIODS = [1, 2, 4, 8]; // ms → 1000, 500, 250, 125 Hz

/**
 * Estimates polling rate from small gaps between key events. Events within one
 * USB poll arrive together (gap ~0, ignored); otherwise gaps are multiples of the
 * poll period, so a low percentile approximates it. Needs fast rolling input.
 */
export function estimatePollingHz(intervals: number[], minSamples = 30): { hz: number; samples: number } | null {
  const xs = intervals.filter((d) => d >= 0.3).sort((a, b) => a - b);
  if (xs.length < minSamples) return null;
  const p10 = xs[Math.floor(xs.length * 0.1)];
  const period = PERIODS.reduce((best, p) => (Math.abs(Math.log(p / p10)) < Math.abs(Math.log(best / p10)) ? p : best));
  return { hz: 1000 / period, samples: xs.length };
}
