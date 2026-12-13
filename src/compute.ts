// compute(input): the only entry the UI calls. Pure: no DOM, no state, never throws, never returns NaN.
// Outline (lng/lat) -> local metres -> normalised ring -> engine limits -> envelope for the chosen class -> mesh.
// Designs arrive in M5 (designs: [], noBuilding: null until then).
import { generateDesigns } from './designs/generate';
import type { Sale } from './designs/sale';
import type { AlsoConsidered, Design, NoBuilding } from './designs/types';
import { autoClass, classLimits, inputProblems, ruleRows, stripDepthM, validRoad, waterSetbackM } from './engine/limits';
import type { BuildingType, ClassLimits, EngineInput, InputProblem, Options, RuleRow, SizeClass } from './engine/types';
import { buildEnvelope, type Envelope, type PlotGeom } from './geo/envelope';
import { envelopeMesh, type EnvelopeMesh } from './geo/mesh';
import { stripOf } from './geo/strip';
import { areaM2, COLLINEAR_M, normalise, toLocal, type NormaliseError, type Pt, type Ring } from './geo/project';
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
  /** Edges (in ringLngLat's order) marked as facing a public waterway: wide is 10 m or wider (MR 55 ข้อ 42). */
  waterEdges?: { edge: number; wide: boolean }[];
  /** Planned right-of-way of the frontage road (Plan ข้อ 44), metres; absent or null when there is none. */
  plannedWidthM?: number | null;
  /** Rooftop structures above the roof deck, metres (assumption; default ROOFTOP_M). */
  rooftopM?: number;
  /** Sale assumptions (not law): sellable share of gross floor area for a high-rise and for a low-rise, and the
   *  average unit size, each optional; absent means the stated default (src/designs/sale.ts SALE_DEFAULTS). */
  sale?: Sale;
  /** Land price in baht per square wah (4 m²), for the land cost per sellable m²; absent or null: no line. */
  landPriceBahtPerSqWah?: number | null;
}

export type Problem = InputProblem | NormaliseError;

export interface Result {
  problems: Problem[];
  /** Title area of the plot. */
  plotAreaM2: number;
  /** Plot area used for FAR and the open-space percentages: the title area less the planned road strip,
   *  unless the strip is counted (Options.stripInPlotArea). */
  ratioPlotAreaM2: number;
  /** Area of the planned road strip inside the plot (Plan ข้อ 45), 0 when none. */
  stripAreaM2: number;
  /** The planned width the result was computed with (null when none). */
  plannedWidthM: number | null;
  /** The planned road strip as lng/lat rings (outer rings only), for the map. */
  stripLngLat: [number, number][][];
  zone: ZoneCheck;
  limits: [ClassLimits, ClassLimits];
  rows: RuleRow[];
  envelope: Envelope | null;
  designs: Design[];
  /** Options the generator tried that lost, each with the reason. */
  alsoConsidered: AlsoConsidered[];
  noBuilding: NoBuilding | null;
  /** True when the envelope on screen is carried over from the last valid outline (set by the store, never here). */
  lastValid: boolean;
  /** The class the envelope is drawn for: the user's pick, or for 'auto' the allowed class with more floor area. */
  chosen: ClassLimits | null;
  /** The engine's input for this result (the ratio plot area, the frontage length, the options). */
  engine: EngineInput;
  frontageM: number | null;
  /** Normalised plot in local metres, with the frontage mapped onto it. Null when the outline is broken. */
  plot: PlotGeom | null;
  origin: [number, number] | null;
  mesh: EnvelopeMesh | null;
  /** [low, high]: each class's allowed space as a mesh, so the 3D can show the class of the design on screen. */
  meshes: [EnvelopeMesh | null, EnvelopeMesh | null];
  /** [low, high]: each class's allowed space. */
  envelopes: [Envelope | null, Envelope | null];
}

const same = (a: Pt, b: Pt) => a[0] === b[0] && a[1] === b[1];
/** Local metres back to lng/lat, the inverse of toLocal for its origin. */
export function toLngLat(ring: Ring, origin: [number, number]): [number, number][] {
  const kx = 111320 * Math.cos((origin[1] * Math.PI) / 180);
  return ring.map(([x, y]) => [origin[0] + x / kx, origin[1] + y / 110574]);
}
/**
 * Plot areas to the nearest whole square metre, so every product on screen reproduces from the numbers shown
 * beside it (8 : 1 x 1,110 m² = 8,880 m²; a 3 m strip on a 30 m edge is 90 m²). Coordinates carry about 1 cm, which
 * moves a 30 m edge's strip by about 0.03 m², so anything finer than a whole square metre is noise.
 */
const wholeM2 = (a: number) => Math.max(0, Math.round(a));

/** The normalised ring's edge that is the input's frontage edge, found by its end points; null if it collapsed. */
function mapFrontage(local: Ring, edge: number | null, ring: Ring): number | null {
  if (edge === null || !Number.isInteger(edge) || edge < 0 || edge >= local.length) return null;
  const a = local[edge]!;
  const b = local[(edge + 1) % local.length]!;
  if (same(a, b)) return null;
  // The normalised edge that holds the input edge: the same edge, or the straight side it is a piece of.
  const on = (p: Pt, q: Pt, x: Pt) => {
    const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy);
    if (L === 0) return false;
    const along = ((x[0] - p[0]) * dx + (x[1] - p[1]) * dy) / L;
    const off = Math.abs((x[0] - p[0]) * dy - (x[1] - p[1]) * dx) / L;
    return off <= COLLINEAR_M && along >= -COLLINEAR_M && along <= L + COLLINEAR_M;
  };
  for (let j = 0; j < ring.length; j++) {
    const p = ring[j]!, q = ring[(j + 1) % ring.length]!;
    if (on(p, q, a) && on(p, q, b)) return j;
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
  const plotAreaM2 = ring ? wholeM2(areaM2([[ring]])) : 0;
  let frontageM: number | null = null;
  if (ring && frontageEdge !== null) {
    const a = ring[frontageEdge]!, b = ring[(frontageEdge + 1) % ring.length]!;
    // To the millimetre: the lng/lat round trip leaves 12.00 m as 11.9999999996 m, which a 12 m test would fail.
    frontageM = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) * 1000) / 1000;
  }

  // Water edges, mapped onto the normalised ring like the frontage; the road edge is never one.
  const water = ring ? (input.waterEdges ?? []).map((w) => ({ edge: mapFrontage(local, w.edge, ring), wide: w.wide })).filter((w) => w.edge !== null && w.edge !== frontageEdge) : [];
  const edgeMinM = ring && water.length ? ring.map((_, k) => Math.max(0, ...water.filter((w) => w.edge === k).map((w) => waterSetbackM(input, w.wide)))) : undefined;
  const plannedWidthM = input.plannedWidthM ?? null;
  const strip = input.options.disabledRules.includes('plan.roadstrip') ? 0 : stripDepthM(input.roadWidthM, plannedWidthM);
  const stripPoly = ring && frontageEdge !== null && strip > 0 ? stripOf(ring, frontageEdge, strip) : [];
  const stripAreaM2 = wholeM2(areaM2(stripPoly));
  const ratioPlotAreaM2 = input.options.stripInPlotArea ? plotAreaM2 : Math.max(0, plotAreaM2 - stripAreaM2);
  const engine: EngineInput = {
    plotAreaM2: ratioPlotAreaM2, titleAreaM2: plotAreaM2, roadWidthM: input.roadWidthM, plannedWidthM, frontageM, hasWaterEdge: water.length > 0,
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
    ? { ring, frontageEdge, roadWidthM: input.roadWidthM, ...(edgeMinM ? { edgeMinM } : {}) } : null;
  const envelope = ready && plot ? buildEnvelope(plot, chosen) : null;
  // Both classes' allowed spaces for the designs (the chosen one is reused).
  const envOf = (c: ClassLimits) => (plot && c.allowed ? (c === chosen && envelope ? envelope : buildEnvelope(plot, c)) : null);
  const envelopes: [Envelope | null, Envelope | null] = plot && ready ? [envOf(limits[0]), envOf(limits[1])] : [null, null];
  const set = plot && ready
    ? generateDesigns({ input, plot, ratioPlotAreaM2, limits, envelopes, engine, rows })
    : { designs: [], alsoConsidered: [], noBuilding: null };
  // The design that reaches the most floor area leads (the verdict names it); ties keep the generator's order.
  set.designs.sort((a, b) => b.gfaM2 - a.gfaM2);
  // With the sky plane switched off a high-rise has no height rule: its space is drawn flat at the tallest design.
  const topOf = (e: Envelope) => {
    if (e.skyPlane || e.capM !== null) return undefined;
    const hs = set.designs.filter((d) => d.sizeClass === e.sizeClass).map((d) => d.heightM);
    return hs.length ? Math.max(...hs) : 3 * input.options.floorToFloorM;
  };
  const mesh = envelope ? envelopeMesh(envelope, origin, topOf(envelope)) : null;
  const meshOf = (e: Envelope | null) => (e === null ? null : e === envelope ? mesh : envelopeMesh(e, origin, topOf(e)));

  return {
    problems, plotAreaM2, ratioPlotAreaM2, stripAreaM2, plannedWidthM, zone,
    stripLngLat: stripPoly.map((poly) => toLngLat(poly[0]!, origin)), limits, rows, envelope,
    designs: set.designs, alsoConsidered: set.alsoConsidered, noBuilding: set.noBuilding, lastValid: false,
    chosen, engine, frontageM, plot, origin: ring ? origin : null, mesh, meshes: [meshOf(envelopes[0]), meshOf(envelopes[1])], envelopes,
  };
}
