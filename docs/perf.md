# Performance

Budget (plan): median at or above 50 fps and p95 frame time at or below 25 ms, while orbiting and while the envelope changes every frame. `compute()` at most 8 ms.

## Machine

MacBook Air (Mac17,3), Apple M5, 10 CPU cores (4 performance, 6 efficiency), 8-core GPU, 16 GB. Built-in display 2560 x 1664 Retina, 60 Hz. Browser: Playwright Chromium, headed, WebGL2 through ANGLE Metal (`ANGLE (Apple, ANGLE Metal Renderer: Apple M5)`).

## M2 spike, 2026-12-12

Scene: Protomaps light basemap (PMTiles extract, 1.9 MB, served from the site), 4,838 OSM buildings as one `fill-extrusion` layer (block plus 300 m), the worked-example wedge in a three.js custom layer sharing MapLibre's WebGL context. Viewport 1440 x 900, pitch 55 to 65.

Method: `tests/perf/orbit.spec.ts`. Phase 1: 10 s scripted orbit (36 degrees a second, pitch oscillating). Phase 2: 5 s calling `setEnvelope` every frame with a new mesh, each rebuilt from the engine (`classLimits`, `skyPlaneHeightM`) for a road width stepping from 10 m to 30 m. Frame times are `requestAnimationFrame` deltas in the page.

| Build | Device pixel ratio | Phase | Frames | Median fps | p95 frame ms | Max frame ms |
|---|---|---|---|---|---|---|
| Local (`vite preview`) | 1 | Orbit, 10 s | 600 | 59.9 | 17.4 | 33.4 |
| Local | 1 | Envelope every frame, 5 s | 300 | 59.9 | 17.6 | 17.7 |
| Local | 2 (Retina) | Orbit, 10 s | 600 | 59.9 | 17.3 | 33.1 |
| Local | 2 (Retina) | Envelope every frame, 5 s | 300 | 59.9 | 17.6 | 17.7 |
| Live (GitHub Pages, `afda447`) | 2 (Retina) | Orbit, 10 s | 600 | 59.9 | 17.5 | 32.5 |
| Live | 2 (Retina) | Envelope every frame, 5 s | 300 | 59.9 | 17.6 | 17.7 |

The single 33 ms frame in each orbit run is one dropped frame while basemap tiles decode; p95 is unaffected.

Result: passes at both pixel ratios. Frame rate is capped by the 60 Hz display, so headroom above 60 fps is not measured. No context cut and no fallback to stepped `fill-extrusion` floors needed.

Rerun: `PERF_DPR=2 npx playwright test tests/perf/orbit.spec.ts` (needs a display; not run in CI). Against the live site: add `BASE_URL=https://nikk02-fin.github.io/bangkok-plot-feasibility/`.

An earlier run on the same day (before the basemap fix below) measured 59.9 fps, p95 18.5 to 18.6 ms; the basemap was failing on Pages at that time, so those numbers are superseded.

## Basemap on GitHub Pages

Pages gzips responses to clients that accept gzip and applies HTTP ranges to the compressed bytes (`content-encoding: gzip`, `content-range: bytes 0-16383/1892970` for a 1,892,426-byte file, weak ETag). PMTiles range reads therefore failed on the live site while `curl` without `Accept-Encoding` showed a clean `206`. Fix: the app fetches the 1.9 MB extract once and serves ranges from memory (`src/map/basemap.ts`, `WholeFileSource`). Guarded by `tests/e2e/basemap.spec.ts`, run against the live URL.

## Design directions, first attempt, 2026-12-12 (not a valid measurement)

After the design changes (two extrusion layers, map light, labels over the massing) the orbit spec measured 30.0 fps, p95 34.3 ms, at DPR 1 and 2, for directions A and C. Cause: the laptop was on battery (19 %) with macOS Low Power Mode on, which caps `requestAnimationFrame` at 30 fps for any page: a blank page measured 33.3 ms a frame in the same run. The design changes are therefore not measured yet. To do: rerun `PERF_DPR=2 npx playwright test tests/perf/orbit.spec.ts` on mains power with Low Power Mode off, and record it here before M3 ends.

## Design A on mains power, 2026-12-12

Same method, after the design changes (two extrusion layers with map light, labels over the massing, envelope over the labels, side panel). On mains power, Low Power Mode off; a blank page measured 16.7 ms a frame.

| Build | Device pixel ratio | Phase | Frames | Median fps | p95 frame ms | Max frame ms |
|---|---|---|---|---|---|---|
| Local | 1 | Orbit, 10 s | 601 | 59.9 | 17.6 | 17.7 |
| Local | 1 | Envelope every frame, 5 s | 300 | 59.9 | 17.6 | 17.7 |
| Local | 2 (Retina) | Orbit, 10 s | 600 | 59.9 | 17.6 | 32.5 |
| Local | 2 (Retina) | Envelope every frame, 5 s | 300 | 59.9 | 17.6 | 17.8 |
| Live (`c48ceff`) | 2 (Retina) | Orbit, 10 s | 601 | 59.9 | 17.6 | 17.7 |
| Live (`c48ceff`) | 2 (Retina) | Envelope every frame, 5 s | 300 | 59.9 | 17.6 | 17.8 |

Result: passes; the design changes cost nothing measurable at the 60 Hz cap.
