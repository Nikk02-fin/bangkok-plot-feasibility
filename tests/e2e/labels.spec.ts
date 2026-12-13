// Dimensions on the map (candidate's call, 13 Dec), the way an architect dimensions a drawing: lengths along the edges,
// no boxes and no leader lines, never over a corner handle or each other (3 examples, zoom 16 to 19); the setback
// written once on the dashed building line; the detail on hover; nothing below zoom 16; fading while a corner is
// dragged; gone while drawing. 2D / 3D: a true plan view that no gesture can tilt, back to the last 3D pitch where the
// map is, in the link.
import { expect, test, type Page } from '@playwright/test';
import { LIVE_DOWN_MESSAGE, liveDown } from './live';
import { openTab, rowValue } from './panel';

test.skip(liveDown(), LIVE_DOWN_MESSAGE);

const O = [100.5724, 13.7363] as const;
const KX = 111320 * Math.cos((O[1] * Math.PI) / 180);
const at = (x: number, y: number) => `${(O[0] + x / KX).toFixed(7)},${(O[1] + y / 110574).toFixed(7)}`;
const WORKED = `#v=1&p=${[at(0, 0), at(40, 0), at(40, 60), at(0, 60)].join(';')}&f=0&w=16&t=condo&c=auto`;

async function open(page: Page, hash = WORKED) {
  await page.addInitScript(() => localStorage.setItem('pf.navHint.v1', '1'));
  await page.goto(`./${hash}`);
  await page.waitForFunction(() => window.__feasibility?.ready === true);
  await page.waitForFunction(() => !window.__feasibility!.map.isMoving());
}
async function example(page: Page, name: string) {
  await page.addInitScript(() => localStorage.setItem('pf.navHint.v1', '1'));
  await page.goto('./');
  await page.waitForFunction(() => window.__feasibility?.ready === true);
  await page.getByRole('group', { name: 'Examples' }).getByRole('button', { name }).click();
  await page.waitForFunction(() => !window.__feasibility!.map.isMoving());
}
/** Centre on the plot at a zoom and let the dimensions lay out. */
const look = (page: Page, zoom: number) => page.evaluate(async (z) => {
  const f = window.__feasibility!;
  const ring = f.app.getState().input.ringLngLat;
  const c = ring.reduce((s, q) => [s[0]! + q[0] / ring.length, s[1]! + q[1] / ring.length], [0, 0]) as [number, number];
  f.map.jumpTo({ center: c, zoom: z });
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null))));
}, zoom);
/** Every visible dimension: its text, oriented box (centre, angle, half sizes) and its style; and the handles. */
const read = (page: Page) => page.evaluate(() => {
  const f = window.__feasibility!;
  const handles = f.app.getState().input.ringLngLat.map((q) => f.screen(q));
  const dims = [...document.querySelectorAll<HTMLElement>('.dim')].filter((e) => getComputedStyle(e).visibility === 'visible').map((e) => {
    const r = e.getBoundingClientRect();
    const st = getComputedStyle(e);
    return {
      text: e.textContent!, cx: (r.left + r.right) / 2, cy: (r.top + r.bottom) / 2, deg: Number(e.dataset.angle), hw: e.offsetWidth / 2, hh: e.offsetHeight / 2,
      border: st.borderTopWidth, background: st.backgroundColor, boxShadow: st.boxShadow,
    };
  });
  return { handles, dims, leaders: document.querySelectorAll('[class*="leader"]').length };
});
type Dim = Awaited<ReturnType<typeof read>>['dims'][number];
/** Distance from a point to an oriented box (0 inside). */
function gap(d: Dim, x: number, y: number) {
  const a = (d.deg * Math.PI) / 180, dx = x - d.cx, dy = y - d.cy;
  const lx = dx * Math.cos(a) + dy * Math.sin(a), ly = -dx * Math.sin(a) + dy * Math.cos(a);
  return Math.hypot(lx - Math.max(-d.hw, Math.min(d.hw, lx)), ly - Math.max(-d.hh, Math.min(d.hh, ly)));
}
/** Separating axes between two oriented boxes. */
function overlap(p: Dim, q: Dim) {
  const ax = (d: Dim) => { const a = (d.deg * Math.PI) / 180; return [[Math.cos(a), Math.sin(a)], [-Math.sin(a), Math.cos(a)]] as const; };
  const r = (d: Dim, v: readonly [number, number]) => { const [u, w] = ax(d); return d.hw * Math.abs(u[0] * v[0] + u[1] * v[1]) + d.hh * Math.abs(w[0] * v[0] + w[1] * v[1]); };
  for (const v of [...ax(p), ...ax(q)]) if (Math.abs((q.cx - p.cx) * v[0] + (q.cy - p.cy) * v[1]) >= r(p, v) + r(q, v)) return false;
  return true;
}

for (const name of ['Car park off Thong Lo', 'L-shaped site on Sukhumvit, near Soi 53/1', 'Sukhumvit 53 corner site']) {
  test(`${name}: from zoom 16 to 19, dimensions are plain text along the edges, never on a handle or on each other`, async ({ page }) => {
    await example(page, name);
    for (const zoom of [16, 16.5, 17, 17.5, 18, 18.5, 19]) {
      await look(page, zoom);
      const got = await read(page);
      expect(got.leaders, 'no leader lines').toBe(0);
      // Small plots show nothing at zoom 16 (every edge is under 60 px on screen); closer in, the dimensions appear.
      if (zoom >= 18) expect(got.dims.length, `${name} at zoom ${zoom}: some dimensions show`).toBeGreaterThanOrEqual(2);
      for (const [k, d] of got.dims.entries()) {
        expect(d.border, `"${d.text}" has no box`).toBe('0px');
        expect(d.background, `"${d.text}" has no box`).toBe('rgba(0, 0, 0, 0)');
        expect(d.boxShadow, `"${d.text}" has no box`).toBe('none');
        for (const [j, h] of got.handles.entries()) expect(gap(d, h[0], h[1]), `zoom ${zoom}: "${d.text}" over corner ${j}`).toBeGreaterThan(8);
        for (const e of got.dims.slice(k + 1)) expect(overlap(d, e), `zoom ${zoom}: "${d.text}" on "${e.text}"`).toBe(false);
      }
      const setbacks = got.dims.filter((d) => d.text.startsWith('setback')).map((d) => d.text);
      expect(new Set(setbacks).size, `zoom ${zoom}: each setback is written at most once`).toBe(setbacks.length);
    }
  });
}

test('the worked example: lengths and the road along the edges, the setback once on the building line, the detail on hover; nothing below zoom 16', async ({ page }) => {
  await open(page);
  await look(page, 18);
  const texts = (await read(page)).dims.map((d) => d.text);
  expect(texts).toEqual(expect.arrayContaining(['Road · 40 m', '60 m', '40 m', 'setback 6 m']));
  expect(texts.filter((t) => t === 'setback 6 m')).toHaveLength(1);
  expect(await rowValue(page, 'Setback')).toBe('6 m');
  await page.locator('.dim-road').hover();
  await expect(page.locator('.dim-detail')).toBeVisible();
  await expect(page.locator('.dim-detail')).toHaveText('Road edge 40 msetback 6 msky plane 44 m at the building line');
  await page.mouse.move(5, 300);
  await expect(page.locator('.dim-detail')).toBeHidden();
  await look(page, 15.9);
  expect((await read(page)).dims).toHaveLength(0);
});

test('the low-rise class: the road side of the building line carries its own setback, the rest is written once', async ({ page }) => {
  await open(page);
  await openTab(page, 'Designs');
  await page.getByRole('button', { name: /Low-rise block/ }).click();
  await look(page, 19); // the road side of the building line is 34 m: long enough on screen for its text from about zoom 18.5
  const texts = (await read(page)).dims.map((d) => d.text);
  // On a 16 m road a low-rise keeps a tenth of the road width, 1.6 m, from the road; 3 m from the other edges.
  expect(texts).toEqual(expect.arrayContaining(['Road · 40 m', 'setback 1.6 m', 'setback 3 m']));
  await page.getByRole('button', { name: 'Draw a plot' }).click();
  expect((await read(page)).dims).toHaveLength(0);
});

test('dimensions fade while a corner is dragged, and come back after', async ({ page }) => {
  await open(page);
  await look(page, 18);
  const corner = await page.evaluate(() => { const f = window.__feasibility!; const s = f.screen(f.app.getState().input.ringLngLat[2]!); return { x: s[0], y: s[1] }; });
  const layer = page.locator('.dims');
  await page.mouse.move(corner.x, corner.y);
  await page.mouse.down();
  await page.mouse.move(corner.x + 6, corner.y + 4, { steps: 3 });
  await expect.poll(() => layer.evaluate((e) => Number(getComputedStyle(e).opacity))).toBeLessThan(0.5);
  await page.mouse.up();
  await expect.poll(() => layer.evaluate((e) => Number(getComputedStyle(e).opacity))).toBe(1);
});

test('2D is a true plan view: ctrl-drag, shift+arrows and the tilt buttons leave the pitch at 0; rotation still works; 3D returns to the last 3D pitch where the map is; the mode is in the link', async ({ page }) => {
  await example(page, 'L-shaped site on Sukhumvit, near Soi 53/1');
  const cam = () => page.evaluate(() => { const m = window.__feasibility!.map; return { pitch: m.getPitch(), bearing: m.getBearing(), zoom: m.getZoom() }; });
  // Ctrl-drag from open ground (a dimension's text takes its own pointer events), first in 3D: it tilts there.
  const box = (await page.getByTestId('map').boundingBox())!;
  const c = { x: box.x + box.width * 0.78, y: box.y + box.height * 0.78 };
  const ctrlDrag = async (dy: number) => {
    await page.keyboard.down('Control');
    await page.mouse.move(c.x, c.y);
    await page.mouse.down();
    await page.mouse.move(c.x + 40, c.y + dy, { steps: 8 });
    await page.mouse.up();
    await page.keyboard.up('Control');
    await page.waitForFunction(() => !window.__feasibility!.map.isMoving());
  };
  const start = await cam();
  await ctrlDrag(80);
  expect((await cam()).pitch, 'ctrl-drag tilts in 3D').toBeLessThan(start.pitch - 5);
  const before = await cam();
  await page.getByRole('button', { name: '2D plan view', exact: true }).click();
  await expect(page.getByRole('button', { name: '2D plan view', exact: true })).toHaveAttribute('aria-pressed', 'true');
  expect((await cam()).pitch).toBe(0);
  await expect(page).toHaveURL(/[#&]m=2d/);
  // Flat buildings and the design's footprint; no envelope, no extrusions.
  expect(await page.evaluate(() => { const m = window.__feasibility!.map; return ['site-flat', 'design-footprint', 'site-measured', 'envelope'].map((id) => m.getLayoutProperty(id, 'visibility')); })).toEqual(['visible', 'visible', 'none', 'none']);
  // Ctrl-drag, the trackpad and mouse tilt gesture, both ways.
  await ctrlDrag(-160);
  await ctrlDrag(120);
  const afterDrag = await cam();
  expect(afterDrag.pitch, 'ctrl-drag').toBe(0);
  expect(afterDrag.bearing, 'ctrl-drag still rotates').not.toBeCloseTo(before.bearing, 1);
  // Shift+arrows on the focused map.
  await page.locator('.maplibregl-canvas').focus();
  for (const k of ['Shift+ArrowUp', 'Shift+ArrowUp', 'Shift+ArrowDown', 'Shift+ArrowUp']) await page.keyboard.press(k);
  await page.waitForFunction(() => !window.__feasibility!.map.isMoving());
  expect((await cam()).pitch, 'shift+arrows').toBe(0);
  const rotated = (await cam()).bearing;
  await page.keyboard.press('Shift+ArrowLeft');
  await page.waitForFunction(() => !window.__feasibility!.map.isMoving());
  expect((await cam()).bearing, 'shift+left still rotates').not.toBe(rotated);
  // The tilt buttons are off.
  await expect(page.getByRole('button', { name: /^Tilt up/ })).toHaveAttribute('aria-disabled', 'true');
  await page.getByRole('button', { name: /^Tilt up/ }).click({ force: true }); // aria-disabled: Playwright would wait for it
  expect((await cam()).pitch, 'tilt button').toBe(0);
  // Back to 3D: the last 3D pitch; the bearing and zoom stay as they were in 2D (the candidate's rule, 13 Dec).
  const flat = await cam();
  await page.getByRole('button', { name: '3D view', exact: true }).click();
  await page.waitForFunction(() => !window.__feasibility!.map.isMoving());
  const back = await cam();
  expect(back.pitch).toBeCloseTo(before.pitch, 1);
  expect(back.bearing).toBeCloseTo(flat.bearing, 1);
  expect(back.zoom).toBeCloseTo(flat.zoom, 2);
  await expect(page).not.toHaveURL(/m=2d/);
  // A 2D link opens in 2D.
  const link = `${page.url().split('#')[0]}${WORKED}&m=2d`;
  await page.goto('about:blank');
  await page.goto(link);
  await page.waitForFunction(() => window.__feasibility?.ready === true);
  expect((await cam()).pitch).toBe(0);
  await expect(page.getByRole('button', { name: '2D plan view', exact: true })).toHaveAttribute('aria-pressed', 'true');
});
