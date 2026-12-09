import { hex2 } from '../../util/hex';
import { dongleChecksum } from './dongle';

// Only opcodes documented by community reverse engineering. Firmware/bootloader
// commands are deliberately absent: anything unknown is refused unless the user
// explicitly unlocks raw mode.
export const USB_OPS: Record<number, string> = {
  0x02: 'end session / save',
  0x11: 'keymap (base)',
  0x13: 'lighting',
  0x15: 'macro',
  0x17: 'settings',
  0x18: 'begin session',
  0x19: 'macro',
  0x20: 'live per-key colours (no save)',
  0x23: 'per-key colours',
  0x27: 'keymap (Fn)',
  0x28: 'clock',
  0x72: 'screen upload',
  0xf0: 'apply',
  0xf5: 'read current key colours',
};

export const DONGLE_OPS: Record<number, string> = {
  0x05: 'lighting (experimental)',
  0x07: 'settings (experimental)',
  0x09: 'macros (experimental)',
  0x0c: 'clock',
  0x10: 'keymap (base)',
  0x12: 'keymap (Fn)',
  0x14: 'per-key colours (experimental)',
  0x20: 'battery read',
};

/** Returns a reason string if the packet is not allowed, else null. */
const isDataPacket = (p: Uint8Array) => p.length === 64 && p[62] === 0xaa && p[63] === 0x55;

export function checkUsbPacket(p: Uint8Array, data = false): string | null {
  if (p.length > 64) return 'Packet longer than 64 bytes';
  // Payload inside a write session (after a header). Multi-packet payloads only carry aa 55 at the very end.
  if (data) return p.length === 64 ? null : 'Data packet must be 64 bytes';
  if (p[0] === 0x04) return p[1] in USB_OPS ? null : `Opcode 04 ${hex2(p[1] ?? 0)} is not in the allowlist`;
  if (p[0] === 0x00 && isDataPacket(p)) return null; // console convenience: obvious data packet
  return 'Not a known command (04 xx) or data packet (64 bytes ending aa 55)';
}

export function checkDongleFrame(f: Uint8Array): string | null {
  if (f.length !== 32) return 'Dongle frame must be exactly 32 bytes';
  if (dongleChecksum(f) !== f[31]) return 'Bad checksum';
  return f[0] in DONGLE_OPS ? null : `Command ${hex2(f[0])} is not in the allowlist`;
}

export function describe(kind: 'usb' | 'dongle', p: Uint8Array): string {
  if (kind === 'usb') return p[0] === 0x04 ? (USB_OPS[p[1]] ?? 'unknown') : p[0] === 0 ? 'data packet' : 'unknown';
  return DONGLE_OPS[p[0]] ?? 'unknown';
}
