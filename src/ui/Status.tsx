/** Result of the last write, shown right beside the button that caused it. */
export const Status = ({ msg, fallback }: { msg: string; fallback?: string }) => {
  const text = msg || fallback || '';
  const err = /^(Failed|Error)/.test(msg);
  return <span class={`status${msg ? '' : ' muted'}${err ? ' err' : ''}`} role="status" aria-live="polite">{text}</span>;
};
