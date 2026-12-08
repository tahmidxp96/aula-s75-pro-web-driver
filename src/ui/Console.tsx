import { useState } from 'preact/hooks';
import type { Transport } from '../transport/types';
import { describe } from '../protocol/s75pro/safety';
import { withChecksum } from '../protocol/s75pro/dongle';
import { parseHex, toHex } from '../util/hex';

export function Console({ transport }: { transport: Transport }) {
  const [text, setText] = useState(transport.kind === 'usb' ? '04 18' : '20 01 00');
  const [autoSum, setAutoSum] = useState(true);
  const [unsafe, setUnsafe] = useState(false);
  const [asking, setAsking] = useState(false); // raw-mode warning open
  const [typed, setTyped] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  let preview = '';
  let bytes: Uint8Array | null = null;
  try {
    bytes = parseHex(text);
    if (transport.kind === 'dongle' && autoSum) bytes = withChecksum(bytes);
    preview = `${describe(transport.kind, bytes)} · ${bytes.length} bytes`;
  } catch {
    preview = 'Invalid hex';
  }

  // Turning raw mode on needs the word "raw" typed into a warning, not a one-click dialog.
  const toggleUnsafe = (on: boolean) => {
    if (on) { setTyped(''); setAsking(true); } else setUnsafe(false);
  };
  const confirmRaw = () => { if (typed.trim().toLowerCase() === 'raw') { setUnsafe(true); setAsking(false); } };

  const send = async () => {
    if (!bytes) return;
    setErr(''); setBusy(true);
    try { await transport.request(bytes, { unsafe }); }
    catch (e) { setErr((e as Error).message); }
    finally { setBusy(false); }
  };

  return (
    <section class="card">
      <h2>Raw console</h2>
      <p class="muted small">
        {transport.kind === 'usb'
          ? 'Wired: 64-byte feature report, zero-padded. Reply is read ~35 ms later.'
          : 'Receiver: 32-byte frame [cmd, len, seq, data×28, checksum].'}
      </p>
      <textarea rows={2} aria-label="Bytes to send, in hex" value={text} onInput={(e) => setText((e.target as HTMLTextAreaElement).value)} spellcheck={false} />
      <p class="small"><span class="muted">{preview}</span>
        {bytes && transport.kind === 'dongle' && autoSum && <> · checksum <code>{toHex(bytes.subarray(31))}</code></>}
      </p>
      <div class="row">
        {transport.kind === 'dongle' && (
          <label><input type="checkbox" checked={autoSum} onChange={(e) => setAutoSum((e.target as HTMLInputElement).checked)} /> Auto checksum</label>
        )}
        <label class={unsafe ? 'danger' : ''}>
          <input type="checkbox" checked={unsafe || asking} onChange={(e) => toggleUnsafe((e.target as HTMLInputElement).checked)} /> Raw mode (skip allowlist)
        </label>
        <span class="spacer" />
        <button class="primary" onClick={send} disabled={!bytes || busy}>Send</button>
      </div>
      {asking && (
        <div class="raw-warn" role="alertdialog" aria-labelledby="raw-warn-h" aria-describedby="raw-warn-p">
          <h3 id="raw-warn-h">Turn on raw mode?</h3>
          <p id="raw-warn-p">Raw mode sends bytes that aren't on the safety allowlist. An unknown command can corrupt settings or brick the keyboard, and the firmware can't be reflashed from here. Only continue if you know exactly what the bytes do.</p>
          <label class="field"><span>Type <b>raw</b> to continue</span>
            <input class="text" value={typed} autoFocus autoComplete="off" spellcheck={false}
              onInput={(e) => setTyped((e.target as HTMLInputElement).value)}
              onKeyDown={(e) => { if (e.key === 'Enter') confirmRaw(); if (e.key === 'Escape') setAsking(false); }} /></label>
          <div class="row"><span class="spacer" />
            <button onClick={() => setAsking(false)}>Cancel</button>
            <button class="primary" disabled={typed.trim().toLowerCase() !== 'raw'} onClick={confirmRaw}>Turn on raw mode</button>
          </div>
        </div>
      )}
      {err && <p class="error">{err}</p>}
    </section>
  );
}
