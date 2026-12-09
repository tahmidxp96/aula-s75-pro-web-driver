export type TransportKind = 'usb' | 'dongle';

export interface LogEntry {
  t: number;
  dir: 'out' | 'in' | 'info' | 'error';
  bytes?: Uint8Array;
  text?: string;
}

export interface Transport {
  readonly kind: TransportKind;
  readonly name: string;
  readonly mock: boolean;
  open(): Promise<void>;
  close(): Promise<void>;
  /** Sends one packet and resolves with the device's reply. Serialized. */
  request(packet: Uint8Array, opts?: RequestOpts): Promise<Uint8Array>;
  onLog(fn: (e: LogEntry) => void): () => void;
}

/** unsafe: skip allowlist. data: packet is a payload (not a command) in a write session. */
export interface RequestOpts { unsafe?: boolean; data?: boolean; /** resolve with empty reply instead of failing on timeout */ replyOptional?: boolean;
  /** don't write to the traffic log (background polling) */ quiet?: boolean;
  /** USB: send without reading a reply, then wait this many ms (live colour data) */ noReplyGapMs?: number;
  /** USB: wait this long before reading the reply instead of the default 35 ms */ ackDelayMs?: number;
  /** USB: send nothing, only read the next feature report (data the keyboard returns after a read command) */ readOnly?: boolean }

/** One step of a write sequence. */
export interface Packet { bytes: Uint8Array; data?: boolean }

export class SafetyError extends Error {}
