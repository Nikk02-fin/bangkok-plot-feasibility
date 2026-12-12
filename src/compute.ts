// compute(input): the only entry the UI calls. Pure: no DOM, no state, never throws, never returns NaN.
// Outline (lng/lat) -> local metres -> normalised ring -> engine limits -> envelope for the chosen class -> mesh.
// Designs arrive in M5 (designs: [], noBuilding: null until then).
import type { Design, NoBuilding } from './designs/types';
import { autoClass, classLimits, inputProblems, ruleRows, validRoad } from './engine/limits';
import type { BuildingType, ClassLimits, EngineInput, InputProblem, Options, RuleRow, SizeClass } from './engine/types';
import { buildEnvelope, type Envelope, type PlotGeom } from './geo/envelope';
import { envelopeMesh, type EnvelopeMesh } from './geo/mesh';
import { areaM2, normalise, toLocal, type NormaliseError, type Pt, type Ring } from './geo/project';
import { zoneCheck, type ZoneCheck } from './site/zone';

export interface AppInput {
  ringLngLat: [number, number][];
  /** Index of the edge that faces the road, in ringLngLat's own order (edge i runs from point i to i + 1). */
  frontageEdge: number | null;
  roadWidthM: number | null;
  type: BuildingType;
  withinStation500m: boolean;
  options: Options;
  chosenClass: 'auto' | SizeClass;
  /** Sale assumptions (not law): sellable share of gross floor area and average unit size, each optional;
   *  absent means the stated default (src/designs/answers.ts SALE_DEFAULTS). */
  sale?: { efficiencyPct?: number; avgUnitM2?: number };
}

export type Problem = InputProblem | NormaliseError;

export interface Result {
  problems: Problem[];
  plotAreaM2: number;
  zone: ZoneCheck;
  limits: [ClassLimits, ClassLimits];
  rows: RuleRow[];
  envelope: Envelope | null;
  designs: Design[];
  noBuilding: NoBuilding | null;
  /** True when the envelope on screen is carried over from the last valid outline (set by the store, never here). */
  lastValid: boolean;
  /** The class the envelope is drawn for: the user's pick, or for 'auto' the allowed class with more floor area. */
  chosen: ClassLimits | null;
  frontageM: number | null;
  /** Normalised plot in local metres, with the frontage mapped onto it. Null when the outline is broken. */
  plot: PlotGeom | null;
  origin: [number, number] | null;
  mesh: EnvelopeMesh | null;
}

const same = (a: Pt, b: Pt) => a[0] === b[0] && a[1] === b[1];
/**
 * Plot area to 0.01 m2. The lng/lat round trip leaves about 1e-8 m2 of floating error, and the engine floors
 * allowances to whole square metres, so 2,399.99999999 m2 would lose a square metre of floor area. No survey is
 * finer than a square centimetre.
 */
const roundArea = (a: number) => Math.round(a * 100) / 100;

/** The normalised ring's edge that is the input's frontage edge, found by its end points; null if it collapsed. */
function mapFrontage(local: Ring, edge: number | null, ring: Ring): number | null {
  if (edge === null || !Number.isInteger(edge) || edge < 0 || edge >= local.length) return null;
  const a = local[edge]!;
  const b = local[(edge + 1) % local.length]!;
  if (same(a, b)) return null;
  for (let j = 0; j < ring.length; j++) {
    const p = ring[j]!, q = ring[(j + 1) % ring.length]!;
    if ((same(p, a) && same(q, b)) || (same(p, b) && same(q, a))) return j;
  }
  return null;
}

export function compute(input: AppInput): Result {
  const zone = zoneCheck(input.ringLngLat);
  const { ring: local, origin } = toLocal(input.ringLngLat);
  const norm = normalise(local);
  const geomError = 'error' in norm ? norm.error : null;
  const ring = 'ring' in norm ? norm.ring : null;
  const frontageEdge = ring ? mapFrontage(local, input.frontageEdge, ring) : null;
  const plotAreaM2 = ring ? roundArea(areaM2([[ring]])) : 0;
  let frontageM: number | null = null;
  if (ring && frontageEdge !== null) {
    const a = ring[frontageEdge]!, b = ring[(frontageEdge + 1) % ring.length]!;
    frontageM = Math.hypot(b[0] - a[0], b[1] - a[1]);
  }

  const engine: EngineInput = {
    plotAreaM2, roadWidthM: input.roadWidthM, frontageM,
    type: input.type, withinStation500m: input.withinStation500m, options: input.options,
  };
  const limits = classLimits(engine);
  const rows = ruleRows(engine);
  // With a broken outline the frontage means nothing yet: report the outline, and the road if it is missing.
  const inputs = inputProblems(engine).filter((p) => !geomError || (p !== 'no-frontage' && p !== 'frontage-under-12'));
  const problems: Problem[] = geomError ? [geomError, ...inputs] : inputs;

  const chosen = input.chosenClass === 'auto' ? autoClass(limits) : input.chosenClass === 'low' ? limits[0] : limits[1];
  const ready = ring !== null && frontageEdge !== null && validRoad(input.roadWidthM) && chosen.allowed;
  const plot: PlotGeom | null = ring && frontageEdge !== null && validRoad(input.roadWidthM)
    ? { ring, frontageEdge, roadWidthM: input.roadWidthM } : null;
  const envelope = ready && plot ? buildEnvelope(plot, chosen) : null;
  const mesh = envelope ? envelopeMesh(envelope, origin) : null;

  return {
    problems, plotAreaM2, zone, limits, rows, envelope, designs: [], noBuilding: null, lastValid: false,
    chosen, frontageM, plot, origin: ring ? origin : null, mesh,
  };
}
