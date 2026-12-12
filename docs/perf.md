# Performance

Budget (plan): median at or above 50 fps and p95 frame time at or below 25 ms, while orbiting and while the envelope changes every frame. `compute()` at most 8 ms.

## Machine

MacBook Air (Mac17,3), Apple M5, 10 CPU cores (4 performance, 6 efficiency), 8-core GPU, 16 GB. Built-in display 2560 x 1664 Retina, 60 Hz. Browser: Playwright Chromium, headed, WebGL2 through ANGLE Metal (`ANGLE (Apple, ANGLE Metal Renderer: Apple M5)`).

## M2 spike, 2026-12-12

Scene: Protomaps light basemap (PMTiles extract, 1.9 MB, served from the site), 4,838 OSM buildings as one `fill-extrusion` layer (block plus 300 m), the worked-example wedge in a three.js custom layer sharing MapLibre's WebGL context. Viewport 1440 x 900, pitch 55 to 65.

Method: `tests/perf/orbit.spec.ts`. Phase 1: 10 s scripted orbit (36 degrees a second, pitch oscillating). Phase 2: 5 s calling `setEnvelope` every frame with a new mesh, each rebuilt from the engine (`classLimits`, `skyPlaneHeightM`) for a road width stepping from 10 m to 30 m. Frame times are `requestAnimationFrame` deltas in the page.

| Device pixel ratio | Phase | Frames | Median fps | p95 frame ms | Max frame ms |
|---|---|---|---|---|---|
| 1 | Orbit, 10 s | 600 | 59.9 | 18.6 | 18.8 |
| 1 | Envelope every frame, 5 s | 300 | 59.9 | 18.6 | 18.7 |
| 2 (Retina) | Orbit, 10 s | 600 | 59.9 | 18.5 | 18.7 |
| 2 (Retina) | Envelope every frame, 5 s | 300 | 59.9 | 18.6 | 18.7 |

Result: passes at both pixel ratios. Frame rate is capped by the 60 Hz display, so headroom above 60 fps is not measured. No context cut and no fallback to stepped `fill-extrusion` floors needed.

Rerun: `PERF_DPR=2 npx playwright test tests/perf/orbit.spec.ts` (needs a display; not run in CI).
