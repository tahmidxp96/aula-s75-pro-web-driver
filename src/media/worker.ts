/// <reference lib="webworker" />
import { prepare } from './prepare';
import type { PrepareOptions } from './types';

self.onmessage = async (e: MessageEvent<{ id: number; input: Blob; options: Partial<PrepareOptions> }>) => {
  const { id, input, options } = e.data;
  try {
    const r = await prepare(input, options, (stage, done, total) => self.postMessage({ id, progress: { stage, done, total } }));
    // Repeated frames share pixel buffers; transfer each buffer once.
    self.postMessage({ id, result: r }, [...new Set(r.frames.map((f) => f.rgba.buffer as ArrayBuffer))]);
  } catch (err) {
    self.postMessage({ id, error: (err as Error).message ?? String(err) });
  }
};
