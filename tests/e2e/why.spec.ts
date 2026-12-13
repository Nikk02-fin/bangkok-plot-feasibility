// Plan M6 step 8, the M6 Check: every headline figure opens "why this number"; a rule switched off in a popover moves the
// footprint and the 3D; the retention bonus, the parking what-if and a land price each show on screen; and none of it
// navigates. Worked example: 40 x 60 m, road edge 40 m, 16 m road, condo.
import { expect, test, type Page } from '@playwright/test';
import { LIVE_DOWN_MESSAGE, liveDown } from './live';

test.skip(liveDown(), LIVE_DOWN_MESSAGE);

const O = [100.5724, 13.7363] as const;
const KX = 111320 * Math.cos((O[1] * Math.PI) / 180);
const at = (x: number, y: number) => `${(O[0] + x / KX).toFixed(7)},${(O[1] + y / 110574).toFixed(7)}`;
const WORKED = `#v=1&p=${[at(0, 0), at(40, 0), at(40, 60), at(0, 60)].join(';')}&f=0&w=16&t=condo&c=auto`;
const n = (s: string) => Number(s.replace(/[^\d.]/g, ''));

async function open(page: Page, hash = WORKED) {
  await page.goto(`./${hash}`);
  await page.waitForFunction(() => window.__feasibility?.ready === true);
  await page.getByTestId('nav-hint').getByRole('button', { name: /^Got it/ }).click();
}
const settle = (page: Page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 50)))));
const why = (page: Page) => page.getByTestId('why');

test('every headline figure opens its popover: value, the sum, the clause and source, and Escape returns focus', async ({ page }) => {
  await open(page);
  const figs = page.locator('[data-why]');
  const ids = await figs.evaluateAll((bs) => bs.map((b) => b.getAttribute('data-why')!));
  expect(ids).toEqual(expect.arrayContaining(['plot', 'frontage', 'setback', 'open', 'floorArea', 'sellable', 'units', 'parking', 'height', 'footprint']));
  for (const id of ids) {
    const fig = page.locator(`[data-why="${id}"]`);
    await fig.scrollIntoViewIfNeeded();
    await fig.click();
    await expect(why(page), id).toBeVisible();
    const formula = await page.getByTestId('why-formula').innerText();
    expect(formula.length, id).toBeGreaterThan(10);
    expect(formula, id).not.toMatch(/NaN|undefined|Infinity/);
    const box = (await why(page).boundingBox())!;
    const vp = page.viewportSize()!;
    expect(box.x >= 0 && box.y >= 0 && box.x + box.width <= vp.width && box.y + box.height <= vp.height, `${id} popover inside the window`).toBe(true);
    await page.keyboard.press('Escape');
    await expect(why(page), id).toHaveCount(0);
    await expect(fig, id).toBeFocused();
  }
  await page.locator('[data-why="floorArea"]').click();
  await expect(page.getByTestId('why-formula')).toHaveText('2,400 m² x 8 = 19,200 m².');
  await expect(why(page).getByRole('link', { name: /Bangkok Comprehensive Plan 2556, page 37/ })).toHaveAttribute('href', 'https://download.asa.or.th/03media/04law/cpa/mr56-bma.pdf#page=37');
});

test('switching off MR 33 ข้อ 4 in the setback popover changes the footprint figure and the 3D', async ({ page }) => {
  await open(page);
  const mesh = () => page.evaluate(() => { const m = window.__feasibility!.app.getState().result.mesh!; return Array.from(m.positions).reduce((s, v) => s + Math.abs(v), 0); });
  const before = { footprint: await page.getByTestId('fig-footprint').innerText(), setback: await page.getByTestId('fig-setback').innerText(), mesh: await mesh() };
  await page.locator('[data-why="setback"]').click();
  const sw = why(page).getByRole('switch', { name: /Apply: High-rise setback/ });
  await expect(sw).toBeChecked();
  await sw.uncheck();
  await settle(page);
  await expect(sw).not.toBeChecked();
  const after = { footprint: await page.getByTestId('fig-footprint').innerText(), setback: await page.getByTestId('fig-setback').innerText(), mesh: await mesh() };
  expect(after.setback).not.toBe(before.setback);
  expect(n(after.footprint)).toBeGreaterThan(n(before.footprint));
  expect(after.mesh).not.toBe(before.mesh);
  await expect(page).toHaveURL(/off=mr33\.setback6/); // the link is written at most every 400 ms
});

test('192 m³ of rainwater retention raises the floor area to 23,040 m²', async ({ page }) => {
  await open(page);
  await page.getByText('Rainwater retention bonus:').click();
  await page.getByRole('spinbutton', { name: 'Retention volume (m³)' }).fill('47');
  await expect(page.getByTestId('bonus-line')).toHaveText('Under 48 m³ earns nothing on this plot.');
  await page.getByRole('spinbutton', { name: 'Retention volume (m³)' }).fill('192');
  await expect(page.getByTestId('fig-floor-area')).toContainText('23,040 m²');
  await expect(page.getByTestId('bonus-line')).toHaveText('Earns +20 %: +3,840 m² of floor area (cap +20 %).');
  await expect(page.getByTestId('far-sum')).toContainText('Rainwater bonus: + 20 % of 19,200 m² = + 3,840 m², 23,040 m² (Plan ข้อ 55).');
  await page.getByRole('spinbutton', { name: 'Retention volume (m³)' }).fill('500');
  await expect(page.getByTestId('bonus-line')).toHaveText('Earns +20 %: +3,840 m² of floor area (cap +20 %, reached).');
  await expect(page.getByTestId('fig-floor-area')).toContainText('23,040 m²');
});

test('the parking what-if tags the verdict and what it moves', async ({ page }) => {
  await open(page);
  const verdict = page.getByRole('heading', { level: 1 });
  await expect(verdict).not.toContainText('What-if');
  await page.getByRole('switch', { name: /If parking didn't count/ }).check();
  await expect(verdict).toContainText('What-if, parking not counted:');
  await expect(page.locator('.answer-facts .tag-whatif')).toHaveCount(2);
  await expect(page.getByTestId('parking-note')).toContainText('Parking adds');
  await page.locator('[data-why="floorArea"]').click();
  await expect(why(page)).toContainText('"If parking didn\'t count" is on');
});

test('a land price shows the land cost per sellable m²; the sale fields carry their sourced defaults', async ({ page }) => {
  await open(page);
  await expect(page.getByTestId('fig-land-cost')).toHaveCount(0);
  await page.locator('.assume-summary', { hasText: 'Our assumptions' }).click();
  await expect(page.getByText('Default 50 %, conservative: low end of the sourced range (50 to 60 %: Thai feasibility studies, 2016 to 2023).')).toBeVisible();
  await expect(page.getByText('Default 60 %, conservative: low end of the sourced range (60 to 70 %: two samples of Bangkok low-rise condos).')).toBeVisible();
  await expect(page.getByText(/Default 35 m²: one-bedroom units .* run 26\.5 to 57 m²/)).toBeVisible();
  await page.getByRole('spinbutton', { name: 'Land price (baht per sq wah)' }).fill('2000000');
  await expect(page.getByTestId('fig-land-cost')).toContainText('Land cost per sellable m²: 125,000 baht');
  await page.locator('[data-why="landCost"]').click();
  await expect(page.getByTestId('why-formula')).toHaveText('2,000,000 baht per sq wah / 4 = 500,000 baht per m²; x 2,400 m² = 1,200,000,000 baht; / 9,600 m² sellable = 125,000 baht.');
});

test('none of it navigates: one navigation, one history entry', async ({ page }) => {
  await open(page);
  const h0 = await page.evaluate(() => history.length);
  await page.locator('[data-why="setback"]').click();
  await why(page).getByRole('switch', { name: /Apply: High-rise setback/ }).uncheck();
  await page.keyboard.press('Escape');
  await page.getByRole('switch', { name: /If parking didn't count/ }).check();
  await page.getByText('Rainwater retention bonus:').click();
  await page.getByRole('spinbutton', { name: 'Retention volume (m³)' }).fill('120');
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => performance.getEntriesByType('navigation').length)).toBe(1);
  expect(await page.evaluate(() => history.length)).toBe(h0);
  expect(page.url()).toContain('rt=120');
});
