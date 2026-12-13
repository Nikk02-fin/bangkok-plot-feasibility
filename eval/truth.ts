// Ground truth for eval/questions.json, from the app's own engine: compute() for whole plots, and the engine
// functions compute() calls (src/engine/limits.ts) where a question fixes the floor area. Cross-checked against the
// verifier's hand-made fixture tests/fixtures/worked-example.json where a case matches. Read-only on src and tests.
import { compute, type AppInput, type Result } from '../src/compute';
import { DEFAULT_OPTIONS, EXTRA_LARGE_M2, HIGH_RISE_M } from '../src/engine/assumptions';
import { openSpaceMin, parkingMin, skyPlaneHeightM } from '../src/engine/limits';
import { rule } from '../src/engine/rules';
import type { Options } from '../src/engine/types';
import fixture from '../tests/fixtures/worked-example.json';

// Same projection constants as tests/compute/compute.test.ts: local metres around ORIGIN to lng/lat.
const ORIGIN: [number, number] = [100.5724, 13.7363];
const KX = 111320 * Math.cos((ORIGIN[1] * Math.PI) / 180);
const KY = 110574;
const rect = (w: number, d: number): [number, number][] =>
  ([[0, 0], [w, 0], [w, d], [0, d]] as [number, number][]).map(([x, y]) => [ORIGIN[0] + x / KX, ORIGIN[1] + y / KY]);

/** A rectangular plot, `w` m along the road (edge 0), `d` m deep, on a road of right-of-way `roadW`. */
function run(w: number, d: number, roadW: number | null, opts: Partial<Options> = {}): Result {
  const input: AppInput = {
    ringLngLat: rect(w, d), frontageEdge: 0, roadWidthM: roadW, type: 'condo', withinStation500m: false,
    options: { ...DEFAULT_OPTIONS, ...opts }, chosenClass: 'auto',
  };
  return compute(input);
}

/** May a building of this floor area and roof-deck height stand here, on the class and road tests alone? */
function classAllows(r: Result, gfaM2: number, roofDeckM: number): 'yes' | 'no' {
  const high = roofDeckM >= HIGH_RISE_M || gfaM2 >= EXTRA_LARGE_M2;
  const c = r.limits[high ? 1 : 0];
  return c.allowed && gfaM2 <= c.maxGfaM2 ? 'yes' : 'no';
}

function caseOf(id: string): Record<string, { value: unknown }> {
  const c = fixture.cases.find((k) => k.id === id);
  if (!c) throw new Error(`fixture case ${id} missing`);
  return c.expect as Record<string, { value: unknown }>;
}

export type Truth = string | number | null | Record<string, number>;

/** Every question's truth, keyed by the question's `key` in eval/questions.json, with the engine field it came from. */
export function truths(): Record<string, { value: Truth; from: string; check?: string }> {
  const out: Record<string, { value: Truth; from: string; check?: string }> = {};

  // A1: every bonus at its cap (retention far above the cap), as a ratio of plot area.
  const a1 = run(40, 50, 20, { retentionM3: 10000 });
  out.A1 = { value: a1.chosen!.maxGfaM2 / a1.plotAreaM2, from: 'compute().chosen.maxGfaM2 / plotAreaM2, retention 10,000 m³ (capped by plan.bonus.cap)' };

  // B1: the 23 m high-rise line on an 8 m road. B2: the 30,000 m² line on a 12 m road.
  const b1 = run(40, 60, 8);
  out.B1a = { value: classAllows(b1, 9000, 23.0), from: 'compute().limits: 23.00 m is high class; limits[1].allowed' };
  out.B1b = { value: classAllows(b1, 9000, 22.99), from: 'compute().limits: 22.99 m is low class; 9,000 <= limits[0].maxGfaM2' };
  const b2 = run(50, 100, 12);
  out.B2a = { value: classAllows(b2, 30000, 30), from: 'compute().limits[1].maxGfaM2 (mr33.road18 cap)' };
  out.B2b = { value: classAllows(b2, 30001, 30), from: 'compute().limits[1].maxGfaM2 (mr33.road18 cap)' };

  // B3: per-unit parking starts at 60 m² units. B4: the large-building line at 2,000 m².
  const b3 = run(25, 40, 12);
  out.B3a = { value: parkingMin(b3.engine, 4000, 0).spaces, from: 'parkingMin(engine, 4,000 m², 0 units of 60 m²+)' };
  out.B3b = { value: parkingMin(b3.engine, 4000, 40).spaces, from: 'parkingMin(engine, 4,000 m², 40 units of 60 m²+)' };
  out.B4a = { value: parkingMin(b3.engine, 2000, 10).spaces, from: 'parkingMin(engine, 2,000 m², 10 units)' };
  out.B4b = { value: parkingMin(b3.engine, 2001, 10).spaces, from: 'parkingMin(engine, 2,001 m², 10 units)' };

  // R: the rainwater-retention bonus line (1 m³ per 50 m² of plot) and its proportional part.
  out.Ra = { value: run(40, 50, 20, { retentionM3: 39 }).chosen!.maxGfaM2, from: 'compute().chosen.maxGfaM2, retention 39 m³' };
  out.Rb = { value: run(40, 50, 20, { retentionM3: 40 }).chosen!.maxGfaM2, from: 'compute().chosen.maxGfaM2, retention 40 m³' };
  out.C2 = { value: run(40, 50, 20, { retentionM3: 80 }).chosen!.maxGfaM2, from: 'compute().chosen.maxGfaM2, retention 80 m³' };

  // C1: one plot, three numbers at the maximum floor area.
  const c1 = run(50, 50, 12);
  const g = c1.chosen!.maxGfaM2;
  out.C1 = {
    value: { max_floor_area_m2: g, open_space_m2: openSpaceMin(c1.engine, g).m2, parking_spaces: parkingMin(c1.engine, g, 150).spaces },
    from: 'compute().chosen.maxGfaM2; openSpaceMin(engine, gfa).m2; parkingMin(engine, gfa, 150).spaces',
  };

  // D1: the sky plane against the road setback, height to the highest point (rooftop rooms included).
  const d1 = run(30, 40, 6);
  const sky = rule('bma.skyplane').value;
  const dSky = 19 / sky - 6;
  if (skyPlaneHeightM(dSky, 6) !== 19) throw new Error('sky plane inverse');
  out.D1 = { value: Math.max(d1.limits[0].setbackRoadM, dSky), from: 'max(compute().limits[0].setbackRoadM, d with skyPlaneHeightM(d, 6) = 19)' };

  // D2: height at the rear wall of the worked-example plot, W = 16 m, high-rise.
  const d2 = run(40, 60, 16);
  out.D2 = {
    value: skyPlaneHeightM(60 - d2.limits[1].setbackNeighbourM, 16),
    from: 'skyPlaneHeightM(60 - compute().limits[1].setbackNeighbourM, 16)',
    check: `fixture w16 height_rear_line_m = ${String(caseOf('w16').height_rear_line_m!.value)}`,
  };

  // E1: no high-rise or extra-large on an 8 m road. E2: no car park of 15+ spaces on a road under 6 m.
  out.E1 = { value: run(50, 60, 8).chosen!.maxGfaM2, from: 'compute().chosen.maxGfaM2 (bma.xl, low class)', check: `fixture w8 max_gfa_m2 = ${String(caseOf('w8').max_gfa_m2!.value)}` };
  out.E2 = { value: run(20, 50, 5).chosen!.maxGfaM2, from: 'compute().chosen.maxGfaM2 (bma.park15road6)' };

  // F1: open space base (plot, not largest floor). F2: blank wall over 15 m.
  out.F1 = { value: openSpaceMin(run(40, 50, 12).engine, 6000).m2, from: 'openSpaceMin(engine, 6,000 m²).m2' };
  out.F2 = { value: run(40, 60, 12, { openingsOnAllSides: false }).limits[0].setbackNeighbourM, from: 'compute().limits[0].setbackNeighbourM, openingsOnAllSides false (bma.blank55)' };

  // G1: no plaza bonus for a condo; only the retention bonus is open, and none is claimed.
  out.G1 = { value: run(40, 50, 20).chosen!.maxGfaM2, from: 'compute().chosen.maxGfaM2, no bonus' };

  // H1: road width unknown. The engine flags it and falls back to the strict low class.
  const h1 = run(40, 50, null);
  if (!h1.problems.includes('no-road-width')) throw new Error('H1: engine did not flag the missing road width');
  out.H1 = {
    value: null,
    from: `compute().problems includes no-road-width; strict fallback limits[0].maxGfaM2 = ${h1.limits[0].maxGfaM2}; at W = 12 m chosen.maxGfaM2 = ${run(40, 50, 12).chosen!.maxGfaM2}`,
  };
  return out;
}
