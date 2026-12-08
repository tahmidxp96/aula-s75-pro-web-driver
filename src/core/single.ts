// Only one window or tab of this app should talk to the keyboard at a time: two copies
// (say, a browser tab and the installed app) writing at once would mix their packets.
// A Web Lock marks the copy that holds the keyboard; a BroadcastChannel lets another copy
// ask it to let go.

const NAME = 'kbwd-keyboard';
let release: (() => void) | null = null;
const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('kbwd-keyboard') : null;
const locks = () => (typeof navigator !== 'undefined' ? navigator.locks : undefined);

/** Takes the keyboard for this copy. Resolves false if another copy has it (after waitMs, if given). */
export function claimKeyboard(waitMs = 0): Promise<boolean> {
  const l = locks();
  if (!l) return Promise.resolve(true); // no Web Locks: can't coordinate, carry on
  if (release) return Promise.resolve(true);
  return new Promise((resolve) => {
    const ctl = new AbortController();
    const timer = waitMs ? setTimeout(() => ctl.abort(), waitMs) : 0;
    const got = (lock: Lock | null) => {
      clearTimeout(timer);
      if (!lock) { resolve(false); return; }
      resolve(true);
      return new Promise<void>((r) => { release = r; });
    };
    (waitMs ? l.request(NAME, { signal: ctl.signal }, got) : l.request(NAME, { ifAvailable: true }, got))
      .catch(() => resolve(false));
  });
}

/** Lets go of the keyboard so another copy can take it. */
export function releaseKeyboard() { release?.(); release = null; }

/** Asks whichever copy holds the keyboard to let go. */
export const askToRelease = () => channel?.postMessage('release');

/** Runs fn when another copy asks this one to let go of the keyboard. */
export function onReleaseRequest(fn: () => void) {
  if (!channel) return () => {};
  const h = (e: MessageEvent) => { if (e.data === 'release' && release) fn(); };
  channel.addEventListener('message', h);
  return () => channel.removeEventListener('message', h);
}
