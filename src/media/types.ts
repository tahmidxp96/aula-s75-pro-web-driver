export type Fit = 'cover' | 'contain' | 'stretch';
export type Rotation = 0 | 90 | 180 | 270;

export interface PrepareOptions {
  fit: Fit;                 // cover = fill & crop, contain = letterbox, stretch = distort
  rotate: Rotation;         // clockwise
  zoom: number;             // ≥ 1, extra zoom on top of fit
  focusX: number;           // 0–1, which part of the image stays in view when cropping
  focusY: number;
  trimBorders: boolean;     // remove solid-colour bars around the source before fitting
  background: string;       // fill for empty areas (#rrggbb)
  maxFrames: number;        // 1–141; fewer = faster upload
  dedupe: number;           // 0 = off (default: merging froze slow motion); mean colour difference (0–255) below which frames merge
  speed: number;            // playback multiplier
  longFrames: 'split' | 'clamp'; // frames > 510 ms: repeat the frame, or shorten it
  dither: boolean;          // ordered dithering for 16-bit colour (less banding)
  fixedDelayMs: number | null;
}

export const DEFAULT_OPTIONS: PrepareOptions = {
  fit: 'cover', rotate: 0, zoom: 1, focusX: 0.5, focusY: 0.5, trimBorders: true, background: '#000000',
  maxFrames: 141, dedupe: 0, speed: 1, longFrames: 'split', dither: true, fixedDelayMs: null,
};

export interface RgbaFrame { rgba: Uint8ClampedArray; delayMs: number }

export interface PrepareStats {
  source: { width: number; height: number; frames: number; durationMs: number; decodedFrames: number };
  trimmed: { left: number; top: number; right: number; bottom: number } | null;
  duplicatesMerged: number;
  resampledFrom: number | null;   // frame count before time-resampling, if it happened
  longFramesSplit: number;
  longFramesClamped: number;
  output: { frames: number; durationMs: number; bytes: number; chunks: number };
}
