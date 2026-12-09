import { useEffect, useState } from 'preact/hooks';
import type { Transport } from '../transport/types';
import { Lighting, SideLight } from './Lighting';
import { PerKey } from './PerKey';
import { LiveLight } from './LiveLight';
import { lightOn, onLightOn, type LightKind } from '../core/lightOn';

const MODES: { id: LightKind; label: string; note: string }[] = [
  { id: 'effect', label: 'Effect', note: 'One of the keyboard\'s built-in effects. Applying it replaces per-key colours and stops music or screen lighting.' },
  { id: 'perkey', label: 'Per-key colours', note: 'Your own colour for every key. Applying them replaces the effect and stops music or screen lighting.' },
  { id: 'live', label: 'Music and screen', note: 'The keys follow sound or your screen, or play a GIF, while this page is open. Applying an effect or per-key colours stops it.' },
];
const KEY = 'kbwd.lightMode';
const loadMode = (): LightKind => {
  try { const v = localStorage.getItem(KEY); if (MODES.some((m) => m.id === v)) return v as LightKind; } catch {}
  return lightOn() ?? 'effect';
};

/**
 * The Lighting tab: one switch for the three ways to light the keys, since only one can be
 * on the keyboard at a time. The other two stay mounted but hidden, so unsent edits and a
 * running music stream survive switching back and forth.
 */
export function LightingPage({ transport, id }: { transport: Transport; id: string }) {
  const [mode, setModeState] = useState<LightKind>(loadMode);
  const [on, setOn] = useState(lightOn);
  useEffect(() => onLightOn(() => setOn(lightOn())), []);
  const setMode = (m: LightKind) => { setModeState(m); try { localStorage.setItem(KEY, m); } catch {} };
  const cur = MODES.find((m) => m.id === mode)!;

  const onKey = (e: KeyboardEvent) => {
    const i = MODES.findIndex((m) => m.id === mode);
    const n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: MODES.length - 1 }[e.key];
    if (n === undefined) return;
    e.preventDefault();
    const next = MODES[(n + MODES.length) % MODES.length].id;
    setMode(next);
    document.getElementById(`lm-${next}`)?.focus();
  };

  return (
    <>
      <section class="card light-modes">
        <div class="seg light-switch" role="tablist" aria-label="Kind of lighting" onKeyDown={onKey}>
          {MODES.map((m) => (
            <button key={m.id} id={`lm-${m.id}`} role="tab" aria-selected={mode === m.id} aria-controls={`lp-${m.id}`}
              tabIndex={mode === m.id ? 0 : -1} onClick={() => setMode(m.id)}>
              {m.label}
              {on === m.id && <span class="on-kb" title="Last sent to the keyboard from this browser">{m.id === 'live' ? 'running' : 'on keyboard'}</span>}
            </button>
          ))}
        </div>
        <p class="muted small">{cur.note}</p>
      </section>
      <div id="lp-effect" role="tabpanel" aria-labelledby="lm-effect" hidden={mode !== 'effect'} class="light-panel">
        <Lighting key={id} transport={transport} />
      </div>
      <div id="lp-perkey" role="tabpanel" aria-labelledby="lm-perkey" hidden={mode !== 'perkey'} class="light-panel">
        <PerKey key={`perkey-${id}`} transport={transport} />
      </div>
      <div id="lp-live" role="tabpanel" aria-labelledby="lm-live" hidden={mode !== 'live'} class="light-panel">
        <LiveLight key={`live-${id}`} transport={transport} />
      </div>
      <SideLight key={`side-${id}`} transport={transport} />
    </>
  );
}
