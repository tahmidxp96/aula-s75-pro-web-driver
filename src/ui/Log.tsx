import type { LogEntry } from '../transport/types';
import { toHex } from '../util/hex';

const time = (t: number) => new Date(t).toLocaleTimeString([], { hour12: false }) + '.' + String(t % 1000).padStart(3, '0');
const arrow = { out: '→', in: '←', info: '•', error: '!' };

export function Log({ entries, onClear }: { entries: LogEntry[]; onClear: () => void }) {
  const copy = () => navigator.clipboard?.writeText(
    entries.map((e) => `${time(e.t)} ${arrow[e.dir]} ${e.bytes ? toHex(e.bytes) : e.text}`).join('\n'));
  return (
    <section class="card">
      <header class="row">
        <h2>Log</h2>
        <span class="spacer" />
        <button onClick={copy} disabled={!entries.length}>Copy</button>
        <button onClick={onClear} disabled={!entries.length}>Clear</button>
      </header>
      <ol class="log">
        {entries.length === 0 && <li class="muted">No traffic yet.</li>}
        {entries.map((e, i) => (
          <li key={i} class={e.dir}>
            <span class="muted">{time(e.t)}</span> <b>{arrow[e.dir]}</b>{' '}
            {e.bytes ? <code>{toHex(e.bytes)}</code> : e.text}
          </li>
        ))}
      </ol>
    </section>
  );
}
