import type { Transport } from '../src/transport/types';
import { describe, expect, it } from 'vitest';
import {
  donglePerKeyFrames, liveBlock, parseKeyColors, perKeyBlock, perKeyModePayload, usbLivePackets, usbPerKeyPackets, PER_KEY_MODE,
} from '../src/protocol/s75pro/perkey';
import { checkDongleFrame, checkUsbPacket } from '../src/protocol/s75pro/safety';
import { runUsb } from '../src/protocol/s75pro/session';
import { sendLiveFrame, setLiveStopper, stopLive, liveRunning } from '../src/core/live';
import { MockTransport } from '../src/transport/mock';
import { keyPositions } from '../src/devices/layouts/positions';
import { S75PRO } from '../src/devices/layouts/s75pro';
import { clampDelay } from '../src/ui/ScreenEditor';
import { musicFrame, screenFrame } from '../src/ui/LiveLight';

const C = { 1: [255, 0, 0], 38: [0, 255, 0], 120: [1, 2, 3] } as Record<number, [number, number, number]>;

describe('per-key block', () => {
  it('puts [index R G B] at index × 4 and aa 55 at the end', () => {
    const b = perKeyBlock(C);
    expect(b.length).toBe(576);
    expect(Array.from(b.slice(4, 8))).toEqual([1, 255, 0, 0]);
    expect(Array.from(b.slice(152, 156))).toEqual([38, 0, 255, 0]);
    expect(Array.from(b.slice(480, 484))).toEqual([120, 1, 2, 3]);
    expect([b[574], b[575]]).toEqual([0xaa, 0x55]);
    expect(b.slice(8, 152).every((x) => x === 0)).toBe(true);
  });
  it('rejects out-of-range indexes', () => {
    expect(() => perKeyBlock({ 200: [1, 1, 1] })).toThrow();
    expect(() => perKeyBlock({ 0: [1, 1, 1] })).toThrow();
  });
  it('mode payload selects 0x80 with brightness', () => {
    const p = perKeyModePayload(3);
    expect(p[0]).toBe(PER_KEY_MODE);
    expect(p[9]).toBe(3);
    expect(p.length).toBe(14);
  });
});

describe('usb per-key sequence', () => {
  it('sets per-key mode, then writes the colours in its own session', () => {
    const ops = usbPerKeyPackets(C, 5).map((p) => (p.data ? 'd' : p.bytes[1].toString(16)));
    expect(ops).toEqual(['18', '13', 'd', '2', 'f0', '18', '23', 'd', 'd', 'd', 'd', 'd', 'd', 'd', 'd', 'd', '2', 'f0']);
    const head = usbPerKeyPackets(C, 5)[6].bytes;
    expect(head[8]).toBe(9);
  });
  it('passes the allowlist and runs on the mock', async () => {
    const pk = usbPerKeyPackets(C, 5);
    for (const p of pk) expect(checkUsbPacket(p.bytes, p.data)).toBeNull();
    await runUsb(new MockTransport('usb'), pk);
  });
});

describe('dongle per-key frames', () => {
  it('sends a mode frame, then 21 frames of cmd 14', () => {
    const f = donglePerKeyFrames(C, 4);
    expect(f.length).toBe(22);
    expect([f[0][0], f[0][3], f[0][12]]).toEqual([0x05, 0x80, 4]);
    expect(f.slice(1).every((x, i) => x[0] === 0x14 && x[2] === i)).toBe(true);
    expect(f[21][1]).toBe(16);
    for (const x of f) expect(checkDongleFrame(x)).toBeNull();
  });
});

describe('live frames', () => {
  it('packs entries one after another, with no trailer', () => {
    const b = liveBlock(C);
    expect(b.length).toBe(512);
    expect(Array.from(b.slice(0, 12))).toEqual([1, 255, 0, 0, 38, 0, 255, 0, 120, 1, 2, 3]);
    expect(b.slice(12).every((x) => x === 0)).toBe(true);
  });
  it('is 04 20 (count 8), 8 data packets, 04 02, with no begin or apply', () => {
    const p = usbLivePackets(C);
    expect(p.length).toBe(10);
    expect([p[0].bytes[0], p[0].bytes[1], p[0].bytes[8]]).toEqual([4, 0x20, 8]);
    expect(p.slice(1, 9).every((x) => x.data && x.bytes.length === 64)).toBe(true);
    expect([p[9].bytes[0], p[9].bytes[1]]).toEqual([4, 2]);
    for (const x of p) expect(checkUsbPacket(x.bytes, x.data)).toBeNull();
  });
  it('streams on the mock without reading data replies, and refuses the receiver', async () => {
    const t = new MockTransport('usb');
    const logged: unknown[] = [];
    t.onLog((e) => logged.push(e));
    expect(await sendLiveFrame(t, C, true)).toEqual({ accepted: true, reply: 1 });
    expect(logged).toEqual([]); // kept out of the traffic log
    const data = usbLivePackets(C)[1].bytes;
    expect((await t.request(data, { data: true, noReplyGapMs: 0 })).length).toBe(0); // no reply read
    await expect(sendLiveFrame(new MockTransport('dongle'), C)).rejects.toThrow(/USB/);
  });
  // A keyboard whose header replies come from a script, to test what the driver does on busy or refused.
  const scripted = (replies: number[]) => {
    const sent: Uint8Array[] = [];
    const t = { kind: 'usb', name: 'test', mock: true, open: async () => {}, close: async () => {}, onLog: () => () => {},
      request: async (b: Uint8Array, o: { data?: boolean } = {}) => {
        sent.push(b);
        if (o.data) return new Uint8Array(0);
        const r = b.slice(); r[3] = b[1] === 0x20 ? replies.shift() ?? 1 : 1; return r;
      } } as unknown as Transport;
    return { t, sent };
  };
  it('sends the header again once when the keyboard is busy (ff), like the driver', async () => {
    const { t, sent } = scripted([0xff, 0x01]);
    expect(await sendLiveFrame(t, C)).toEqual({ accepted: true, reply: 1 });
    expect(sent.filter((b) => b[1] === 0x20 && b[0] === 4).length).toBe(2);
    expect(sent.length).toBe(11); // 2 headers, 8 data, 04 02
  });
  it('skips a refused frame without sending its colours', async () => {
    const { t, sent } = scripted([0x00]);
    expect(await sendLiveFrame(t, C)).toEqual({ accepted: false, reply: 0 });
    expect(sent.length).toBe(1);
    const busy = scripted([0xff, 0xff]);
    expect(await sendLiveFrame(busy.t, C)).toEqual({ accepted: false, reply: 0xff });
    expect(busy.sent.length).toBe(2); // only one retry
  });
  it('can put a frame in the traffic log', async () => {
    const t = new MockTransport('usb');
    const logged: unknown[] = [];
    t.onLog((e) => logged.push(e));
    await sendLiveFrame(t, C, true, true);
    expect(logged.length).toBeGreaterThanOrEqual(10);
  });
  it('stop switch runs the registered stopper once', async () => {
    let n = 0;
    setLiveStopper(async () => { n++; });
    expect(liveRunning()).toBe(true);
    await stopLive(); await stopLive();
    expect(n).toBe(1);
    expect(liveRunning()).toBe(false);
  });
});

describe('saved colours', () => {
  it('keeps only valid entries', () => {
    expect(parseKeyColors({ 1: [1, 2, 3], 2: [1, 2], 3: [1, 2, 300], abc: [1, 1, 1], 500: [1, 1, 1] })).toEqual({ 1: [1, 2, 3] });
    expect(parseKeyColors(null)).toEqual({});
  });
});

describe('layout positions', () => {
  it('lists all 80 keys with centres inside the board', () => {
    const k = keyPositions(S75PRO);
    expect(k.length).toBe(80);
    expect(new Set(k.map((x) => x.idx)).size).toBe(80);
    expect(k.every((x) => x.x > 0 && x.x < 1 && x.y > 0 && x.y < 1)).toBe(true);
  });
});

describe('live lighting maths', () => {
  const o = { source: 'mic' as const, style: 'bars' as const, scheme: 'single' as const, color: '#ff0000', sensitivity: 5, level: 100, background: false, boost: false, fast: false, micId: '' };
  it('bars light the bottom rows first', () => {
    const f = musicFrame(o, new Array(16).fill(0.2), 0);
    const keys = keyPositions(S75PRO);
    const bottom = keys.find((k) => k.def.code === 'Space')!, top = keys.find((k) => k.def.code === 'Escape')!;
    expect(f[bottom.idx]).toEqual([255, 0, 0]);
    expect(f[top.idx]).toEqual([0, 0, 0]);
  });
  it('silence is dark without background glow', () => {
    const f = musicFrame(o, new Array(16).fill(0), 0);
    expect(Object.values(f).every((c) => c.every((v) => v === 0))).toBe(true);
  });
  it('screen colours follow the picture', () => {
    const px = new Uint8ClampedArray(32 * 12 * 4);
    for (let i = 0; i < px.length; i += 4) { const x = (i / 4) % 32; px[i] = x < 16 ? 200 : 0; px[i + 2] = x < 16 ? 0 : 200; }
    const f = screenFrame({ ...o, source: 'screen' }, px);
    const keys = keyPositions(S75PRO);
    expect(f[keys.find((k) => k.def.code === 'KeyA')!.idx]).toEqual([200, 0, 0]);
    expect(f[keys.find((k) => k.def.code === 'KeyL')!.idx]).toEqual([0, 0, 200]);
  });
});

describe('screen editor', () => {
  it('keeps frame times within 30–500 ms', () => {
    expect([clampDelay(5), clampDelay(120), clampDelay(900), clampDelay(Number.NaN)]).toEqual([30, 120, 500, 100]);
  });
});
