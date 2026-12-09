// The whole keyboard setup as one value: what profiles save, what "Write everything" sends,
// and what Reset puts back. Every part goes through the same write code as its own page.
import type { Transport } from '../transport/types';
import { runUsb } from '../protocol/s75pro/session';
import { DEFAULT_LIGHTING, dongleLightingFrame, usbLightingPackets, type Lighting } from '../protocol/s75pro/lighting';
import { DEFAULT_SETTINGS, dongleSettingsFrame, usbSettingsPackets, type Settings } from '../protocol/s75pro/settings';
import { donglePerKeyFrames, usbPerKeyPackets } from '../protocol/s75pro/perkey';
import type { Layer } from '../protocol/s75pro/keymap';
import type { Macro } from '../protocol/s75pro/macros';
import { writeKeymap } from '../core/keymapWrite';
import { writeMacros } from '../core/macroWrite';
import { stopLive } from '../core/live';
import { lightOn, setLightOn } from '../core/lightOn';
import { keymapStore, lightingStore, macroStore, perKeyStore, settingsStore, type PerKeySaved, type SavedKeymap } from './storage';

export interface Setup {
  keymap: SavedKeymap;
  settings: Settings;
  lighting: Lighting;
  perKey: PerKeySaved;
  /** Which of the two the keys show. */
  lightOn: 'effect' | 'perkey';
  macros: Macro[];
}

/** The current edits on every page (drafts, else what was last sent). */
export function currentSetup(): Setup {
  return {
    keymap: keymapStore.load(), settings: settingsStore.load(), lighting: lightingStore.load(), perKey: perKeyStore.load(),
    lightOn: lightOn() === 'perkey' ? 'perkey' : 'effect', macros: macroStore.load(),
  };
}

/** Validates a setup from untrusted JSON (a stored profile or a backup file). */
export function parseSetup(v: unknown): Setup {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  return {
    keymap: keymapStore.parse(o.keymap), settings: settingsStore.parse(o.settings), lighting: lightingStore.parse(o.lighting),
    perKey: perKeyStore.parse(o.perKey), lightOn: o.lightOn === 'perkey' ? 'perkey' : 'effect', macros: macroStore.parse(o.macros),
  };
}

/** Puts a setup into every page's editor without sending anything. */
export function loadIntoEditors(s: Setup) {
  keymapStore.save(s.keymap); settingsStore.save(s.settings); lightingStore.save(s.lighting); perKeyStore.save(s.perKey); macroStore.save(s.macros);
}

export interface WriteResult { done: string[]; skipped: string[] }
type Progress = (step: string) => void;

/**
 * Sends a setup to the keyboard, part by part. Each part that succeeds is recorded as sent
 * straight away, so if one fails the pages still show correctly which parts reached the keyboard.
 * Macros are skipped over 2.4 GHz (that write is experimental and only offered on the Macros page).
 * withPerKey: false leaves the stored per-key colours alone (Reset doesn't touch them).
 */
export async function writeSetup(t: Transport, s: Setup, onStep: Progress = () => {}, withPerKey = true): Promise<WriteResult> {
  const done: string[] = [], skipped: string[] = [];
  const dongle = t.kind === 'dongle';
  await stopLive();

  for (const layer of ['base', 'fn'] as Layer[]) {
    onStep(`${layer === 'base' ? 'Base' : 'Fn'} layer`);
    await writeKeymap(t, layer, s.keymap[layer]);
    keymapStore.markSent({ ...keymapStore.sent(), [layer]: s.keymap[layer] }, keymapStore.load());
    done.push(`${layer === 'base' ? 'base' : 'Fn'} layer`);
  }

  onStep('Settings');
  if (dongle) await t.request(dongleSettingsFrame(s.settings), { replyOptional: true });
  else await runUsb(t, usbSettingsPackets(s.settings));
  settingsStore.markSent(s.settings, settingsStore.load());
  done.push('settings');

  if (dongle) skipped.push('macros (they need the USB cable here; the Macros page can try 2.4 GHz)');
  else {
    onStep('Macros');
    await writeMacros(t, s.macros);
    macroStore.markSent(s.macros, macroStore.load());
    done.push('macros');
  }

  if (s.lightOn === 'perkey' && withPerKey) {
    onStep('Per-key colours');
    if (dongle) for (const f of donglePerKeyFrames(s.perKey.colors, s.perKey.brightness)) await t.request(f);
    else await runUsb(t, usbPerKeyPackets(s.perKey.colors, s.perKey.brightness));
    perKeyStore.markSent(s.perKey, perKeyStore.load());
    setLightOn('perkey');
    done.push('per-key colours');
  } else {
    onStep('Lighting');
    if (dongle) await t.request(dongleLightingFrame(s.lighting));
    else await runUsb(t, usbLightingPackets(s.lighting));
    lightingStore.markSent(s.lighting, lightingStore.load());
    setLightOn('effect');
    done.push('lighting effect');
  }
  return { done, skipped };
}

/** What Reset writes: factory keymaps, no macros, default settings and the default lighting effect. */
export const DEFAULT_SETUP = (): Setup => ({
  keymap: { base: {}, fn: {} }, settings: DEFAULT_SETTINGS, lighting: DEFAULT_LIGHTING, perKey: perKeyStore.sent(), lightOn: 'effect', macros: [],
});

/**
 * Resets the keyboard to defaults. The Keymap, Settings and Lighting editors follow it; your
 * recorded macros and per-key colours stay in the editors (unsent), so nothing you made is lost.
 */
export async function resetKeyboard(t: Transport, onStep?: Progress): Promise<WriteResult> {
  const d = DEFAULT_SETUP();
  const r = await writeSetup(t, d, onStep, false);
  keymapStore.markSent(d.keymap); settingsStore.markSent(d.settings); lightingStore.markSent(d.lighting);
  return r;
}

// ── Profiles: named setups kept in this browser ──
const PROFILES = 'kbwd.profiles';
export interface Profile { name: string; savedAt: number; setup: Setup }

export function listProfiles(): Profile[] {
  try {
    const v = JSON.parse(localStorage.getItem(PROFILES) ?? '[]');
    if (!Array.isArray(v)) return [];
    return v.filter((p) => p && typeof p.name === 'string').map((p) => ({ name: p.name.slice(0, 60), savedAt: Number(p.savedAt) || 0, setup: parseSetup(p.setup) }));
  } catch { return []; }
}
const store = (ps: Profile[]) => { localStorage.setItem(PROFILES, JSON.stringify(ps)); };

/** Saves the current edits under a name, replacing a profile with the same name. */
export function saveProfile(name: string): Profile[] {
  const n = name.trim().slice(0, 60);
  if (!n) throw new Error('Give the profile a name');
  const ps = listProfiles().filter((p) => p.name !== n);
  ps.push({ name: n, savedAt: Date.now(), setup: currentSetup() });
  ps.sort((a, b) => a.name.localeCompare(b.name));
  store(ps);
  return ps;
}

export function deleteProfile(name: string): Profile[] {
  const ps = listProfiles().filter((p) => p.name !== name);
  store(ps);
  return ps;
}
