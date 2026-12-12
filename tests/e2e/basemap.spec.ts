// Site context loads: basemap tiles and site buildings render, no banner. Locally against the build; against Pages with
// BASE_URL=https://nikk02-fin.github.io/bangkok-plot-feasibility/ npx playwright test tests/e2e/basemap.spec.ts
import { expect, test } from '@playwright/test';
import { LIVE_DOWN_MESSAGE, liveDown } from './live';

test.skip(liveDown(), LIVE_DOWN_MESSAGE);

test('basemap and site buildings load without a banner', async ({ page }) => {
  await page.goto('./');
  await page.waitForFunction(() => window.__feasibility?.ready === true);
  await page.waitForFunction(() => {
    const { map } = window.__feasibility!;
    return map.querySourceFeatures('protomaps', { sourceLayer: 'roads' }).length > 0 && map.querySourceFeatures('site').length > 0;
  }, null, { timeout: 30_000 });
  await expect(page.getByRole('alert')).toHaveCount(0);
});
