import { describe, expect, it } from 'vitest';
import { bluetoothReport, bluetoothVerdict } from '../src/diag/bluetooth';

const bt = (pages: number[]) => ({
  productName: 'BT keyboard', vendorId: 0x1234, productId: 0x5678,
  collections: pages.map((usagePage) => ({ usagePage, usage: 1 })),
});

describe('bluetoothVerdict', () => {
  it('spots the cable and the receiver by their settings channel', () => {
    expect(bluetoothVerdict([{ productName: '', vendorId: 0x0c45, productId: 0x800a, collections: [{ usagePage: 0xff13, usage: 1 }] }]))
      .toEqual({ kind: 'wired', model: 'AULA S75 Pro (USB)' });
    expect(bluetoothVerdict([{ productName: '', vendorId: 0x05ac, productId: 0x024f, collections: [{ usagePage: 0xff60, usage: 0x61 }] }]).kind).toBe('wired');
  });

  it('reads the S75 Pro over Bluetooth, which reuses the receiver IDs, as standard only', () => {
    // Collections as reported by a real S75 Pro paired over Bluetooth.
    expect(bluetoothVerdict([{ productName: 'AULA-S75Pro-1', vendorId: 0x05ac, productId: 0x024f,
      collections: [{ usagePage: 0x0c, usage: 1 }, { usagePage: 0x0c, usage: 1 }, { usagePage: 0x01, usage: 0x0e }] }]))
      .toEqual({ kind: 'standard', sharedIds: true });
  });

  it('finds vendor channels across every interface of the device', () => {
    expect(bluetoothVerdict([bt([0x01, 0x0c]), bt([0xff60, 0x01, 0xff13])]))
      .toEqual({ kind: 'vendor', pages: [0xff13, 0xff60] });
  });

  it('reports standard-only devices', () => {
    expect(bluetoothVerdict([bt([0x01, 0x0c])])).toEqual({ kind: 'standard', sharedIds: false });
    expect(bluetoothVerdict([])).toEqual({ kind: 'standard', sharedIds: false });
  });
});

describe('bluetoothReport', () => {
  it('lists IDs and collections in hex', () => {
    const d = [bt([0x0c, 0xff60])];
    expect(bluetoothReport(d, bluetoothVerdict(d), 'Chrome')).toBe([
      'Bluetooth check', 'Result: vendor', 'BT keyboard 1234:5678',
      '  usage page 000c usage 0001', '  usage page ff60 usage 0001', 'Browser: Chrome',
    ].join('\n'));
  });
});
