import { MODELS, matchModel } from '../devices/registry';

/** The parts of a WebHID device the Bluetooth check looks at. Only read, never opened. */
export interface ProbeDevice {
  productName: string;
  vendorId: number;
  productId: number;
  collections: { usagePage?: number; usage?: number }[];
}

export type BluetoothVerdict =
  /** The device picked is the cable or the receiver, which the app already supports. */
  | { kind: 'wired'; model: string }
  /** A vendor channel is offered, so settings over Bluetooth might be possible. */
  | { kind: 'vendor'; pages: number[] }
  /**
   * Only standard channels (keys, media keys), so a browser can't change settings.
   * sharedIds: the device reports a supported model's IDs. The S75 Pro does this over
   * Bluetooth, where it uses the receiver's 05ac:024f but has no settings channel.
   */
  | { kind: 'standard'; sharedIds: boolean };

const VENDOR_PAGE = 0xff00;
const h4 = (n: number) => n.toString(16).padStart(4, '0');

export function bluetoothVerdict(devices: ProbeDevice[]): BluetoothVerdict {
  // Match on the settings channel as well as the IDs: over Bluetooth the keyboard reuses
  // the receiver's IDs, so IDs alone can't tell the two apart.
  for (const d of devices) {
    const m = matchModel(d as HIDDevice);
    if (m) return { kind: 'wired', model: m.name };
  }
  const sharedIds = devices.some((d) => MODELS.some((x) => x.vendorId === d.vendorId && x.productId === d.productId));
  const pages = [...new Set(devices.flatMap((d) => d.collections.map((c) => c.usagePage ?? 0)))]
    .filter((p) => p >= VENDOR_PAGE).sort((a, b) => a - b);
  return pages.length ? { kind: 'vendor', pages } : { kind: 'standard', sharedIds };
}

/** Plain-text result to paste into a GitHub issue. Holds no personal data, only device IDs. */
export function bluetoothReport(devices: ProbeDevice[], verdict: BluetoothVerdict, ua = ''): string {
  const lines = ['Bluetooth check', `Result: ${verdict.kind}`];
  for (const d of devices) {
    lines.push(`${d.productName || 'Unnamed device'} ${h4(d.vendorId)}:${h4(d.productId)}`);
    for (const c of d.collections) lines.push(`  usage page ${h4(c.usagePage ?? 0)} usage ${h4(c.usage ?? 0)}`);
  }
  if (ua) lines.push(`Browser: ${ua}`);
  return lines.join('\n');
}
