import { describe, expect, it } from 'vitest';
import { shouldPreload, supportFrameUrl, takePaymentReturn } from '../src/ui/Support';

// Node has no location or history; give the module a small stand-in.
const g = globalThis as unknown as { location: { href: string }; history: { replaceState: (a: unknown, b: string, url: string) => void } };
const visit = (href: string) => {
  g.location = { href };
  g.history = { replaceState: (_a, _b, url) => { g.location.href = url; } };
};

describe('support panel', () => {
  it('builds the SupportKori frame address from the page address only', () => {
    expect(supportFrameUrl('https://example.test/app/', null))
      .toBe('https://www.supportkori.com/widget/tahmidxp96?parent=https%3A%2F%2Fexample.test%2Fapp%2F');
    expect(supportFrameUrl('https://example.test/', 'SKR-1234567890-1')).toContain('&payment_id=SKR-1234567890-1');
  });

  it('takes a valid payment id from the address and removes it', () => {
    visit('https://example.test/app/?sk_payment=SKR-1734567890123-42#x');
    expect(takePaymentReturn()).toBe('SKR-1734567890123-42');
    expect(g.location.href).toBe('https://example.test/app/#x');
  });

  it('removes an invalid payment id without using it', () => {
    visit('https://example.test/?sk_payment=<script>');
    expect(takePaymentReturn()).toBeNull();
    expect(g.location.href).toBe('https://example.test/');
  });

  it('does nothing on a normal visit', () => {
    visit('https://example.test/?tab=screen');
    expect(takePaymentReturn()).toBeNull();
    expect(g.location.href).toBe('https://example.test/?tab=screen');
  });

  it('preloads unless saving data, on 2G or offline', () => {
    expect(shouldPreload({ onLine: true })).toBe(true);
    expect(shouldPreload({ onLine: true, connection: { effectiveType: '4g' } })).toBe(true);
    expect(shouldPreload({ onLine: true, connection: { saveData: true } })).toBe(false);
    expect(shouldPreload({ onLine: true, connection: { effectiveType: '2g' } })).toBe(false);
    expect(shouldPreload({ onLine: true, connection: { effectiveType: 'slow-2g' } })).toBe(false);
    expect(shouldPreload({ onLine: false })).toBe(false);
  });
});
