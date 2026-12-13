// Plan M7 step 1: the 3D labels show from zoom 15, agree with the plot facts, and get out of the way while drawing.
import { expect, test, type Page } from '@playwright/test';
import { LIVE_DOWN_MESSAGE, liveDown } from './live';
import { openTab, rowValue } from './panel';

test.skip(liveDown(), LIVE_DOWN_MESSAGE);

const O = [100.5724, 13.7363] as const;
const KX = 111320 * Math.cos((O[1] * Math.PI) / 180);
const at = (x: number, y: number) => `${(O[0] + x / KX).toFixed(7)},${(O[1] + y / 110574).toFixed(7)}`;
const WORKED = `#v=1&p=${[at(0, 0), at(40, 0), at(40, 60), at(0, 60)].join(';')}&f=0&w=16&t=condo&c=auto`;

async function open(page: Page) {
  await page.addInitScript(() => localStorage.setItem('pf.navHint.v1', '1'));
  await page.goto(`./${WORKED}`);
  await page.waitForFunction(() => window.__feasibility?.ready === true);
  await page.waitForFunction(() => !window.__feasibility!.map.isMoving());
}
const jump = (page: Page, zoom: number) => page.evaluate(async (z) => {
  const m = window.__feasibility!.map;
  m.jumpTo({ zoom: z });
  await new Promise((r) => requestAnimationFrame(() => r(null)));
}, zoom);

test('the road-edge label agrees with the setback row, and every label hides below zoom 15', async ({ page }) => {
  await open(page);
  await jump(page, 18);
  const road = page.locator('.plot-label-road');
  await expect(road).toBeVisible();
  await expect(road).toHaveText(/Road edge 40 msetback 6 msky plane 44 m at the building line/);
  expect(await rowValue(page, 'Setback')).toBe('6 m');
  await expect(page.locator('.plot-label-edge').first()).toBeVisible();
  await jump(page, 14.9);
  for (const el of await page.locator('.plot-label').all()) await expect(el).toBeHidden();
  await jump(page, 15.1);
  await expect(road).toBeVisible();
});

test('labels follow the class of the design on screen, and leave while drawing', async ({ page }) => {
  await open(page);
  await jump(page, 18);
  await expect(page.locator('.plot-label-road')).toContainText('setback 6 m');
  await openTab(page, 'Designs');
  await page.getByRole('button', { name: /Low-rise block/ }).click();
  await expect(page.locator('.plot-label-road')).toContainText('23 m limit');
  await page.getByRole('button', { name: 'Draw a plot' }).click();
  await expect(page.locator('.plot-label')).toHaveCount(0);
});
