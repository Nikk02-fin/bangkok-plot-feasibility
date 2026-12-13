// M7.1: the panel's tabs are ARIA tabs (roles, selection, one tab stop, arrow keys, Home and End), each with its
// panel; a road change updates the answer with no tab switch; and at 1280 x 720 the plot header, both dropdowns,
// the tabs, the verdict and the sellable and units pair show without scrolling.
import { expect, test, type Page } from '@playwright/test';
import { LIVE_DOWN_MESSAGE, liveDown } from './live';
import { pickRoad, row, rowValue, tab } from './panel';

test.skip(liveDown(), LIVE_DOWN_MESSAGE);

async function open(page: Page) {
  await page.addInitScript(() => localStorage.setItem('pf.navHint.v1', '1'));
  await page.goto('./');
  await page.waitForFunction(() => window.__feasibility?.ready === true);
  await expect(row(page, 'Floor area')).toBeVisible();
}
const selected = (page: Page) => page.getByRole('tab', { selected: true });

test('four tabs with counts, one tab stop, arrow keys, Home and End, each with its panel', async ({ page }) => {
  await open(page);
  const list = page.getByRole('tablist', { name: 'Feasibility' });
  await expect(list.getByRole('tab')).toHaveText([/^Answer$/, /^Designs\d+$/, /^Rules\d+$/, /^More$/]);
  await expect(selected(page)).toHaveText('Answer');
  expect(await list.getByRole('tab').evaluateAll((ts) => ts.map((t) => t.getAttribute('tabindex')))).toEqual(['0', '-1', '-1', '-1']);
  await tab(page, 'Answer').focus();
  await page.keyboard.press('ArrowRight');
  await expect(selected(page)).toHaveText(/^Designs/);
  await expect(tab(page, 'Designs')).toBeFocused();
  await expect(page.getByRole('tabpanel', { name: /^Designs/ })).toBeVisible();
  await expect(page.getByRole('tabpanel', { name: /^Answer/ })).toBeHidden();
  await page.keyboard.press('End');
  await expect(selected(page)).toHaveText('More');
  await page.keyboard.press('ArrowRight');
  await expect(selected(page)).toHaveText('Answer');
  await page.keyboard.press('ArrowLeft');
  await expect(selected(page)).toHaveText('More');
  await page.keyboard.press('Home');
  await expect(selected(page)).toHaveText('Answer');
  for (const t of ['Answer', 'Designs', 'Rules', 'More'] as const) {
    await tab(page, t).click();
    const id = await tab(page, t).getAttribute('aria-controls');
    await expect(page.locator(`#${id}`)).toBeVisible();
    await expect(page.locator(`#${id}`)).toHaveAttribute('role', 'tabpanel');
  }
});

test('a road change updates the answer with no tab switch', async ({ page }) => {
  await open(page);
  const before = await rowValue(page, 'Floor area');
  await pickRoad(page, 30);
  await expect.poll(() => rowValue(page, 'Floor area')).not.toBe(before);
  await expect(selected(page)).toHaveText('Answer');
  await tab(page, 'Rules').click();
  const rules = await page.locator('.rules tbody').innerText();
  await pickRoad(page, 8);
  await expect.poll(() => page.locator('.rules tbody').innerText()).not.toBe(rules);
  await expect(page.locator('.rules tbody')).toContainText('Building line ≥ 6 m from the road centre line');
  await expect(selected(page)).toHaveText(/^Rules/);
});

test('at 1280 x 720: plot header, both dropdowns, tabs, verdict and the sellable and units pair without scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await open(page);
  for (const loc of [
    page.getByTestId('fig-plot-area'), page.getByRole('combobox', { name: /^Road width/ }), page.getByRole('combobox', { name: 'Building' }),
    page.getByRole('tablist'), page.getByRole('heading', { level: 1 }), page.getByTestId('fig-sellable'), page.getByTestId('fig-units'),
  ]) {
    const b = (await loc.boundingBox())!;
    expect(b.y + b.height, await loc.evaluate((e) => e.className || e.tagName)).toBeLessThanOrEqual(720);
  }
  expect(await page.locator('.panel').evaluate((p) => p.scrollTop)).toBe(0);
});
