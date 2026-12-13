// M8 harden: the numbers survive a device without WebGL and a failed site download, and the road width field takes
// a comma as a decimal point and says plainly when it is given something that is not a number.
import { expect, test } from '@playwright/test';
import { LIVE_DOWN_MESSAGE, liveDown } from './live';
import { pickRoad, roadBox, row, rowValue } from './panel';

test.skip(liveDown(), LIVE_DOWN_MESSAGE);

test('no WebGL: the map says so, and the panel still answers and still updates', async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      return kind === 'webgl' || kind === 'webgl2' || kind === 'experimental-webgl' ? null : (get as (...a: unknown[]) => unknown).call(this, kind, ...rest);
    } as typeof get;
  });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./');
  await expect(page.getByText('3D map unavailable: this browser has WebGL switched off.')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Up to \d+ storeys/);
  const before = await rowValue(page, 'Floor area');
  await pickRoad(page, 30);
  await expect.poll(() => rowValue(page, 'Floor area')).not.toBe(before);
  await expect(page.locator('[data-crashed]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('the site file fails to load: a banner says so, the allowed space and the numbers stay', async ({ page }) => {
  await page.route('**/data/site.geojson', (r) => r.fulfill({ status: 503, body: '' }));
  await page.goto('./');
  await page.waitForFunction(() => window.__feasibility?.ready === true);
  await expect(page.getByRole('alert').filter({ hasText: 'Site context could not load' })).toBeVisible();
  await expect(row(page, 'Floor area')).toBeVisible();
  await page.waitForFunction(() => window.__feasibility!.three.stats().envelopeTriangles > 0);
});

test('road width: "6,5" reads as 6.5 m; letters keep the last width and say what the field takes', async ({ page }) => {
  await page.goto('./');
  await page.waitForFunction(() => window.__feasibility?.ready === true);
  const box = roadBox(page);
  await box.fill('6,5');
  await expect.poll(() => page.evaluate(() => window.__feasibility!.app.getState().input.roadWidthM)).toBe(6.5);
  await box.fill('abc');
  await expect(page.getByRole('alert').filter({ hasText: 'Road width: a number of metres, up to 120.' })).toBeVisible();
  await expect(box).toHaveAttribute('aria-invalid', 'true');
  expect(await page.evaluate(() => window.__feasibility!.app.getState().input.roadWidthM)).toBe(6.5);
  await box.fill('200');
  await expect(page.getByRole('alert').filter({ hasText: 'Road width must be more than 0 and at most 120 m.' })).toBeVisible();
});
