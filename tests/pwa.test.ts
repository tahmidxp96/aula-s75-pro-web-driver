import { describe, expect, it } from 'vitest';
import manifestText from '../public/manifest.webmanifest?raw';
import { onPwaChange, startLaunchHandling, tabFromUrl, takePendingImage, takeWantedTab, setBusy } from '../src/core/pwa';
import { claimKeyboard, releaseKeyboard } from '../src/core/single';
import { canCaptureShortcuts } from '../src/core/capture';

const manifest = JSON.parse(manifestText);
// PNG files as data URLs, to read their size from the header.
const shots = import.meta.glob('../public/screenshots/*.png', { query: '?inline', import: 'default', eager: true }) as Record<string, string>;
const pngSize = (dataUrl: string) => { const b = Uint8Array.from(atob(dataUrl.split(',')[1]).slice(0, 24), (c) => c.charCodeAt(0)); const v = new DataView(b.buffer); return `${v.getUint32(16)}x${v.getUint32(20)}`; };
const TABS = ['lighting', 'keymap', 'macros', 'settings', 'screen', 'guide', 'diagnostics', 'advanced'];

describe('launch helpers', () => {
  it('reads the tab from the address', () => {
    expect(tabFromUrl('https://x.test/app/?tab=screen')).toBe('screen');
    expect(tabFromUrl('https://x.test/app/')).toBeNull();
  });
  it('hands out a launch only once', () => {
    expect(takeWantedTab()).toBeNull();
    expect(takePendingImage()).toBeNull();
  });
  it('busy jobs can be set and cleared without a window', () => {
    expect(() => { setBusy('x', true); setBusy('x', false); }).not.toThrow();
  });
});

describe('opening a file with the app', () => {
  it('hands the picture to the Screen tab and notifies listeners', async () => {
    let consumer: ((p: unknown) => Promise<void>) | undefined;
    (globalThis as Record<string, unknown>).window = { launchQueue: { setConsumer: (fn: typeof consumer) => { consumer = fn; } } };
    let notified = 0;
    const off = onPwaChange(() => notified++);
    startLaunchHandling();
    const file = new File([new Uint8Array([71, 73, 70])], 'cat.gif', { type: 'image/gif' });
    await consumer!({ targetURL: 'https://x.test/app/?tab=screen', files: [{ getFile: async () => file }] });
    expect(notified).toBe(1);
    expect(takeWantedTab()).toBe('screen');
    expect(takePendingImage()?.name).toBe('cat.gif');
    expect(takePendingImage()).toBeNull(); // only once
    off();
    delete (globalThis as Record<string, unknown>).window;
  });
});

describe('single window lock', () => {
  it('carries on when Web Locks are missing', async () => {
    expect(await claimKeyboard()).toBe(true);
    releaseKeyboard();
  });
});

describe('shortcut capture', () => {
  it('reports unsupported outside a browser', () => expect(canCaptureShortcuts()).toBe(false));
});

describe('manifest', () => {
  it('shortcuts and file handlers point at real tabs inside the scope', () => {
    for (const s of manifest.shortcuts) expect(TABS).toContain(tabFromUrl('https://x.test/' + s.url.replace('./', '')));
    for (const f of manifest.file_handlers) expect(tabFromUrl('https://x.test/' + f.action.replace('./', ''))).toBe('screen');
    expect(manifest.launch_handler.client_mode[0]).toBe('focus-existing');
  });
  it('lists screenshots that exist at the stated size', () => {
    for (const s of manifest.screenshots) {
      const png = shots['../public/' + s.src];
      expect(png, s.src).toBeTruthy();
      expect(pngSize(png)).toBe(s.sizes);
    }
  });
});
