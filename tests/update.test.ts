import { describe, expect, it } from 'vitest';
import { RELOAD_FALLBACK_MS, reloadToUpdate } from '../src/ui/install';

const worker = () => { const sent: unknown[] = []; return { sent, postMessage: (m: unknown) => sent.push(m) } as unknown as ServiceWorker & { sent: unknown[] }; };

describe('Reload button', () => {
  it('asks the worker waiting now to take over, with a fallback reload', () => {
    const w = worker();
    let reloads = 0; const timers: number[] = [];
    reloadToUpdate({ waiting: w }, () => { reloads++; }, (fn, ms) => { timers.push(ms); fn(); });
    expect(w.sent).toEqual(['activate-update']);
    expect(timers).toEqual([RELOAD_FALLBACK_MS]);
    expect(reloads).toBe(1); // the fallback ran
  });

  it('reloads at once when the new version already took over in another window', () => {
    let reloads = 0;
    const r = reloadToUpdate({ waiting: null }, () => { reloads++; }, () => { throw new Error('no timer expected'); });
    expect(reloads).toBe(1);
    expect(r).toBeNull();
  });

  it('uses the newest waiting worker, not one seen earlier', () => {
    const old = worker(), newer = worker();
    const reg = { waiting: old };
    reg.waiting = newer; // a second deploy replaced the first while the banner was showing
    reloadToUpdate(reg, () => {}, () => 0);
    expect(old.sent).toEqual([]);
    expect(newer.sent).toEqual(['activate-update']);
  });
});
