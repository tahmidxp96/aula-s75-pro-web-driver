/** Result of the last write, shown right beside the button that caused it. */
const OK = /^(Applied|Sent\.|Done|Uploaded|Saved)|\bwritten\b/;

export const Status = ({ msg, fallback }: { msg: string; fallback?: string }) => {
  const text = msg || fallback || '';
  const err = /^(Failed|Error)/.test(msg);
  // A success gets a tick and a short flash so it is noticed. Keying on the message restarts
  // the flash for each new result (a write always passes through "Sending…" first).
  const ok = !err && OK.test(msg);
  return <span key={ok ? msg : 'status'} class={`status${msg ? '' : ' muted'}${err ? ' err' : ''}${ok ? ' ok' : ''}`} role="status" aria-live="polite">
    {ok && <span aria-hidden="true">✓ </span>}{text}</span>;
};
