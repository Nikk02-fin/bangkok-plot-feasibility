// Specs can run against the live Pages site with BASE_URL=<live url>. While the repo is private the free plan
// serves no Pages site (docs/decisions.md, Sat 12 Dec ~19:20 to Sun 13 Dec ~23:30 IST), so global setup probes
// the live URL once and these specs skip with this message instead of failing.
export const LIVE_DOWN_MESSAGE =
  'Live site is offline while the repo is private (until about Sun 13 Dec 23:30 IST, see docs/decisions.md). ' +
  'Run without BASE_URL to test the local build (npm run build, then vite preview).';

export const liveDown = (): boolean => process.env.LIVE_SITE_DOWN === '1';
