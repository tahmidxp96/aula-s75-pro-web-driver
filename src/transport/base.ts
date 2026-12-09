import { SafetyError, type LogEntry, type RequestOpts, type Transport, type TransportKind } from './types';

/** Shared plumbing: logging, one-at-a-time request queue, allowlist gate. */
export abstract class BaseTransport implements Transport {
  abstract readonly kind: TransportKind;
  abstract readonly name: string;
  readonly mock: boolean = false;
  private queue: Promise<unknown> = Promise.resolve();
  private listeners = new Set<(e: LogEntry) => void>();

  abstract open(): Promise<void>;
  abstract close(): Promise<void>;
  protected abstract check(p: Uint8Array, opts: RequestOpts): string | null;
  protected abstract exchange(p: Uint8Array, opts: RequestOpts): Promise<Uint8Array>;

  onLog(fn: (e: LogEntry) => void) {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  }

  protected quiet = false;

  protected log(e: Omit<LogEntry, 't'>) {
    if (this.quiet && e.dir !== 'error') return;
    const entry = { ...e, t: Date.now() };
    this.listeners.forEach((f) => f(entry));
  }

  request(p: Uint8Array, opts: RequestOpts = {}): Promise<Uint8Array> {
    const run = async () => {
      this.quiet = !!opts.quiet;
      // A plain read sends nothing, so there is nothing for the allowlist to check.
      const reason = opts.readOnly ? (this.kind === 'usb' ? null : 'Reads only exist over USB') : this.check(p, opts);
      if (reason && !opts.unsafe) {
        this.log({ dir: 'error', text: `Blocked: ${reason}` });
        throw new SafetyError(reason);
      }
      try {
        return await this.exchange(p, opts);
      } catch (err) {
        this.log({ dir: 'error', text: String((err as Error).message ?? err) });
        throw err;
      } finally {
        this.quiet = false;
      }
    };
    const r = this.queue.then(run, run);
    this.queue = r.catch(() => {});
    return r;
  }
}
