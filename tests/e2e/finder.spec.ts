// Plan M4.2 Check: zoomed out to city scale, the plot is a pin and "Back to my plot" brings it back framed.
import { expect, test } from '@playwright/test';
import { LIVE_DOWN_MESSAGE, liveDown } from './live';

test.skip(liveDown(), LIVE_DOWN_MESSAGE);

test('city scale: pin and back button; back flies to the plot framed at pitch 60', async ({ page }) => {
  await page.goto('./');
  await page.waitForFunction(() => window.__feasibility?.ready === true);
  await expect(page.getByRole('button', { name: 'Back to my plot' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Your plot' })).toHaveCount(0);

  await page.evaluate(() => window.__feasibility!.map.jumpTo({ center: [100.53, 13.75], zoom: 11, pitch: 30 }));
  await expect(page.getByRole('button', { name: 'Your plot' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back to my plot' })).toBeVisible();

  await page.getByRole('button', { name: 'Back to my plot' }).click();
  await page.waitForFunction(() => { const m = window.__feasibility!.map; return !m.isMoving() && m.getZoom() >= 15; }, null, { timeout: 10_000 });
  const view = await page.evaluate(() => {
    const m = window.__feasibility!.map;
    const ring = window.__feasibility!.app.getState().input.ringLngLat;
    const c = m.getCanvas();
    const w = c.clientWidth, h = c.clientHeight;
    return { zoom: m.getZoom(), pitch: m.getPitch(), allOnScreen: ring.every((p) => { const q = m.project(p); return q.x >= 0 && q.y >= 0 && q.x <= w && q.y <= h; }) };
  });
  expect(view.zoom).toBeGreaterThanOrEqual(15);
  expect(view.pitch).toBeCloseTo(60, 0);
  expect(view.allOnScreen).toBe(true);
  await expect(page.getByRole('button', { name: 'Back to my plot' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Your plot' })).toHaveCount(0);
});

test('panned away at street zoom: the back button appears, the pin does not', async ({ page }) => {
  await page.goto('./');
  await page.waitForFunction(() => window.__feasibility?.ready === true);
  await page.evaluate(() => window.__feasibility!.map.jumpTo({ center: [100.5650, 13.7440], zoom: 17 }));
  await expect(page.getByRole('button', { name: 'Back to my plot' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Your plot' })).toHaveCount(0);
});
