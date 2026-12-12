import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Content Security Policy for the built site, as a meta tag (GitHub Pages cannot set response headers).
 * Build only: Vite's dev server injects inline styles and an HMR client. Directives a meta tag cannot carry
 * (frame-ancestors, report-uri, sandbox) are left out because browsers ignore them there.
 * - worker-src: MapLibre's worker is a same-origin file (setWorkerUrl); blob: covers its blob fallback.
 * - connect-src: glyphs and sprites come from Protomaps' public assets (src/map/basemap.ts).
 * - img-src blob: and data: for sprite and tile images MapLibre decodes.
 */
export const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "worker-src 'self' blob:",
  "child-src 'self' blob:",
  "connect-src 'self' https://protomaps.github.io",
  "img-src 'self' data: blob:",
  "style-src 'self'",
  "font-src 'self' data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ');

function csp(): Plugin {
  return {
    name: 'csp-meta',
    apply: 'build',
    transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }],
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), csp()],
  test: {
    include: ['tests/**/*.test.ts'],
    exclude: ['tests/**/*perf.test.ts', 'node_modules/**'],
    environment: 'node',
  },
});
