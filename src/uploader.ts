// The current screen uploader, shared by the app and the console API (window.kbwd).
// Kept free of media code so the app can set it without loading the GIF pipeline.
import type { RgbaFrame } from './media/types';

export type UploadFn = (frames: RgbaFrame[], onProgress?: (done: number, total: number) => void) => Promise<void>;

const notConnected: UploadFn = async () => { throw new Error('Connect the keyboard over USB in this tab first'); };
let current: UploadFn = notConnected;

export const setUploader = (fn: UploadFn | null) => { current = fn ?? notConnected; };
export const upload: UploadFn = (frames, onProgress) => current(frames, onProgress);
