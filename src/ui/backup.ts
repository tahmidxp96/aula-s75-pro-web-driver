// One file holding everything this app keeps in the browser: drafts, what was last sent,
// profiles, screen drawings and preferences. Restoring writes those values back.

const KIND = 'aula-s75-pro-web-driver-backup';
const PREFIX = 'kbwd.';
/** Never put in a backup: the GIPHY key is personal, and the tab is per window. */
const EXCLUDE = new Set(['kbwd.giphyKey', 'kbwd.tab']);
const MAX_VALUE = 5_000_000;

export interface Backup { kind: typeof KIND; version: 1; savedAt: string; data: Record<string, string> }

const included = (k: string) => k.startsWith(PREFIX) && !EXCLUDE.has(k);

export function makeBackup(storage: Storage = localStorage, now = new Date()): Backup {
  const data: Record<string, string> = {};
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (k && included(k)) data[k] = storage.getItem(k) ?? '';
  }
  return { kind: KIND, version: 1, savedAt: now.toISOString(), data };
}

/** Checks a parsed backup file; returns the entries to restore or throws with a reason. */
export function readBackup(v: unknown): Record<string, string> {
  const o = v as Partial<Backup> | null;
  if (!o || typeof o !== 'object' || o.kind !== KIND) throw new Error("that file isn't a backup from this app");
  if (o.version !== 1) throw new Error('that backup is from a newer version of the app');
  if (!o.data || typeof o.data !== 'object') throw new Error('the backup has no data');
  const out: Record<string, string> = {};
  for (const [k, val] of Object.entries(o.data)) {
    if (included(k) && typeof val === 'string' && val.length <= MAX_VALUE) out[k] = val;
  }
  if (!Object.keys(out).length) throw new Error('the backup is empty');
  return out;
}

/** Writes the entries back. Values not in the backup are left as they are. */
export function restoreBackup(entries: Record<string, string>, storage: Storage = localStorage) {
  for (const [k, v] of Object.entries(entries)) storage.setItem(k, v);
}

export function downloadBackup() {
  const b = makeBackup();
  const url = URL.createObjectURL(new Blob([JSON.stringify(b)], { type: 'application/json' }));
  Object.assign(document.createElement('a'), { href: url, download: `s75pro-backup-${b.savedAt.slice(0, 10)}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
