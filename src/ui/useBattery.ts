import { useEffect, useState } from 'preact/hooks';
import type { Transport } from '../transport/types';
import { dongleBatteryFrame } from '../protocol/s75pro/clock';

const POLL_MS = 60_000;

/**
 * Battery level, polled quietly every minute. Only the 2.4 GHz receiver reports it;
 * over the cable `supported` is false. `level` is null until the keyboard answers.
 */
export function useBattery(transport?: Transport) {
  const [level, setLevel] = useState<number | null>(null);
  const supported = transport?.kind === 'dongle';
  useEffect(() => {
    setLevel(null);
    if (!transport || !supported) return;
    let alive = true;
    const read = async () => {
      try {
        const r = await transport.request(dongleBatteryFrame(), { quiet: true, replyOptional: true });
        if (alive && r.length) setLevel(r[3] || null); // 0 = no reading
      } catch { /* keep last value */ }
    };
    read();
    const id = setInterval(read, POLL_MS);
    return () => { alive = false; clearInterval(id); };
  }, [transport]);
  return { level, supported };
}
