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
- Every UI task from M4.3 on reads `DESIGN.md` (written by the impeccable skill's document job from shipped design A).
- Skills, one job each: impeccable document (DESIGN.md, once), oil-ui (the two layouts as a comparison plus its differentiation check), impeccable critique (both layout screenshots, findings fixed before the candidate sees them), design-taste-frontend (app-frame rules and its `gate.mjs` with the app-screen `--kind`, after the pick), impeccable audit then polish (M7), impeccable harden (M8). frontend-design is never loaded next to design-taste-frontend.
- Competitor screenshots live in `~/Desktop/GM-check/competitors/` and never enter the repo.
- Sellable area and unit count are editable assumptions with the default stated on screen (net-to-gross efficiency 70 %, average unit 35 m²) until `docs/research/followup-research.md` lands; then its defaults replace these. Never a silent constant.
- The repo is private until rc1 (Sun about 23:30): Pages is down, CI skips the deploy, live-URL specs skip with a message. Checks run on the local build.

## Review Focus

Judges "will try to break it". These five inputs are the most likely to bite and are pinned by tests in the task named:

1. A self-intersecting or clockwise ring: orientation is normalised; a self-intersection shows a message and keeps the last valid result (M3 step 6, M4 step 5).
2. No frontage edge, frontage under 12 m, or road width missing, 0 or 200: the panel shows "set the road"; nothing renders NaN (M1 step 7, M6 step 4).
3. A plot partly or wholly outside the traced block: a "what-if" banner, rules still computed (M4 step 4).
4. A plot so small the inset is empty, or so large that floor area passes 30,000 m²: "no legal building" with the rule that blocks it, or the 18 m road cap (M3 step 6, M5 step 5).
5. Basemap or site file fails to load: the envelope and designs still render on plain ground with a banner (M2 step 6, M7 step 3).
6. A share link that is tampered, oversized or from another version: the example plot loads with "This link couldn't be read", never a crash (M4.1 step 1 and step 5).
7. A user who pans or zooms away from the plot: a pin below zoom 14 and a "Back to my plot" button bring it back (M4.2 step 4).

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
| Sat 17:30 to 21:15 | **M4** site data, zone check, drawing, state (done early) | S3 | Opus 5.5, effort high | Draw a plot: envelope within 100 ms, zone badge correct (local build; repo private) |
| Sat 21:15 to 23:00 | **M4.1** share link, **M4.2** never lose the plot | S3 | Opus 5.5 | Copied link reopens with identical numbers; 5 bad links fall back; pin and back button e2e |
| Sat 23:00 to Sun 00:30 | **M4.3** DESIGN.md, two layouts, oil-ui comparison, impeccable critique | S3 | Opus 5.5 | `docs/screens/layout-1.png`, `layout-2.png`; **stop for the candidate's pick** |
| **Sun 00:30 to 06:30** | **Sleep 1** | | | |
| Sun 06:30 to 07:30 | Picked layout: taste app-frame rules, `gate.mjs` against the dev server | S4 | Opus 5.5 | Gate passes for the app-screen kind |
| Sun 07:30 to 11:30 | **M5** three designs, parking placement, checklists, floor tables, also considered | S4 | Opus 5.5 | 3 designs; every floor table sums to its header |
| Sun 11:30 to 15:00 | **M6** verdict sentence, "why this number", toggles in the popover | S4 | Opus 5.5 | Every figure opens its derivation; each toggle changes the 3D and a number |
| Sun 15:00 to 15:30 | Break | | | |
| Sun 15:30 to 18:30 | **M7** 3D labels, impeccable audit then polish, perf rerun | S5 | Opus 5.5 | Screens saved; fps at or above 50 |
| Sun 18:30 to 21:30 | **M8** impeccable harden, verifier break-it, Fable reviewer | S5 | Opus 5.5 + verifier (opus) + reviewer (fable) | Every finding fixed or listed under known limits |
| Sun 21:30 to 23:00 | Stretch, first to cut: AI eval | S5 | Opus 5.5 | Scores for haiku, sonnet, opus in `docs/ai-eval.md` |
| Sun 23:00 to Mon 00:00 | Tag `rc1`, repo public, Pages re-enabled, every live check rerun | S5 | | Live URL on `rc1`; live specs pass |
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

### Task M4.1: Share link (Sat 21:15 to 22:15, S3)

**Files:** Modify `src/state/url.ts`, `src/state/app.ts`, `src/App.tsx`. Create `src/ui/CopyLink.tsx`, `tests/e2e/link.spec.ts`. Extend `tests/state/url.test.ts`.

**Interfaces:** Produces `readLink(hash: string): { kind: 'none' } | { kind: 'ok'; input: AppInput } | { kind: 'bad' }` (replaces `decodeHash`) and `encodeHash(i: AppInput): string`. Format `v=1`: ring as lng,lat pairs at 7 decimals, frontage edge, road width, building type, class, station flag, every option (rule toggles as `off=` ids). Parsed with a zod/mini schema: `MAX_HASH_CHARS = 6000` (200 points need about 4,400), 3 to 200 points, every point inside lng 100.30 to 100.95, lat 13.45 to 14.00 (Bangkok), road width 0 to 1,000 m (the engine flags anything outside (0, 120]), rule ids from `data/rules/y10.json` only, enums exact. Anything else is `bad`.

- [ ] **Step 1:** `url.test.ts`: every field round-trips; these 5 return `{ kind: 'bad' }`: `#v=2&...` (other version), `p=abc`, two points only, a 5,000-character hash, a point at lng 120. `''` returns `{ kind: 'none' }`. Run: FAIL.
- [ ] **Step 2:** Implement with zod/mini. Run: PASS.
- [ ] **Step 3:** `app.ts`: `bad` loads the first example and sets `ui.linkNote = true`; the banner reads "This link couldn't be read. Showing an example plot instead." and can be dismissed.
- [ ] **Step 4:** `CopyLink.tsx` in the header: button "Copy link" writes `location.origin + location.pathname + encodeHash(input)` (current input, not the throttled hash) to the clipboard and says "Copied" for 2 s; if the clipboard is refused it shows the link in a selected text field.
- [ ] **Step 5: Check.** `link.spec.ts`: pick an example, set road 18 m and office, click "Copy link", open the clipboard URL in a new page: plot area, floor area, height, setback and open space read the same. The 5 bad links each open the example plot with the note and no page error. Commit: `share link: full state, schema, copy button`.

### Task M4.2: Never lose the plot (Sat 22:15 to 23:00, S3)

**Files:** Create `src/map/finder.ts`, `src/ui/BackToPlot.tsx`, `tests/map/finder.test.ts`, `tests/e2e/finder.spec.ts`. Modify `src/map/MapView.tsx`.

**Interfaces:** `BACK_BELOW_ZOOM = 15`, `PIN_BELOW_ZOOM = 14`, `LABEL_MIN_ZOOM = 15` (every label layer the app adds uses it as `minzoom`; M7's labels are the first). `needsBack(zoom: number, plotCornersOnScreen: number): boolean` is true when zoom < 15 or no corner of the plot is on screen. `framePlot()` is the camera move M4 already uses (pitch 60, headroom above the plot), as a fly.

- [ ] **Step 1:** `finder.test.ts`: `needsBack(16, 4)` false, `needsBack(14.9, 4)` true, `needsBack(17, 0)` true. Run: FAIL. Implement. Run: PASS.
- [ ] **Step 2:** Pin: a MapLibre marker (teal, `aria-label="Your plot"`) at the plot's centroid, shown below zoom 14 only.
- [ ] **Step 3:** `BackToPlot.tsx`: "Back to my plot" on the map, shown when `needsBack`; flies to the framed plot.
- [ ] **Step 4: Check.** `finder.spec.ts`: jump to zoom 11; the pin and the button are visible; click; after the move zoom is at least 15, pitch is 60 and all corners are on screen; the button is gone. Commit: `never lose the plot: pin and back button`.

### Task M4.3: Layout options, then stop (Sat 23:00 to Sun 00:30, S3)

**Files:** Create `DESIGN.md`, `src/designs/answers.ts`, `tests/designs/answers.test.ts`, `src/ui/layout/Hero.tsx`, `src/ui/layout/Report.tsx`, `src/ui/AnswerCards.tsx`, `src/ui/RulesDrawer.tsx`, `docs/screens/layout-1.png`, `docs/screens/layout-2.png`. Modify `src/App.tsx`, `src/compute.ts` (input gains the sale assumptions), `src/state/url.ts`.

**Interfaces:** `AppInput.sale: { efficiencyPct: number; avgUnitM2: number }`, defaults 70 and 35, in the link. `answers(r: Result, i: AppInput): { big: { floorAreaM2, sellableM2, units, parkingSpaces }; tall: { floors, heightM, stepBack: string | null }; look: { id, name, ready: boolean }[] } | null`, built from `areaBreakdown`, `parkingMin`, `slabReach` and `heightRange`; nothing typed in.

- [ ] **Step 1:** impeccable document: `DESIGN.md` from shipped design A (tokens, type, status marks, map paint, components).
- [ ] **Step 2:** `answers.test.ts`, worked example at 16 m: floor area 19,200; parking 160 spaces (4,800 m² counted in FAR); sellable `floor((19,200 - 4,800) x 0.70)` = 10,080 m²; units `floor(10,080 / 35)` = 288; 15 floors, 48 m. Run: FAIL. Implement. Run: PASS.
- [ ] **Step 3:** oil-ui builds both layouts on the same real plot, switched by `?layout=hero|report` until the pick. Layout 1, hero: 3D fills the screen; inputs as a slim strip top left; three answer cards float at the bottom (how big, how tall, what it looks like); rules in a drawer from the right, closed by default. Layout 2, report: 3D left 60 %, right 40 % reads as a feasibility memo: verdict sentence, the three answers as numbered sections, design cards, rules table last. Neither shows a rule table on first sight. Sale assumptions are editable where the sellable number shows, with the default stated.
- [ ] **Step 4:** oil-ui differentiation check against `~/Desktop/GM-check/competitors/` (read in place, never copied into the repo).
- [ ] **Step 5:** Screenshots at 1440 x 900, headed, local build: `layout-1.png`, `layout-2.png`. impeccable critique on both; fix what it finds; reshoot.
- [ ] **Step 6: Check.** Both screenshots saved, all suites green. Commit: `two layout options`. **Stop. Nothing below this line until the candidate picks.**

### After the pick (in this order)

- [ ] design-taste-frontend app-frame rules on the picked layout; run its `gate.mjs` against the dev server with the app-screen `--kind`; fix until it passes. Delete the other layout.

### Task M5: Three designs, parking, checklists, floor tables, also considered (Sun 07:30 to 11:30, S4)

**Files:** Create `src/designs/generate.ts`, `src/designs/check.ts`, `src/designs/parking.ts`, `tests/designs/generate.test.ts`, `tests/designs/check.test.ts`, `tests/designs/parking.test.ts`. Modify `src/designs/types.ts`, `src/compute.ts`.

**Interfaces:** `Design.id: 'tower' | 'podium-tower' | 'low-rise'`; `Floor.level: number` (negative for basement); `Floor.use: 'parking' | 'residential' | 'office' | 'lobby'`; `Design.parking: { placement: 'basement' | 'podium'; spaces: number; areaM2: number }`; `Result.alsoConsidered: { id: string; name: string; lostBecause: string; rule: RuleId | null }[]`. `CheckItem` as in the M5 interface above, shown as ✓ Pass / ✕ Fail.

- [ ] **Step 1:** `echo build-m5 > trace/phase`. Tests first, worked example at 16 m: 3 designs; each floor table sums to `gfaM2`; parking floors count in `gfaM2` by default and their area equals spaces x 30 m²; basement and podium placements each pass every check item; every rejected option carries a non-empty `lostBecause`.
- [ ] **Step 2:** `check.test.ts`: the three hand-built failures from the earlier M5 plan (FAR, sky plane, open space). Run: FAIL. Implement. Run: PASS.
- [ ] **Step 3:** Low-rise block on an 8 m road: under 23 m and 9,999 m²; tower and podium + tower appear in also considered with `mr33.road10`.
- [ ] **Step 4:** Research lands separately: road widening, FAR bonus (ข้อ 51 to 57) and parking in FAR in `docs/research/followup-research.md`; a recheck of `rules.md` in `docs/research/followup-recheck.md`. Do not research them here. When they land, report what changes; the candidate decides.
- [ ] **Step 5: Check.** All design tests green; each example plot shows 3 designs or a "no legal building" reason. Commit: `three designs with parking, checklists and also considered`.

### Task M6: Verdict, "why this number", toggles (Sun 11:30 to 15:00, S4)

**Files:** Create `src/engine/derive.ts`, `src/ui/Verdict.tsx`, `src/ui/WhyPopover.tsx`, `tests/engine/derive.test.ts`, `tests/ui/verdict.test.ts`, `tests/e2e/why.spec.ts`. Modify `src/compute.ts`, every component that shows a figure.

**Interfaces:** `type FigureId = string`; `interface Derivation { id: FigureId; label: string; value: number; unit: string; formula: string; ruleId: RuleId | null; clause: string | null; binds: boolean }`; `Result.derivations: Record<FigureId, Derivation>`; `verdict(r: Result, i: AppInput): string`.

- [ ] **Step 1:** `echo build-m6 > trace/phase`. `verdict.test.ts`: worked example at 16 m reads "A 15-storey condo fits here. Floor area is what stops it."; at 8 m it states the threshold plainly: "Road under 10 m: stays below 23 m and 10,000 m²."
- [ ] **Step 2:** `derive.test.ts`: the floor-area derivation on the worked example has `formula` "2,400 m² x 8 = 19,200 m²", the Thai clause of `plan.far`, `binds: true`; every figure id the UI shows has a derivation with no NaN. Run: FAIL. Implement in `compute()`. Run: PASS.
- [ ] **Step 3:** Every figure on screen is a button opening `WhyPopover`: value, formula with the real numbers, Thai clause with a link to the source PDF, binds or not, and the rule's on/off switch (rule toggles live here).
- [ ] **Step 4: Check.** `why.spec.ts`: each figure opens its popover; switching off `mr33.setback6` from the popover changes the footprint figure and the mesh; navigation count stays 1. Commit: `verdict and why this number`.

### Task M7: 3D labels, audit, polish (Sun 15:30 to 18:30, S5)

- [ ] **Step 1:** `echo build-m7 > trace/phase`. Labels on the 3D at `minzoom` `LABEL_MIN_ZOOM`: setback per edge, sky-plane height at the front line, the road edge, edge lengths. Test: label text equals the derivation values.
- [ ] **Step 2:** impeccable audit (keyboard, contrast, responsive), then polish. States from the earlier M7: first load, loading, outside block, crossed outline, no legal building; attribution; assumptions drawer.
- [ ] **Step 3: Check.** Rerun `orbit.spec.ts` on the full app: at or above 50 fps; update `docs/perf.md`. Screens at 1440 x 900 and 1280 x 720 in `docs/screens/`. Commit: `labels, audit and polish`.

### Task M8: Harden and break-it (Sun 18:30 to 21:30, S5)

- [ ] **Step 1:** `echo build-m8 > trace/phase`. impeccable harden.
- [ ] **Step 2:** Verifier break-it as before: inputs `docs/brief.md` section 3, `docs/research/rules.md`, `docs/spec/geometry.md`; output `tests/fixtures/attack.json` and `tests/attack.test.ts` (road widths 0, 5.99, 6, 9.99, 10, 11.99, 12, 17.99, 18, 20, 20.01, 80; 3, 4, 50 and 200 vertices; collinear and duplicate points; 20 m² to 50,000 m²; both types; every rule off in turn); it replies with failing cases only. Fix each with a test first; what cannot be fixed goes in `README.md` under "Known limits".
- [ ] **Step 3:** Fable `reviewer` (read-only) on `src/` against `docs/brief.md`; fix or log each finding (at most 5).
- [ ] **Step 4: Check.** `npm test` and `npm run e2e` green.

### Stretch, first to cut: AI eval (Sun 21:30 to 23:00, S5)

About 20 verified plots (the verifier's fixtures plus the three examples) asked to Haiku, Sonnet and Opus open-book (rules.md given), each answer scored against the engine on floor area, height class, setbacks and open space. Results in `docs/ai-eval.md`. Cut first if anything above runs late.

### rc1 (Sun 23:00 to Mon 00:00)

- [ ] `git tag rc1 && git push --tags`; the candidate makes the repo public; Pages re-enabled; CI deploys; every live spec (`BASE_URL=<live> npm run e2e`) and the orbit perf rerun before sleep.

**Night queue 2 (Mon 00:00 to 06:00, unattended, branch `night-2`, no push):** full test and e2e run three times to catch flakes; perf rerun; `scripts/check_links.sh` dry run against the live URL and repo; write `docs/night-2.md`.

### Task M9: Freeze and submission support (Mon 06:00 to 12:00, S5)

**Files:** Create `scripts/check_links.sh`. Modify `README.md`.

- [ ] **Step 1 (06:00 to 08:00):** `echo build-m9 > trace/phase`. Triage `docs/night-2.md`; fixes need a test; no new features. `README.md`: what it is, how to run, sources, known limits, the measured numbers. Tag `final`. No code changes after 08:00.
- [ ] **Step 2 (08:00 to 11:00):** The candidate writes the Google Doc. Claude answers questions and supplies facts from `docs/decisions.md`, `docs/perf.md` and `trace/buildtrace.jsonl` on request; it does not draft the write-up.
- [ ] **Step 3:** Transcripts: the candidate exports this planning session and claude. Before either is published, scan the file for the access key and any 32-character token; publish it unedited only if clean.
- [ ] **Step 4 (11:00):** `scripts/check_links.sh <doc> <live> <repo> <resume>`: each returns 200 with no sign-in redirect, fetched with no cookies. The doc link is also opened in a private window by the candidate.
- [ ] **Step 5 (11:30):** Call `time_left`. Collect every `submit_application` field from the candidate (nothing guessed). Read the fields back.
- [ ] **Step 6 (12:00): Check.** Submit only on the candidate's explicit word. Save the receipt ID outside the repo; `check_submission` confirms it.

## Self-review notes

- Next-block coverage (Sat 21:15): share link (M4.1), never lose the plot (M4.2), two layouts and the stop for the pick (M4.3), taste gate after the pick, three designs with parking and also considered (M5), verdict and "why this number" (M6), 3D labels (M7), harden (M8), AI eval stretch.
- Brief coverage: inputs (M4, M6), rules shown (M1, M6), allowed space (M3, M2), two designs with checklists (M5), any plot shape (M3, M4), accurate and adding up (M3, M5, M6), real site (M2, M4), live (M4, M6), finished (M7), "we will try to break it" (Review Focus, M8).
- Not built, and said so on screen or in the README: corner and two-road plots (U10), the other 12 ย.10 blocks, area overlay ordinances and aviation limits (U5), planned road-widening lines (U9), FAR bonus above 0 % (the option exists in `Options`; the UI leaves it at 0 unless M6 finishes early).
