import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  testMatch: ['e2e/**/*.spec.ts', 'perf/**/*.spec.ts'],
  reporter: [['list']],
  timeout: 60_000,
  use: { baseURL: process.env.BASE_URL ?? 'http://localhost:4173/', viewport: { width: 1440, height: 900 } },
  webServer: process.env.BASE_URL ? undefined : { command: 'npm run build && npx vite preview --port 4173 --strictPort', port: 4173, reuseExistingServer: true, timeout: 120_000 },
});
