import { summarize } from '../core/hid';
import { hex2 } from '../util/hex';

const h4 = (n: number) => '0x' + n.toString(16).padStart(4, '0');

export function DeviceInfo({ device }: { device: HIDDevice }) {
  const cols = summarize(device);
  return (
    <div>
      <p>
        <b>{device.productName || 'Unnamed device'}</b>{' '}
        <code>{h4(device.vendorId).slice(2)}:{h4(device.productId).slice(2)}</code>
      </p>
      <table>
        <thead><tr><th>Usage page</th><th>Usage</th><th>Reports (type · id · bytes)</th></tr></thead>
        <tbody>
          {cols.map((c, i) => (
            <tr key={i}>
              <td><code>{h4(c.usagePage)}</code></td>
              <td><code>{h4(c.usage)}</code></td>
              <td>{c.reports.length ? c.reports.map((r) => `${r.type} · ${hex2(r.id)} · ${r.bytes}`).join(', ') : <span class="muted">none exposed</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p class="muted small">The browser hides the typing channel for security, so it isn't listed. A settings channel has a usage page starting with ff.</p>
    </div>
  );
}
