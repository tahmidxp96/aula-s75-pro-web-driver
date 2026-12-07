/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import preact from '@preact/preset-vite';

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

// Relative base: works on GitHub Pages under any repo path.
export default defineConfig({
  base: './',
  plugins: [preact(), csp()],
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
