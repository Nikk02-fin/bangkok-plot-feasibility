// Review Focus 5: basemap and site file fail to load; the allowed space still renders, with a banner.
import { expect, test } from '@playwright/test';
import { LIVE_DOWN_MESSAGE, liveDown } from './live';

test.skip(liveDown(), LIVE_DOWN_MESSAGE);

test('site context blocked: wedge renders on plain ground with a banner', async ({ page }) => {
  await page.route('**/basemap.pmtiles', (r) => r.abort());
  await page.route('**/site.geojson', (r) => r.abort());
  await page.goto('./');
  await expect(page.getByRole('alert')).toContainText('Site context could not load');
  await page.waitForFunction(() => window.__feasibility?.ready === true);
  await page.waitForFunction(() => {
    const s = window.__feasibility!.three.stats();
    return s.envelopeTriangles > 0 && s.frames > 0;
  });
  const before = await page.evaluate(() => window.__feasibility!.three.stats().frames);
  await page.evaluate(() => window.__feasibility!.map.jumpTo({ bearing: 40 }));
  await page.waitForFunction((b) => window.__feasibility!.three.stats().frames > b, before);
});
