// Plan M7 step 1, placement reworked 13 Dec: the 3D labels show from zoom 15, agree with the plot facts, sit outside the
// plot with a leader, never on a corner handle or on each other (3 examples, zoom 16 to 19), show their details on
// hover, fade while a corner is dragged, and leave while drawing.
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
  await expect(road.locator('.plot-label-main')).toHaveText('Road 40 m · setback 6 m');
  await expect(road.locator('.plot-label-details')).toBeHidden();
  await road.hover();
  await expect(road.locator('.plot-label-details')).toHaveText('sky plane 44 m at the building line');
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

type Box = { x0: number; y0: number; x1: number; y1: number };
const meets = (a: Box, b: Box) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

for (const name of ['Car park off Thong Lo', 'L-shaped site on Sukhumvit, near Soi 53/1', 'Sukhumvit 53 corner site']) {
  test(`${name}: from zoom 16 to 19, no label covers a corner handle, another label or the plot`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('pf.navHint.v1', '1'));
    await page.goto('./');
    await page.waitForFunction(() => window.__feasibility?.ready === true);
    await page.getByRole('group', { name: 'Examples' }).getByRole('button', { name }).click();
    await page.waitForFunction(() => !window.__feasibility!.map.isMoving());
    for (const zoom of [16, 16.5, 17, 17.5, 18, 18.5, 19]) {
      const got = await page.evaluate(async (z) => {
        const f = window.__feasibility!;
        const ring = f.app.getState().input.ringLngLat;
        const c = ring.reduce((s, q) => [s[0]! + q[0] / ring.length, s[1]! + q[1] / ring.length], [0, 0]) as [number, number];
        f.map.jumpTo({ center: c, zoom: z });
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null))));
        const origin = f.map.getCanvas().getBoundingClientRect();
        const R = 8; // a corner handle: 6 px circle, 2 px stroke
        const handles = ring.map((q) => f.map.project(q)).map((p) => ({ x0: origin.left + p.x - R, y0: origin.top + p.y - R, x1: origin.left + p.x + R, y1: origin.top + p.y + R }));
        const poly = ring.map((q) => f.map.project(q)).map((p) => ({ x: origin.left + p.x, y: origin.top + p.y }));
        const labels = [...document.querySelectorAll<HTMLElement>('.plot-label')].filter((e) => getComputedStyle(e).visibility === 'visible').map((e) => {
          const r = e.getBoundingClientRect();
          return { text: e.querySelector('.plot-label-main')!.textContent!, box: { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom } };
        });
        return { handles, poly, labels };
      }, zoom);
      expect(got.labels.length, `${name} at zoom ${zoom}: some labels show`).toBeGreaterThanOrEqual(zoom >= 17 ? 2 : 1);
      for (const [k, l] of got.labels.entries()) {
        for (const [j, h] of got.handles.entries()) expect(meets(l.box, h), `zoom ${zoom}: "${l.text}" on corner ${j}`).toBe(false);
        for (const o of got.labels.slice(k + 1)) expect(meets(l.box, o.box), `zoom ${zoom}: "${l.text}" on "${o.text}"`).toBe(false);
        const centre = { x: (l.box.x0 + l.box.x1) / 2, y: (l.box.y0 + l.box.y1) / 2 };
        let inside = false;
        for (let i = 0, j = got.poly.length - 1; i < got.poly.length; j = i++) {
          const a = got.poly[i]!, b = got.poly[j]!;
          if ((a.y > centre.y) !== (b.y > centre.y) && centre.x < ((b.x - a.x) * (centre.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
        }
        expect(inside, `zoom ${zoom}: "${l.text}" sits on the plot`).toBe(false);
      }
      if (zoom === 17 || zoom === 18) expect(got.labels.some((l) => l.text.startsWith('Road')), `zoom ${zoom}: the road label shows`).toBe(true);
    }
  });
}

test('labels fade while a corner is dragged, and come back after', async ({ page }) => {
  await open(page);
  await jump(page, 18);
  const corner = await page.evaluate(() => {
    const f = window.__feasibility!;
    const o = f.map.getCanvas().getBoundingClientRect();
    const p = f.map.project(f.app.getState().input.ringLngLat[2]!);
    return { x: o.left + p.x, y: o.top + p.y };
  });
  const road = page.locator('.plot-label-road');
  await expect(road).toBeVisible();
  await page.mouse.move(corner.x, corner.y);
  await page.mouse.down();
  await page.mouse.move(corner.x + 6, corner.y + 4, { steps: 3 });
  await expect.poll(() => road.evaluate((e) => Number(getComputedStyle(e).opacity))).toBeLessThan(0.5);
  await page.mouse.up();
  await expect.poll(() => road.evaluate((e) => Number(getComputedStyle(e).opacity))).toBe(1);
});
