import { describe, expect, it } from 'vitest';
import { CHUNK, SCREEN_H, SCREEN_W, chunkCount, delayByte, screenHeader, screenImage, type Frame } from '../src/protocol/s75pro/screen';
import { checkUsbPacket } from '../src/protocol/s75pro/safety';
import { toHex } from '../src/util/hex';

const solid = (r: number, g: number, b: number, delayMs = 100): Frame => {
  const rgba = new Uint8ClampedArray(SCREEN_W * SCREEN_H * 4);
  for (let i = 0; i < rgba.length; i += 4) { rgba[i] = r; rgba[i + 1] = g; rgba[i + 2] = b; rgba[i + 3] = 255; }
  return { rgba, delayMs };
};

describe('screen image', () => {
  it('one frame = 16 chunks, header, RGB565 LE pixels, ff padding', () => {
    const img = screenImage([solid(255, 0, 0, 200)]);
    expect(img.length).toBe(16 * CHUNK);
    expect(chunkCount(1)).toBe(16);
    expect(img[0]).toBe(1);          // frame count
    expect(img[1]).toBe(100);        // 200 ms / 2
    expect(img[2]).toBe(0xff);       // unused header bytes
    expect(toHex(img.subarray(256, 258))).toBe('00 f8'); // red 0xF800, little-endian
    expect(img[img.length - 1]).toBe(0xff);
  });
  it('packs green and blue correctly', () => {
    expect(toHex(screenImage([solid(0, 255, 0)]).subarray(256, 258))).toBe('e0 07');
    expect(toHex(screenImage([solid(0, 0, 255)]).subarray(256, 258))).toBe('1f 00');
  });
  it('frames are back to back', () => {
    const img = screenImage([solid(255, 0, 0), solid(0, 0, 255)]);
    const second = 256 + SCREEN_W * SCREEN_H * 2;
    expect(toHex(img.subarray(second, second + 2))).toBe('1f 00');
    expect(img.length % CHUNK).toBe(0);
  });
  it('delay clamping and limits', () => {
    expect(delayByte(0)).toBe(1);
    expect(delayByte(5000)).toBe(255);
    expect(() => screenImage([])).toThrow();
    expect(() => screenImage(Array(142).fill(solid(0, 0, 0)))).toThrow();
  });
  it('04 72 header: slot in byte 2, chunk count LE at 8–9, allowed', () => {
    const h = screenHeader(300);
    expect(toHex(h.subarray(0, 10))).toBe('04 72 01 00 00 00 00 00 2c 01');
    expect(checkUsbPacket(h)).toBeNull();
  });
});

import { uploadScreen } from '../src/core/screen';
import { MockTransport } from '../src/transport/mock';

describe('uploadScreen', () => {
  it('begin + 04 72 on control, N chunks on screen interface, then save', async () => {
    const control = new MockTransport('usb');
    const ops: string[] = [];
    control.onLog((e) => e.dir === 'out' && e.bytes && ops.push(toHex(e.bytes.subarray(0, 2))));
    const sent: number[] = [];
    const screen = {
      opened: true, async open() {}, addEventListener() {}, removeEventListener() {},
      async sendReport(id: number, d: Uint8Array) { expect(id).toBe(0); sent.push(d.length); },
    } as unknown as HIDDevice;
    const img = screenImage([solid(1, 2, 3)]);
    const prog: number[] = [];
    // shorten the per-chunk pacing wait by resolving immediately via fake timers would be overkill; 16 × 300 ms is too slow,
    // so dispatch an input report right away instead
    (screen as unknown as { addEventListener: (t: string, f: () => void) => void }).addEventListener = (_t, f) => setTimeout(f, 0);
    await uploadScreen(control, screen, img, (d) => prog.push(d));
    expect(ops).toEqual(['04 18', '04 72', '04 02']);
    expect(sent).toEqual(Array(16).fill(4096));
    expect(prog.at(-1)).toBe(16);
  });
  it('refuses the receiver', async () => {
    await expect(uploadScreen(new MockTransport('dongle'), {} as HIDDevice, new Uint8Array(4096))).rejects.toThrow(/USB/);
  });
});
