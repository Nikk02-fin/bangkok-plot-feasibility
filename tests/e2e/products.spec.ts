// Every product on screen reproduces from the numbers shown next to it (candidate's rule, 13 Dec): the floor-area
// sum, parking area, sellable area, units, and the plot area the ratio is taken on.
import { expect, test, type Page } from '@playwright/test';
import { LIVE_DOWN_MESSAGE, liveDown } from './live';

test.skip(liveDown(), LIVE_DOWN_MESSAGE);

const n = (s: string) => Number(s.replace(/[^\d.]/g, ''));
const ready = (page: Page) => page.waitForFunction(() => window.__feasibility?.ready === true);
/** Results are computed once per animation frame: let the recompute and its render land before reading. */
const settle = (page: Page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 50)))));

async function checkProducts(page: Page) {
  await expect(page.getByTestId('far-sum')).toBeVisible();
  const sum = await page.getByTestId('far-sum').innerText();
  const m = /([\d.]+) : 1 floor area ratio x ([\d,]+) m²[^=]*= ([\d,]+) m²/.exec(sum)!;
  expect(m, sum).not.toBeNull();
  const [ratio, area, product] = [n(m[1]!), n(m[2]!), n(m[3]!)];
  expect(ratio * area).toBe(product);

  const floor = n(await page.getByTestId('fig-floor-area').innerText());
  expect(floor).toBeLessThanOrEqual(product);
  const spaces = n(await page.getByTestId('fig-parking').innerText());
  const note = await page.getByTestId('parking-note').innerText();
  const parkingM2 = n(/([\d,]+) m²/.exec(note)![1]!);
  expect(spaces * 30).toBe(parkingM2);

  const summary = await page.locator('.assume-summary').innerText();
  const [, share, unit] = /(\d+) % sellable, (\d+) m² units/.exec(summary)!;
  const gross = note.startsWith('Parking adds') ? floor + parkingM2 : floor;
  const sellable = n(await page.getByTestId('fig-sellable').innerText());
  expect(sellable).toBe(Math.floor((gross * Number(share)) / 100));
  if (await page.getByTestId('fig-units').count()) expect(n(await page.getByTestId('fig-units').innerText())).toBe(Math.floor(sellable / Number(unit)));

  const plot = n(await page.getByTestId('fig-plot-area').innerText());
  const strip = page.locator('.planned-strip');
  const stripM2 = (await strip.count()) ? n(/([\d,]+) m² of the plot/.exec(await strip.innerText())![1]!) : 0;
  expect(plot - stripM2).toBe(area);
  return { ratio, area, product, floor };
}

for (const name of ['Car park off Thong Lo', 'L-shaped car park near Khlong Saen Saep', 'Sukhumvit 53 corner site']) {
  test(`${name}: every product on screen reproduces from its inputs`, async ({ page }) => {
    await page.goto('./');
    await ready(page);
    await page.getByRole('group', { name: 'Examples' }).getByRole('button', { name }).click();
    for (const w of ['8 m', '16 m', '30 m']) {
      await page.getByRole('button', { name: w, exact: true }).click();
      await expect(page.getByRole('spinbutton', { name: 'Road width (m)' })).toHaveValue(String(parseInt(w, 10)));
      await settle(page);
      await checkProducts(page);
    }
  });
}

test('a plot on Soi 39 with the planned road strip: 8 : 1 x 1,110 m² reads 8,880 m²', async ({ page }) => {
  const p = [100.572441, 13.738314];
  const KX = 111320 * Math.cos((p[1]! * Math.PI) / 180), KY = 110574;
  const at = (x: number, y: number) => `${(p[0]! + x / KX).toFixed(7)},${(p[1]! + y / KY).toFixed(7)}`;
  await page.goto(`./#v=1&p=${[at(8, -15), at(48, -15), at(48, 15), at(8, 15)].join(';')}&f=3&w=10&t=condo&c=auto&pw=16`);
  await ready(page);
  await settle(page);
  const r = await checkProducts(page);
  expect(r).toMatchObject({ ratio: 8, area: 1110, product: 8880 });
});
