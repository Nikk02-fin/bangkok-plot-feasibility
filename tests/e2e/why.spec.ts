// Plan M6 step 8, the M6 Check, on the M7.1 panel: every headline figure opens "why this number" beside the panel; a
// rule switched off in a popover moves the footprint and the 3D; the retention bonus, the parking what-if and a land
// price each show on screen; and none of it navigates. Worked example: 40 x 60 m, road edge 40 m, 16 m road, condo.
import { expect, test, type Page } from '@playwright/test';
import { LIVE_DOWN_MESSAGE, liveDown } from './live';
import { num, openTab, row, rowValue } from './panel';

test.skip(liveDown(), LIVE_DOWN_MESSAGE);

const O = [100.5724, 13.7363] as const;
const KX = 111320 * Math.cos((O[1] * Math.PI) / 180);
const at = (x: number, y: number) => `${(O[0] + x / KX).toFixed(7)},${(O[1] + y / 110574).toFixed(7)}`;
const WORKED = `#v=1&p=${[at(0, 0), at(40, 0), at(40, 60), at(0, 60)].join(';')}&f=0&w=16&t=condo&c=auto`;

async function open(page: Page, hash = WORKED) {
  await page.addInitScript(() => localStorage.setItem('pf.navHint.v1', '1'));
  await page.goto(`./${hash}`);
  await page.waitForFunction(() => window.__feasibility?.ready === true);
  await expect(row(page, 'Floor area')).toBeVisible();
}
const why = (page: Page) => page.getByTestId('why');

test('every headline figure opens its popover beside the panel: the sum, the rule, the clause and source; Escape returns focus', async ({ page }) => {
  await open(page);
  const ids = await page.locator('[data-why]').evaluateAll((bs) => bs.map((b) => b.getAttribute('data-why')!));
  expect(ids).toEqual(expect.arrayContaining(['sellable', 'units', 'floorArea', 'height', 'parking', 'open', 'setback']));
  const panel = (await page.locator('.panel').boundingBox())!;
  const figs = page.locator('[data-why]');
  for (let k = 0; k < (await figs.count()); k++) {
    const fig = figs.nth(k);
    const id = await fig.getAttribute('data-why');
    await fig.scrollIntoViewIfNeeded();
    await fig.click();
    await expect(why(page), id!).toBeVisible();
    const formula = await page.getByTestId('why-formula').innerText();
    expect(formula.length, id!).toBeGreaterThan(10);
    expect(formula, id!).not.toMatch(/NaN|undefined|Infinity/);
    const box = (await why(page).boundingBox())!;
    expect(box.x + box.width, `${id} popover beside the panel, not on it`).toBeLessThanOrEqual(panel.x);
    expect(box.y >= 0 && box.y + box.height <= page.viewportSize()!.height, `${id} popover inside the window`).toBe(true);
    await page.keyboard.press('Escape');
    await expect(why(page), id!).toHaveCount(0);
    await expect(fig, id!).toBeFocused();
  }
  await row(page, 'Floor area').click();
  await expect(page.getByTestId('why-formula')).toHaveText('Zone ย.10 lets you build 8 times the plot: 8 × 2,400 = 19,200 m².');
  await expect(why(page)).toContainText('Limiting rule for this plot.');
  await expect(why(page).getByRole('link', { name: 'Open page 37 (PDF)' })).toHaveAttribute('href', 'https://download.asa.or.th/03media/04law/cpa/mr56-bma.pdf#page=37');
  await expect(why(page)).toContainText('Bangkok Comprehensive Plan 2556, Plan ข้อ 17 para 3 (1).');
});

test('switching off MR 33 ข้อ 4 in the setback popover changes the footprint figure and the 3D', async ({ page }) => {
  await open(page);
  const mesh = () => page.evaluate(() => { const m = window.__feasibility!.app.getState().result.mesh!; return Array.from(m.positions).reduce((s, v) => s + Math.abs(v), 0); });
  await openTab(page, 'Designs');
  const before = { footprint: await page.getByTestId('fig-footprint').innerText(), mesh: await mesh() };
  await openTab(page, 'Answer');
  expect(await rowValue(page, 'Setback')).toBe('6 m');
  await row(page, 'Setback').click();
  const sw = why(page).getByRole('switch', { name: /Apply: High-rise setback/ });
  await expect(sw).toBeChecked();
  await sw.uncheck();
  await expect(sw).not.toBeChecked();
  await page.keyboard.press('Escape');
  await expect(row(page, 'Setback from the road')).toBeVisible();
  expect(await rowValue(page, 'Setback from the road')).not.toBe('6 m');
  await openTab(page, 'Designs');
  const after = { footprint: await page.getByTestId('fig-footprint').innerText(), mesh: await mesh() };
  expect(num(after.footprint)).toBeGreaterThan(num(before.footprint));
  expect(after.mesh).not.toBe(before.mesh);
  await expect(page).toHaveURL(/off=mr33\.setback6/); // the link is written at most every 400 ms
});

test('192 m³ of rainwater retention raises the floor area to 23,040 m²; "Try" on the bonus row applies the largest tank', async ({ page }) => {
  await open(page);
  expect(await rowValue(page, 'Rainwater tank, 192 m³')).toBe('+3,840 m²');
  await openTab(page, 'More');
  const vol = page.getByRole('spinbutton', { name: 'Retention volume (m³)' });
  await vol.fill('47');
  await expect(page.getByTestId('bonus-line')).toHaveText('Zone ย.10 gives a bonus from 48 m³ here, 1 m³ per 50 m² of plot.');
  await vol.fill('192');
  await expect(page.getByTestId('bonus-line')).toHaveText('The tank earns 20% in zone ย.10: 20% of 19,200 m² is 3,840 m².');
  await vol.fill('500');
  await expect(page.getByTestId('bonus-line')).toHaveText('The tank earns 20% in zone ย.10: 20% of 19,200 m² is 3,840 m². That is the most it can earn.');
  await openTab(page, 'Answer');
  expect(await rowValue(page, 'Floor area')).toBe('23,040 m²');
  await expect(page.locator('.more-note')).toContainText('rainwater 500 m³');
  // From a fresh load (a hash-only goto would not reload), "Try" applies the largest useful tank.
  await page.goto('about:blank');
  await open(page);
  await row(page, 'Rainwater tank, 192 m³').click();
  await expect.poll(() => rowValue(page, 'Floor area')).toBe('23,040 m²');
});

test('the parking what-if marks the verdict and what it moves', async ({ page }) => {
  await open(page);
  const verdict = page.getByRole('heading', { level: 1 });
  await expect(verdict).not.toContainText('What-if');
  await openTab(page, 'More');
  await page.getByRole('switch', { name: /If parking didn't count/ }).check();
  await openTab(page, 'Answer');
  await expect(verdict).toHaveText(/^What-if: up to \d+ storeys/);
  await expect(page.getByTestId('verdict-line')).toContainText('Parking not counted.');
  await expect(page.getByTestId('fig-sellable')).toContainText('Half of 24,000 m² is 12,000 m².');
  await row(page, 'Floor area').click();
  await expect(why(page)).toContainText('"If parking didn\'t count" is on');
});

test('a land price shows the land cost per sellable m²; the sale fields carry their sourced defaults', async ({ page }) => {
  await open(page);
  await expect(row(page, 'Land cost per sellable m²')).toHaveCount(0);
  await openTab(page, 'More');
  await expect(page.getByText('Default 50 %, conservative: low end of the sourced range (50 to 60 %: Thai feasibility studies, 2016 to 2023).')).toBeVisible();
  await expect(page.getByText('Default 60 %, conservative: low end of the sourced range (60 to 70 %: two samples of Bangkok low-rise condos).')).toBeVisible();
  await expect(page.getByText(/Default 35 m²\. Range: 26\.5 to 57 m²/)).toBeVisible();
  await page.getByRole('spinbutton', { name: 'Land price (baht per sq wah)' }).fill('2000000');
  await openTab(page, 'Answer');
  expect(await rowValue(page, 'Land cost per sellable m²')).toBe('125,000 baht');
  await row(page, 'Land cost per sellable m²').click();
  await expect(page.getByTestId('why-formula')).toContainText('You entered 2,000,000 baht per square wah, which is 500,000 baht per m², as a square wah is 4 m². The 2,400 m² plot costs 1,200,000,000 baht: 1,200,000,000 ÷ 9,600 = 125,000 baht for each m² you can sell.');
});

test('none of it navigates: one navigation, one history entry', async ({ page }) => {
  await open(page);
  const h0 = await page.evaluate(() => history.length);
  await row(page, 'Setback').click();
  await why(page).getByRole('switch', { name: /Apply: High-rise setback/ }).uncheck();
  await page.keyboard.press('Escape');
  await openTab(page, 'More');
  await page.getByRole('switch', { name: /If parking didn't count/ }).check();
  await page.getByRole('spinbutton', { name: 'Retention volume (m³)' }).fill('120');
  await openTab(page, 'Rules');
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => performance.getEntriesByType('navigation').length)).toBe(1);
  expect(await page.evaluate(() => history.length)).toBe(h0);
  expect(page.url()).toContain('rt=120');
  expect(page.url()).toContain('tab=rules');
});

test('the sky plane switched off in the Height popover: the space goes flat, its top dashed, labelled "No height rule"', async ({ page }) => {
  await open(page);
  await page.evaluate(() => window.__feasibility!.map.jumpTo({ zoom: 18 }));
  expect(await page.evaluate(() => window.__feasibility!.three.stats().dashedTopSegments)).toBe(0);
  await row(page, 'Height').click();
  const sw = why(page).getByRole('switch', { name: /Apply: Sky plane/ });
  await sw.uncheck();
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => window.__feasibility!.three.stats().dashedTopSegments > 0);
  // Hover the road edge: its detail names the flat top.
  const mid = await page.evaluate(() => { const f = window.__feasibility!; const r = f.app.getState().input.ringLngLat; const a = f.screen(r[0]!), b = f.screen(r[1]!); return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; });
  await page.mouse.move(mid.x, mid.y);
  await expect(page.locator('.dim-detail')).toContainText(/No height rule: shown up to [\d.]+ m/);
  await expect(page.locator('[data-row="Height"] .row-calc')).toContainText('With the sky plane switched off, there is no height rule.');
  await expect(page).toHaveURL(/off=bma\.skyplane/);
});
