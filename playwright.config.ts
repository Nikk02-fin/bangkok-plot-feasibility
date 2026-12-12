import { defineConfig } from '@playwright/test';

const CI = !!process.env.CI;
// Own port, never reused: a stale preview would serve an old build and the tests would pass against it.
const PORT = Number(process.env.E2E_PORT ?? 4317);
// CI builds once (with the commit hash) before e2e; locally each run builds fresh.
// --bypass-lock: Vite refuses a second preview of one project; this one is ours, on its own port.
const serve = `npx vite preview --port ${PORT} --strictPort --bypass-lock`;

export default defineConfig({
  testDir: 'tests',
  testMatch: ['e2e/**/*.spec.ts', 'perf/**/*.spec.ts'],
  globalSetup: './tests/e2e/global-setup.ts',
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  reporter: CI ? [['list'], ['html', { open: 'never' }]] : [['list']],
  timeout: 60_000,
  use: {
    baseURL: process.env.BASE_URL ?? `http://localhost:${PORT}/`,
    viewport: { width: 1440, height: 900 },
    trace: CI ? 'retain-on-failure' : 'off',
    // CI runners have no GPU: WebGL 2 through SwiftShader. Locally Chromium uses the real GPU.
    launchOptions: CI ? { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } : {},
  },
  webServer: process.env.BASE_URL ? undefined : {
    command: CI ? serve : `npm run build && ${serve}`, port: PORT, reuseExistingServer: false, timeout: 180_000,
  },
});
