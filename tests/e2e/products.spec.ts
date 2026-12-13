// Every product on screen reproduces from the numbers shown next to it (candidate's rule, 13 Dec), on the M7.1 panel:
// the floor-area calculation, height = floors x floor height, parking and open space from their rates, sellable
// and units from their bases, the rainwater bonus, and the land cost.
import { expect, test, type Page } from '@playwright/test';
import { LIVE_DOWN_MESSAGE, liveDown } from './live';
import { num, openTab, pickRoad, row, rowCalc, rowValue } from './panel';

test.skip(liveDown(), LIVE_DOWN_MESSAGE);

const ready = async (page: Page) => {
  await page.waitForFunction(() => window.__feasibility?.ready === true);
  await expect(row(page, 'Floor area')).toBeVisible();
};
const SKV = '#v=1&p=100.5771814,13.7253555;100.5767599,13.7260317;100.5768192,13.7262659;100.5777663,13.7260511;100.5776086,13.7250728&f=4&w=30&t=condo&c=auto';

async function checkProducts(page: Page, stripM2 = 0) {
  const plot = num(await page.getByTestId('fig-plot-area').innerText());
  const calc = await rowCalc(page, 'Floor area');
  const m = /^(\d+) × ([\d,]+) m² plot/.exec(calc)!;
  expect(m, calc).not.toBeNull();
  const [far, area] = [Number(m[1]), num(m[2]!)];
  expect(area, 'the ratio area is the plot less the strip').toBe(plot - stripM2);
  const base = far * area;
  const floor = num(await rowValue(page, 'Floor area'));
  const cap = /capped at ([\d,]+) m²/.exec(calc);
  const bonus = / \+ ([\d.]+) % rainwater bonus/.exec(calc);
  const allowed = cap ? num(cap[1]!) : base + (bonus ? Math.floor((base * Number(bonus[1])) / 100 + 1e-9) : 0);
  expect(floor).toBeLessThanOrEqual(allowed);
  if (await row(page, 'Floor area').locator('.tag-limit').count()) expect(floor, 'a limited floor area is the allowance').toBe(allowed);

  const h = /^(\d+) floors? × ([\d.]+) m$/.exec(await rowCalc(page, 'Height'))!;
  expect(Math.round(Number(h[1]) * Number(h[2]) * 10) / 10).toBe(num(await rowValue(page, 'Height')));

  const parkCalc = await rowCalc(page, 'Parking');
  if (parkCalc.startsWith('1 space per 120 m²')) expect(num(await rowValue(page, 'Parking'))).toBe(Math.ceil(floor / 120));

  const os = await rowCalc(page, 'Open space');
  const osValue = num(await rowValue(page, 'Open space'));
  if (os === '4 % of floor area') expect(osValue).toBe(Math.ceil(floor * 0.04 - 1e-9));
  if (os === '30 % of plot') expect(osValue).toBe(Math.ceil(area * 0.3 - 1e-9));

  const sellCell = page.getByTestId('fig-sellable');
  const sellable = num(await sellCell.locator('.hero-v').innerText());
  const sub = await sellCell.locator('.hero-s').innerText();
  const share = /^(\d+) % of (?:floor area|([\d,]+) m² built)$/.exec(sub)!;
  expect(share, sub).not.toBeNull();
  expect(sellable).toBe(Math.floor(((share[2] ? num(share[2]) : floor) * Number(share[1])) / 100));
  const units = page.getByTestId('fig-units');
  if (await units.count()) {
    const u = /at ([\d,.]+) m² each/.exec(await units.locator('.hero-s').innerText())!;
    expect(num(await units.locator('.hero-v').innerText())).toBe(Math.floor(sellable / Number(u[1])));
  }
  return { far, area, base, floor };
}

for (const name of ['Car park off Thong Lo', 'L-shaped site on Sukhumvit, near Soi 53/1', 'Sukhumvit 53 corner site']) {
  test(`${name}: every product on screen reproduces from its inputs`, async ({ page }) => {
    await page.goto('./');
    await ready(page);
    await page.getByRole('group', { name: 'Examples' }).getByRole('button', { name }).click();
    for (const w of [8, 16, 30]) {
      await pickRoad(page, w);
      // The result for the new road, rendered: results are computed once per animation frame.
      await page.waitForFunction((x) => window.__feasibility!.app.getState().result.engine.roadWidthM === x, w);
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null)))));
      await checkProducts(page);
    }
  });
}

test('a plot on Soi 39 with the planned road strip: 8 × 1,110 m² = 8,880 m², plot 1,200 m² less the 90 m² strip', async ({ page }) => {
  const p = [100.572441, 13.738314];
  const KX = 111320 * Math.cos((p[1]! * Math.PI) / 180), KY = 110574;
  const at = (x: number, y: number) => `${(p[0]! + x / KX).toFixed(7)},${(p[1]! + y / KY).toFixed(7)}`;
  await page.goto(`./#v=1&p=${[at(8, -15), at(48, -15), at(48, 15), at(8, 15)].join(';')}&f=3&w=10&t=condo&c=auto&pw=16`);
  await ready(page);
  await openTab(page, 'More');
  const strip = num(/([\d,]+) m² of the plot/.exec(await page.locator('.planned-strip').innerText())![1]!);
  expect(strip).toBe(90);
  await openTab(page, 'Answer');
  expect(await checkProducts(page, strip)).toMatchObject({ far: 8, area: 1110, base: 8880, floor: 8880 });
});

test('the rainwater bonus reproduces: + x % of the allowance = + extra, in the calculation and in More', async ({ page }) => {
  for (const rt of [200, 300, 500]) { // the threshold on 8,285 m² is 166 m³
    await page.goto('about:blank');
    await page.goto(`./${SKV}&rt=${rt}`);
    await ready(page);
    const { base } = await checkProducts(page);
    await openTab(page, 'More');
    const line = await page.getByTestId('bonus-line').innerText();
    const m = /^\+([\d.]+) %: \+([\d,]+) m² of floor area/.exec(line)!;
    expect(m, line).not.toBeNull();
    expect(Math.floor((base * Number(m[1])) / 100 + 1e-9), `${rt} m³`).toBe(num(m[2]!));
  }
});

test('the land cost reproduces: price / 4 × plot area / sellable area', async ({ page }) => {
  await page.goto(`./${SKV}&lp=2600000`);
  await ready(page);
  const plot = num(await page.getByTestId('fig-plot-area').innerText());
  const sellable = num(await page.getByTestId('fig-sellable').locator('.hero-v').innerText());
  const price = num(/^([\d,]+) baht per sq wah$/.exec(await rowCalc(page, 'Land cost per sellable m²'))![1]!);
  expect(num(await rowValue(page, 'Land cost per sellable m²'))).toBe(Math.round(((price / 4) * plot) / sellable));
});
