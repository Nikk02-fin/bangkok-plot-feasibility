#!/usr/bin/env node
// Screenshot of the app, 1440 x 900 by default (SHOOT_SIZE=1280x720 for another), headed (real GPU).
// Usage: node scripts/shoot.mjs <out.png> [url]
// The url may carry a plot in its hash; the app frames the plot itself. Default: the local preview on 4317.
// (The three design directions were shot with an earlier version of this script: docs/screens/README.md.)
import { chromium } from '@playwright/test';
const out = process.argv[2] ?? 'docs/screens/app.png';
const base = process.argv[3] ?? 'http://localhost:4317/';
const browser = await chromium.launch({ headless: false });
const [w, h] = (process.env.SHOOT_SIZE ?? '1440x900').split('x').map(Number);
const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
// SHOOT_SEEN=1: a returning visitor, so the first-visit navigation tip stays hidden.
if (process.env.SHOOT_SEEN) await page.addInitScript(() => localStorage.setItem('pf.navHint.v1', '1'));
await page.goto(base);
await page.waitForFunction(() => {
  const f = window.__feasibility;
  return f && f.map.querySourceFeatures('protomaps', { sourceLayer: 'roads' }).length > 0 && f.map.querySourceFeatures('site').length > 0;
}, null, { timeout: 30000 });
await page.evaluate(() => document.fonts.ready);
await page.waitForFunction(() => !window.__feasibility.map.isMoving());
await page.waitForFunction(() => new Promise((res) => { const m = window.__feasibility.map; if (m.loaded() && m.areTilesLoaded()) res(true); else m.once('idle', () => res(true)); }), null, { timeout: 30000 });
// Optional: SHOOT_SCROLL=<selector> scrolls the memo to it; SHOOT_OPEN=<selector> opens a <details>.
if (process.env.SHOOT_OPEN) await page.evaluate((s) => { for (const d of document.querySelectorAll(s)) d.open = true; }, process.env.SHOOT_OPEN);
// SHOOT_CLICK=<selector> clicks it first (opens a popover).
if (process.env.SHOOT_CLICK) await page.click(process.env.SHOOT_CLICK);
if (process.env.SHOOT_SCROLL) await page.evaluate((s) => document.querySelector(s)?.scrollIntoView({ block: 'start' }), process.env.SHOOT_SCROLL);
await page.waitForTimeout(1500);
await page.screenshot({ path: out });
console.log(out);
await browser.close();
