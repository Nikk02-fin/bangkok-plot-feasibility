// Plan M5 Check: every example plot shows designs (or the rule that leaves none) with floor tables that sum to
// their header; a plot drawn on Soi 39 takes the planned road preset, its strip and a smaller floor area, and
// clearing the planned width restores the old numbers with no reload.
import { expect, test, type Page } from '@playwright/test';
import { LIVE_DOWN_MESSAGE, liveDown } from './live';
import { openTab, pickRoad, rowCalc } from './panel';

test.skip(liveDown(), LIVE_DOWN_MESSAGE);

type LngLat = [number, number];
const ready = (page: Page) => page.waitForFunction(() => window.__feasibility?.ready === true);
const screen = (page: Page, p: LngLat) => page.evaluate((q) => window.__feasibility!.screen(q), p);
const designs = (page: Page) => page.getByRole('group', { name: 'Designs that fit' }).getByRole('button');

for (const name of ['Car park off Thong Lo', 'L-shaped site on Sukhumvit, near Soi 53/1', 'Sukhumvit 53 corner site']) {
  test(`${name}: designs with checklists and floor tables that sum to their header`, async ({ page }) => {
    await page.goto('./');
    await ready(page);
    await page.getByRole('group', { name: 'Examples' }).getByRole('button', { name }).click();
    await openTab(page, 'Designs');
    await expect(designs(page).first()).toBeVisible();
    const count = await designs(page).count();
    expect(count).toBeGreaterThanOrEqual(2);
    for (let k = 0; k < count; k++) {
      await designs(page).nth(k).click();
      const d = await page.evaluate((idx) => window.__feasibility!.app.getState().result.designs[idx]!, k);
      await page.locator('.floor-table summary').click();
      await expect(page.getByTestId('floor-total')).toHaveText(`${d.gfaM2.toLocaleString('en-US')} m²`);
      expect(d.floors.reduce((s, f) => s + f.areaM2, 0)).toBe(d.gfaM2);
      await expect(page.getByRole('list', { name: 'Checklist' }).getByRole('listitem').first()).toBeVisible();
      await page.locator('.floor-table summary').click();
    }
    await expect(page.locator('[data-crashed]')).toHaveCount(0);
  });
}

test('a plot drawn on Soi 39: planned road preset, strip, smaller floor area; clearing restores it', async ({ page }) => {
  await page.goto('./');
  await ready(page);
  const p: LngLat = [100.572441, 13.738314];
  const KX = 111320 * Math.cos((p[1] * Math.PI) / 180), KY = 110574;
  const at = (x: number, y: number): LngLat => [p[0] + x / KX, p[1] + y / KY];
  await page.evaluate((c) => window.__feasibility!.map.jumpTo({ center: c, zoom: 18, pitch: 0, bearing: 0 }), at(28, 0));
  await page.waitForFunction(() => !window.__feasibility!.map.isMoving());
  await page.getByRole('button', { name: 'Draw a plot' }).click();
  for (const c of [at(8, -15), at(48, -15), at(48, 15), at(8, 15), at(8, -15)]) {
    const [x, y] = await screen(page, c);
    await page.mouse.click(x, y);
  }
  const [ex, ey] = await screen(page, at(8, 0));
  await page.mouse.click(ex, ey);
  await pickRoad(page, 10);
  // The answer moves with no tab switch: the floor area row reads the ratio area outside the strip.
  await expect.poll(() => rowCalc(page, 'Floor area')).toContain('plot outside the planned road strip');
  expect(await page.locator('.more-note').innerText()).toContain('planned width 16 m (preset)');
  await openTab(page, 'More');
  await expect(page.getByLabel('Planned width (m)')).toHaveValue('16');
  await expect(page.getByText('Preset: road ข 38, Soi Sukhumvit 39, planned 16 m in the 2013 plan.')).toBeVisible();
  await expect(page.getByText(/Planned road strip: 3 m deep/)).toBeVisible();
  const withStrip = await page.evaluate(() => { const r = window.__feasibility!.app.getState().result; return { gfa: r.chosen!.maxGfaM2, strip: r.stripAreaM2, rings: r.stripLngLat.length }; });
  expect(withStrip.strip).toBeGreaterThan(80);
  expect(withStrip.rings).toBe(1);
  await page.getByRole('button', { name: 'No planned road' }).click();
  await expect(page.getByLabel('Planned width (m)')).toHaveValue('');
  await page.waitForFunction(() => window.__feasibility!.app.getState().result.stripAreaM2 === 0);
  const without = await page.evaluate(() => { const r = window.__feasibility!.app.getState().result; return { gfa: r.chosen!.maxGfaM2, strip: r.stripAreaM2 }; });
  expect(without.strip).toBe(0);
  expect(withStrip.gfa).toBeLessThan(without.gfa);
  expect(await page.evaluate(() => performance.getEntriesByType('navigation').length)).toBe(1);
});
