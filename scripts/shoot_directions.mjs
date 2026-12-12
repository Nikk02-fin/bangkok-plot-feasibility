#!/usr/bin/env node
// Screenshots of each design direction on the real map, same view, 1440 x 900.
// Usage: node scripts/shoot_directions.mjs [baseUrl] [dirs]   (default http://localhost:4173/, a,b,c)
import { chromium } from '@playwright/test';
const base = process.argv[2] ?? 'http://localhost:4173/';
const dirs = (process.argv[3] ?? 'a,b,c').split(',');
const browser = await chromium.launch({ headless: false });
for (const d of dirs) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await page.goto(`${base}?d=${d}`);
  await page.waitForFunction(() => {
    const f = window.__feasibility;
    return f && f.map.querySourceFeatures('protomaps', { sourceLayer: 'roads' }).length > 0 && f.map.querySourceFeatures('site').length > 0;
  }, null, { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  // Pin the view: every direction is shot from the camera the app opens with.
  const cam = await page.evaluate(() => {
    const m = window.__feasibility.map; const c = window.__camera;
    m.jumpTo(c);
    return `zoom ${m.getZoom().toFixed(2)} pitch ${m.getPitch().toFixed(0)} bearing ${m.getBearing().toFixed(0)}`;
  });
  await page.waitForFunction(() => new Promise((res) => { const m = window.__feasibility.map; if (m.loaded() && m.areTilesLoaded()) res(true); else m.once('idle', () => res(true)); }), null, { timeout: 30000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `docs/screens/direction-${d}.png` });
  console.log(`docs/screens/direction-${d}.png  ${cam}`);
  await page.close();
}
await browser.close();
