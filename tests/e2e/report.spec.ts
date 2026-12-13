// Download report (PDF): print media for the three examples; every number in the report equals the panel's; the 3D
// picture is either a real image or left out, never an empty box; the panel is not printed.
import { expect, test, type Page } from '@playwright/test';
import { LIVE_DOWN_MESSAGE, liveDown } from './live';
import { row } from './panel';

test.skip(liveDown(), LIVE_DOWN_MESSAGE);

async function panelNumbers(page: Page) {
  const out = new Map<string, string>();
  for (const cell of await page.locator('.hero-cell').all()) out.set(await cell.locator('.hero-k').innerText(), await cell.locator('.hero-v').innerText());
  for (const r of await page.locator('[data-row]').all()) out.set((await r.getAttribute('data-row'))!, await r.locator('.row-v').innerText());
  return out;
}

for (const name of ['Car park off Thong Lo', 'L-shaped site on Sukhumvit, near Soi 53/1', 'Sukhumvit 53 corner site']) {
  test(`${name}: the printed report carries the panel's numbers`, async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('pf.navHint.v1', '1');
      (window as unknown as { print: () => void }).print = () => { (window as unknown as { __printed: number }).__printed = ((window as unknown as { __printed?: number }).__printed ?? 0) + 1; };
    });
    await page.goto('./');
    await page.waitForFunction(() => window.__feasibility?.ready === true);
    await page.getByRole('group', { name: 'Examples' }).getByRole('button', { name }).click();
    await expect(row(page, 'Floor area')).toBeVisible();
    await page.waitForFunction(() => !window.__feasibility!.map.isMoving());
    const panel = await panelNumbers(page);
    const verdict = await page.getByRole('heading', { level: 1 }).innerText();
    const line = await page.getByTestId('verdict-line').innerText();
    const area = (await page.getByTestId('fig-plot-area').innerText()).replace(/\s+/g, ' ');

    await page.getByRole('button', { name: 'Download report (PDF)' }).click();
    await page.waitForFunction(() => (window as unknown as { __printed?: number }).__printed === 1);
    await page.emulateMedia({ media: 'print' });
    const report = page.getByTestId('report');
    await expect(report).toBeVisible();
    await expect(page.locator('.app')).toBeHidden();

    await expect(report.locator('[data-report="verdict"]')).toHaveText(verdict);
    await expect(report.locator('[data-report="verdict-line"]')).toHaveText(line);
    expect((await report.locator('[data-report="area"]').innerText()).replace(/\s+/g, ' ')).toBe(area.replace(' m²', ' m²'));
    expect(panel.size).toBeGreaterThan(6);
    for (const [label, value] of panel) {
      await expect(report.locator(`[data-report-row="${label}"] .report-num`), label).toHaveText(value);
    }
    await expect(report.getByRole('heading', { name: /^Design: / })).toBeVisible();
    await expect(report.getByRole('heading', { name: 'Rules that apply' })).toBeVisible();
    await expect(report.getByRole('heading', { name: 'Known limits' })).toBeVisible();
    // The picture: a real image, or none.
    const pics = report.locator('.report-map');
    if (await pics.count()) expect(await pics.evaluate((im) => (im as HTMLImageElement).naturalWidth)).toBeGreaterThan(100);
  });
}

test('the browser\'s own print (Ctrl+P) prints the report, not a blank page, and the page comes back after', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pf.navHint.v1', '1'));
  await page.goto('./');
  await page.waitForFunction(() => window.__feasibility?.ready === true);
  await page.getByRole('group', { name: 'Examples' }).getByRole('button', { name: 'Sukhumvit 53 corner site' }).click();
  await expect(row(page, 'Floor area')).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByTestId('report')).toBeVisible();
  await expect(page.getByTestId('report').locator('[data-report-row="Floor area"] .report-num')).toHaveText(await row(page, 'Floor area').locator('.row-v').innerText());
  await expect(page.getByTestId('report').locator('.report-map')).toHaveCount(0);
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await expect(page.getByTestId('report')).toHaveCount(0);
});
