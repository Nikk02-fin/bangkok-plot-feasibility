// When BASE_URL points at a remote site, check it is up before any spec runs. A 404 marks it down
// (LIVE_SITE_DOWN=1, read by tests/e2e/live.ts); specs then skip with a clear message.
import { LIVE_DOWN_MESSAGE } from './live';
export default async function globalSetup(): Promise<void> {
  const base = process.env.BASE_URL;
  if (!base || /^https?:\/\/(localhost|127\.0\.0\.1)/.test(base)) return;
  try {
    const r = await fetch(base, { method: 'GET' });
    if (r.status === 404) process.env.LIVE_SITE_DOWN = '1';
  } catch {
    process.env.LIVE_SITE_DOWN = '1';
  }
  if (process.env.LIVE_SITE_DOWN === '1') console.warn(`\n${base} answered 404 or did not answer. ${LIVE_DOWN_MESSAGE}\n`);
}
