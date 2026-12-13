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

/** Where an input comes from: the zone, a law, the plan, our assumption, or the user. */
const SOURCE = /zone ย\.10|BMA rule|MR 33 rule|MR 55 rule|2013 plan|our assumption|your input/;
/** A number with its unit or name after it ("19,200 m²", "18 floors", "50 %"), after FAR or OSR, or in a fraction. */
const NAMED_AFTER = /^\s?(m²|m³|m\b|%|floors?|spaces?|units?|storeys?|baht|steps?|parking floors?|\/\d)/;
function namedInputs(line: string) {
  expect(line, `a source named in: ${line}`).toMatch(SOURCE);
  for (const m of line.matchAll(/\d[\d,]*(?:\.\d+)?/g)) {
    const end = m.index! + m[0].length;
    const before = line.slice(Math.max(0, m.index! - 4), m.index!);
    // Names, not inputs: the zone "ย.10", a clause "ข้อ 17", "MR 33", "the 2013 plan".
    const isName = /ย\.$|ข้อ $|MR $/.test(before) || line.slice(end, end + 5).startsWith(' plan');
    const ok = isName || NAMED_AFTER.test(line.slice(end, end + 16)) || /(FAR|OSR) $/.test(before) || line[m.index! - 1] === '/';
    expect(ok, `"${m[0]}" is named in: ${line}`).toBe(true);
  }
}

async function checkProducts(page: Page, stripM2 = 0) {
  // Every calculation line on screen names its inputs and their sources.
  const lines = [
    ...(await page.locator('.row-calc').allInnerTexts()),
    ...(await page.locator('.hero-s').allInnerTexts()),
    (await page.getByTestId('verdict-line').innerText()).replace(/^.*?(Limited by)/, '$1').replace(/ Low-rise option.*$/, ''),
  ];
  for (const line of lines) namedInputs(line);

  const plot = num(await page.getByTestId('fig-plot-area').innerText());
  const calc = await rowCalc(page, 'Floor area');
  const m = /^FAR (\d+) \(zone ย\.10\) × ([\d,]+) m² plot[^=]*= ([\d,]+) m²/.exec(calc)!;
  expect(m, calc).not.toBeNull();
  const [far, area, product] = [Number(m[1]), num(m[2]!), num(m[3]!)];
  expect(area, 'the ratio area is the plot less the strip').toBe(plot - stripM2);
  expect(far * area).toBe(product);
  const base = product;
  const floor = num(await rowValue(page, 'Floor area'));
  const cap = /capped at ([\d,]+) m²/.exec(calc);
  const bonus = / \+ ([\d.]+) % rainwater bonus \(zone ย\.10\) = ([\d,]+) m²/.exec(calc);
  if (bonus) expect(base + Math.floor((base * Number(bonus[1])) / 100 + 1e-9)).toBe(num(bonus[2]!));
  const allowed = cap ? num(cap[1]!) : bonus ? num(bonus[2]!) : base;
  expect(floor).toBeLessThanOrEqual(allowed);
  if (await row(page, 'Floor area').locator('.tag-limit').count()) expect(floor, 'a limited floor area is the allowance').toBe(allowed);

  // Floors: floor area above ground ÷ floor plate, rounded up.
  const fc = await rowCalc(page, 'Floors');
  const f = /([\d,]+) m² of (?:homes|offices)(?: \(([\d,]+) m² floor area − ([\d,]+) m² parking below ground\))? ÷ ([\d,]+) m² per floor .*= ([\d.]+) floors, rounded up: (\d+) floors?/.exec(fc);
  if (f) {
    const homes = num(f[1]!);
    if (f[2]) expect(num(f[2]) - num(f[3]!)).toBe(homes);
    if (f[2]) expect(num(f[2])).toBe(floor);
    expect(Math.abs(homes / num(f[4]!) - Number(f[5]))).toBeLessThan(0.051);
    expect(Math.ceil(Number(f[5]) - 1e-9)).toBe(Number(f[6]));
    expect(num(await rowValue(page, 'Floors'))).toBe(Number(f[6]));
  }

  const h = /^(\d+) floors? × ([\d.]+) m floor to floor \(our assumption\)/.exec(await rowCalc(page, 'Height'))!;
  expect(Math.round(Number(h[1]) * Number(h[2]) * 10) / 10).toBe(num(await rowValue(page, 'Height')));

  const p120 = /^([\d,]+) m² floor area ÷ 120 m² per space \(BMA rule\)/.exec(await rowCalc(page, 'Parking'));
  if (p120) { expect(num(p120[1]!)).toBe(floor); expect(num(await rowValue(page, 'Parking'))).toBe(Math.ceil(floor / 120)); }

  const os = await rowCalc(page, 'Open space');
  const osValue = num(await rowValue(page, 'Open space'));
  const osr = /^OSR (\d+) % \(zone ย\.10\) × ([\d,]+) m² floor area/.exec(os);
  const law = /^(\d+) % \(BMA rule\) × ([\d,]+) m² plot/.exec(os);
  if (osr) expect(osValue).toBe(Math.ceil((num(osr[2]!) * Number(osr[1])) / 100 - 1e-9));
  if (law) expect(osValue).toBe(Math.ceil((num(law[2]!) * Number(law[1])) / 100 - 1e-9));
  expect(osr || law, os).toBeTruthy();

  const sellCell = page.getByTestId('fig-sellable');
  const sellable = num(await sellCell.locator('.hero-v').innerText());
  const sub = await sellCell.locator('.hero-s').innerText();
  const share = /^(\d+) % (?:sellable|lettable) \(our assumption\) × ([\d,]+) m² (?:floor area|built)/.exec(sub)!;
  expect(share, sub).not.toBeNull();
  expect(sellable).toBe(Math.floor((num(share[2]!) * Number(share[1])) / 100));
  const units = page.getByTestId('fig-units');
  if (await units.count()) {
    const u = /^([\d,]+) m² ÷ ([\d,.]+) m² per unit \(our assumption\)$/.exec(await units.locator('.hero-s').innerText())!;
    expect(num(u[1]!)).toBe(sellable);
    expect(num(await units.locator('.hero-v').innerText())).toBe(Math.floor(sellable / Number(u[2])));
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
    namedInputs(line);
    const m = /^\+([\d.]+) % \(zone ย\.10 bonus\) × ([\d,]+) m² floor area = \+([\d,]+) m²/.exec(line)!;
    expect(m, line).not.toBeNull();
    expect(num(m[2]!)).toBe(base);
    expect(Math.floor((base * Number(m[1])) / 100 + 1e-9), `${rt} m³`).toBe(num(m[3]!));
  }
});

test('the land cost reproduces: price / 4 × plot area / sellable area', async ({ page }) => {
  await page.goto(`./${SKV}&lp=2600000`);
  await ready(page);
  const plot = num(await page.getByTestId('fig-plot-area').innerText());
  const sellable = num(await page.getByTestId('fig-sellable').locator('.hero-v').innerText());
  const lc = await rowCalc(page, 'Land cost per sellable m²');
  namedInputs(lc);
  const price = num(/^([\d,]+) baht per sq wah \(your input\)/.exec(lc)![1]!);
  expect(num(await rowValue(page, 'Land cost per sellable m²'))).toBe(Math.round(((price / 4) * plot) / sellable));
});
