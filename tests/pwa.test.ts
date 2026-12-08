import { describe, expect, it } from 'vitest';
import manifestText from '../public/manifest.webmanifest?raw';
import { tabFromUrl, takePendingImage, takeWantedTab, setBusy } from '../src/core/pwa';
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
