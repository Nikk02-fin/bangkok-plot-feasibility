// Switching 2D / 3D keeps the place (candidate's rule, 13 Dec): the centre, zoom and bearing stay, only the pitch
// changes (3D: the last 3D pitch, or 60; 2D: 0), and the plot is framed only if it is not fully on screen after the
// switch. Both directions, for a plot drawn in each mode and for a share link opened in each mode.
import { expect, test, type Page } from '@playwright/test';
import { LIVE_DOWN_MESSAGE, liveDown } from './live';

test.skip(liveDown(), LIVE_DOWN_MESSAGE);

const O = [100.5724, 13.7363] as const;
const KX = 111320 * Math.cos((O[1] * Math.PI) / 180);
const at = (x: number, y: number) => `${(O[0] + x / KX).toFixed(7)},${(O[1] + y / 110574).toFixed(7)}`;
const WORKED = `#v=1&p=${[at(0, 0), at(40, 0), at(40, 60), at(0, 60)].join(';')}&f=0&w=16&t=condo&c=auto`;
const toggle = (page: Page, mode: '2D' | '3D') => page.getByRole('button', { name: mode === '2D' ? '2D plan view' : '3D view', exact: true });
const settled = (page: Page) => page.waitForFunction(() => !window.__feasibility!.map.isMoving());
/** Move the map the way a user finds their site: pan and zoom. */
const wander = async (page: Page, dx: number, dy: number, dz: number) => {
  await page.evaluate(([x, y, z]) => { const m = window.__feasibility!.map; m.jumpTo({ center: m.unproject([m.getCanvas().clientWidth / 2 + x!, m.getCanvas().clientHeight / 2 + y!]), zoom: m.getZoom() + z! }); }, [dx, dy, dz]);
  await settled(page);
};

async function open(page: Page, hash = '') {
  await page.addInitScript(() => localStorage.setItem('pf.navHint.v1', '1'));
  await page.goto(`./${hash}`);
  await page.waitForFunction(() => window.__feasibility?.ready === true);
  await settled(page);
}
/** Draw a plot on open ground and take it through the guided steps to results. */
async function drawToResults(page: Page) {
  await page.getByRole('button', { name: 'Draw a plot' }).click();
  const box = (await page.getByTestId('map').boundingBox())!;
  const pts = ([[0.5, 0.5], [0.7, 0.5], [0.7, 0.72], [0.5, 0.72]] as const).map(([fx, fy]) => [box.x + box.width * fx, box.y + box.height * fy] as const);
  for (const [x, y] of pts) await page.mouse.click(x, y);
  await page.mouse.click(pts[0][0], pts[0][1]);
  // The road edge where the plot now is on screen: a banner (outside the traced block) can push the map down.
  const road = await page.evaluate(() => { const f = window.__feasibility!; const r = f.app.getState().input.ringLngLat; const a = f.screen(r[2]!), b = f.screen(r[3]!); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as const; });
  await page.mouse.click(road[0], road[1]);
  await page.getByTestId('guide').getByRole('button', { name: '16 m', exact: true }).click();
  await expect(page.locator('[data-row="Floor area"]')).toBeVisible();
  await settled(page);
}
/** Switch, then: the plot fully on screen, the old centre within 5% of the viewport of the new one, the pitch as ruled. */
async function switchKeepsPlace(page: Page, to: '2D' | '3D', pitchBack?: number) {
  const before = await page.evaluate(() => { const m = window.__feasibility!.map; const c = m.getCenter(); return { c: [c.lng, c.lat] as [number, number], zoom: m.getZoom(), bearing: m.getBearing() }; });
  await toggle(page, to).click();
  await settled(page);
  const after = await page.evaluate((c) => {
    const f = window.__feasibility!, m = f.map, cv = m.getCanvas();
    const W = cv.clientWidth, H = cv.clientHeight;
    const old = m.project(c);
    const ring = f.app.getState().input.ringLngLat.map((p) => m.project(p));
    return { W, H, dx: Math.abs(old.x - W / 2), dy: Math.abs(old.y - H / 2), onScreen: ring.every((q) => q.x >= 0 && q.y >= 0 && q.x <= W && q.y <= H), pitch: m.getPitch(), zoom: m.getZoom(), bearing: m.getBearing() };
  }, before.c);
  expect(after.onScreen, `after switching to ${to}, the plot is fully on screen`).toBe(true);
  expect(after.dx, 'the centre moves under 5% of the width').toBeLessThan(after.W * 0.05);
  expect(after.dy, 'the centre moves under 5% of the height').toBeLessThan(after.H * 0.05);
  expect(after.zoom).toBeCloseTo(before.zoom, 2);
  expect(after.bearing).toBeCloseTo(before.bearing, 1);
  if (to === '2D') expect(after.pitch).toBe(0);
  else expect(after.pitch).toBeCloseTo(pitchBack ?? 60, 1);
}

test('a plot drawn in 2D stays put when the map switches to 3D', async ({ page }) => {
  await open(page);
  await toggle(page, '2D').click();
  await settled(page);
  await wander(page, 900, -500, 0.6); // the user finds their site, well away from where the map opened
  await drawToResults(page);
  await switchKeepsPlace(page, '3D');
});

test('a plot drawn in 3D stays put when the map switches to 2D, and back to 3D at the same pitch', async ({ page }) => {
  await open(page);
  await page.evaluate(() => window.__feasibility!.map.jumpTo({ pitch: 50 }));
  await settled(page);
  await wander(page, -700, 400, -0.4);
  await drawToResults(page);
  const pitch = await page.evaluate(() => window.__feasibility!.map.getPitch());
  await switchKeepsPlace(page, '2D');
  await wander(page, 60, 40, 0.3); // a look around in 2D, the plot still in view
  await switchKeepsPlace(page, '3D', pitch);
});

test('a share link opened in 2D stays put when the map switches to 3D', async ({ page }) => {
  await open(page, `${WORKED}&m=2d`);
  expect(await page.evaluate(() => window.__feasibility!.map.getPitch())).toBe(0);
  await switchKeepsPlace(page, '3D');
});

test('a share link opened in 3D stays put when the map switches to 2D', async ({ page }) => {
  await open(page, WORKED);
  await switchKeepsPlace(page, '2D');
});
