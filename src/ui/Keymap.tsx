import { Tip } from './tips';
import { Status } from './Status';
import { useEffect, useState } from 'preact/hooks';
import type { Transport } from '../transport/types';
import { FN_INDEX, REMAPPABLE, S75PRO } from '../devices/layouts/s75pro';
import type { KeyDef } from '../devices/layouts/types';
import { byCode, CONSUMER, KEYBOARD, MODS } from '../protocol/keycodes';
import { writeKeymap } from '../core/keymapWrite';
import { actionLabel, MOUSE_ACTIONS, parseKeymap, type KeyAction, type Keymap as Map, type Layer } from '../protocol/s75pro/keymap';
import { KeyboardView } from './KeyboardView';
import { modNames, useOS } from '../core/platform';
import { F_INDEX, fRow, fnShortcuts, modeForOS, type Fx } from '../devices/s75pro-manual';
import { keymapStore as store, loadMacros, type SavedKeymap as Saved } from './storage';
import { MODES } from '../protocol/s75pro/macros';


const MOD_CODES = /^(Control|Shift|Alt|Meta)/;

export function Keymap({ transport }: { transport: Transport }) {
  const os = useOS();
  // What unmapped keys do out of the box (from the manual): F-row media on the base
  // layer, real F-keys and the built-in shortcuts on the Fn layer.
  const fwMode = modeForOS(os), fRowFx = fRow(fwMode), fnFx = fnShortcuts(fwMode);
  const factory = (d: KeyDef): Fx | null | undefined => {
    if (d.code && d.code in F_INDEX) return layer === 'base' ? fRowFx[F_INDEX[d.code]] : { short: d.label!, long: `Sends ${d.label}` };
    return layer === 'fn' && d.code ? fnFx[d.code] : undefined;
  };
  const mods = modNames(os);
  const [layer, setLayer] = useState<Layer>('base');
  const [maps, setMaps] = useState<Saved>(store.load);     // edited state
  const [applied, setApplied] = useState<Saved>(store.sent); // last written to keyboard
  useEffect(() => store.save(maps), [maps]);
  const [sel, setSel] = useState<KeyDef | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const map = maps[layer];
  const dirty = JSON.stringify(map) !== JSON.stringify(applied[layer]);
  const other: Layer = layer === 'base' ? 'fn' : 'base';
  const otherDirty = JSON.stringify(maps[other]) !== JSON.stringify(applied[other]);
  const assign = (a: KeyAction) => {
    if (!sel?.idx) return;
    const next = { ...map };
    if (a.t === 'default') delete next[sel.idx]; else next[sel.idx] = a;
    setMaps({ ...maps, [layer]: next });
  };

  // "Press a key" capture: takes the physical key + held modifiers.
  useEffect(() => {
    if (!capturing) return;
    const onDown = (e: KeyboardEvent) => {
      e.preventDefault();
      if (MOD_CODES.test(e.code) && !e.repeat) return; // wait for the main key; modifiers alone via keyup
      const kc = byCode.get(e.code);
      if (!kc) { setMsg(`That key (${e.code}) can't be assigned here.`); return; }
      const held = (e.ctrlKey ? 1 : 0) | (e.shiftKey ? 2 : 0) | (e.altKey ? 4 : 0) | (e.metaKey ? 8 : 0);
      assign({ t: 'key', hid: kc.hid, mods: held });
      setCapturing(false);
    };
    const onUp = (e: KeyboardEvent) => {
      if (!MOD_CODES.test(e.code)) return;
      const kc = byCode.get(e.code);
      if (kc) { assign({ t: 'key', hid: kc.hid, mods: 0 }); setCapturing(false); }
    };
    window.addEventListener('keydown', onDown, true);
    window.addEventListener('keyup', onUp, true);
    return () => { window.removeEventListener('keydown', onDown, true); window.removeEventListener('keyup', onUp, true); };
  }, [capturing, sel, layer, maps]);

  const write = async (m: Map) => {
    setBusy(true); setMsg('Writing…');
    try {
      await writeKeymap(transport, layer, m);
      const next = { ...applied, [layer]: m };
      setApplied(next); store.markSent(next, { ...maps, [layer]: m });
      setMsg(`${layer === 'base' ? 'Base' : 'Fn'} layer written. Try your keys.`);
    } catch (e) { setMsg('Failed: ' + (e as Error).message); }
    finally { setBusy(false); }
  };

  const resetLayer = () => {
    if (!confirm(`Restore every key on the ${layer === 'base' ? 'base' : 'Fn'} layer to its factory function?`)) return;
    setMaps({ ...maps, [layer]: {} });
    write({});
  };

  const exportJson = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(maps, null, 2)], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: 's75pro-keymap.json' }).click();
    URL.revokeObjectURL(url);
  };
  const importJson = async (f: File) => {
    try {
      const s = JSON.parse(await f.text());
      if (!s || typeof s !== 'object' || (!s.base && !s.fn)) throw 0;
      const b = parseKeymap(s.base), n = parseKeymap(s.fn), dropped = b.dropped + n.dropped;
      setMaps({ base: b.map, fn: n.map });
      setMsg(`Imported. ${dropped ? `Skipped ${dropped} invalid entr${dropped === 1 ? 'y' : 'ies'}. ` : ''}Review, then write.`);
    }
    catch { setMsg('That file is not a keymap export.'); }
  };

  const cur = sel?.idx !== undefined ? map[sel.idx] : undefined;
  const kind = cur?.t ?? 'default';

  return (
    <section class="card">
      <header class="row wrap">
        <h2>Keymap</h2>
        <Tip label="About layers">The Fn layer is what keys do while you hold Fn. Each layer is written separately. The keyboard can't report its keymap, so this starts from what you last wrote in this browser.</Tip>
        {transport.kind === 'dongle' && <span class="badge" title="Implemented from the reverse-engineered protocol, not yet confirmed over 2.4 GHz">experimental over 2.4 GHz</span>}
        <span class="spacer" />
        <nav class="seg" role="tablist">
          {(['base', 'fn'] as Layer[]).map((l) => (
            <button key={l} role="tab" aria-selected={layer === l} onClick={() => { setLayer(l); setCapturing(false); }}>
              {l === 'base' ? 'Base layer' : 'Fn layer'}
            </button>
          ))}
        </nav>
      </header>
      <p class="muted small">Writing replaces the whole layer. Keys you leave blank keep their factory function.</p>

      <KeyboardView layout={S75PRO}
        onKey={(d) => { if (d.idx !== undefined) { setSel(d); setCapturing(false); setMsg(''); } }}
        classFor={(d) => [d.idx !== undefined && map[d.idx] && 'remapped', sel?.idx === d.idx && d.idx !== undefined && 'selected',
          d.idx === undefined && 'nokey'].filter(Boolean).join(' ')}
        labelFor={(d) => (d.idx !== undefined && map[d.idx] ? actionLabel(map[d.idx], mods) : factory(d)?.short)}
        titleFor={(d) => (d.idx === FN_INDEX ? 'Fn is locked so you can always reach the Fn layer' : d.idx === undefined ? 'Not remappable'
          : d.idx !== undefined && map[d.idx] ? d.code : factory(d) ? `${d.label}: ${factory(d)!.long} (factory default)` : d.code)} />

      {sel && (
        <div class="assign">
          <div class="row wrap">
            <b>{sel.label || 'Space'}</b>
            <span class="muted small">→ {actionLabel(cur, mods) || 'factory default'}</span>
          </div>
          {sel.idx === FN_INDEX ? (
            <p class="muted small">Fn can't be remapped: changing it could lock you out of the Fn layer.</p>
          ) : !REMAPPABLE.has(sel.idx!) ? null : (
            <>
              <div class="row wrap">
                <button class={capturing ? 'primary' : ''} onClick={() => setCapturing(!capturing)}>
                  {capturing ? 'Press a key or shortcut… (click to cancel)' : 'Press a key to assign'}
                </button>
                <button onClick={() => assign({ t: 'default' })} disabled={kind === 'default'}>Factory default</button>
                <button onClick={() => assign({ t: 'disabled' })} disabled={kind === 'disabled'}>Disable key</button>
              </div>
              <div class="controls">
                <label class="field"><span>Keyboard key</span>
                  <select value={cur?.t === 'key' ? cur.hid : ''} onChange={(e) => {
                    const hid = Number((e.target as HTMLSelectElement).value);
                    assign({ t: 'key', hid, mods: cur?.t === 'key' ? cur.mods : 0 });
                  }}>
                    <option value="" disabled>Choose…</option>
                    {KEYBOARD.map((k) => <option key={k.hid} value={k.hid}>{k.label}</option>)}
                  </select>
                </label>
                <label class="field"><span>Media / app</span>
                  <select value={cur?.t === 'media' ? cur.usage : ''} onChange={(e) => assign({ t: 'media', usage: Number((e.target as HTMLSelectElement).value) })}>
                    <option value="" disabled>Choose…</option>
                    {CONSUMER.map((k) => <option key={k.hid} value={k.hid}>{k.label}</option>)}
                  </select>
                </label>
                <label class="field"><span>Mouse <span class="badge" title="Bytes from AULA's driver, not yet confirmed on a real keyboard">experimental</span></span>
                  <select value={cur?.t === 'mouse' ? cur.id : ''} onChange={(e) => assign({ t: 'mouse', id: Number((e.target as HTMLSelectElement).value) })}>
                    <option value="" disabled>Choose…</option>
                    {MOUSE_ACTIONS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                  </select>
                </label>
                <label class="field"><span>Macro</span>
                  <select value={cur?.t === 'macro' ? cur.index : ''}
                    onChange={(e) => assign({ t: 'macro', index: Number((e.target as HTMLSelectElement).value), mode: cur?.t === 'macro' ? cur.mode : 0, loops: cur?.t === 'macro' ? cur.loops : 1 })}>
                    <option value="" disabled>{loadMacros().length ? 'Choose…' : 'No macros yet'}</option>
                    {loadMacros().map((m, i) => <option key={i} value={i}>M{i + 1} · {m.name}</option>)}
                  </select>
                </label>
                {cur?.t === 'macro' && (
                  <label class="field"><span>Play mode</span>
                    <span class="row">
                      <select value={cur.mode} onChange={(e) => assign({ ...cur, mode: Number((e.target as HTMLSelectElement).value) })}>
                        {MODES.map((m, i) => <option key={m} value={i}>{m}</option>)}
                      </select>
                      {cur.mode === 1 && <input type="number" min={1} max={255} value={cur.loops} style="width:4.5em" aria-label="Repeat count"
                        onInput={(e) => assign({ ...cur, loops: Math.min(255, Math.max(1, Number((e.target as HTMLInputElement).value) || 1)) })} />}
                    </span>
                  </label>
                )}
                {cur?.t === 'key' && (
                  <div class="field"><span>With modifiers</span>
                    <div class="row wrap">
                      {MODS.map((m, i) => (
                        <label key={m.bit} class="small"><input type="checkbox" checked={!!(cur.mods & m.bit)}
                          onChange={() => assign({ ...cur, mods: cur.mods ^ m.bit })} /> {mods[i]}</label>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      <div class="row wrap apply-bar">
        <button onClick={exportJson}>Export</button>
        <label class="button">Import<input type="file" accept="application/json" hidden
          onChange={(e) => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) importJson(f); }} /></label>
        <button onClick={resetLayer} disabled={busy}>Reset layer to factory</button>
        <span class="spacer" />
        {dirty && <button onClick={() => setMaps({ ...maps, [layer]: applied[layer] })} title="Go back to what you last wrote">Undo changes</button>}
        <Status msg={msg} fallback={dirty ? 'Not sent yet'
          : `No changes on this layer to write yet.${otherDirty ? ` The ${other === 'fn' ? 'Fn' : 'base'} layer has changes that aren't sent.` : ''}`} />
        <Tip label="About reset and export">Reset layer to factory puts every key on this layer back the way it shipped. Export and Import save and load your layout as a file.</Tip>
        <button class="primary big" onClick={() => write(map)} disabled={busy || !dirty}>Write {layer === 'base' ? 'base' : 'Fn'} layer</button>
      </div>
    </section>
  );
}
