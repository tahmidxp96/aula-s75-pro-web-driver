import { describe, expect, it } from 'vitest';
import { fmtTime } from '../src/core/clock';

describe('clock display', () => {
  it('is 24-hour, padded, as on the keyboard', () => {
    expect(fmtTime(new Date(2026, 11, 9, 0, 0, 0))).toBe('00:00:00');
    expect(fmtTime(new Date(2026, 11, 9, 21, 5, 9))).toBe('21:05:09');
  });
});
