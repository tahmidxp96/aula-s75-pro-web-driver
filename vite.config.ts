/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import preact from '@preact/preset-vite';
import pkg from './package.json' with { type: 'json' };

// Production-only Content Security Policy. No third-party scripts. The only network
// use is opt-in: GIPHY search, loading an image from a link the user pastes, and the
// SupportKori panel (a cross-origin iframe, preloaded hidden once the app is idle). frame-src allows any
// https page because the payment gateway takes over that iframe during a payment.
// Inline styles are needed for CSS custom properties.
const CSP = [
  "default-src 'self'", "script-src 'self'", "worker-src 'self' blob:",
  "style-src 'self' 'unsafe-inline'", "img-src 'self' blob: data: https://*.giphy.com",
  "connect-src 'self' https:", "frame-src https:", "manifest-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'none'",
].join('; ');
const csp = (): Plugin => ({
  name: 'csp', apply: 'build',
  transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }],
});

// Version: major.minor come from package.json; the patch is the number of commits on
// main (BUILD_NUMBER, set by the deploy workflow), so it only goes up with new commits
// and re-running or cancelling a deploy doesn't skip numbers. Local builds are marked
// "-dev". The deploy also publishes version.json for badges.
const env = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process.env;
const [major, minor] = pkg.version.split('.');
const VERSION = env.BUILD_NUMBER ? `${major}.${minor}.${env.BUILD_NUMBER}` : `${pkg.version}-dev`;
const COMMIT = (env.GITHUB_SHA ?? '').slice(0, 7);
const BUILT = new Date().toISOString();
const versionFile = (): Plugin => ({
  name: 'version-json', apply: 'build',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version: VERSION, commit: COMMIT, built: BUILT }) + '\n' });
  },
});

// Service worker for the installable app. It precaches every file this build emits
// plus the public files, so the app opens offline. Each deploy gets its own cache.
// A new version installs in the background and then waits: open tabs keep running the
// old version from the old cache (so a write in progress, or a lazily loaded worker,
// is never cut off) until the user clicks Reload or closes every tab. Only then does
// the new worker take over and delete the old cache.
const PUBLIC_FILES = ['./', './index.html', './manifest.webmanifest', './third-party-licenses.txt',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/favicon-32.png', './icons/apple-touch-icon.png', './made-with-ai.svg'];
// Large files cached only once someone uses them (the 2.1 MB factory GIF), then carried
// over from the old cache when a new version activates, so they download once.
const ON_DEMAND = '/factory/';
// How long opening the app waits for the network before using the saved copy.
const NAV_TIMEOUT_MS = 3500;
const serviceWorker = (): Plugin => ({
  name: 'service-worker', apply: 'build',
  generateBundle(_, bundle) {
    const files = [...PUBLIC_FILES, ...Object.keys(bundle).filter((f) => f !== 'version.json').map((f) => './' + f)];
    const source = `// Generated at build time. Version ${VERSION}.
const CACHE = 'kbwd-${VERSION}';
const PRECACHE = ${JSON.stringify(files)};
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)));
});
self.addEventListener('message', (e) => { if (e.data === 'activate-update') self.skipWaiting(); });
// Copy on-demand files (already downloaded by an older version) into the new cache.
async function carryOver(old) {
  const [from, to] = await Promise.all([caches.open(old), caches.open(CACHE)]);
  for (const req of await from.keys()) {
    if (!new URL(req.url).pathname.includes('${ON_DEMAND}') || await to.match(req)) continue;
    const r = await from.match(req);
    if (r) await to.put(req, r);
  }
}
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const old = (await caches.keys()).filter((k) => k.startsWith('kbwd-') && k !== CACHE);
    for (const k of old) { await carryOver(k).catch(() => {}); await caches.delete(k); }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return; // GIPHY and pasted links go straight to the network
  if (req.mode === 'navigate' || url.pathname.endsWith('/version.json')) {
    const net = fetch(req).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return r; });
    const cached = () => caches.match(req).then((r) => r || caches.match('./index.html'));
    if (req.mode !== 'navigate') { e.respondWith(net.catch(cached)); return; }
    // Opening the app: use the network, but if it hasn't answered within ${NAV_TIMEOUT_MS / 1000} s (a very
    // slow or flaky connection), open the saved copy instead. The network answer still
    // refreshes the cache for next time. Offline still falls back straight away.
    e.waitUntil(net.catch(() => {})); // let the cache refresh finish after a fallback
    e.respondWith(new Promise((resolve, reject) => {
      let done = false;
      const fallback = () => cached().then((r) => { if (r && !done) { done = true; resolve(r); } });
      const timer = setTimeout(fallback, ${NAV_TIMEOUT_MS});
      net.then((r) => { clearTimeout(timer); if (!done) { done = true; resolve(r); } },
        (err) => { clearTimeout(timer); cached().then((r) => { if (done) return; done = true; r ? resolve(r) : reject(err); }); });
    }));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return r;
  })));
});
`;
    this.emitFile({ type: 'asset', fileName: 'sw.js', source });
  },
});

// Relative base: works on GitHub Pages under any repo path.
export default defineConfig({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(VERSION),
    __APP_COMMIT__: JSON.stringify(COMMIT),
    __APP_BUILT__: JSON.stringify(BUILT),
  },
  plugins: [preact(), csp(), versionFile(), serviceWorker()],
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
