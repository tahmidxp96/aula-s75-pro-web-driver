// 4×4 Bayer matrix, values 0–15.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/**
 * Ordered dithering tuned for RGB565 (5-6-5 bits): nudges each channel by up to
 * one quantisation step so truncation averages out to the true colour. In place.
 */
export function ditherRgb565(rgba: Uint8ClampedArray, w: number, h: number) {
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const t = BAYER[(y & 3) * 4 + (x & 3)] / 16;
      const i = (y * w + x) * 4;
      rgba[i] = Math.min(255, rgba[i] + t * 8);
      rgba[i + 1] = Math.min(255, rgba[i + 1] + t * 4);
      rgba[i + 2] = Math.min(255, rgba[i + 2] + t * 8);
    }
  }
}
