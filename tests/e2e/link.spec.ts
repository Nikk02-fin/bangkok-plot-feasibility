// Plan M4.1 Check: a copied link reopens with identical numbers; malformed links fall back to the example
// plot with a plain note and no page error.
import { expect, test, type Page } from '@playwright/test';
import { LIVE_DOWN_MESSAGE, liveDown } from './live';

test.skip(liveDown(), LIVE_DOWN_MESSAGE);

const FIGURES = ['fig-plot-area', 'fig-floor-area', 'fig-height', 'fig-setback', 'fig-open-space'];
async function figures(page: Page): Promise<string[]> {
  for (const id of FIGURES) await expect(page.getByTestId(id)).toBeVisible();
  return Promise.all(FIGURES.map((id) => page.getByTestId(id).innerText()));
}
const ready = (page: Page) => page.waitForFunction(() => window.__feasibility?.ready === true);

test('a copied link opens in a fresh page with identical numbers', async ({ page, context, browser }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('./');
  await ready(page);
  await page.getByRole('group', { name: 'Examples' }).getByRole('button', { name: 'Sukhumvit 53 corner site' }).click();
  await page.getByRole('button', { name: '18 m', exact: true }).click();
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
