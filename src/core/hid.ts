import { HID_FILTERS, isScreenInterface, matchModel, type DeviceModel } from '../devices/registry';
import { DongleTransport } from '../transport/dongle';
import { UsbFeatureTransport } from '../transport/usb';
import type { Transport } from '../transport/types';
import { waitForKeypress } from './wake';

export const hidSupported = () => typeof navigator !== 'undefined' && 'hid' in navigator;

export interface Connected { model: DeviceModel; device: HIDDevice; transport: Transport; screen?: HIDDevice }

export function toConnected(device: HIDDevice): Connected | null {
  const model = matchModel(device);
  if (!model) return null;
  const transport = model.transport === 'usb'
    ? new UsbFeatureTransport(device)
    : new DongleTransport(device, { waitForWake: () => waitForKeypress() });
  return { model, device, transport };
}

/** Prompts the user to pick a supported keyboard. */
/** Attaches the screen interface (if authorised) to a connection. */
export async function withScreen(c: Connected | null, picked: HIDDevice[] = []): Promise<Connected | null> {
  if (!c) return c;
  const pool = [...picked, ...(await navigator.hid.getDevices())];
  c.screen = pool.find((d) => isScreenInterface(c.model, d));
  return c;
}

export async function requestKeyboard(): Promise<{ conn: Connected | null; devices: HIDDevice[] }> {
  const devices = await navigator.hid.requestDevice({ filters: HID_FILTERS });
  return { conn: await withScreen(devices.map(toConnected).find(Boolean) ?? null, devices), devices };
}

/** Reconnects to a previously authorised keyboard without a prompt. */
export async function restoreKeyboard(): Promise<Connected | null> {
  const devices = await navigator.hid.getDevices();
  return withScreen(devices.map(toConnected).find(Boolean) ?? null);
}

/** Prompts for any HID device, for read-only inspection. */
export const requestAnyDevice = () => navigator.hid.requestDevice({ filters: [] });

export interface ReportSummary { type: 'input' | 'output' | 'feature'; id: number; bytes: number }
export interface CollectionSummary { usagePage: number; usage: number; reports: ReportSummary[] }

export function summarize(d: HIDDevice): CollectionSummary[] {
  const size = (r: HIDReportInfo) =>
    Math.ceil((r.items ?? []).reduce((s, i) => s + (i.reportSize ?? 0) * (i.reportCount ?? 0), 0) / 8);
  const map = (type: ReportSummary['type'], rs?: HIDReportInfo[]) =>
    (rs ?? []).map((r) => ({ type, id: r.reportId ?? 0, bytes: size(r) }));
  return d.collections.map((c) => ({
    usagePage: c.usagePage ?? 0,
    usage: c.usage ?? 0,
    reports: [...map('input', c.inputReports), ...map('output', c.outputReports), ...map('feature', c.featureReports)],
  }));
}
