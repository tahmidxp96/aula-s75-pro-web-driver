import { describe, expect, it } from 'vitest';
import { S75PRO, SCREEN_AREA } from '../src/devices/layouts/s75pro';

describe('3D board screen position', () => {
  it('sits in the blank gap the layout leaves for it, not over a key', () => {
    for (let r = SCREEN_AREA.row; r < SCREEN_AREA.row + SCREEN_AREA.rows; r++) {
      let u = 0;
      const covering = S75PRO.rows[r].filter((d) => {
        const x0 = u; u += d.w ?? 1;
        return x0 < SCREEN_AREA.x + SCREEN_AREA.w && u > SCREEN_AREA.x;
      });
      expect(covering.length).toBe(1);
      expect(covering[0].code ?? covering[0].label).toBeUndefined();
    }
  });
});
