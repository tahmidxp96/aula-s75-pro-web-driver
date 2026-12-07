// 2.4 GHz dongle framing: 32 bytes, no report ID.
// [0]=cmd [1]=len [2]=seq [3..30]=data(28) [31]=checksum (sum of 0..30, mod 256)
export const DONGLE_FRAME = 32;
export const DONGLE_DATA = 28;

export function dongleChecksum(f: Uint8Array): number {
  let s = 0;
  for (let i = 0; i < 31; i++) s += f[i] ?? 0;
  return s & 0xff;
}

export function buildDongleFrame(cmd: number, data: ArrayLike<number> = [], seq = 0, len = data.length): Uint8Array {
  if (data.length > DONGLE_DATA) throw new Error(`Dongle data max ${DONGLE_DATA} bytes`);
  const f = new Uint8Array(DONGLE_FRAME);
  f[0] = cmd;
  f[1] = len;
  f[2] = seq;
  f.set(Array.from(data), 3);
  f[31] = dongleChecksum(f);
  return f;
}

/** Returns a copy with the checksum byte recomputed. */
export function withChecksum(f: Uint8Array): Uint8Array {
  const out = new Uint8Array(DONGLE_FRAME);
  out.set(f.subarray(0, DONGLE_FRAME));
  out[31] = dongleChecksum(out);
  return out;
}

export const isEcho = (sent: Uint8Array, reply: Uint8Array) =>
  reply[0] === sent[0] && reply[1] === sent[1] && reply[2] === sent[2];
