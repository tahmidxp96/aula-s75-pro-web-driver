import type { Fit, Rotation } from './types';

export interface Rect { x: number; y: number; w: number; h: number }

/**
 * Where to draw a (trimmed) source of srcW×srcH inside a box of boxW×boxH.
 * May extend past the box (that part is cropped). Pure.
 */
export function placeImage(srcW: number, srcH: number, boxW: number, boxH: number,
  o: { fit: Fit; zoom: number; focusX: number; focusY: number }): Rect {
  if (o.fit === 'stretch') return { x: 0, y: 0, w: boxW, h: boxH };
  const base = o.fit === 'cover' ? Math.max(boxW / srcW, boxH / srcH) : Math.min(boxW / srcW, boxH / srcH);
  const s = base * Math.max(1, o.zoom);
  const w = srcW * s, h = srcH * s;
  const axis = (size: number, box: number, focus: number) =>
    size <= box ? (box - size) / 2 : Math.min(0, Math.max(box - size, box / 2 - focus * size));
  return { x: axis(w, boxW, o.focusX), y: axis(h, boxH, o.focusY), w, h };
}

/** Box to draw into before rotating onto a W×H screen. */
export const rotatedBox = (W: number, H: number, r: Rotation): [number, number] => (r % 180 ? [H, W] : [W, H]);

/**
 * Finds solid-colour borders: rows/columns whose pixels all stay within `tol`
 * of the top-left corner colour. Returns the content rectangle. Pure.
 */
export function detectContent(rgba: ArrayLike<number>, w: number, h: number, tol = 12): Rect {
  const [r0, g0, b0] = [rgba[0], rgba[1], rgba[2]];
  const plain = (i: number) => Math.abs(rgba[i] - r0) <= tol && Math.abs(rgba[i + 1] - g0) <= tol && Math.abs(rgba[i + 2] - b0) <= tol;
  const rowPlain = (y: number) => { for (let x = 0; x < w; x++) if (!plain((y * w + x) * 4)) return false; return true; };
  const colPlain = (x: number, y0: number, y1: number) => { for (let y = y0; y < y1; y++) if (!plain((y * w + x) * 4)) return false; return true; };
  let top = 0, bottom = h;
  while (top < bottom && rowPlain(top)) top++;
  while (bottom > top && rowPlain(bottom - 1)) bottom--;
  if (top >= bottom) return { x: 0, y: 0, w, h }; // entirely one colour: keep as is
  let left = 0, right = w;
  while (left < right && colPlain(left, top, bottom)) left++;
  while (right > left && colPlain(right - 1, top, bottom)) right--;
  return { x: left, y: top, w: right - left, h: bottom - top };
}
