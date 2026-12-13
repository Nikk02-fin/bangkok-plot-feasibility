// Plan M4 steps 4 to 6: draw or pick a plot, set the road, drag a corner; outside-block and crossed-outline
// states. Pixel positions come from the map through window.__feasibility.screen(lngLat).
import { expect, test, type Page } from '@playwright/test';
import { latencyBudgetMs } from '../budget';
import { LIVE_DOWN_MESSAGE, liveDown } from './live';

test.skip(liveDown(), LIVE_DOWN_MESSAGE);

type LngLat = [number, number];
const KX = 111320 * Math.cos((13.737 * Math.PI) / 180);
const ll = (o: LngLat, pts: [number, number][]): LngLat[] => pts.map(([x, y]) => [o[0] + x / KX, o[1] + y / 110574]);

async function ready(page: Page) {
  await page.waitForFunction(() => window.__feasibility?.ready === true);
}
const screen = (page: Page, p: LngLat) => page.evaluate((q) => window.__feasibility!.screen(q), p);
const stats = (page: Page) => page.evaluate(() => window.__feasibility!.three.stats());
const result = (page: Page) => page.evaluate(() => {
  const r = window.__feasibility!.app.getState().result;
  return { problems: r.problems, zone: r.zone.inside, lastValid: r.lastValid, envelope: r.envelope !== null };
});

/** Click each corner, then the first one again to close. */
async function drawPlot(page: Page, corners: LngLat[]) {
  await page.getByRole('button', { name: 'Draw a plot' }).click();
  for (const c of [...corners, corners[0]!]) {
    const [x, y] = await screen(page, c);
    await page.mouse.click(x, y);
  }
}

test('first load shows an example plot, the zone badge and a way to draw or pick a plot', async ({ page }) => {
  await page.goto('./');
  await ready(page);
  await expect(page.getByTestId('zone-badge')).toHaveText('ย.10-4 (approximate)');
  await expect(page.getByRole('button', { name: 'Draw a plot' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Examples' }).getByRole('button')).toHaveCount(3);
  await page.waitForFunction(() => window.__feasibility!.three.stats().envelopeTriangles > 0);
});

test('M4 Check: example plot, road set to 16 m, envelope within 100 ms; a 2 s corner drag updates every frame with no reload', async ({ page }) => {
  await page.goto('./');
  await ready(page);
  await page.getByRole('group', { name: 'Examples' }).getByRole('button', { name: 'Car park off Thong Lo' }).click();
  await page.waitForFunction(() => window.__feasibility!.three.stats().envelopeTriangles > 0);

  // Road to 16 m: time from the click to the new envelope reaching the 3D layer.
  await page.evaluate(() => {
    const w = window as unknown as { __clickAt: number };
    document.addEventListener('click', () => { w.__clickAt = performance.now(); }, { capture: true, once: true });
  });
  await page.getByRole('button', { name: '16 m', exact: true }).click();
  // The first envelope stamped after the click: an earlier update still in flight cannot satisfy the wait.
  const latency = await (await page.waitForFunction(() => {
    const at = (window as unknown as { __clickAt?: number }).__clickAt;
    const s = window.__feasibility!.three.stats();
    return at !== undefined && s.lastEnvelopeAt > at && window.__feasibility!.app.getState().input.roadWidthM === 16 ? s.lastEnvelopeAt - at : false;
  })).jsonValue() as number;
  console.log(`M4 CHECK road 16 m: envelope set ${latency.toFixed(1)} ms after the click`);
  expect(latency).toBeGreaterThan(0);
  expect(latency).toBeLessThan(latencyBudgetMs()); // 100 ms here, 400 ms in CI
  await expect(page.getByRole('spinbutton', { name: 'Road width (m)' })).toHaveValue('16');
  expect((await result(page)).problems).toEqual([]);

  // Drag the third corner for 2 s. In the page, count the frames in which the outline changed (one or more
  // pointer moves since the last frame): each of those frames must bring a new envelope. Raw mousemove
  // events are not counted: Chromium adds synthetic ones when the content under the cursor repaints.
  const ring = await page.evaluate(() => window.__feasibility!.app.getState().input.ringLngLat);
  const [x0, y0] = await screen(page, ring[2]!);
  await page.mouse.move(x0, y0);
  await page.mouse.down();
  const s0 = await stats(page);
  await page.evaluate(() => {
    const w = window as unknown as { __frames: number; __moveFrames: number; __stop: boolean };
    Object.assign(w, { __frames: 0, __moveFrames: 0, __stop: false });
    let seen = window.__feasibility!.app.getState().input.ringLngLat;
    const tick = () => {
      if (w.__stop) return;
      w.__frames++;
      const now = window.__feasibility!.app.getState().input.ringLngLat;
      if (now !== seen) { w.__moveFrames++; seen = now; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  // 2 s, or longer (up to 6 s) on a loaded machine until at least 8 frames have changed the outline.
  const t0 = Date.now();
  let moves = 0;
  const changed = () => page.evaluate(() => (window as unknown as { __moveFrames: number }).__moveFrames);
  while (Date.now() - t0 < 2000 || (Date.now() - t0 < 6000 && (await changed()) < 8)) {
    const k = ((Date.now() - t0) % 2000) / 2000;
    await page.mouse.move(x0 + 40 * Math.sin(k * Math.PI * 2), y0 + 25 * k);
    moves++;
  }
  await page.mouse.up();
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const { frames, moveFrames } = await page.evaluate(() => {
    const w = window as unknown as { __frames: number; __moveFrames: number; __stop: boolean };
    w.__stop = true;
    return { frames: w.__frames, moveFrames: w.__moveFrames };
  });
  const s1 = await stats(page);
  const sets = s1.envelopeSets - s0.envelopeSets;
  const seconds = (Date.now() - t0) / 1000;
  console.log(`M4 CHECK drag ${seconds.toFixed(1)} s: ${moves} pointer moves, ${frames} frames (${(frames / seconds).toFixed(0)} fps), ${moveFrames} frames where the outline changed, ${sets} envelope updates`);
  // Headless and CI render WebGL in software, so frame rate varies; the claim is one update per frame with input.
  expect(moveFrames).toBeGreaterThanOrEqual(3);
  expect(sets).toBeGreaterThanOrEqual(moveFrames - 1);
  expect(await page.evaluate(() => performance.getEntriesByType('navigation').length)).toBe(1);
  const moved = await page.evaluate(() => window.__feasibility!.app.getState().input.ringLngLat[2]);
  expect(moved).not.toEqual(ring[2]);
  await expect(page.getByTestId('zone-badge')).toHaveText('ย.10-4 (approximate)');
});

test('Review Focus 3: a plot drawn at Asok shows the what-if banner and still gets an envelope', async ({ page }) => {
  await page.goto('./');
  await ready(page);
  const asok: LngLat = [100.5604, 13.737];
  await page.evaluate((c) => window.__feasibility!.map.jumpTo({ center: c, zoom: 17, pitch: 0, bearing: 0 }), asok);
  await page.waitForFunction(() => !window.__feasibility!.map.isMoving());
  await drawPlot(page, ll(asok, [[-20, -30], [20, -30], [20, 30], [-20, 30]]));
  await expect(page.locator('.toolbar').getByText('Click the edge that faces the road')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Click the edge that faces the road to see what fits.');
  const [ex, ey] = await screen(page, ll(asok, [[0, -30]])[0]!);
  await page.mouse.click(ex, ey);
  await page.getByRole('button', { name: '16 m', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Outside the traced ย.10-4 block. Rules shown as a what-if.' })).toBeVisible();
  await page.waitForFunction(() => window.__feasibility!.three.stats().envelopeTriangles > 0);
  const r = await result(page);
  expect(r.zone).toBe('none');
  expect(r.envelope).toBe(true);
  expect(r.problems).toEqual([]);
});

test('Review Focus 1: dragging a corner across an edge says so in words and keeps the last valid envelope', async ({ page }) => {
  await page.goto('./');
  await ready(page);
  await page.getByRole('group', { name: 'Examples' }).getByRole('button', { name: 'Car park off Thong Lo' }).click();
  await page.getByRole('button', { name: '16 m', exact: true }).click();
  await page.waitForFunction(() => window.__feasibility!.three.stats().envelopeTriangles > 0);
  const ring = await page.evaluate(() => window.__feasibility!.app.getState().input.ringLngLat);
  // Corner 1 pushed out across the opposite edge (corner 2 to corner 3): edge 0 now crosses edge 2.
  const [x1, y1] = await screen(page, ring[1]!);
  const mid = (a: LngLat, b: LngLat): LngLat => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m23 = mid(ring[2]!, ring[3]!), m01 = mid(ring[0]!, ring[1]!);
  const far: LngLat = [m23[0] + 0.5 * (m23[0] - m01[0]), m23[1] + 0.5 * (m23[1] - m01[1])];
  const [x2, y2] = await screen(page, far);
  await page.mouse.move(x1, y1);
  await page.mouse.down();
  await page.mouse.move(x2, y2, { steps: 12 });
  await expect(page.getByText('The outline crosses itself')).toBeVisible();
  const r = await result(page);
  expect(r.problems).toContain('self-intersecting');
  expect(r.lastValid).toBe(true);
  expect((await stats(page)).envelopeTriangles).toBeGreaterThan(0);
  await page.mouse.up();
  await expect(page.getByText('The outline crosses itself')).toBeVisible();
  expect(await page.evaluate(() => document.querySelectorAll('[data-crashed]').length)).toBe(0);
});

test('the outline round-trips through the link: reload shows the same plot and road', async ({ page }) => {
  await page.goto('./');
  await ready(page);
  await page.getByRole('group', { name: 'Examples' }).getByRole('button', { name: 'Sukhumvit 53 corner site' }).click();
  await page.getByRole('button', { name: '18 m', exact: true }).click();
  await page.waitForFunction(() => location.hash.includes('w=18'));
  const before = await page.evaluate(() => window.__feasibility!.app.getState().input);
  await page.reload();
  await ready(page);
  const after = await page.evaluate(() => window.__feasibility!.app.getState().input);
  expect(after).toEqual(before);
});
