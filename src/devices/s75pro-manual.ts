// Facts from the AULA S75 Pro printed manual: what the keys do out of the box.
import type { OS } from '../core/platform';

/** The keyboard's own system modes (knob → System Switch). */
export type FirmwareMode = 'win' | 'mac' | 'ios' | 'android';
export const MODE_NAMES: Record<FirmwareMode, string> = { win: 'Windows', mac: 'macOS', ios: 'iOS', android: 'Android' };
export const modeForOS = (os: OS): FirmwareMode => (os === 'mac' ? 'mac' : 'win');

export interface Fx { short: string; long: string }
const fx = (short: string, long: string): Fx => ({ short, long });

// A plain press on F1–F12 runs these; Fn + F-key sends the real F1–F12.
const MEDIA: Fx[] = [
  fx('☀−', 'Screen brightness down'), fx('☀+', 'Screen brightness up'), fx('⧉', 'Switch windows'), fx('▭', 'Show desktop'),
  fx('💡−', 'Keyboard backlight down'), fx('💡+', 'Keyboard backlight up'), fx('⏮', 'Previous track'), fx('⏯', 'Play / pause'),
  fx('⏭', 'Next track'), fx('🔇', 'Mute'), fx('🔉', 'Volume down'), fx('🔊', 'Volume up'),
];
export function fRow(mode: FirmwareMode): (Fx | null)[] {
  return MEDIA.map((m, i) => (mode === 'ios' && i === 2 ? null : m)); // iOS has no F3 function
}
export const F_INDEX: Record<string, number> = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`F${i + 1}`, i]));

/** Fn + key shortcuts, keyed by KeyboardEvent.code (or 'Knob'). */
export function fnShortcuts(mode: FirmwareMode): Record<string, Fx> {
  const s: Record<string, Fx> = {
    Escape: fx('Reset', 'Restore the factory default lighting. Bluetooth pairings are kept.'),
    KeyU: fx('PrtSc', 'Print Screen'), KeyI: fx('ScrLk', 'Scroll Lock'), KeyO: fx('Pause', 'Pause / Break'),
    Home: fx('PgUp', 'Page Up'), End: fx('PgDn', 'Page Down'), Delete: fx('Ins', 'Insert'),
    Backslash: fx('Mode', 'Next lighting effect'), Tab: fx('Colour', 'Next lighting colour'),
    KeyZ: fx('Bar', 'Next light bar mode'), Slash: fx('Side ●', 'Next side and bottom light colour (in effect 3)'),
    ArrowUp: fx('☀+', 'Lighting brighter'), ArrowDown: fx('☀−', 'Lighting dimmer'),
    ArrowLeft: fx('Spd−', 'Lighting effect slower'), ArrowRight: fx('Spd+', 'Lighting effect faster'),
    ShiftRight: fx('Side ⇄', 'Next side and bottom light effect (5 effects)'), AltRight: fx('Side ☀', 'Cycle side and bottom light brightness'),
    ControlRight: fx('Side ⏱', 'Cycle side and bottom light speed'),
    Digit1: fx('BT 1', 'Bluetooth device 1. Hold 3 s to pair.'), Digit2: fx('BT 2', 'Bluetooth device 2. Hold 3 s to pair.'),
    Digit3: fx('BT 3', 'Bluetooth device 3. Hold 3 s to pair.'), Equal: fx('2.4G', 'Hold 3 s to pair the 2.4 GHz receiver.'),
    Knob: fx('Mode', 'Hold Fn and long-press the knob to switch it between volume and screen control.'),
  };
  if (mode === 'win' || mode === 'android') s.MetaLeft = fx('Lock', 'Lock or unlock the Windows key');
  return s;
}

export const SPECS = {
  pollingHz: { usb: 1000, dongle: 1000, bluetooth: 125 },
  batteryMah: 4000,
  hoursLit: 30,      // ≥30 h with default lighting
  hoursDark: 80,     // ≥80 h with backlight off
  chargeHours: 4,
  idleSleepSeconds: 60,
};

/**
 * Rough hours left from the battery percentage. Interpolates between the manual's
 * figures: ≥80 h with the backlight off and ≥30 h with default (full) lighting.
 */
export function hoursLeft(percent: number, lighting?: { mode: number; brightness: number }, max = 5): number {
  const lit = !lighting ? 1 : lighting.mode === 0 ? 0 : Math.min(1, Math.max(0, lighting.brightness / max));
  const full = SPECS.hoursDark - (SPECS.hoursDark - SPECS.hoursLit) * lit;
  return (Math.min(100, Math.max(0, percent)) / 100) * full;
}
export const fmtHours = (h: number) => (h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : `${Math.round(h)} h`);
