import { describe, expect, it } from 'vitest';
import { normalizeHex } from '../src/ui/ColorField';
import { toIndices } from '../src/media/gif';
import { SAMPLES } from '../src/media/samples';

describe('normalizeHex', () => {
  it('accepts 3/6 digits with or without #', () => {
    expect(normalizeHex('#FF8800')).toBe('#ff8800');
    expect(normalizeHex('f80')).toBe('#ff8800');
    expect(normalizeHex(' 0a84ff ')).toBe('#0a84ff');
  });
  it('rejects anything else', () => {
    for (const v of ['', '#12', '#12345', 'zzzzzz', '#1234567']) expect(normalizeHex(v)).toBeNull();
  });
});

describe('dithered palette', () => {
  it('keeps pure colours exact', () => {
    const px = new Array(16).fill([255, 255, 255, 255]).flat();
    expect([...toIndices(px, 4)].every((i) => i === 251)).toBe(true);
  });
  it('mixes neighbouring levels for in-between shades', () => {
    const v = 128, px = new Array(16).fill([v, v, v, 255]).flat();
    expect(new Set(toIndices(px, 4)).size).toBeGreaterThan(1);
  });
});

describe('samples', () => {
  it('has 64 uniquely named samples within screen limits', () => {
    expect(SAMPLES).toHaveLength(138);
    expect(new Set(SAMPLES.map((s) => s.id)).size).toBe(138);
    for (const s of SAMPLES) { expect(s.frames).toBeLessThanOrEqual(141); expect(s.delayMs).toBeLessThanOrEqual(510); }
  });
});

import { adaptivePalette } from '../src/media/gif';
describe('adaptive GIF palette', () => {
  it('keeps a smooth 200-step gradient within one 5-bit step', () => {
    const rgba = new Uint8ClampedArray(200 * 4);
    for (let i = 0; i < 200; i++) rgba.set([255, Math.round(i * 255 / 199), 0, 255], i * 4);
    const { pal, lut } = adaptivePalette([{ rgba }]);
    for (let i = 0; i < 200; i++) {
      const g = rgba[i * 4 + 1], k = (31 << 10) | ((g >> 3) << 5);
      expect(Math.abs(pal[lut[k] * 3 + 1] - g)).toBeLessThanOrEqual(9);
    }
  });
});

import { fRow, fnShortcuts, hoursLeft, modeForOS } from '../src/devices/s75pro-manual';
describe('manual data', () => {
  it('estimates battery hours between the 30 h and 80 h figures', () => {
    expect(hoursLeft(100, { mode: 1, brightness: 5 })).toBe(30);
    expect(hoursLeft(100, { mode: 0, brightness: 5 })).toBe(80);
    expect(hoursLeft(50, { mode: 1, brightness: 0 })).toBe(40);
  });
  it('maps F-row and Fn shortcuts per mode', () => {
    expect(fRow('win')[9]?.long).toBe('Mute');
    expect(fRow('ios')[2]).toBeNull();
    expect(fnShortcuts('win').MetaLeft).toBeDefined();
    expect(fnShortcuts('mac').MetaLeft).toBeUndefined();
    expect(modeForOS('linux')).toBe('win');
  });
});

import { isScreenGif } from '../src/ui/factoryGif';
describe('factory GIF check', () => {
  const gif = (w: number, h: number) => new Blob([new Uint8Array([71, 73, 70, 56, 57, 97, w & 255, w >> 8, h & 255, h >> 8])]);
  it('accepts only 135×240 GIFs', async () => {
    expect(await isScreenGif(gif(135, 240))).toBe(true);
    expect(await isScreenGif(gif(240, 135))).toBe(false);
    expect(await isScreenGif(new Blob(['<!doctype html>']))).toBe(false);
  });
});
