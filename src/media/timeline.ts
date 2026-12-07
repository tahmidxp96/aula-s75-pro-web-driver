import type { RgbaFrame } from './types';

export const MIN_DELAY = 2;
export const MAX_DELAY = 510;

/** Browsers show GIF delays ≤ 10 ms as 100 ms; match that so playback looks the same. */
export const normalizeDelay = (ms: number) => (ms <= 10 ? 100 : ms);

/** Mean absolute RGB difference (0–255), sampling every 4th pixel. */
export function frameDiff(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let sum = 0, n = 0;
  for (let i = 0; i < a.length; i += 16) {
    sum += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
    n += 3;
  }
  return n ? sum / n : 0;
}

/** Merges consecutive near-identical frames, adding up their delays. */
export function dedupe(frames: RgbaFrame[], threshold: number): { frames: RgbaFrame[]; merged: number } {
  if (threshold <= 0 || frames.length < 2) return { frames, merged: 0 };
  const out: RgbaFrame[] = [{ ...frames[0] }];
  for (let i = 1; i < frames.length; i++) {
    const last = out[out.length - 1];
    if (frameDiff(last.rgba, frames[i].rgba) < threshold) last.delayMs += frames[i].delayMs;
    else out.push({ ...frames[i] });
  }
  return { frames: out, merged: frames.length - out.length };
}

/** Picks `max` evenly timed samples, keeping total duration; merges repeated picks. */
export function resample(frames: RgbaFrame[], max: number): RgbaFrame[] {
  if (frames.length <= max) return frames;
  const starts: number[] = [];
  let t = 0;
  for (const f of frames) { starts.push(t); t += f.delayMs; }
  const total = t, step = total / max;
  const out: { idx: number; delayMs: number }[] = [];
  let i = 0;
  for (let k = 0; k < max; k++) {
    const at = k * step;
    while (i + 1 < frames.length && starts[i + 1] <= at) i++;
    const last = out[out.length - 1];
    if (last && last.idx === i) last.delayMs += step;
    else out.push({ idx: i, delayMs: step });
  }
  return out.map((o) => ({ rgba: frames[o.idx].rgba, delayMs: o.delayMs }));
}

/**
 * Reduces to at most `max` frames by repeatedly dropping the frame that is least
 * missed: the one whose pixels differ least from the frame shown in its place (the
 * previous kept frame), weighted by how long it's on screen. Its time goes to the
 * previous frame, so total duration is unchanged. Unlike even sampling, static or
 * slow parts lose frames first and fast motion keeps them.
 */
export function reduceFrames(frames: RgbaFrame[], max: number): { frames: RgbaFrame[]; error: number } {
  const n = frames.length;
  if (n <= max || n < 2) return { frames, error: 0 };
  const prev = Array.from({ length: n }, (_, i) => i - 1), next = Array.from({ length: n }, (_, i) => (i + 1 < n ? i + 1 : -1));
  const delay = frames.map((f) => f.delayMs), alive = new Array(n).fill(true);
  const cost = new Float64Array(n);
  const score = (i: number) => (cost[i] = frameDiff(frames[prev[i]].rgba, frames[i].rgba) * delay[i]);
  cost[0] = Infinity; // the first frame always stays
  for (let i = 1; i < n; i++) score(i);
  let left = n, error = 0;
  while (left > max) {
    // Prefer merges that keep the frame within the keyboard's 510 ms limit.
    let best = -1, fallback = -1;
    for (let i = 1; i < n; i++) {
      if (!alive[i]) continue;
      if (fallback < 0 || cost[i] < cost[fallback]) fallback = i;
      if (delay[prev[i]] + delay[i] <= MAX_DELAY && (best < 0 || cost[i] < cost[best])) best = i;
    }
    if (best < 0) best = fallback;
    const p = prev[best], q = next[best];
    error += cost[best];
    delay[p] += delay[best]; alive[best] = false; left--;
    next[p] = q;
    if (q >= 0) { prev[q] = p; score(q); }
    if (p > 0) score(p); // p now lasts longer, so dropping it would cost more
  }
  const out: RgbaFrame[] = [];
  for (let i = 0; i >= 0; i = next[i]) out.push({ rgba: frames[i].rgba, delayMs: delay[i] });
  return { frames: out, error };
}

/**
 * Fits delays into 2–510 ms. Long frames are repeated (split) while the frame
 * budget allows, otherwise shortened (clamped).
 */
export function fitDelays(frames: RgbaFrame[], max: number, mode: 'split' | 'clamp') {
  let budget = max - frames.length, split = 0, clamped = 0;
  const out: RgbaFrame[] = [];
  for (const f of frames) {
    const d = Math.max(MIN_DELAY, f.delayMs);
    if (d <= MAX_DELAY) { out.push({ ...f, delayMs: d }); continue; }
    const want = Math.ceil(d / MAX_DELAY);
    const n = mode === 'split' ? Math.min(want, 1 + Math.max(0, budget)) : 1;
    budget -= n - 1;
    if (n > 1) split++;
    if (d / n > MAX_DELAY) clamped++;
    for (let j = 0; j < n; j++) out.push({ rgba: f.rgba, delayMs: Math.min(MAX_DELAY, d / n) });
  }
  return { frames: out, split, clamped };
}

export const duration = (frames: { delayMs: number }[]) => frames.reduce((s, f) => s + f.delayMs, 0);
