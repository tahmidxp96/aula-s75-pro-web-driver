export const hex2 = (n: number) => n.toString(16).padStart(2, '0');

export const toHex = (b: Uint8Array) => Array.from(b, hex2).join(' ');

/** Parses "04 18 00", "0x04,0x18", "041800" into bytes. Throws on bad input. */
export function parseHex(s: string): Uint8Array {
  const clean = s.replace(/0x/gi, '').replace(/[\s,]+/g, '');
  if (clean.length % 2 || /[^0-9a-f]/i.test(clean)) throw new Error('Invalid hex');
  return Uint8Array.from(clean.match(/../g) ?? [], (h) => parseInt(h, 16));
}

/** Zero-pads (or rejects) a packet to an exact length. */
export function pad(b: Uint8Array, len: number): Uint8Array<ArrayBuffer> {
  if (b.length > len) throw new Error(`Packet is ${b.length} bytes, max ${len}`);
  const out = new Uint8Array(len);
  out.set(b);
  return out;
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
