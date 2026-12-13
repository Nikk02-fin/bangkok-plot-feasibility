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

## M3 geometry share of compute(), 2026-12-12

`tests/geo/perf.test.ts`, Node (V8), MacBook Air M5 on mains power. `compute()` itself is an M4 file; this times everything it will call in the geo layer for one input on a 12-vertex, about 2,700 m² plot with a 16 m road: normalise, both class limits, one envelope per class, a plate for every floor up to the envelope top (50 plates), and the envelope mesh. 200 runs after 20 warm-up runs.

| Stage | Time |
|---|---|
| Whole pass, median | 118.4 ms |
| Whole pass, p95 | 132.9 ms |
| One inset (12 edge rectangles, 12 corner discs, polyclip-ts with snapping) | 39.7 ms |
| One plate (half-plane intersection, polyclip-ts) | 1.3 ms |
| Envelope mesh | 0.06 ms |

Result: **fails** the 8 ms budget by 15 times. Cause: polyclip-ts does every coordinate operation in BigNumber arithmetic; the inset alone is 5 times the budget. Before snapping was switched on (needed so rotated and many-sided plots stop throwing), the same inset took 22 ms and the whole pass 134 ms with 48-segment end arcs.

## M3 geometry share of compute(), after the Clipper2 swap, 2026-12-12

Same test and plot as above (`tests/geo/perf.test.ts`), now on `clipper2-ts` 3.0.0. Apple M5, Node 26.14.0 (V8), on mains power. 200 runs after 20 warm-up runs; three separate runs gave the same figures to 0.02 ms.

| Stage | Median | p95 | Max |
|---|---|---|---|
| Whole pass, 12-vertex plot, both classes, 50 plates, mesh | 0.69 ms | 0.89 ms | 1.28 ms |
| One envelope (inset with 12 edge rectangles and 12 corner discs) | 0.13 ms | 0.17 ms | 0.29 ms |
| One plate at 60 m | 0.01 ms | 0.01 ms | 0.07 ms |
| Envelope mesh | 0.02 ms | 0.02 ms | 0.08 ms |
| Large plot (same shape x 4, about 43,000 m², edges over 95 m, 164 plates) | 1.92 ms | 2.32 ms | 2.81 ms |

Result: **passes**, 0.69 ms against the 8 ms budget (before: 118 ms on polyclip-ts). The large plot is reported, not gated: segments over 95 m make Clipper2 use exact BigInt products, and it still runs in under 3 ms. The 2,000-plot property test went from 54.5 s to 1.5 s.

## M4: compute() and live drawing, 2026-12-12

Apple M5, local production build (`vite preview`), Chromium from Playwright 1.66. The repo is private and Pages is down (see `docs/decisions.md`), so every number here is from the local build.

**compute()**, `tests/compute/compute.test.ts`, Node 26.14.0, the 12-vertex plot on a 16 m road: zone check, normalise, frontage mapping, both class limits, rule rows, the chosen envelope and its mesh. 100 runs after 20 warm-up runs.

| Run | Median | p95 |
|---|---|---|
| This file alone | 0.63 ms | 1.03 ms |
| Inside the full suite (files run in parallel, CPU shared) | 1.49 ms | 7.21 ms |

Budget 8 ms locally, 32 ms in CI (`tests/budget.ts`).

**M4 Check**, `tests/e2e/draw.spec.ts`, 1440 x 900, the "Car park off Thong Lo" example:

| Measure | Headed (real GPU, 120 Hz display) | Headless (software WebGL) |
|---|---|---|
| Road set to 16 m: click to new envelope in the 3D layer | 5.6 to 6.6 ms (3 runs) | 39.0 to 69.0 ms (3 runs after the fix below) |
| 2 s corner drag: frames drawn | 242 to 246 (121 to 123 fps) | 21 to 32 (11 to 16 fps) |
| Frames in which the outline changed | 219, 178, 185 | 9 to 14 |
| Envelope updates in those 2 s | 219, 178, 185 (one per changed frame) | 9 to 14 (one per changed frame) |
| Navigation entries after the drag | 1 | 1 |

Result: **passes**. Every frame in which the outline changed brought a new envelope, with no reload, on the GPU and in software. Headless frame rate is the software renderer drawing 4,838 extruded buildings, not compute(); CI (SwiftShader) is the same, so its drag assertion is one update per changed frame, not a frame rate.

Caught in CI: the first version of the latency check read -453.2 ms on the runner. It waited for any envelope update after a count taken before the click, and on the slow runner the example plot's own update landed in between, so the check passed without measuring anything. Fixed: it now waits for the first envelope stamped after the click with the road at 16 m, and asserts the latency is positive. Locally the earlier numbers were real (positive, and the same after the fix). CI's latency budget is 4x (400 ms), the same rule as compute(): software WebGL there runs at about 5 fps.


## M5: designs on every input, 2026-12-13

compute() now also generates the designs (three on a high-rise road, two on a low-rise one, plus the options that lost) and both classes' envelopes. Timing tests run in their own pass, one file at a time (`vitest.perf.config.ts`).

| Measure | Value |
|---|---|
| compute(), 12-vertex plot, alone | 4.57 to 4.62 ms median, p95 5.45 to 5.71 ms (was 0.63 ms before designs) |
| compute() plus the answers, the three examples | 1.10 to 1.94 ms median |
| Same 12-vertex plot inside the parallel suite (40 files at once) | over 8 ms: why the timing tests moved to their own pass |
| Before the plate fix (each podium and slab floor re-cut by a binary search) | 15.3 ms median |
| M4 Check headed (GPU): road to 16 m, click to new envelope | 62.0 ms (was 5.6 to 8.6 ms); under the 100 ms budget |
| M4 Check headed: 2 s corner drag | 240 frames (118 fps), 169 of 169 changed frames updated |
| Headless (software WebGL) | 71.7 ms click to envelope; 6 fps drag, 8 of 8 changed frames updated |

Open for M7's perf rerun: the click-to-envelope time grew tenfold with the designs (generation, the picked design's checklist and floor table, and its mesh, all on the same frame).

## M5.1: navigation pad, 2026-12-13

| Measure | Value |
|---|---|
| Orbit, headed GPU, with the pad on screen (it re-renders on camera moves) | 1,198 frames, median 120.5 fps, p95 8.8 ms, max 17.6 ms |
| Live envelope updates during the orbit | 600 frames, median 120.5 fps, 601 drawn |
| Hold to repeat, headless software WebGL | the 400 ms first repeat fired at 554 ms and the 150 ms repeats about 200 ms apart (main thread busy drawing): `nav.spec.ts` waits for the steps, not a fixed time |

## M6: why this number, bonus, sale, land, 2026-12-13

| Measure | Value |
|---|---|
| compute(), 12-vertex plot, alone | 4.54 ms median, p95 5.78 ms (unchanged: derivations are built only while a popover is open, memoised per result) |
| compute() plus the answers, three examples | 1.10 to 1.91 ms median |

## M7 step 3: perf rerun on mains, 2026-12-13 (after the M7.1 panel)

Mains power, Low Power Mode off (the run at 13:43 IST on 3 % battery capped every frame at 30 fps and was discarded).

| Measure | Value |
|---|---|
| Orbit, headed GPU (Apple M5), full app with the panel, labels and the navigation pad | 600 frames, median 59.9 fps, p95 17.4 ms, max 32.5 ms (plan floor: 50 fps). The cap is the display's refresh: 60 Hz now, 120 Hz at M5.1 |
| Live envelope updates during the orbit | 300 frames, median 59.9 fps, 301 drawn |
| Road to 16 m, click on the option to the new envelope, headed | 15.9, 16.9, 18.1 ms (budget 100 ms; 62 ms at M5, before the label pills were updated in place) |
| 2 s corner drag, headed | 122 frames (60 fps); 115 to 119 frames changed the outline, every one with a new envelope |
| compute(), 12-vertex plot, alone | 2.45 ms median, p95 2.93 ms |
| CI (SwiftShader, 4 x budget) | compute() 8.68 ms median at M6; e2e road click within the 400 ms CI budget |

## M8 harden: very detailed outlines

| Outline | compute() per update |
|---|---|
| 12 corners, 2,400 m² | 2.5 ms |
| 50 corners, about 46,000 m² | 14.2 ms |
| 200 corners (the most a link carries), about 46,000 m² | 54.9 ms: a drag runs near 18 fps. Known limit |
