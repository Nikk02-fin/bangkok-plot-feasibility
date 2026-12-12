// Content Security Policy: a meta tag in the built page, no inline scripts, and the full map (MapLibre's
// worker, the PMTiles basemap, glyphs, sprites, the three.js layer, site data) loads with zero violations.
import { expect, test } from '@playwright/test';
import { LIVE_DOWN_MESSAGE, liveDown } from './live';

test.skip(liveDown(), LIVE_DOWN_MESSAGE);

test('built page carries the CSP meta tag and no inline script', async ({ request }) => {
  const html = await (await request.get('./')).text();
  const raw = /<meta http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(html)?.[1];
  const csp = raw?.replaceAll('&#39;', "'").replaceAll('&quot;', '"').replaceAll('&amp;', '&');
  expect(csp, 'CSP meta tag').toBeTruthy();
  expect(csp).toContain("script-src 'self'");
  expect(csp).not.toContain('unsafe-eval');
  expect(csp).toContain("object-src 'none'");
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)];
  expect(scripts.length).toBeGreaterThan(0);
  for (const [, attrs, body] of scripts) {
    expect(attrs, 'every script has a src').toMatch(/\bsrc=/);
    expect(body!.trim(), 'no inline script body').toBe('');
  }
  expect(html, 'no inline event handlers').not.toMatch(/\son[a-z]+=/i);
});

test('the map, its worker and the site data load with no CSP violation', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __csp: string[] };
    w.__csp = [];
    document.addEventListener('securitypolicyviolation', (e) => w.__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
  });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./');
  await page.waitForFunction(() => window.__feasibility?.ready === true);
  // Vector tiles are parsed in MapLibre's worker, so basemap features prove the worker ran.
  await page.waitForFunction(() => {
    const { map } = window.__feasibility!;
    return map.querySourceFeatures('protomaps', { sourceLayer: 'roads' }).length > 0 && map.querySourceFeatures('site').length > 0;
  }, null, { timeout: 30_000 });
  await page.waitForFunction(() => window.__feasibility!.three.stats().frames > 0);
  const violations = await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp);
  expect(violations).toEqual([]);
  expect(errors).toEqual([]);
  // The policy is enforced, not only present: an injected inline script does not run.
  const inlineRan = await page.evaluate(async () => {
    const s = document.createElement('script');
    s.textContent = 'window.__inlineRan = true';
    document.head.append(s);
    await new Promise((r) => setTimeout(r, 50));
    return (window as unknown as { __inlineRan?: boolean }).__inlineRan === true;
  });
  expect(inlineRan).toBe(false);
});
