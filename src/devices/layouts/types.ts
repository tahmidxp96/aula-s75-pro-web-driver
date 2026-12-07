export interface KeyDef {
  /** KeyboardEvent.code; omit for a spacer */
  code?: string;
  label?: string;
  /** width in key units (default 1) */
  w?: number;
  /** key that sends nothing the browser can see (e.g. Fn) */
  silent?: boolean;
  round?: boolean;
  /** firmware key index (for remapping) */
  idx?: number;
}
export type Layout = { name: string; units: number; rows: KeyDef[][] };
