// AULA's factory screen animation (app/gif/S75Pro/0.gif in their Windows driver).
// It ships with the app in public/factory/ so the keyboard's original animation can be
// restored. Builds without it fall back to picking 0.gif from the driver once; that copy
// is kept in this browser's IndexedDB.

const LOCAL_URL = './factory/aula-s75pro-0.gif';
const DB = 'kbwd', STORE = 'files', KEY = 'factory-gif';

function db(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function idb<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const d = await db();
  return new Promise((res, rej) => {
    const q = fn(d.transaction(STORE, mode).objectStore(STORE));
    q.onsuccess = () => res(q.result as T); q.onerror = () => rej(q.error);
  }).finally(() => d.close()) as Promise<T>;
}

/** Checks the GIF header: GIF89a/87a, 135×240 like the S75 Pro screen. */
export async function isScreenGif(b: Blob): Promise<boolean> {
  const h = new Uint8Array(await b.slice(0, 10).arrayBuffer());
  const sig = String.fromCharCode(...h.subarray(0, 6));
  return (sig === 'GIF89a' || sig === 'GIF87a') && (h[6] | (h[7] << 8)) === 135 && (h[8] | (h[9] << 8)) === 240;
}

export async function getFactoryGif(): Promise<{ file: File; from: 'saved' | 'bundled' } | null> {
  try {
    const saved = await idb<Blob | undefined>('readonly', (s) => s.get(KEY));
    if (saved) return { file: new File([saved], 'aula-factory.gif', { type: 'image/gif' }), from: 'saved' };
  } catch { /* IndexedDB unavailable */ }
  try {
    const r = await fetch(LOCAL_URL);
    if (r.ok) { const b = await r.blob(); if (await isScreenGif(b)) return { file: new File([b], 'aula-factory.gif', { type: 'image/gif' }), from: 'bundled' }; }
  } catch { /* not bundled */ }
  return null;
}

export async function saveFactoryGif(f: Blob) {
  if (!(await isScreenGif(f))) throw new Error('that isn\'t the S75 Pro screen GIF (expected a 135×240 GIF, usually 0.gif)');
  await idb('readwrite', (s) => s.put(f, KEY));
}
export const forgetFactoryGif = () => idb('readwrite', (s) => s.delete(KEY));
