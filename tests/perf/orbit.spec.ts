// M2 perf spike: 10 s scripted orbit, then 5 s of setEnvelope every frame with a changed mesh.
// Headed Chromium at 1440 x 900 so the real GPU is used. PERF_DPR=2 for Retina. Writes test-results/perf-orbit-dpr<N>.json.
import { expect, test } from '@playwright/test';
import { LIVE_DOWN_MESSAGE, liveDown } from '../e2e/live';
import { mkdirSync, writeFileSync } from 'node:fs';

test.skip(liveDown(), LIVE_DOWN_MESSAGE);

const DPR = Number(process.env.PERF_DPR ?? 1);
test.use({ headless: false, viewport: { width: 1440, height: 900 }, deviceScaleFactor: DPR });
test.setTimeout(90_000);

interface Phase { frames: number; medianFps: number; p95Ms: number; maxMs: number }

test('orbit and live envelope updates', async ({ page }) => {
  await page.goto('./');
  await page.waitForFunction(() => window.__feasibility?.ready === true);
  await page.waitForFunction(() => {
    const { map } = window.__feasibility!;
    return map.querySourceFeatures('protomaps', { sourceLayer: 'roads' }).length > 0 && map.querySourceFeatures('site').length > 0;
  }, null, { timeout: 30_000 });
  await page.waitForTimeout(1000);

  const result = await page.evaluate(async () => {
    const { map, three } = window.__feasibility!;
    const summarise = (d: number[]) => {
      const s = [...d].sort((a, b) => a - b);
      const q = (p: number) => s[Math.min(s.length - 1, Math.floor(p * s.length))]!;
      return { frames: d.length, medianFps: Math.round((1000 / q(0.5)) * 10) / 10, p95Ms: Math.round(q(0.95) * 10) / 10, maxMs: Math.round(s[s.length - 1]! * 10) / 10 };
    };
    const run = (ms: number, step: (t: number, i: number) => void) => new Promise<number[]>((resolve) => {
      const deltas: number[] = []; let last = 0; let i = 0; const t0 = performance.now();
      const tick = (now: number) => {
        if (last) deltas.push(now - last);
        last = now;
        if (now - t0 >= ms) { resolve(deltas); return; }
        step(now - t0, i++);
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    const b0 = map.getBearing();
    const orbit = await run(10_000, (t) => map.jumpTo({ bearing: b0 + (t / 1000) * 36, pitch: 55 + 10 * Math.sin(t / 1500) }));
    const framesBefore = three.stats().frames;
    const live = await run(5_000, (_t, i) => three.setEnvelope(window.__wedge!(10 + (i % 200) / 10)));
    return { orbit: summarise(orbit), live: summarise(live), liveFramesDrawn: three.stats().frames - framesBefore,
      buildings: (map.querySourceFeatures('site', { filter: ['==', ['get', 'kind'], 'building'] }) as unknown[]).length,
      gpu: (() => { const c = document.createElement('canvas').getContext('webgl2')!; const e = c.getExtension('WEBGL_debug_renderer_info'); return e ? String(c.getParameter(e.UNMASKED_RENDERER_WEBGL)) : 'unknown'; })(),
      dpr: window.devicePixelRatio };
  }) as { orbit: Phase; live: Phase; liveFramesDrawn: number; buildings: number; gpu: string; dpr: number };

  mkdirSync('test-results', { recursive: true });
  writeFileSync(`test-results/perf-orbit-dpr${DPR}.json`, JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result));
  expect(result.liveFramesDrawn).toBeGreaterThan(0);
});
