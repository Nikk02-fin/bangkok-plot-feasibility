// Every product on screen reproduces from the numbers shown next to it (candidate's rule, 13 Dec), in the spoken copy:
// the floor area, floors from the floor plate (the tower's is 35% of the plot, rounded), height = floors x floor height,
// parking and open space from their rates, sellable and units from their bases, the rainwater bonus and the land cost.
// Every explanation line names who sets its inputs, carries no bare number and no brackets inside brackets.
import { expect, test, type Page } from '@playwright/test';
import { LIVE_DOWN_MESSAGE, liveDown } from './live';
import { num, openTab, pickRoad, row, rowCalc, rowValue } from './panel';

test.skip(liveDown(), LIVE_DOWN_MESSAGE);

const ready = async (page: Page) => {
  await page.waitForFunction(() => window.__feasibility?.ready === true);
  await expect(row(page, 'Floor area')).toBeVisible();
};
const SKV = '#v=1&p=100.5771814,13.7253555;100.5767599,13.7260317;100.5768192,13.7262659;100.5777663,13.7260511;100.5776086,13.7250728&f=4&w=30&t=condo&c=auto';

/** Who sets each input, in the spoken copy: the zone, the plan, the law, our assumption, or the user. */
const SOURCE = /[Zz]one ย\.10|the 2013 plan|[Tt]he law|[Bb]y law|our assumption|[Ww]e assume|[Yy]ou entered/;
/** A number with its unit or name after it ("19,200 m²", "18 floors", "35%", "8 times"). */
const NAMED_AFTER = /^\s?(m²|m³|m\b|%|floors?|spaces?|units?|flats?|storeys?|baht|steps?|times\b)/;
const OPERATOR = /[×÷+−=]/;
/** Every explanation line names who sets its inputs, and every number in it carries its unit or sits in a sum. */
function namedInputs(line: string) {
  expect(line, `a source named in: ${line}`).toMatch(SOURCE);
  expect(line, `no brackets inside brackets: ${line}`).not.toMatch(/\([^()]*\(/);
  for (const m of line.matchAll(/\d[\d,]*(?:\.\d+)?/g)) {
    const at = m.index!, end = at + m[0].length;
    const before = line.slice(Math.max(0, at - 24), at);
    const after = line.slice(end, end + 16);
    const isName = /ย\.$|ข้อ $|para $/.test(before) || after.startsWith(' plan');
    const inSum = OPERATOR.test(before.trimEnd().slice(-1)) || OPERATOR.test(after.trimStart().charAt(0)) || /÷ [\d,]+ is $/.test(before);
    expect(isName || inSum || NAMED_AFTER.test(after), `"${m[0]}" is named in: ${line}`).toBe(true);
  }
}

async function checkProducts(page: Page, stripM2 = 0) {
  const lines = [
    ...(await page.locator('.row-calc').allInnerTexts()),
    ...(await page.locator('.hero-s').allInnerTexts()),
    await page.getByTestId('verdict-line').innerText(),
  ];
  for (const line of lines) namedInputs(line);

  // Floor area: the zone's ratio times the plot, the bonus, the cap.
  const plot = num(await page.getByTestId('fig-plot-area').innerText());
  const calc = await rowCalc(page, 'Floor area');
  const m = /^Zone ย\.10 lets you build (\d+) times the plot(?: outside the planned road strip)?: (\d+) × ([\d,]+) = ([\d,]+) m²\./.exec(calc)!;
  expect(m, calc).not.toBeNull();
  const [far, area, base] = [Number(m[1]), num(m[3]!), num(m[4]!)];
  expect(Number(m[2])).toBe(far);
  expect(area, 'the ratio area is the plot less the strip').toBe(plot - stripM2);
  expect(far * area).toBe(base);
  const floor = num(await rowValue(page, 'Floor area'));
  const bonus = /The rainwater tank adds ([\d.]+)%: ([\d,]+) \+ ([\d,]+) = ([\d,]+) m²\./.exec(calc);
  if (bonus) {
    expect(num(bonus[2]!)).toBe(base);
    expect(Math.floor((base * Number(bonus[1])) / 100 + 1e-9)).toBe(num(bonus[3]!));
    expect(base + num(bonus[3]!)).toBe(num(bonus[4]!));
  }
  const cap = /(?:caps it at|stops at) ([\d,]+) m²/.exec(calc);
  const allowed = cap ? num(cap[1]!) : bonus ? num(bonus[4]!) : base;
  expect(floor).toBeLessThanOrEqual(allowed);
  const held = /holds this [a-z ]+ to ([\d,]+) m²\./.exec(calc);
  if (held) expect(num(held[1]!)).toBe(floor);
  if (await row(page, 'Floor area').locator('.tag-limit').count()) expect(floor, 'a limited floor area is the allowance').toBe(allowed);

  // Floors: the floor area above ground over the floor plate; the tower plate is 35 % of the plot, rounded.
  const fc = await rowCalc(page, 'Floors');
  const take = /Take away ([\d,]+) m² of underground parking and ([\d,]+) m² is left above ground\./.exec(fc);
  if (take) expect(floor - num(take[1]!)).toBe(num(take[2]!));
  const f = /([\d,]+) m² (?:is left above ground|of floor area goes above ground|of (?:homes|offices) go above it)\. At about ([\d,]+) m² a floor(?: \(([^)]*)\))?, that's (\d+) floors?/.exec(fc);
  if (f) {
    const above = num(f[1]!), plate = num(f[2]!);
    expect(Math.ceil(above / plate - 1e-9), fc).toBe(Number(f[4]));
    if (f[3] === 'we assume 35% of the plot') expect(plate, '35% of the plot, rounded').toBe(Math.round(area * 0.35));
    const would = /35% of the plot would be ([\d,]+) m², but the open space leaves ([\d,]+) m²/.exec(f[3] ?? '');
    if (would) { expect(num(would[1]!)).toBe(Math.round(area * 0.35)); expect(num(would[2]!)).toBe(plate); }
  }

  const h = /^(\d+) floors? at ([\d.]+) m each \(our assumption\) is ([\d.,]+) m\./.exec(await rowCalc(page, 'Height'))!;
  expect(h).not.toBeNull();
  expect(Math.round(Number(h[1]) * Number(h[2]) * 10) / 10).toBe(num(h[3]!));
  expect(num(h[3]!)).toBe(num(await rowValue(page, 'Height')));
  expect(Number(h[1])).toBe(num(await rowValue(page, 'Floors')));

  const pc = await rowCalc(page, 'Parking');
  const p120 = /^The law asks for 1 space per 120 m² of floor area: ([\d,]+) ÷ 120 (?:= |is ([\d.,]+), so )([\d,]+) spaces?\./.exec(pc);
  if (p120) {
    expect(num(p120[1]!)).toBe(floor);
    if (p120[2]) expect(Number(p120[2])).toBe(Math.round((floor / 120) * 10) / 10);
    expect(num(p120[3]!)).toBe(Math.ceil(floor / 120));
    expect(num(await rowValue(page, 'Parking'))).toBe(num(p120[3]!));
  }

  const os = await rowCalc(page, 'Open space');
  const osValue = num(await rowValue(page, 'Open space'));
  const osr = /^Zone ย\.10 asks for open space of at least (\d+)% of the floor area: \1% of ([\d,]+) m² is ([\d,]+) m²\./.exec(os);
  const law = /^The law says at least (\d+)% of the plot must stay open: \1% of ([\d,]+) m² is ([\d,]+) m²\./.exec(os);
  const o = osr ?? law;
  expect(o, os).toBeTruthy();
  expect(num(o![2]!)).toBe(osr ? floor : area);
  expect(num(o![3]!)).toBe(Math.ceil((num(o![2]!) * Number(o![1])) / 100 - 1e-9));
  expect(osValue).toBe(num(o![3]!));

  const sellCell = page.getByTestId('fig-sellable');
  const sellable = num(await sellCell.locator('.hero-v').innerText());
  const sub = await sellCell.locator('.hero-s').innerText();
  const share = /(Half|\d+(?:\.\d+)?%) of ([\d,]+) m² is ([\d,]+) m²\.$/.exec(sub)!;
  expect(share, sub).not.toBeNull();
  const pct = share[1] === 'Half' ? 50 : Number(share[1]!.replace('%', ''));
  expect(num(share[3]!)).toBe(Math.floor((num(share[2]!) * pct) / 100));
  expect(num(share[3]!)).toBe(sellable);
  const units = page.getByTestId('fig-units');
  if (await units.count()) {
    const u = /^([\d,]+) m² in flats of about ([\d,.]+) m² each \(our assumption\) is ([\d,]+) flats?\.$/.exec(await units.locator('.hero-s').innerText())!;
    expect(u).not.toBeNull();
    expect(num(u[1]!)).toBe(sellable);
    expect(num(u[3]!)).toBe(Math.floor(sellable / Number(u[2])));
    expect(num(await units.locator('.hero-v').innerText())).toBe(num(u[3]!));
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
    const m = /^The tank earns ([\d.]+)% in zone ย\.10: \1% of ([\d,]+) m² is ([\d,]+) m²/.exec(line)!;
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
  const price = num(/^You entered ([\d,]+) baht per square wah/.exec(lc)![1]!);
  expect(num(await rowValue(page, 'Land cost per sellable m²'))).toBe(Math.round(((price / 4) * plot) / sellable));
});
