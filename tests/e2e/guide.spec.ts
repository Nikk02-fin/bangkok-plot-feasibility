// A new plot is guided on the map, where the user is looking (candidate's call, 13 Dec): step 1 draw the outline,
// step 2 click the side that faces the road, step 3 pick the road width; the panel shows no numbers until both are
// set, and never the previous plot's. Focus moves into each step card; Esc and Back go one step back; the keyboard
// alone can do it all. Screenshots of each step go to docs/screens/guide-*.png.
import { expect, test, type Page } from '@playwright/test';
import { LIVE_DOWN_MESSAGE, liveDown } from './live';

test.skip(liveDown(), LIVE_DOWN_MESSAGE);

const guide = (page: Page) => page.getByTestId('guide');
const heading = (page: Page) => page.getByRole('heading', { level: 1 });
/** Points on the map canvas, as fractions of its size: clear of the drawing card and the camera pad. */
async function corners(page: Page): Promise<[number, number][]> {
  const box = (await page.getByTestId('map').boundingBox())!;
  return ([[0.5, 0.5], [0.72, 0.5], [0.72, 0.78], [0.5, 0.78]] as const).map(([fx, fy]) => [box.x + box.width * fx, box.y + box.height * fy]);
}
async function coldStart(page: Page) {
  await page.addInitScript(() => localStorage.setItem('pf.navHint.v1', '1'));
  await page.goto('./');
  await page.waitForFunction(() => window.__feasibility?.ready === true);
  await page.waitForFunction(() => !window.__feasibility!.map.isMoving());
  // Every click inside the panel is counted: the guided flow must not need one.
  await page.evaluate(() => {
    const w = window as unknown as { __panelClicks: number };
    w.__panelClicks = 0;
    document.querySelector('.panel')!.addEventListener('click', () => { w.__panelClicks++; }, { capture: true });
  });
}
async function drawOutline(page: Page) {
  await page.getByRole('button', { name: 'Draw a plot' }).click();
  await expect(page.locator('.toolbar-drawing')).toContainText('Step 1 of 3');
  const pts = await corners(page);
  for (const [x, y] of pts) await page.mouse.click(x, y);
  return pts;
}
const mid = (a: [number, number], b: [number, number]): [number, number] => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const focusInGuide = (page: Page) => page.evaluate(() => !!document.activeElement?.closest('[data-testid="guide"]'));

test('from a cold start: draw, then the road side and the road width on the map, never touching the panel, and the results', async ({ page }) => {
  await coldStart(page);
  await expect(page.locator('[data-row="Floor area"]')).toBeVisible(); // the example's results
  const pts = await drawOutline(page);
  await page.screenshot({ path: 'docs/screens/guide-1-draw.png' });
  await page.mouse.click(pts[0]![0], pts[0]![1]); // close the outline on its first corner

  // Step 2: the card beside the plot, focus in it; the panel asks for the road side and shows no numbers.
  await expect(guide(page)).toContainText('Step 2 of 3');
  await expect(guide(page)).toContainText('Click the side that faces the road');
  expect(await focusInGuide(page)).toBe(true);
  await expect(heading(page)).toHaveText('Pick the road side on the map.');
  await expect(page.locator('[data-row="Floor area"]')).toHaveCount(0);
  await expect(page.getByTestId('fig-sellable')).toHaveCount(0);
  const card = (await guide(page).boundingBox())!;
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const overlaps = card.x < Math.max(...xs) && card.x + card.width > Math.min(...xs) && card.y < Math.max(...ys) && card.y + card.height > Math.min(...ys);
  expect(overlaps, 'the step card sits beside the plot, not on it').toBe(false);
  // Hover an edge: it lights up.
  const road = mid(pts[2]!, pts[3]!);
  await page.mouse.move(road[0], road[1]);
  await expect.poll(() => page.evaluate(async () => ((await (window.__feasibility!.map.getSource('edge-hover') as unknown as { getData(): Promise<{ features: unknown[] }> }).getData()).features.length))).toBe(1);
  await page.screenshot({ path: 'docs/screens/guide-2-road-side.png' });
  await page.mouse.click(road[0], road[1]);

  // Step 3: the width card at that edge, focus in it.
  await expect(guide(page)).toContainText('Step 3 of 3');
  await expect(guide(page)).toContainText('How wide is the road?');
  expect(await focusInGuide(page)).toBe(true);
  expect(await page.evaluate(() => window.__feasibility!.app.getState().input.frontageEdge)).toBe(2);
  await expect(heading(page)).toHaveText('Pick the road width on the map.');
  // The width card sits at the road edge: within 40 px of it, and not over it.
  const c3 = (await guide(page).boundingBox())!;
  const [ea, eb] = [pts[2]!, pts[3]!];
  const toEdge = (x: number, y: number) => {
    const ddx = eb[0] - ea[0], ddy = eb[1] - ea[1], t = Math.max(0, Math.min(1, ((x - ea[0]) * ddx + (y - ea[1]) * ddy) / (ddx * ddx + ddy * ddy)));
    return Math.hypot(x - (ea[0] + t * ddx), y - (ea[1] + t * ddy));
  };
  const near = Math.min(
    toEdge(c3.x, c3.y), toEdge(c3.x + c3.width, c3.y), toEdge(c3.x, c3.y + c3.height), toEdge(c3.x + c3.width, c3.y + c3.height),
    ...[ea, eb, road].map(([x, y]) => Math.hypot(Math.max(c3.x - x, 0, x - (c3.x + c3.width)), Math.max(c3.y - y, 0, y - (c3.y + c3.height)))),
  );
  expect(near, 'the width card sits at the road edge').toBeLessThan(40);
  const samples = Array.from({ length: 21 }, (_, k) => [ea[0] + ((eb[0] - ea[0]) * k) / 20, ea[1] + ((eb[1] - ea[1]) * k) / 20]);
  expect(samples.some(([x, y]) => x! > c3.x && x! < c3.x + c3.width && y! > c3.y && y! < c3.y + c3.height), 'the card leaves the road edge in view').toBe(false);
  await page.screenshot({ path: 'docs/screens/guide-3-road-width.png' });
  await guide(page).getByRole('button', { name: '16 m', exact: true }).click();

  // The results, for the new plot.
  await expect(guide(page)).toHaveCount(0);
  await expect(page.locator('[data-row="Floor area"]')).toBeVisible();
  await expect(heading(page)).toHaveText(/^Up to \d+ storeys?, [\d.]+ m$/);
  expect(await page.evaluate(() => window.__feasibility!.app.getState().input.roadWidthM)).toBe(16);
  expect(await page.evaluate(() => (window as unknown as { __panelClicks: number }).__panelClicks), 'clicks in the panel').toBe(0);
  await page.screenshot({ path: 'docs/screens/guide-4-results.png' });
});

test('the keyboard alone: arrows and Enter pick the side, the field takes the width; Esc goes back one step at a time', async ({ page }) => {
  await coldStart(page);
  const pts = await drawOutline(page);
  await page.keyboard.press('Enter'); // close the outline
  await expect(guide(page)).toContainText('Step 2 of 3');
  await expect(page.getByRole('button', { name: 'Previous side' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(guide(page).locator('.guide-side')).toHaveText(/^Side 2 of 4 · [\d.]+ m$/);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Use this side' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(guide(page)).toContainText('Step 3 of 3');
  await expect(page.getByLabel('Or type it')).toBeFocused();
  expect(await page.evaluate(() => window.__feasibility!.app.getState().input.frontageEdge)).toBe(1);

  // Esc: back to the road side, then back to the outline (still open, with its corners), then forward again.
  await page.keyboard.press('Escape');
  await expect(guide(page)).toContainText('Step 2 of 3');
  expect(await page.evaluate(() => window.__feasibility!.app.getState().input.frontageEdge)).toBeNull();
  await page.keyboard.press('Escape');
  await expect(guide(page)).toHaveCount(0);
  await expect(page.locator('.toolbar-drawing')).toContainText('Step 1 of 3');
  await expect(page.locator('.toolbar-drawing')).toContainText('4 corners');
  await page.keyboard.press('Enter');
  await expect(guide(page)).toContainText('Step 2 of 3');
  // The Back button does the same as Esc.
  const side = mid(pts[0]!, pts[1]!);
  await page.mouse.click(side[0], side[1]);
  await expect(guide(page)).toContainText('Step 3 of 3');
  await guide(page).getByRole('button', { name: 'Back' }).click();
  await expect(guide(page)).toContainText('Step 2 of 3');
  await page.mouse.click(side[0], side[1]);
  await expect(page.getByLabel('Or type it')).toBeFocused();
  await page.keyboard.type('abc');
  await page.keyboard.press('Enter');
  await expect(guide(page)).toContainText('A number of metres, up to 120.');
  await page.getByLabel('Or type it').fill('12,5');
  await page.keyboard.press('Enter');
  await expect(guide(page)).toHaveCount(0);
  expect(await page.evaluate(() => window.__feasibility!.app.getState().input.roadWidthM)).toBe(12.5);
  await expect(page.locator('[data-row="Floor area"]')).toBeVisible();
});

test('"I don\'t know" takes 4 m, the strictest case, and the results say so', async ({ page }) => {
  await coldStart(page);
  const pts = await drawOutline(page);
  await page.mouse.click(pts[0]![0], pts[0]![1]);
  const side = mid(pts[2]!, pts[3]!);
  await page.mouse.click(side[0], side[1]);
  await expect(guide(page).getByRole('button', { name: /^I don't know/ })).toHaveText("I don't know: use 4 m (the strictest case)");
  await guide(page).getByRole('button', { name: /^I don't know/ }).click();
  await expect(guide(page)).toHaveCount(0);
  expect(await page.evaluate(() => window.__feasibility!.app.getState().input.roadWidthM)).toBe(4);
  await expect(page.getByTestId('road-assumed')).toHaveText('Road width: 4 m assumed, the strictest case, because it was not known. Set the real width to see more.');
  await expect(page.locator('.sel-label').getByText('assumed')).toBeVisible();
});
