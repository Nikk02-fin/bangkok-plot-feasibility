# Bangkok Plot Feasibility Tool: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. The session's main agent writes all code. Subagents: `verifier` (fixtures, break-it) and `reviewer` (final read-only pass) only.

**Goal:** A static browser tool where a developer draws a plot in zone ย.10 of Bangkok, marks the road it faces and picks condo or office, and sees the rules that apply, the allowed space in 3D on the real site, and at least two designs that fit, each with a pass/fail checklist, all updating live.

**Architecture:** Three layers with one-way dependencies. `engine` is pure functions over a cited rules table (`data/rules/y10.json`, mirrored by `docs/research/rules.md`). `geo` turns a plot ring and the engine's limits into an inset footprint, a sky-plane envelope and floor plates. `designs` generates massings from plates and checks them independently. The UI (MapLibre map, three.js custom layer, React panels) only calls `compute(input)` and renders the result; no rule lives in a component.

**Tech Stack:** Vite, TypeScript (strict), React, Zustand, MapLibre GL JS, three.js (MapLibre custom layer), clipper2-ts (polygon union and difference; replaced polyclip-ts in M3, see `docs/decisions.md`), earcut, Vitest, Playwright. Basemap: Protomaps PMTiles extract served from the same GitHub Pages site (no key). Hosting: GitHub Pages via Actions.

**Spec:** `docs/brief.md` (sections 3 and 4), `docs/intake.md` (requirements R1 to R23, calls A1 to A13), `docs/research/rules.md` (every rule, conflict C1 to C4, unknown U1 to U11), `docs/research/zone-pick.md`, `docs/decisions.md`.

## Global Constraints

- Runs in a browser as static files. No backend, no API key, no account.
- One zone: ย.10, Bangkok Comprehensive Plan B.E. 2556. The screen names the plan and says the 4th revision is a draft.
- Every number on screen comes from a rule id in `data/rules/y10.json` that carries a clause. Unverified items (U6, environmental impact trigger) are not shown.
- Where rules overlap, the strictest applies (C1 to C4).
- Road width is the right-of-way, entered by the user. Any prefill is labelled "estimate".
- Parking floors count towards FAR by default, behind a visible toggle (U1).
- The zone block is labelled "approximate". Building heights not taken from a tag are labelled "estimate".
- Live means no reload and one result per animation frame. Budget: `compute()` at most 8 ms on this laptop.
- No em dashes anywhere: code comments, UI copy, docs, commits. No co-author trailers on commits.
- Build sessions never call the hiring MCP server (except `time_left` when the candidate asks) and never read or print the access key.
- `docs/caught.md` and the submission Google Doc belong to the candidate. Claude does not edit either.
- Verifier briefs give the spec and the sources and ask for fixtures: expected values and the clause each rests on. They never ask for its reasoning and never mention transcripts.
- The `src` of prayushkale/general-machines-assignment is never opened.
- `trace/phase` is set at the start of every milestone (`build-m0` ... `build-m9`).

## Review Focus

Judges "will try to break it". These five inputs are the most likely to bite and are pinned by tests in the task named:

1. A self-intersecting or clockwise ring: orientation is normalised; a self-intersection shows a message and keeps the last valid result (M3 step 6, M4 step 5).
2. No frontage edge, frontage under 12 m, or road width missing, 0 or 200: the panel shows "set the road"; nothing renders NaN (M1 step 7, M6 step 4).
3. A plot partly or wholly outside the traced block: a "what-if" banner, rules still computed (M4 step 4).
4. A plot so small the inset is empty, or so large that floor area passes 30,000 m²: "no legal building" with the rule that blocks it, or the 18 m road cap (M3 step 6, M5 step 5).
5. Basemap or site file fails to load: the envelope and designs still render on plain ground with a banner (M2 step 6, M7 step 3).

## Schedule

Clock started Sat 12 Dec 14:14 IST. Deadline Mon 14 Dec 14:14 IST. Target submit: Mon 12:00.

| When (IST) | What | Session | Main model | Done when |
|---|---|---|---|---|
| Sat 15:00 to 15:30 | Candidate reviews this plan | planning | Fable 5.2 | Plan accepted or edited |
| Sat 15:30 to 16:15 | **M0** scaffold and deploy | S1 | Fable 5.2, effort high | Live URL returns 200 and shows the commit hash |
| Sat 16:15 to 18:45 | **M1** verifier fixtures, rules engine | S1 | Fable 5.2 + verifier (opus) | Engine passes every verifier fixture; working-chat-vs-verifier table logged |
| Sat 18:45 to 20:00 | **M2** perf spike: map, three layer, one envelope | S1 | Fable 5.2 | `docs/perf.md` has a measured fps on this laptop, at or above 50 |
| Sat 20:00 to 20:30 | Break | | | |
| Sat 20:30 to Sun 00:30 | **M3** geometry for any plot shape | S2 | Fable 5.2, effort xhigh + verifier | Verifier geometry fixtures and the property test pass |
| **Sun 00:30 to 06:30** | **Sleep 1.** Night queue 1 runs unattended | S2 | | `docs/night-1.md` written, nothing pushed |
| Sun 06:30 to 10:30 | **M4** site data, zone check, drawing, state | S3 | Fable 5.2, effort high | Draw a plot on the live map: envelope within 100 ms, zone badge correct |
| Sun 10:30 to 14:30 | **M5** designs, checklists, floor table | S3 | Fable 5.2 | At least 2 designs; every floor table sums to its header |
| Sun 14:30 to 15:00 | Break | | | |
| Sun 15:00 to 18:00 | **M6** rules panel, toggles, inputs | S4 | Opus 5.5 | Each toggle changes the 3D and a number, with zero reloads |
| Sun 18:00 to 21:00 | **M7** client-ready pass, failure states, perf rerun | S4 | Opus 5.5 | Screens saved; fps still at or above 50 |
| Sun 21:00 to 23:30 | **M8** break-it: verifier attacks, reviewer pass | S4 | Opus 5.5 + verifier (opus) + reviewer (fable) | Every finding fixed or listed under known limits |
| Sun 23:30 to Mon 00:00 | Buffer, tag `rc1` | S4 | | Tag pushed, live URL on `rc1` |
| **Mon 00:00 to 06:00** | **Sleep 2.** Night queue 2 runs unattended | S4 | | `docs/night-2.md` written, nothing pushed |
| Mon 06:00 to 08:00 | **M9a** fixes from night 2, freeze | S5 | Opus 5.5 | Tag `final`; no code changes after this |
| Mon 08:00 to 11:00 | **Candidate writes the Google Doc** (3 h) | none | | Seven parts written by the candidate |
| Mon 11:00 to 12:00 | **M9b** link checks, `time_left`, submit on the candidate's word | S5 | Opus 5.5 | Receipt ID saved; `check_submission` confirms |
| Mon 12:00 to 14:14 | Reserve (2 h 14 min) | | | |

Why these models: the engine and geometry are written by Fable and checked by the Opus verifier; the UI is written by Opus and read by the Fable reviewer. Author and checker differ at every stage. New session per block keeps context small; each starts by reading this file.

Overrun rule: a milestone that runs 30 minutes past its end stops and applies the cut order in `docs/intake.md` section 5. Night queues are optional: strike them and nothing else moves.

## File Structure

```
data/rules/y10.json            rule table the engine imports (id, value, condition, clause, source, confidence)
data/zones/y10-4-demo-block.geojson   traced block (exists)
data/raw/osm/                  raw OSM tiles (exists, not committed)
scripts/build_site_data.mjs    raw OSM -> public/data/site.geojson
scripts/build_basemap.sh       pmtiles extract for the demo area -> public/data/basemap.pmtiles
scripts/check_links.sh         submission link checks (M9)
src/engine/  types.ts rules.ts limits.ts assumptions.ts      pure, no DOM, no geometry library
src/geo/     project.ts inset.ts envelope.ts plates.ts mesh.ts  pure
src/designs/ types.ts generate.ts check.ts                   pure
src/compute.ts                 compute(input): Result, the only entry the UI calls
src/site/    zone.ts site.ts   zone check, site data loading
src/state/   store.ts url.ts   Zustand store, share-link state
src/map/     MapView.tsx draw.ts threeLayer.ts basemap.ts
src/ui/      Inputs.tsx RulesPanel.tsx DesignCards.tsx FloorTable.tsx Banners.tsx format.ts
tests/fixtures/                verifier-written JSON, never edited by the implementer
tests/engine/ tests/geo/ tests/designs/ tests/e2e/ tests/perf/
docs/spec/geometry.md          definitions handed to the verifier in M3
docs/perf.md                   measured numbers
```

Rule ids used across tasks: `plan.far`, `plan.osr`, `plan.permeable`, `plan.office12`, `mr33.road10`, `mr33.road18`, `mr33.setback6`, `mr33.far10`, `bma.road6c`, `bma.road10pct`, `bma.road2m`, `bma.openings3`, `bma.skyplane`, `bma.open30`, `bma.open10`, `bma.parkUnit`, `bma.park60`, `bma.park120`.

---

### Task M0: Scaffold and deploy (Sat 15:30 to 16:15, S1)

**Files:** Create `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx`, `src/App.tsx`, `.github/workflows/pages.yml`, `README.md`.

**Interfaces:** Produces the live URL `https://<user>.github.io/<repo>/` and the commands `npm run dev`, `npm test` (Vitest), `npm run e2e` (Playwright), `npm run build`.

- [ ] **Step 1:** `echo build-m0 > trace/phase`. Scaffold Vite react-ts into the existing folder without touching `docs/`, `data/`, `scripts/`, `trace/`, `.claude/`. Set `base: './'` in `vite.config.ts`. Add vitest, @playwright/test, zustand, maplibre-gl, three, polyclip-ts, earcut, pmtiles, @protomaps/basemaps.
- [ ] **Step 2:** `src/App.tsx` renders the title and the build commit (`import.meta.env.VITE_COMMIT`, set in the workflow from `GITHUB_SHA`).
- [ ] **Step 3:** `pages.yml`: on push to `main`, `npm ci`, `npm test`, `npm run build`, deploy `dist/` with `actions/deploy-pages`.
- [ ] **Step 4: Ask the candidate before the first push:** repo name, public visibility, and whether to redact the email on line 18 of `docs/brief.md`. Then `gh repo create <name> --public --source . --push` and enable Pages with the Actions source.
- [ ] **Step 5: Check.** `curl -s -o /dev/null -w '%{http_code}' <live URL>` prints `200` and the page shows the pushed commit hash. Commit: `scaffold and pages deploy`.

### Task M1: Verifier fixtures and rules engine (Sat 16:15 to 18:45, S1)

**Files:** Create `data/rules/y10.json`, `src/engine/types.ts`, `src/engine/assumptions.ts`, `src/engine/rules.ts`, `src/engine/limits.ts`, `tests/engine/worked-example.test.ts`, `tests/engine/office.test.ts`, `tests/engine/rules-sync.test.ts`. Verifier creates `tests/fixtures/worked-example.json`.

**Interfaces (Produces):**

```ts
export type BuildingType = 'condo' | 'office';
export type SizeClass = 'low' | 'high';   // low: under 23 m and under 10,000 m2. high: high-rise or extra-large
export type RuleId = string;              // one of the ids listed under File Structure
export interface Options { parkingCountsInFar: boolean; farBonusPct: number; openingsOnAllSides: boolean;
  floorToFloorM: number; disabledRules: RuleId[] }
export interface EngineInput { plotAreaM2: number; roadWidthM: number | null; frontageM: number | null;
  type: BuildingType; withinStation500m: boolean; options: Options }
export interface ClassLimits { sizeClass: SizeClass; allowed: boolean; blockedBy: RuleId | null;
  maxGfaM2: number; gfaBinding: RuleId; heightCapM: number | null;   // 23 means "under 23 m to the roof-deck floor"
  setbackRoadM: number; setbackNeighbourM: number }
export function classLimits(i: EngineInput): [ClassLimits, ClassLimits];          // [low, high]
export function openSpaceMin(i: EngineInput, gfaM2: number): { m2: number; binding: RuleId; permeableM2: number };
export function parkingMin(i: EngineInput, gfaM2: number, units60: number): { spaces: number; binding: RuleId };
export function skyPlaneHeightM(distFromRoadBoundaryM: number, roadWidthM: number): number;   // 2 * (d + W)
export function areaBreakdown(i: EngineInput, gfaM2: number, units60: number):
  { farGfaM2: number; parkingSpaces: number; parkingAreaM2: number; usableM2: number; totalBuiltM2: number };
export interface RuleRow { id: RuleId; label: string; value: string; condition: string; clause: string;
  source: string; confidence: 'high' | 'medium'; applies: boolean; binding: boolean; enabled: boolean }
export function ruleRows(i: EngineInput): RuleRow[];
export type InputProblem = 'no-road-width' | 'no-frontage' | 'frontage-under-12' | 'bad-road-width';
export function inputProblems(i: EngineInput): InputProblem[];
```

`assumptions.ts` (shown in the UI, not law): `FLOOR_TO_FLOOR_M = { condo: 3.2, office: 4.0 }`, `PARKING_M2_PER_SPACE = 30`, `HIGH_RISE_M = 23`, `EXTRA_LARGE_M2 = 10000`. Floor areas are whole square metres, so "under 10,000" is `9999`.

- [ ] **Step 1:** `echo build-m1 > trace/phase`. Dispatch the `verifier` subagent with this brief, word for word:

  > Inputs: the spec at `docs/research/worked-example-problem.md` and the primary legal texts at `docs/research/sources/pdf/*.txt` (index: `docs/research/sources/README.md`; the plan extract uses Thai numerals and spaced letters, so strip whitespace before searching). Use only those files.
  > Output: `tests/fixtures/worked-example.json` with this shape: `{ "plot": { "ring_m": [[0,0],[40,0],[40,60],[0,60]], "frontage_edge": 0, "zone": "ย.10", "type": "condo" }, "cases": [ { "id": "w16", "road_width_m": 16, "expect": { "<key>": { "value": <number or boolean>, "unit": "<m, m2, spaces or none>", "source": "<document>", "clause": "<ข้อ and paragraph>" } } }, { "id": "w8", ... } ] }`.
  > Keys for every case: `highrise_allowed`, `extra_large_allowed`, `gfa_cap_from_road_m2` (null if none), `max_gfa_m2`, `setback_road_m`, `setback_side_m`, `setback_rear_m`, `footprint_w_m`, `footprint_d_m`, `footprint_m2`, `open_space_min_m2`, `permeable_min_m2`, `height_front_line_m`, `height_rear_line_m`, `height_abs_cap_m` (null if none), `parking_min_spaces`.
  > Where the texts support two values for a key, give the stricter as `value` and add `"alt": { "value": ..., "clause": ... }`.
  > Reply with the file path and one line per case.

- [ ] **Step 2:** While it runs, transcribe `docs/research/rules.md` sections 1 to 6 into `data/rules/y10.json` (one object per rule id: `value`, `condition`, `clause`, `source` file and page, `confidence`).
- [ ] **Step 3: Write failing tests.** `rules-sync.test.ts`: every `clause` string in the JSON appears in `docs/research/rules.md`. `worked-example.test.ts`: loads the verifier fixture and asserts each key against the engine (`classLimits`, `openSpaceMin`, `parkingMin`, `skyPlaneHeightM`). `office.test.ts`:

```ts
const base = { plotAreaM2: 2400, frontageM: 40, withinStation500m: false, options: defaults };
it('office on a 10 m road is capped at 10,000 m2 by the zone rule', () => {
  const [, high] = classLimits({ ...base, roadWidthM: 10, type: 'office' });
  expect(high.allowed).toBe(true); expect(high.maxGfaM2).toBe(10000); expect(high.gfaBinding).toBe('plan.office12');
});
it('office open space and parking', () => {
  const i = { ...base, roadWidthM: 12, type: 'office' as const };
  expect(openSpaceMin(i, 19200)).toMatchObject({ m2: 768, binding: 'plan.osr' });
  expect(openSpaceMin(i, 4000)).toMatchObject({ m2: 240, binding: 'bma.open10' });
  expect(parkingMin(i, 19200, 0)).toMatchObject({ spaces: 320, binding: 'bma.park60' });
});
it('parking toggle moves usable area by the parking area', () => {
  const i = { ...base, roadWidthM: 16, type: 'condo' as const };
  expect(areaBreakdown(i, 19200, 0)).toMatchObject({ parkingSpaces: 160, parkingAreaM2: 4800, usableM2: 14400, totalBuiltM2: 19200 });
  const off = { ...i, options: { ...defaults, parkingCountsInFar: false } };
  expect(areaBreakdown(off, 19200, 0)).toMatchObject({ usableM2: 19200, totalBuiltM2: 24000 });
});
```

- [ ] **Step 4:** Run `npx vitest run tests/engine`. Expected: FAIL (functions missing).
- [ ] **Step 5:** Implement `rules.ts` and `limits.ts`. A disabled rule id is skipped wherever it would bind. Then, and only then, open `docs/research/worked-example.md` and write the working-chat-vs-verifier table (key, working chat, verifier, same or different) into `docs/decisions.md`. For each difference, read the clause and record which value stands and why; if the clause does not settle it, flag it for the candidate.
- [ ] **Step 6:** Run `npx vitest run tests/engine`. Expected: PASS.
- [ ] **Step 7 (Review Focus 2):** Add tests: `inputProblems` returns `['no-road-width']` for `roadWidthM: null`, `['bad-road-width']` for `0` and for `200`, `['frontage-under-12']` blocks only the high class for `frontageM: 9`; `classLimits` never returns NaN for those inputs. Run, pass.
- [ ] **Step 8: Check.** All engine tests green in CI; mismatch table in `docs/decisions.md`. Commit: `rules engine passing verifier fixtures`.

### Task M2: Perf spike (Sat 18:45 to 20:00, S1)

**Files:** Create `scripts/build_site_data.mjs`, `scripts/build_basemap.sh`, `public/data/site.geojson`, `public/data/basemap.pmtiles`, `src/map/MapView.tsx`, `src/map/basemap.ts`, `src/map/threeLayer.ts`, `tests/perf/orbit.spec.ts`, `docs/perf.md`.

**Interfaces (Produces):**

```ts
// site.geojson feature properties
// building: { kind: 'building', height_m: number, height_source: 'tag' | 'levels' | 'estimate' }
// road:     { kind: 'road', name: string | null, highway: string, lanes: number | null }
// water:    { kind: 'water', name: string | null }
export interface EnvelopeMesh { positions: Float32Array; indices: Uint32Array; origin: [number, number] } // metres from origin lng/lat
export function createThreeLayer(id: string): maplibregl.CustomLayerInterface & {
  setEnvelope(m: EnvelopeMesh | null): void; setDesign(floors: EnvelopeMesh[] | null): void };
```

- [ ] **Step 1:** `echo build-m2 > trace/phase`. `build_site_data.mjs`: read `data/raw/osm/osm_*.xml`, keep buildings, roads and water within the traced block plus 300 m, write `public/data/site.geojson`. Height: `height` tag, else `building:levels` x 3.2, else 9 m (`estimate`). Print counts by `height_source`.
- [ ] **Step 2:** Basemap. Push step 1, then confirm Pages serves ranges: `curl -sI -H 'Range: bytes=0-99' <live URL>/data/site.geojson` returns `206`. Then `scripts/build_basemap.sh` (needs the `pmtiles` CLI: `brew install pmtiles`) runs `pmtiles extract` on the current Protomaps daily build for bbox `100.556,13.722,100.585,13.750` (see `docs/research/site-data.md` section 4). `basemap.ts` builds the style with `@protomaps/basemaps` (light flavour). Time box 45 minutes. If it is not rendering by then, or the range check fails, switch to the OpenFreeMap positron style and log the decision.
- [ ] **Step 3:** `MapView.tsx`: map centred on 100.5724, 13.7363, pitch 60, site buildings as one `fill-extrusion` layer. `threeLayer.ts`: three.js scene sharing the map's GL context, model matrix from `MercatorCoordinate.fromLngLat(origin)`, one translucent wedge for the worked-example plot built from engine output, with no typed numbers: `classLimits()` for the 16 m case gives the setbacks (base = plot minus setbacks), `skyPlaneHeightM()` at the front and back building lines gives the two heights (expected 28 x 48 m, 44 m and 140 m, which the M1 fixtures pin). This is the first end-to-end slice: rule table to engine to 3D on the map.
- [ ] **Step 4:** `orbit.spec.ts` (Playwright, headed Chromium, 1440 x 900): 10 s scripted orbit, then 5 s of calling `setEnvelope` every frame with a changed mesh. Collect `requestAnimationFrame` deltas in the page; write median fps and 95th percentile frame time.
- [ ] **Step 5:** Record in `docs/perf.md`: laptop model, GPU, building count, median fps, p95 frame ms, for both phases.
- [ ] **Step 6 (Review Focus 5):** e2e test: block `**/basemap.pmtiles` and `**/site.geojson` with `page.route`; the wedge still renders and a banner reads "Site context could not load".
- [ ] **Step 7: Check.** Median at or above 50 fps and p95 at or below 25 ms in both phases. If 30 to 50: cut the context to 150 m beyond the block and re-measure. If under 30: draw the envelope as stepped `fill-extrusion` floors instead of the three layer, and log it. Commit: `map, three layer, measured fps`.

### Task M3: Geometry for any plot shape (Sat 20:30 to Sun 00:30, S2)

**Files:** Create `docs/spec/geometry.md`, `src/geo/project.ts`, `src/geo/inset.ts`, `src/geo/envelope.ts`, `src/geo/plates.ts`, `src/geo/mesh.ts`, `tests/geo/rect.test.ts`, `tests/geo/fixtures.test.ts`, `tests/geo/property.test.ts`. Verifier creates `tests/fixtures/geometry.json`.

**Interfaces:** Consumes `ClassLimits`, `skyPlaneHeightM` (M1), `EnvelopeMesh` (M2). Produces:

```ts
export type Pt = [number, number];            // metres, x east, y north
export type Ring = Pt[];                      // counter-clockwise, not closed
export type MultiPoly = Ring[][];             // polygons, each [outer, ...holes]
export function toLocal(lngLat: [number, number][]): { ring: Ring; origin: [number, number] };
export function normalise(ring: Ring): { ring: Ring } | { error: 'self-intersecting' | 'too-few-points' | 'zero-area' };
export function insetPerEdge(ring: Ring, distM: number[]): MultiPoly;   // points of the plot at least distM[i] from edge i
export function areaM2(mp: MultiPoly): number;
export interface PlotGeom { ring: Ring; frontageEdge: number; roadWidthM: number }
export interface Envelope { sizeClass: SizeClass; footprint: MultiPoly; capM: number | null;
  heightAtM(p: Pt): number }                  // min(sky plane, cap), measured from the frontage line
export function buildEnvelope(plot: PlotGeom, limits: ClassLimits): Envelope;
export function plateAt(env: Envelope, topM: number): MultiPoly;        // footprint where a floor with its top at topM is legal
export function envelopeMesh(env: Envelope, origin: [number, number]): EnvelopeMesh;
```

Algorithm the signatures do not fix: `insetPerEdge` = plot minus the union of one stadium per edge (rectangle of half-width `distM[i]` around the edge plus a 16-segment half-disc at each end), using polyclip-ts. (Built in M3 as edge rectangles plus one disc per corner, on clipper2-ts: see `docs/decisions.md`.) `plateAt` = footprint intersected with the half-plane `d >= topM / 2 - W`, where `d` is the signed distance from the frontage line into the plot.

- [ ] **Step 1:** `echo build-m3 > trace/phase`. Write `docs/spec/geometry.md`: the definitions above in words, with units and the frontage convention. No expected numbers.
- [ ] **Step 2:** Dispatch the `verifier` with: inputs `docs/spec/geometry.md` and `docs/research/rules.md` sections 2 to 4; output `tests/fixtures/geometry.json`, a list of `{ id, ring_m, frontage_edge, road_width_m, dist_m, expect: { inset_area_m2, plate_area_m2_at: { "<topM>": <area> }, height_at: [ { p: [x, y], m: <height> } ] }, clause }` for: a rectangle, an L shape, a triangle, a concave notch, per-edge distances that differ, and one plot whose inset is empty. Areas to 0.1 m2.
- [ ] **Step 3: Write failing tests.** `rect.test.ts`:

```ts
const rect: Ring = [[0,0],[40,0],[40,60],[0,60]];
it('high class, 16 m road', () => {
  const env = buildEnvelope({ ring: rect, frontageEdge: 0, roadWidthM: 16 }, high16);
  expect(areaM2(env.footprint)).toBeCloseTo(1344, 1);
  expect(env.heightAtM([20, 6])).toBeCloseTo(44, 6);
  expect(env.heightAtM([20, 54])).toBeCloseTo(140, 6);
  expect(areaM2(plateAt(env, 44))).toBeCloseTo(1344, 1);
  expect(areaM2(plateAt(env, 44.8))).toBeCloseTo(1332.8, 1);
  expect(areaM2(plateAt(env, 48))).toBeCloseTo(1288, 1);
});
it('low class, 8 m road', () => {
  const env = buildEnvelope({ ring: rect, frontageEdge: 0, roadWidthM: 8 }, low8);
  expect(areaM2(env.footprint)).toBeCloseTo(1870, 1);
  expect(env.heightAtM([20, 2])).toBeCloseTo(20, 6);
  expect(env.heightAtM([20, 30])).toBe(23);          // class cap; designs keep the roof-deck floor under it
});
it('L shape, 3 m all round', () => {
  const L: Ring = [[0,0],[40,0],[40,30],[20,30],[20,60],[0,60]];
  expect(areaM2(insetPerEdge(L, [3,3,3,3,3,3]))).toBeCloseTo(1236, 0);
});
```

- [ ] **Step 4:** Run `npx vitest run tests/geo`. Expected: FAIL.
- [ ] **Step 5:** Implement the five files. Run. Expected: PASS for `rect.test.ts` and `fixtures.test.ts`. A fixture that disagrees is settled by `docs/spec/geometry.md`, then logged.
- [ ] **Step 6 (Review Focus 1 and 4):** `property.test.ts`: for 200 seeded random simple polygons with random per-edge distances, 50 sampled points of the inset are each at least `distM[i] - 1e-6` from edge i, and `areaM2(inset) <= areaM2(plot)`. Plus: a clockwise ring gives the same areas as its reverse; a bow-tie returns `{ error: 'self-intersecting' }`; a 5 x 5 m plot with 3 m distances returns `[]` without throwing. Run, pass.
- [ ] **Step 7: Check.** All geo tests green. `compute()` for a 12-vertex plot measured under 8 ms (add the number to `docs/perf.md`). Commit: `per-edge inset, sky-plane envelope, floor plates`.

**Night queue 1 (Sun 00:30 to 06:30, unattended, branch `night-1`, no push):** rerun `build_site_data.mjs` and report counts; run the property test at 5,000 polygons; write `docs/night-1.md` with failures as minimal repro rings. No design decisions, no deploy.

### Task M4: Site, zone, drawing, state (Sun 06:30 to 10:30, S3)

**Files:** Create `src/ui/tokens.css`, `src/ui/tokens.ts`, `src/site/zone.ts`, `src/site/site.ts`, `src/state/store.ts`, `src/state/url.ts`, `src/map/draw.ts`, `src/compute.ts`, `public/data/zone-y10-4.geojson`, `tests/site/zone.test.ts`, `tests/e2e/draw.spec.ts`.

**Heights (candidate's call, 2026-12-12):** before 3D-GloBFP, find where the Bangkok City Planning Department's building data comes from (the other public attempt credits "BMA City Planning" for heights). If it is reachable without a VPN and its licence allows a public tool, use it. Otherwise use 3D-GloBFP, labelled modelled, with its error range on screen. Sources so far: `docs/research/building-heights.md`.

**Interfaces:** Consumes M1 and M3. Produces:

```ts
export function zoneCheck(ringLngLat: [number, number][]): { inside: 'all' | 'part' | 'none'; nearestEdgeM: number };
export interface AppInput { ringLngLat: [number, number][]; frontageEdge: number | null; roadWidthM: number | null;
  type: BuildingType; withinStation500m: boolean; options: Options; chosenClass: 'auto' | SizeClass }
export interface Result { problems: (InputProblem | 'self-intersecting' | 'too-few-points' | 'zero-area')[];
  plotAreaM2: number; zone: ReturnType<typeof zoneCheck>; limits: [ClassLimits, ClassLimits]; rows: RuleRow[];
  envelope: Envelope | null; designs: Design[]; noBuilding: NoBuilding | null; lastValid: boolean }
export function compute(input: AppInput): Result;       // pure. `Design` and `NoBuilding` come from M5; until then `designs: []`, `noBuilding: null`
```

- [ ] **Step 0 (30 min):** Design direction with the design-taste-frontend skill. Reference: `docs/research/silicon-bricks.md` section 3. Output: design tokens in code (`src/ui/tokens.css` and `src/ui/tokens.ts`: colour, type scale, spacing, radius, status-dot colours) used by every component from here on. M7 refines this direction; it does not restyle.
- [ ] **Step 1:** `echo build-m4 > trace/phase`. Tests first, `zone.test.ts`: a ring around 100.5724, 13.7363 is `'all'`; one around Asok (100.5604, 13.7370) is `'none'`; one straddling Soi Sukhumvit 55 is `'part'`.
- [ ] **Step 2:** Implement `zone.ts`, `compute.ts` (class `auto` picks the allowed class with the larger `maxGfaM2`), `store.ts` (Zustand; `result` derived once per animation frame), `url.ts` (input round-trips through the URL hash).
- [ ] **Step 3:** `draw.ts`: click to add a vertex, double-click to close, drag a vertex to move it, click an edge to make it the frontage. Three preset plots inside the block (one rectangle on a main soi, one L shape on a narrow soi, one irregular corner plot).
- [ ] **Step 4 (Review Focus 3):** e2e: a plot drawn at Asok shows the banner "Outside the traced ย.10-4 block. Rules shown as a what-if." and still shows an envelope.
- [ ] **Step 5 (Review Focus 1):** e2e: dragging a vertex across an edge shows "The outline crosses itself" and the last valid envelope stays on screen.
- [ ] **Step 6: Check.** `draw.spec.ts`: load a preset, set the road to 16 m: the envelope mesh is set within 100 ms; drag a vertex for 2 s: the mesh updates every frame and `performance.getEntriesByType('navigation').length` stays 1. Zone badge reads "ย.10-4 (approximate)". Commit: `drawing, zone check, live compute`.

### Task M5: Designs, checklists, floor table (Sun 10:30 to 14:30, S3)

**Files:** Create `src/designs/types.ts`, `src/designs/generate.ts`, `src/designs/check.ts`, `tests/designs/generate.test.ts`, `tests/designs/check.test.ts`.

**Interfaces:** Consumes `Envelope`, `plateAt`, `areaM2`, `openSpaceMin`, `parkingMin`, `areaBreakdown`. Produces:

```ts
export interface Floor { index: number; topM: number; plate: MultiPoly; areaM2: number; use: 'parking' | 'residential' | 'office' }
export interface Design { id: 'slab' | 'tower' | 'stepped'; name: string; sizeClass: SizeClass; floors: Floor[];
  gfaM2: number; coverageM2: number; heightM: number; units60: number; parkingSpaces: number }
export interface Ctx { input: AppInput; plot: PlotGeom; plotAreaM2: number; limits: [ClassLimits, ClassLimits]; envelopes: (Envelope | null)[] }
export type NoBuilding = { none: true; blockedBy: RuleId; reason: string };
export function generateDesigns(ctx: Ctx): Design[] | NoBuilding;       // 2 or 3 designs whenever one is legal
export interface CheckItem { rule: RuleId; label: string; required: string; actual: string; pass: boolean; clause: string }
export function checkDesign(d: Design, ctx: Ctx): CheckItem[];          // independent of how d was generated
```

Strategies: `slab` fills the widest legal plate on every floor until floor area or height runs out. `tower` uses a plate of at most 35 % of the plot, pushed to the back of the footprint, for the most height. `stepped` takes the full legal plate at each level, so it steps back under the sky plane. Each floor's `areaM2` is rounded to whole square metres and `gfaM2` is their sum.

- [ ] **Step 1:** `echo build-m5 > trace/phase`. Tests first. `generate.test.ts`, worked-example plot at 16 m: at least 2 designs; for each, `sum(floors.areaM2) === gfaM2`, `gfaM2 <= 19200`, `coverageM2 <= 2400 - openSpaceMin(i, gfaM2).m2`, and every `checkDesign` item passes. At 8 m: every design has `heightM < 23` and `gfaM2 <= 9999`.
- [ ] **Step 2:** `check.test.ts`: a hand-built design with `gfaM2: 20000` on the 2,400 m2 plot fails `plan.far` with `actual: '8.33 : 1'`; one with a floor top at 50 m over a plate starting 6 m from the road fails `bma.skyplane`; one covering 1,700 m2 at 19,200 m2 fails `plan.osr`.
- [ ] **Step 3:** Run. Expected: FAIL. Implement. Run. Expected: PASS.
- [ ] **Step 4:** Wire `generateDesigns` into `compute()`; `threeLayer.setDesign` draws the selected design's floors.
- [ ] **Step 5 (Review Focus 4):** tests: a 5 x 5 m plot returns `{ none: true }` with a non-empty `reason` and a `blockedBy` that is a setback rule id; a 100 x 100 m plot on a 12 m road caps every design at 30,000 m2 with a failing-if-exceeded `mr33.road18` item; on an 18 m road the cap is `plan.far` at 80,000 m2.
- [ ] **Step 6: Check.** All design tests green. On the live site each preset shows at least 2 designs. Commit: `designs with independent checklists`.

### Task M6: Rules panel, toggles, inputs (Sun 15:00 to 18:00, S4)

**Files:** Create `src/ui/Inputs.tsx`, `src/ui/RulesPanel.tsx`, `src/ui/DesignCards.tsx`, `src/ui/FloorTable.tsx`, `src/ui/Banners.tsx`, `src/ui/format.ts`, `tests/ui/format.test.ts`, `tests/e2e/panel.spec.ts`.

**Interfaces:** Consumes `Result`. Produces `formatArea(m2): string` (`'2,400 m²'`), `formatThaiArea(m2): string` (`'1 rai 2 ngan 0 sq wah'` for 2,400), `formatRatio(n): string` (`'8.33 : 1'`).

- [ ] **Step 1:** `echo build-m6 > trace/phase`. `format.test.ts` with the three examples above. Implement.
- [ ] **Step 2:** `Inputs`: building type, road width (number plus 6, 8, 10, 12, 16, 18, 30 m chips), "within 500 m of a station", class (auto, low, high), floor-to-floor height, the "parking floors count towards FAR" toggle with one line on why it is a toggle.
- [ ] **Step 3:** `RulesPanel`: one row per `RuleRow`: value, condition, Thai clause, confidence dot, a "binding" mark, an on/off switch, and a link to the source PDF in the repo. `DesignCards`: one card per design with its checklist. `FloorTable`: floor, use, area, running total; footer equals the card's header number.
- [ ] **Step 4 (Review Focus 2):** e2e: with no road width, the panel shows "Set the road this plot faces" and no number reads NaN or undefined.
- [ ] **Step 5: Check.** `panel.spec.ts`: switching off `mr33.setback6` changes the footprint text and the mesh; flipping the parking toggle changes usable area by exactly the parking area shown; condo to office changes the open-land row from 30 % to 10 % and the parking row to 1 per 60 m²; navigation count stays 1. Commit: `rules panel with citations and toggles`.

### Task M7: Client-ready pass (Sun 18:00 to 21:00, S4)

**Files:** Modify `src/ui/*`, `src/map/*`, `index.html`. Create `docs/screens/`.

- [ ] **Step 1:** `echo build-m7 > trace/phase`. Load the frontend-design skill and refine the M4 step 0 direction and tokens (no restyle). Reference for the bar: `docs/research/silicon-bricks.md` section 3 (defensible, cited, status dots, plain panels). One layout: map and 3D left, panel right.
- [ ] **Step 2:** States: first load (a preset is already drawn), loading, outside block, crossed outline, no legal building. Labels: "approximate" on the zone, "estimate" on heights with the measured share, plan name and year. Attribution for OpenStreetMap and the basemap. Share link button. An "Assumptions" drawer listing `assumptions.ts`.
- [ ] **Step 3 (Review Focus 5):** rerun the M2 blocked-network test against the finished UI.
- [ ] **Step 4: Check.** Rerun `orbit.spec.ts` on the full app: still at or above 50 fps; update `docs/perf.md`. Save screenshots at 1440 x 900 and 1280 x 720 to `docs/screens/`. Commit: `client-ready pass`.

### Task M8: Break-it (Sun 21:00 to 23:30, S4)

- [ ] **Step 1:** `echo build-m8 > trace/phase`. Dispatch the `verifier`: inputs `docs/brief.md` section 3, `docs/research/rules.md`, `docs/spec/geometry.md`; output `tests/fixtures/attack.json` and `tests/attack.test.ts` covering road widths 0, 5.99, 6, 9.99, 10, 11.99, 12, 17.99, 18, 20, 20.01, 80; plots of 3, 4, 50 and 200 vertices; collinear and duplicate points; areas from 20 m² to 50,000 m²; both building types; every single rule switched off in turn. It runs them and replies with the failing cases only: input, expected with clause, actual.
- [ ] **Step 2:** Fix each failure with a test first. A failure that cannot be fixed tonight goes into `README.md` under "Known limits" with its input.
- [ ] **Step 3:** Dispatch the `reviewer` (read-only) on `src/` against `docs/brief.md`. Fix or log each of its findings (at most 5).
- [ ] **Step 4: Check.** `npm test` and `npm run e2e` green; `git tag rc1 && git push --tags`; live URL shows the `rc1` commit.

**Night queue 2 (Mon 00:00 to 06:00, unattended, branch `night-2`, no push):** full test and e2e run three times to catch flakes; perf rerun; `scripts/check_links.sh` dry run against the live URL and repo; write `docs/night-2.md`.

### Task M9: Freeze and submission support (Mon 06:00 to 12:00, S5)

**Files:** Create `scripts/check_links.sh`. Modify `README.md`.

- [ ] **Step 1 (06:00 to 08:00):** `echo build-m9 > trace/phase`. Triage `docs/night-2.md`; fixes need a test; no new features. `README.md`: what it is, how to run, sources, known limits, the measured numbers. Tag `final`. No code changes after 08:00.
- [ ] **Step 2 (08:00 to 11:00):** The candidate writes the Google Doc. Claude answers questions and supplies facts from `docs/decisions.md`, `docs/perf.md` and `trace/buildtrace.jsonl` on request; it does not draft the write-up.
- [ ] **Step 3:** Transcripts: the candidate exports this planning session and the parent chat. Before either is published, scan the file for the access key and any 32-character token; publish it unedited only if clean.
- [ ] **Step 4 (11:00):** `scripts/check_links.sh <doc> <live> <repo> <resume>`: each returns 200 with no sign-in redirect, fetched with no cookies. The doc link is also opened in a private window by the candidate.
- [ ] **Step 5 (11:30):** Call `time_left`. Collect every `submit_application` field from the candidate (nothing guessed). Read the fields back.
- [ ] **Step 6 (12:00): Check.** Submit only on the candidate's explicit word. Save the receipt ID outside the repo; `check_submission` confirms it.

## Self-review notes

- Brief coverage: inputs (M4, M6), rules shown (M1, M6), allowed space (M3, M2), two designs with checklists (M5), any plot shape (M3, M4), accurate and adding up (M3, M5, M6), real site (M2, M4), live (M4, M6), finished (M7), "we will try to break it" (Review Focus, M8).
- Not built, and said so on screen or in the README: corner and two-road plots (U10), the other 12 ย.10 blocks, area overlay ordinances and aviation limits (U5), planned road-widening lines (U9), FAR bonus above 0 % (the option exists in `Options`; the UI leaves it at 0 unless M6 finishes early).
