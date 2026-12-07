/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import preact from '@preact/preset-vite';
import pkg from './package.json';

// Production-only Content Security Policy. No third-party scripts. The only network
// use is opt-in: GIPHY search, and loading an image from a link the user pastes.
// Inline styles are needed for CSS custom properties.
const CSP = [
  "default-src 'self'", "script-src 'self'", "worker-src 'self' blob:",
  "style-src 'self' 'unsafe-inline'", "img-src 'self' blob: data: https://*.giphy.com",
  "connect-src 'self' https:", "object-src 'none'", "base-uri 'self'", "form-action 'none'",
].join('; ');
const csp = (): Plugin => ({
  name: 'csp', apply: 'build',
  transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }],
});

// Version: major.minor come from package.json; the patch is the GitHub Actions run
// number, so every push to main deploys a new version (0.1.4, 0.1.5, ...). Local
// builds are marked "-dev". The deploy also publishes version.json for badges.
const env = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process.env;
const [major, minor] = pkg.version.split('.');
const VERSION = env.GITHUB_RUN_NUMBER ? `${major}.${minor}.${env.GITHUB_RUN_NUMBER}` : `${pkg.version}-dev`;
const COMMIT = (env.GITHUB_SHA ?? '').slice(0, 7);
const BUILT = new Date().toISOString();
const versionFile = (): Plugin => ({
  name: 'version-json', apply: 'build',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version: VERSION, commit: COMMIT, built: BUILT }) + '\n' });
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
  plugins: [preact(), csp(), versionFile()],
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
