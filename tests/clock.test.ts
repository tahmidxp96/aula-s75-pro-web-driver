import { describe, expect, it } from 'vitest';
import { clockParts, fmtTime, getClockFormat } from '../src/core/clock';

const at = (h: number, m: number, s = 0) => new Date(2026, 11, 9, h, m, s);

describe('clock display format', () => {
  it('defaults to 24-hour', () => expect(getClockFormat()).toBe('24h'));

  it('24-hour pads the hour', () => {
    expect(clockParts(at(0, 5), '24h')).toEqual(['00', '05']);
    expect(fmtTime(at(21, 5, 9), '24h')).toBe('21:05:09');
  });

  it('12-hour handles midnight and noon', () => {
    expect(fmtTime(at(0, 0, 0), '12h')).toBe('12:00:00 AM');
    expect(fmtTime(at(12, 30, 1), '12h')).toBe('12:30:01 PM');
    expect(fmtTime(at(9, 5, 9), '12h')).toBe('9:05:09 AM');
    expect(fmtTime(at(23, 59, 59), '12h')).toBe('11:59:59 PM');
  });

});
