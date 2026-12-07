import type { TransportKind } from '../transport/types';

export interface DeviceModel {
  id: string;
  name: string;
  transport: TransportKind;
  vendorId: number;
  productId: number;
  usagePage: number;
  usage: number;
  /** optional second interface for the built-in screen (4096-byte output reports) */
  screenUsagePage?: number;
}

// IDs from community reverse engineering (open-aula, aula-s75-macos).
// Note: 05ac:024f is shared with other brands' receivers, so we also match the
// vendor collection (usage page/usage).
export const MODELS: DeviceModel[] = [
  { id: 's75pro-usb', name: 'AULA S75 Pro (USB)', transport: 'usb',
    vendorId: 0x0c45, productId: 0x800a, usagePage: 0xff13, usage: 0x01, screenUsagePage: 0xff68 },
  { id: 's75pro-dongle', name: 'AULA S75 Pro (2.4 GHz receiver)', transport: 'dongle',
    vendorId: 0x05ac, productId: 0x024f, usagePage: 0xff60, usage: 0x61 },
];

export const HID_FILTERS: HIDDeviceFilter[] = MODELS.flatMap(({ vendorId, productId, usagePage, usage, screenUsagePage }) => [
  { vendorId, productId, usagePage, usage },
  ...(screenUsagePage ? [{ vendorId, productId, usagePage: screenUsagePage }] : []),
]);

/** The screen interface: same keyboard, vendor page, ≥4096-byte output report. */
export const isScreenInterface = (m: DeviceModel, d: HIDDevice) =>
  !!m.screenUsagePage && d.vendorId === m.vendorId && d.productId === m.productId &&
  d.collections.some((c) => c.usagePage === m.screenUsagePage);

export const matchModel = (d: HIDDevice) =>
  MODELS.find((m) => m.vendorId === d.vendorId && m.productId === d.productId &&
    d.collections.some((c) => c.usagePage === m.usagePage && c.usage === m.usage));
