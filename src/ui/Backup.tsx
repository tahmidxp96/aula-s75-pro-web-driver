import { useState } from 'preact/hooks';
import type { Transport } from '../transport/types';
import { Status } from './Status';
import { Tip } from './tips';
import { deleteProfile, listProfiles, loadIntoEditors, resetKeyboard, saveProfile, writeSetup, type Profile, type WriteResult } from './setup';
import { downloadBackup, readBackup, restoreBackup } from './backup';

const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const summary = (r: WriteResult, what: string) =>
  `${what}: ${list(r.done)}.${r.skipped.length ? ` Skipped ${list(r.skipped)}.` : ''}`;

/** Profiles, a backup file of everything, and a one-click reset. */
export function Backup({ transport, onChanged }: { transport: Transport; onChanged: () => void }) {
  const [profiles, setProfiles] = useState<Profile[]>(listProfiles);
  const [name, setName] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (label: string, fn: (step: (s: string) => void) => Promise<WriteResult>) => {
    setBusy(true); setMsg(`${label}…`);
    try { setMsg(summary(await fn((s) => setMsg(`${label}: ${s}…`)), label === 'Resetting' ? 'Done. Reset' : 'Done. Written')); }
    catch (e) { setMsg('Failed: ' + (e as Error).message + ' Parts written before this point are marked as sent on their pages.'); }
    finally { setBusy(false); onChanged(); }
  };

  const save = () => {
    try {
      const n = name.trim();
      if (profiles.some((p) => p.name === n) && !confirm(`Replace the profile "${n}"?`)) return;
      setProfiles(saveProfile(n)); setName(''); setMsg(`Saved "${n}".`);
    } catch (e) { setMsg('Failed: ' + (e as Error).message + '.'); }
  };
  const load = (p: Profile) => { loadIntoEditors(p.setup); onChanged(); setMsg(`Loaded "${p.name}" into the editors. Nothing is sent until you apply or write.`); };
  const write = (p: Profile) => {
    if (!confirm(`Write "${p.name}" to the keyboard? This replaces both keymap layers, the settings, ${transport.kind === 'usb' ? 'every macro, ' : ''}and the lighting.`)) return;
    loadIntoEditors(p.setup);
    void run('Writing', (step) => writeSetup(transport, p.setup, step));
  };
  const remove = (p: Profile) => { if (confirm(`Delete the profile "${p.name}"?`)) setProfiles(deleteProfile(p.name)); };

  const reset = () => {
    if (!confirm(`Reset the keyboard? Both keymap layers go back to factory, the settings and lighting effect to their defaults${transport.kind === 'usb' ? ', and every macro is removed from the keyboard' : ''}. Your recorded macros and per-key colours stay in the editors.`)) return;
    void run('Resetting', (step) => resetKeyboard(transport, step));
  };

  const restore = async (f: File) => {
    try {
      const entries = readBackup(JSON.parse(await f.text()));
      if (!confirm(`Restore this backup? It replaces your edits, profiles and preferences in this browser with the ones in the file, then reloads the page. Nothing is sent to the keyboard.`)) return;
      restoreBackup(entries);
      location.reload();
    } catch (e) { setMsg('Failed: ' + (e instanceof SyntaxError ? "that file isn't a backup from this app" : (e as Error).message) + '.'); }
  };

  return (
    <section class="card">
      <header class="row">
        <h2>Profiles, backup and reset</h2>
        <span class="badge" title="New, and not yet checked on a real keyboard">experimental</span>
        <Tip label="About profiles">A profile is a saved copy of your keymap, macros, settings and lighting, kept in this browser. Load puts it in the editors so you can review it; Write sends all of it to the keyboard. The keyboard keeps one setup at a time.</Tip>
      </header>

      <div class="field"><span>Profiles</span>
        {profiles.length === 0 && <p class="muted small">No profiles yet. Save your current setup to switch back to it later, for example one for work and one for games.</p>}
        <ul class="profiles">
          {profiles.map((p) => (
            <li key={p.name} class="row wrap">
              <b>{p.name}</b>
              <span class="muted small">{p.savedAt ? new Date(p.savedAt).toLocaleDateString() : ''}</span>
              <span class="spacer" />
              <button onClick={() => load(p)} disabled={busy}>Load</button>
              <button onClick={() => write(p)} disabled={busy}>Write to keyboard</button>
              <button class="x" aria-label={`Delete ${p.name}`} onClick={() => remove(p)} disabled={busy}>×</button>
            </li>
          ))}
        </ul>
        <div class="row wrap">
          <input class="text" value={name} maxLength={60} placeholder="Profile name" aria-label="Profile name"
            onInput={(e) => setName((e.target as HTMLInputElement).value)} onKeyDown={(e) => { if (e.key === 'Enter' && name.trim()) save(); }} />
          <button onClick={save} disabled={!name.trim()}>Save current setup</button>
        </div>
        <p class="muted small">Saves what the Keymap, Macros, Settings and Lighting pages show now, sent or not.</p>
      </div>

      <div class="field"><span>Backup file</span>
        <div class="row wrap">
          <button onClick={downloadBackup}>Download backup</button>
          <label class="button">Restore backup…<input type="file" accept="application/json,.json" hidden
            onChange={(e) => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) void restore(f); (e.target as HTMLInputElement).value = ''; }} /></label>
        </div>
        <p class="muted small">One file with your profiles, edits, screen drawings and preferences, for another browser or computer. It doesn't include your GIPHY key.</p>
      </div>

      <div class="row wrap apply-bar">
        <button class="danger" onClick={reset} disabled={busy}>Reset keyboard…</button>
        <Tip label="About reset">Writes the factory keymap on both layers, the default settings and the default lighting effect{transport.kind === 'usb' ? ', and clears the keyboard\'s macros' : ''}. It isn't a full factory reset of the firmware (no such command is known), and it doesn't change the screen or the clock. Download a backup first if you want to keep your current setup.</Tip>
        <span class="spacer" />
        <Status msg={msg} />
      </div>
    </section>
  );
}
