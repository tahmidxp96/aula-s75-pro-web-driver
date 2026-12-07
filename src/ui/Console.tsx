import { useState } from 'preact/hooks';
import type { Transport } from '../transport/types';
import { describe } from '../protocol/s75pro/safety';
import { withChecksum } from '../protocol/s75pro/dongle';
import { parseHex, toHex } from '../util/hex';

export function Console({ transport }: { transport: Transport }) {
  const [text, setText] = useState(transport.kind === 'usb' ? '04 18' : '20 01 00');
  const [autoSum, setAutoSum] = useState(true);
  const [unsafe, setUnsafe] = useState(false);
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

  const toggleUnsafe = (on: boolean) => {
    if (on && !confirm('Raw mode sends bytes that are not on the safety allowlist. Unknown commands can corrupt settings or brick the keyboard. Only continue if you know exactly what the bytes do.')) return;
    setUnsafe(on);
  };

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
      <textarea rows={2} value={text} onInput={(e) => setText((e.target as HTMLTextAreaElement).value)} spellcheck={false} />
      <p class="small"><span class="muted">{preview}</span>
        {bytes && transport.kind === 'dongle' && autoSum && <> · checksum <code>{toHex(bytes.subarray(31))}</code></>}
      </p>
      <div class="row">
        {transport.kind === 'dongle' && (
          <label><input type="checkbox" checked={autoSum} onChange={(e) => setAutoSum((e.target as HTMLInputElement).checked)} /> Auto checksum</label>
        )}
        <label class={unsafe ? 'danger' : ''}>
          <input type="checkbox" checked={unsafe} onChange={(e) => toggleUnsafe((e.target as HTMLInputElement).checked)} /> Raw mode (skip allowlist)
        </label>
        <span class="spacer" />
        <button class="primary" onClick={send} disabled={!bytes || busy}>Send</button>
      </div>
      {err && <p class="error">{err}</p>}
    </section>
  );
}
