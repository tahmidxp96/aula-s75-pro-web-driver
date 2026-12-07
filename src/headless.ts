// Console / automation API: window.kbwd
//   const { frames, stats } = await kbwd.prepare(file, { maxFrames: 60 });
//   kbwd.download(kbwd.encodeGif(frames), 'out.gif');
//   await kbwd.upload(frames);   // needs a USB-connected keyboard in this tab
//   kbwd.samples.map(s => s.id); const f = kbwd.sampleFile(kbwd.samples[0]);
import { DEFAULT_OPTIONS, SAMPLES, encodeGif, prepareInWorker, sampleFile, screenImage, type RgbaFrame } from './media';

export interface Kbwd {
  prepare: typeof prepareInWorker;
  encodeGif: typeof encodeGif;
  screenImage: typeof screenImage;
  defaults: typeof DEFAULT_OPTIONS;
  samples: typeof SAMPLES;
  sampleFile: typeof sampleFile;
  download(data: Uint8Array, name: string): void;
  upload(frames: RgbaFrame[], onProgress?: (done: number, total: number) => void): Promise<void>;
}

const notConnected = async () => { throw new Error('Connect the keyboard over USB in this tab first'); };

export const kbwd: Kbwd = {
  prepare: prepareInWorker, encodeGif, screenImage, defaults: DEFAULT_OPTIONS, samples: SAMPLES, sampleFile,
  download(data, name) {
    const url = URL.createObjectURL(new Blob([data as BlobPart]));
    Object.assign(document.createElement('a'), { href: url, download: name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
  upload: notConnected,
};

export const setUploader = (fn: Kbwd['upload'] | null) => { kbwd.upload = fn ?? notConnected; };
(globalThis as unknown as { kbwd: Kbwd }).kbwd = kbwd;
