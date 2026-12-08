import { useEffect } from 'preact/hooks';
import type { Transport } from '../transport/types';
import { batteryBadge } from '../core/pwa';
import { OS_NAMES, useOS } from '../core/platform';
import { useBattery } from './useBattery';
import { fmtHours, hoursLeft } from '../devices/s75pro-manual';
import { loadJson } from './storage';

interface Props { transport?: Transport; label?: string; screen?: boolean }

/** Always-visible device summary: link, battery, layout, screen access. */
export function StatusPills({ transport, label, screen }: Props) {
  const os = useOS();
  const { level, supported } = useBattery(transport);
  useEffect(() => batteryBadge(transport && supported ? level : null), [transport, supported, level]);
  const link = !transport ? 'Not connected' : transport.kind === 'usb' ? 'USB cable' : '2.4 GHz';
  const battery = !transport ? '—' : !supported ? 'Wired' : level === null ? '…' : `${level}%`;
  const light = loadJson<{ mode: number; brightness: number } | null>('kbwd.lighting', null);
  const left = transport && supported && level !== null ? fmtHours(hoursLeft(level, light ?? undefined)) : null;
  const batteryTitle = !transport ? 'Connect to read the battery'
    : !supported ? 'The keyboard only reports battery over the 2.4 GHz receiver'
    : `Read from the keyboard every minute.${left ? ` About ${left} left at the current lighting (estimate from the manual's 30–80 h).` : ''} An asleep keyboard doesn't answer.`;
  const low = transport && supported && level !== null && level <= 20;
  return (
    <ul class="pills" aria-label="Keyboard status">
      <li class="pill" title={label}>
        <span class="pill-k"><span class={`dot${!transport ? ' off' : transport.mock ? ' mock' : ''}`} />link</span>
        <b>{transport ? (transport.mock ? 'demo · ' : '') + link : link}</b>
      </li>
      {/* On a phone-sized window the battery card only shows when there is a level to read. */}
      <li class={`pill${low ? ' low' : ''}${!transport || !supported ? ' hide-xs' : ''}`} title={batteryTitle}>
        <span class="pill-k">battery{left && ` · ~${left}`}</span>
        <b>{battery}</b>
      </li>
      <li class="pill hide-s" title="Key labels and setup help follow this. Change it in Settings.">
        <span class="pill-k">layout</span> <b>{OS_NAMES[os]}</b>
      </li>
      {transport?.kind === 'usb' && (
        <li class="pill hide-s" title="Screen uploads need access to the keyboard's screen interface">
          <span class="pill-k">screen</span> <b>{screen || transport.mock ? 'ready' : 'no access'}</b>
        </li>
      )}
    </ul>
  );
}
