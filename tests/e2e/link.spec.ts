// Plan M4.1 Check: a copied link reopens with identical numbers; malformed links fall back to the example
// plot with a plain note and no page error.
import { expect, test, type Page } from '@playwright/test';
import { LIVE_DOWN_MESSAGE, liveDown } from './live';
import { openTab, pickRoad, tab } from './panel';

test.skip(liveDown(), LIVE_DOWN_MESSAGE);

/** Every number the Answer tab shows: the plot area, the verdict, the sellable and units pair, each row's value. */
async function figures(page: Page): Promise<string[]> {
  await expect(page.locator('.row-v').first()).toBeVisible();
  return [
    await page.getByTestId('fig-plot-area').innerText(),
    await page.getByRole('heading', { level: 1 }).innerText(),
    ...(await page.locator('.hero-v').allInnerTexts()),
    ...(await page.locator('.row-v').allInnerTexts()),
  ];
}
const ready = (page: Page) => page.waitForFunction(() => window.__feasibility?.ready === true);

test('a copied link opens in a fresh page with identical numbers', async ({ page, context, browser }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('./');
  await ready(page);
  await page.getByRole('group', { name: 'Examples' }).getByRole('button', { name: 'Sukhumvit 53 corner site' }).click();
  await pickRoad(page, 18);
  const before = await figures(page);
  const input = await page.evaluate(() => window.__feasibility!.app.getState().input);
  await page.getByRole('button', { name: 'Copy link' }).click();
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
  const url = await page.evaluate(() => navigator.clipboard.readText());
  expect(url).toContain('#v=1&p=');

  const fresh = await browser.newContext();
  const other = await fresh.newPage();
  const errors: string[] = [];
  other.on('pageerror', (e) => errors.push(e.message));
  await other.goto(url);
  await ready(other);
  expect(await other.evaluate(() => window.__feasibility!.app.getState().input)).toEqual(input);
  expect(await figures(other)).toEqual(before);
  await expect(other.getByText("This link couldn't be read")).toHaveCount(0);
  expect(errors).toEqual([]);
  await fresh.close();
});

const BAD: [string, string][] = [
  ['another version', '#v=2&p=100.5794,13.7333;100.5799,13.7331;100.5798,13.7328&f=0&w=16&t=condo&c=auto'],
  ['letters for coordinates', '#v=1&p=abc,def;ghi,jkl;mno,pqr&t=condo&c=auto'],
  ['a script for a building type', '#v=1&p=100.5794,13.7333;100.5799,13.7331;100.5798,13.7328&t=%3Cscript%3E&c=auto'],
  ['oversized', `#v=1&p=${Array.from({ length: 400 }, (_, k) => `${(100.57 + k * 1e-5).toFixed(7)},13.7300000`).join(';')}&t=condo&c=auto`],
  ['a plot in the sea off Pattaya', '#v=1&p=100.80,12.90;100.81,12.90;100.81,12.91&t=condo&c=auto'],
];
for (const [what, hash] of BAD) {
  test(`malformed link (${what}): example plot, a plain note, no crash`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`./${hash}`);
    await ready(page);
    await expect(page.getByRole('alert').filter({ hasText: "This link couldn't be read. Showing an example plot instead." })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Car park off Thong Lo' })).toHaveAttribute('aria-pressed', 'true');
    await page.waitForFunction(() => window.__feasibility!.three.stats().envelopeTriangles > 0);
    await expect(page.locator('[data-crashed]')).toHaveCount(0);
    expect(await page.evaluate(() => location.hash)).not.toBe(hash);
    expect(errors).toEqual([]);
  });
}

test('the open tab travels in the link: a copied link on Rules opens on Rules', async ({ page, context, browser }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('./');
  await ready(page);
  await openTab(page, 'Rules');
  await expect(page).toHaveURL(/tab=rules/);
  await page.getByRole('button', { name: 'Copy link' }).click();
  const url = await page.evaluate(() => navigator.clipboard.readText());
  expect(url).toContain('tab=rules');
  const fresh = await browser.newContext();
  const other = await fresh.newPage();
  await other.goto(url);
  await ready(other);
  await expect(tab(other, 'Rules')).toHaveAttribute('aria-selected', 'true');
  await expect(other.getByRole('tabpanel', { name: /^Rules/ })).toBeVisible();
  await fresh.close();
  // Back to Answer: the link drops the tab key again.
  await openTab(page, 'Answer');
  await expect(page).not.toHaveURL(/tab=/);
});

test('"No planned road" survives a copied link: the preset does not come back', async ({ page, context, browser }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const p = [100.572441, 13.738314];
  const KX = 111320 * Math.cos((p[1]! * Math.PI) / 180), KY = 110574;
  const at = (x: number, y: number) => `${(p[0]! + x / KX).toFixed(7)},${(p[1]! + y / KY).toFixed(7)}`;
  await page.goto(`./#v=1&p=${[at(8, -15), at(48, -15), at(48, 15), at(8, 15)].join(';')}&f=3&w=10&t=condo&c=auto`);
  await ready(page);
  await openTab(page, 'More');
  await expect(page.getByLabel('Planned width (m)')).toHaveValue('16');
  await page.getByRole('button', { name: 'No planned road' }).click();
  await expect(page).toHaveURL(/pw=none/);
  const before = await page.evaluate(() => window.__feasibility!.app.getState().result.ratioPlotAreaM2);
  await page.getByRole('button', { name: 'Copy link' }).click();
  const url = await page.evaluate(() => navigator.clipboard.readText());
  const fresh = await browser.newContext();
  const other = await fresh.newPage();
  await other.goto(url);
  await ready(other);
  expect(await other.evaluate(() => window.__feasibility!.app.getState().input.plannedWidthM)).toBeNull();
  expect(await other.evaluate(() => window.__feasibility!.app.getState().result.ratioPlotAreaM2)).toBe(before);
  await fresh.close();
});

test('within 500 m of a station, set in More: an office on a 10 m road goes from 10,000 m² to the full 19,200 m²', async ({ page }) => {
  const O = [100.5724, 13.7363];
  const KX = 111320 * Math.cos((O[1]! * Math.PI) / 180);
  const at = (x: number, y: number) => `${(O[0]! + x / KX).toFixed(7)},${(O[1]! + y / 110574).toFixed(7)}`;
  await page.goto(`./#v=1&p=${[at(0, 0), at(40, 0), at(40, 60), at(0, 60)].join(';')}&f=0&w=10&t=office&c=auto`);
  await ready(page);
  await expect.poll(() => page.locator('[data-row="Floor area"] .row-v').innerText()).toBe('10,000 m²');
  await openTab(page, 'More');
  await page.getByRole('switch', { name: /Within 500 m of a mass-transit station/ }).check();
  await openTab(page, 'Answer');
  await expect.poll(() => page.locator('[data-row="Floor area"] .row-v').innerText()).toBe('19,200 m²');
  await expect(page.locator('.more-note')).toContainText('within 500 m of a station');
  await expect(page).toHaveURL(/&s=1/);
});
