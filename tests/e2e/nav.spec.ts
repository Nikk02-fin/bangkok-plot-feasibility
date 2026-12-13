// On-screen 3D navigation (candidate's call, 13 Dec): every control moves the camera by its step, the first-visit
// hint shows once and stays dismissed, the keyboard turns the map, and nothing lies on the report panel.
import { expect, test, type Page } from '@playwright/test';
import { LIVE_DOWN_MESSAGE, liveDown } from './live';

test.skip(liveDown(), LIVE_DOWN_MESSAGE);

const ready = async (page: Page) => {
  await page.waitForFunction(() => window.__feasibility?.ready === true);
  await page.waitForFunction(() => !window.__feasibility!.map.isMoving());
};
const cam = (page: Page) => page.evaluate(() => {
  const m = window.__feasibility!.map;
  return { bearing: m.getBearing(), pitch: m.getPitch(), zoom: m.getZoom() };
});
const wrap = (b: number) => { const w = ((((b + 180) % 360) + 360) % 360) - 180; return w === -180 ? 180 : w; };
/** The camera after it settles. */
async function settled(page: Page) {
  await page.waitForFunction(() => !window.__feasibility!.map.isMoving());
  return cam(page);
}
async function expectCam(page: Page, want: Partial<{ bearing: number; pitch: number; zoom: number }>) {
  await expect.poll(async () => {
    const c = await settled(page);
    return Object.entries(want).every(([k, v]) => Math.abs(wrap((c as Record<string, number>)[k]! - v)) < 0.01);
  }, { timeout: 15000 }).toBe(true);
}
const btn = (page: Page, name: string | RegExp) => page.getByTestId('nav').getByRole('button', { name });

test('each control moves the camera by its step', async ({ page }) => {
  test.setTimeout(150_000); // 20 eased moves; software WebGL under a parallel run is slow
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('./');
  await ready(page);
  const c0 = await cam(page);
  expect(Math.round(c0.pitch)).toBe(60);

  await btn(page, 'Rotate right 15°').click();
  await expectCam(page, { bearing: wrap(c0.bearing + 15) });
  await btn(page, 'Rotate left 15°').click();
  await btn(page, 'Rotate left 15°').click();
  await expectCam(page, { bearing: wrap(c0.bearing - 15) });

  const up = btn(page, /^Tilt up 10°/);
  await up.click();
  await expectCam(page, { pitch: 70 });
  await up.click();
  await expectCam(page, { pitch: 75 });
  await expect(up).toHaveAttribute('aria-disabled', 'true');
  await up.click({ force: true }); // at the end stop a click does nothing
  await expectCam(page, { pitch: 75 });
  await btn(page, /^Tilt down 10°/).click();
  await expectCam(page, { pitch: 65 });

  const z = (await settled(page)).zoom;
  await btn(page, 'Zoom in').click();
  await expectCam(page, { zoom: z + 1 });
  await btn(page, 'Zoom out').click();
  await btn(page, 'Zoom out').click();
  await expectCam(page, { zoom: z - 1 });

  // The compass turns with the map and faces north on a click.
  const b = (await settled(page)).bearing;
  await expect(btn(page, /^Face north/)).toHaveAccessibleName(`Face north (the view faces ${Math.round((wrap(Math.round(b)) + 360) % 360)}°)`);
  const needle = await page.locator('.nav-needle').evaluate((g) => (g as SVGGElement).style.transform);
  expect(needle).toBe(`rotate(${-b}deg)`);
  await btn(page, /^Face north/).click();
  await expectCam(page, { bearing: 0 });

  // Reset frames the plot again at pitch 60 and the opening bearing.
  await btn(page, 'Rotate right 15°').click();
  await btn(page, /^Tilt down 10°/).click();
  await btn(page, 'Reset view: frame the plot').click();
  await expectCam(page, { pitch: 60, bearing: -28 });
});

test('holding a rotate button keeps turning in whole steps', async ({ page }) => {
  await page.goto('./');
  await ready(page);
  const b0 = (await cam(page)).bearing;
  await btn(page, 'Rotate right 15°').hover();
  await page.mouse.down();
  // Held, it keeps stepping after the first 15°. Software WebGL in headless runs late timers, so wait for the
  // steps rather than a fixed time.
  await expect.poll(async () => wrap((await cam(page)).bearing - b0), { timeout: 5000 }).toBeGreaterThan(30);
  await page.mouse.up();
  const turned = wrap((await settled(page)).bearing - b0);
  const steps = Math.round(turned / 15);
  expect(steps).toBeGreaterThanOrEqual(3);
  expect(Math.abs(turned - steps * 15)).toBeLessThan(0.01);
});

test('the first-visit hint shows once and stays dismissed', async ({ page }) => {
  await page.goto('./');
  await ready(page);
  const hint = page.getByTestId('nav-hint');
  await expect(hint).toBeVisible();
  await expect(hint).toContainText(/^Rotate and tilt: use the controls, or (hold Control and drag on the trackpad|hold Ctrl and drag, or drag with the right mouse button)\./);
  await hint.getByRole('button', { name: /^Got it/ }).click();
  await expect(hint).toHaveCount(0);
  await page.reload();
  await ready(page);
  await expect(page.getByTestId('nav')).toBeVisible();
  await expect(page.getByTestId('nav-hint')).toHaveCount(0);
});

test('keyboard: Shift + arrows rotate and tilt, + and - zoom, arrows pan; the focused map shows a ring; turning hides the hint', async ({ page }) => {
  await page.goto('./');
  await ready(page);
  await expect(page.getByTestId('nav-hint')).toBeVisible();
  const canvas = page.locator('.maplibregl-canvas');
  await canvas.focus();
  expect(await canvas.evaluate((c) => c.matches(':focus-visible') && getComputedStyle(c).outlineStyle === 'solid')).toBe(true);
  const c0 = await cam(page);
  await page.keyboard.press('Shift+ArrowRight');
  await expectCam(page, { bearing: wrap(c0.bearing + 15) });
  await expect(page.getByTestId('nav-hint')).toHaveCount(0);
  await page.keyboard.press('Shift+ArrowUp');
  await expectCam(page, { pitch: 70 });
  await page.keyboard.press('Equal');
  await expectCam(page, { zoom: c0.zoom + 1 });
  await page.keyboard.press('Minus');
  await expectCam(page, { zoom: c0.zoom });
  const center = await page.evaluate(() => window.__feasibility!.map.getCenter().toArray());
  await page.keyboard.press('ArrowRight');
  await settled(page);
  expect(await page.evaluate(() => window.__feasibility!.map.getCenter().toArray())).not.toEqual(center);
});

test('at 1280 x 720 the controls, the hint and the gesture list stay on the map, off the report panel, all named', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('./');
  await ready(page);
  await btn(page, 'How to move around the 3D view').click();
  const help = page.getByRole('dialog', { name: 'How to move around the 3D view' });
  await expect(help).toBeVisible();
  for (const action of ['Move', 'Zoom', 'Rotate', 'Tilt', 'Face north', 'Reset view']) await expect(help.getByText(action, { exact: true })).toBeVisible();
  await expect(help).toContainText('Shift + Left and Right Arrow');
  const box = async (sel: string) => (await page.locator(sel).boundingBox())!;
  const map = await box('[data-testid="map"]');
  const memo = await box('.panel');
  const toolbar = await box('.toolbar');
  for (const sel of ['.nav-pad', '.nav-hint', '.nav-help']) {
    const b = await box(sel);
    expect(b.x + b.width, sel).toBeLessThanOrEqual(map.x + map.width);
    expect(b.x + b.width, sel).toBeLessThanOrEqual(memo.x);
    expect(b.y + b.height, sel).toBeLessThanOrEqual(map.y + map.height);
  }
  for (const sel of ['.nav-pad', '.nav-hint']) {
    const b = await box(sel);
    expect(b.x >= toolbar.x + toolbar.width || b.y >= toolbar.y + toolbar.height, `${sel} clear of the drawing card`).toBe(true);
  }
  const names = await page.getByTestId('nav').locator('button').evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-label') ?? ''));
  expect(names.length).toBe(12); // 2D, 3D, zoom in and out, rotate both ways, tilt both ways, compass, reset, help, Got it
  expect(names.every((n) => n.trim().length > 0)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(help).toHaveCount(0);
  await expect(btn(page, 'How to move around the 3D view')).toBeFocused();
});
