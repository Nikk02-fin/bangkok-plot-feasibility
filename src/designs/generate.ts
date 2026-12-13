// Three designs inside the allowed space, each a stack of whole floors with its parking placed:
//   Tower: a plate of at most 35 % of the plot at the back of the footprint, parking below ground.
//   Podium + tower: parking on the full plate above ground (capped by the open space), the tower above it.
//   Low-rise block: under 23 m on the full plate, parking below ground; on a road that rules out the high
//   class, a second low-rise with its parking on the lower floors takes the tower's place.
// Plus the options that lost, each with the reason. Pure; checkDesign (check.ts) checks every result
// independently of how it was made.
import type { AppInput } from '../compute';
import { PARKING_M2_PER_SPACE, ROOF_CORE_M2, ROOFTOP_M } from '../engine/assumptions';
import { openSpaceMin, permeableMin } from '../engine/limits';
import type { ClassLimits, EngineInput, RuleId, RuleRow, SizeClass } from '../engine/types';
import { type Envelope, type PlotGeom } from '../geo/envelope';
import { clipFromFrontage } from '../geo/plates';
import { areaM2, type MultiPoly } from '../geo/project';
import { parkingFor } from './parking';
import type { AlsoConsidered, Design, DesignId, DesignSet, Floor, FloorUse, NoBuilding } from './types';

/** A tower's floor plate as a share of the plot (outside any planned road strip). */
export const TOWER_PLATE_SHARE = 0.35;
const AREA_TOL_M2 = 1e-3;
const CUT_TOL_M2 = 1e-4;
const MAX_FLOORS = 200;

export interface Ctx {
  input: AppInput;
  plot: PlotGeom;
  ratioPlotAreaM2: number;
  limits: [ClassLimits, ClassLimits];
  /** [low, high]: each class's allowed space, null when that class is not allowed or has no road yet. */
  envelopes: [Envelope | null, Envelope | null];
  /** Engine input with the plot area used for ratios. */
  engine: EngineInput;
  rows: RuleRow[];
}

const whole = (a: number) => Math.floor(a + AREA_TOL_M2);
const caches = new WeakMap<Ctx, Map<string, MultiPoly>>();
function cached(ctx: Ctx, key: string, make: () => MultiPoly): MultiPoly {
  let c = caches.get(ctx);
  if (!c) { c = new Map(); caches.set(ctx, c); }
  let v = c.get(key);
  if (!v) { v = make(); c.set(key, v); }
  return v;
}
const round3 = (x: number) => Math.round(x * 1000) / 1000;

function dRange(env: Envelope, mp: MultiPoly): [number, number] {
  let lo = Infinity, hi = -Infinity;
  for (const poly of mp) for (const ring of poly) for (const p of ring) { const d = env.dAt(p); lo = Math.min(lo, d); hi = Math.max(hi, d); }
  return [lo, hi];
}

/** The back part of `mp` (furthest from the road) with an area of at most `capM2`. */
export function cutFront(env: Envelope, mp: MultiPoly, capM2: number): MultiPoly {
  if (capM2 <= 0 || mp.length === 0) return [];
  if (areaM2(mp) <= capM2 + AREA_TOL_M2) return mp;
  // Bisect until the cut is within CUT_TOL_M2 under the cap, so a whole-m² cap reads back as itself (whole()):
  // 18 fixed steps left it up to a few hundredths short, and a 1,756 m² plate showed as 1,755.
  let [lo, hi] = dRange(env, mp);
  let best = clipFromFrontage(env, mp, hi);
  for (let k = 0; k < 48; k++) {
    const mid = (lo + hi) / 2;
    const cut = clipFromFrontage(env, mp, mid);
    const a = areaM2(cut);
    if (a > capM2) lo = mid;
    else { hi = mid; best = cut; if (capM2 - a < CUT_TOL_M2) break; }
  }
  return best;
}

/** Rooftop structures of `rooftopM` fit on this plate under the sky plane (BMA ข้อ 5 (7), recheck R3). */
export function rooftopFits(env: Envelope, plate: MultiPoly, topM: number, rooftopM: number): boolean {
  return areaM2(clipFromFrontage(env, plate, env.dFor(topM + rooftopM))) >= ROOF_CORE_M2;
}

interface StackSpec { fromLevel: number; needM2: number; f2f: number; use: FloorUse; plate(topM: number): MultiPoly; exact: boolean }

/** Whole floors upward from `fromLevel` until `needM2` is placed or the plate runs out. */
function stackUp(env: Envelope, s: StackSpec): Floor[] {
  const out: Floor[] = [];
  let need = s.needM2;
  for (let level = s.fromLevel; need > 0 && level < s.fromLevel + MAX_FLOORS; level++) {
    const top = round3(level * s.f2f);
    const p = s.plate(top);
    const a = whole(areaM2(p));
    if (a <= 0) break;
    const take = Math.min(a, need);
    // A part floor's plate is cut to its area only when the plate is kept (the final pass of a shown design).
    out.push({ index: 0, level, bottomM: round3((level - 1) * s.f2f), topM: top, plate: take < a && s.exact ? cutFront(env, p, take) : p, areaM2: take, use: s.use });
    need -= take;
  }
  return out;
}

/** Basement floors under `fp` (the footprint, or its back part), as many as `needM2` takes. */
function basements(env: Envelope, fp: MultiPoly, needM2: number, f2f: number, exact: boolean): Floor[] {
  const full = whole(areaM2(fp));
  if (full <= 0) return [];
  const out: Floor[] = [];
  let need = needM2;
  for (let k = 1; need > 0 && k <= 20; k++) {
    const take = Math.min(full, need);
    out.push({ index: 0, level: -k, bottomM: round3(-k * f2f), topM: round3(-(k - 1) * f2f), plate: take < full && exact ? cutFront(env, fp, take) : fp, areaM2: take, use: 'parking' });
    need -= take;
  }
  return out;
}

interface Shape { id: DesignId; name: string; sizeClass: SizeClass; placement: 'basement' | 'podium'; platesFor: 'tower' | 'full'; shown?: boolean }

function build(ctx: Ctx, env: Envelope, limits: ClassLimits, shape: Shape): Design | null {
  const i = ctx.input;
  const f2f = i.options.floorToFloorM;
  const use: FloorUse = i.type === 'condo' ? 'residential' : 'office';
  const cap = limits.maxGfaM2;
  const maxCover = Math.max(0, ctx.ratioPlotAreaM2 - openSpaceMin(ctx.engine, cap).m2);
  // Every plate is the footprint cut from the road side: by the sky plane at its height, and by the cover
  // limit (or the tower's share). Cutting the footprint once by the limit and then by the sky plane per floor
  // gives the same plate as cutting each floor's plate by the limit, at one clip a floor.
  const capFp = cached(ctx, `${shape.sizeClass}:cover:${maxCover}`, () => cutFront(env, env.footprint, maxCover));
  const towerFp = cached(ctx, `${shape.sizeClass}:tower:${maxCover}`, () => cutFront(env, env.footprint, Math.min(Math.round(ctx.ratioPlotAreaM2 * TOWER_PLATE_SHARE), maxCover)));
  const under = (fp: MultiPoly) => (top: number) => (env.capM !== null && top >= env.capM ? [] : clipFromFrontage(env, fp, env.dFor(top)));
  const fullPlate = under(capFp);
  const upperPlate = shape.platesFor === 'tower' ? under(towerFp) : fullPlate;
  // Basements stay off enough ground for the planted, permeable share of the open space (Plan ข้อ 17 para 3
  // (2)): the soil left is the plot less the larger of the building's cover and the basement.
  const cover = areaM2(upperPlate(f2f));
  const basementCap = Math.max(cover, ctx.ratioPlotAreaM2 - permeableMin(ctx.engine, ctx.ratioPlotAreaM2 - cover, cap).m2);
  const basementFp = cached(ctx, `${shape.sizeClass}:${shape.platesFor}:basement:${basementCap}`, () => cutFront(env, env.footprint, basementCap));
  const rooftopM = i.rooftopM ?? ROOFTOP_M;
  const counts = i.options.parkingCountsInFar;

  let target = cap;
  let floors: Floor[] = [];
  let spaces = 0;
  let exact = false;
  // The height the parking is counted for: a building of 15 m and more with over 1,000 m² is a large building
  // (BMA ข้อ 5 (101)) and parks 1 per 120 m²; the height is known only once the floors are stacked.
  let parkHeightM = 0;
  for (let pass = 0; pass < 6; pass++) {
    spaces = parkingFor(ctx.engine, target, shape.sizeClass, i.sale, parkHeightM).spaces;
    const parkingM2 = spaces * PARKING_M2_PER_SPACE;
    const homesM2 = counts ? target - parkingM2 : target;
    if (homesM2 <= 0) return null;
    let parking: Floor[];
    let above: Floor[];
    if (shape.placement === 'basement') {
      parking = basements(env, basementFp, parkingM2, f2f, exact);
      above = stackUp(env, { fromLevel: 1, needM2: homesM2, f2f, use, plate: upperPlate, exact });
    } else {
      parking = stackUp(env, { fromLevel: 1, needM2: parkingM2, f2f, use: 'parking', plate: fullPlate, exact });
      const next = (parking.at(-1)?.level ?? 0) + 1;
      above = stackUp(env, { fromLevel: next, needM2: homesM2, f2f, use, plate: upperPlate, exact });
    }
    if (parking.reduce((s, f) => s + f.areaM2, 0) < parkingM2) return null; // the parking does not fit
    // Rooftop structures stay under the sky plane: drop top floors until they fit.
    while (above.length && !rooftopFits(env, above.at(-1)!.plate, above.at(-1)!.topM, rooftopM)) above.pop();
    if (above.length === 0) return null;
    if (shape.placement === 'basement' && above[0]!.level === 1) above[0]!.use = 'lobby';
    floors = [...parking.sort((a, b) => a.level - b.level), ...above];
    const gfa = floors.reduce((s, f) => s + (counts || f.use !== 'parking' ? f.areaM2 : 0), 0);
    const reached = above.at(-1)!.topM;
    // Taller than the parking was counted for, and now a large building: count again for this height.
    if (parkingFor(ctx.engine, gfa, shape.sizeClass, i.sale, Math.max(reached, parkHeightM)).spaces > spaces) { parkHeightM = Math.max(reached, parkHeightM); exact = false; continue; }
    // Height ran out before the cap: the smaller building needs less parking; settle it. Then one more pass
    // with part floors cut to size, for a design that is shown.
    const settled = gfa >= target || parkingFor(ctx.engine, gfa, shape.sizeClass, i.sale, parkHeightM).spaces >= spaces;
    if (settled && (exact || shape.shown === false)) break;
    if (settled) exact = true; else target = gfa;
  }
  floors.forEach((f, k) => { f.index = k; });
  const above = floors.filter((f) => f.level > 0);
  const gfaM2 = floors.reduce((s, f) => s + (counts || f.use !== 'parking' ? f.areaM2 : 0), 0);
  const parkingAreaM2 = floors.filter((f) => f.use === 'parking').reduce((s, f) => s + f.areaM2, 0);
  return {
    id: shape.id, name: shape.name, sizeClass: shape.sizeClass, floors, gfaM2,
    coverageM2: Math.max(0, ...above.map((f) => f.areaM2)), heightM: above.at(-1)?.topM ?? 0, rooftopM,
    units: parkingFor(ctx.engine, gfaM2, shape.sizeClass, i.sale, above.at(-1)?.topM ?? 0).units,
    parking: { placement: shape.placement, spaces, areaM2: parkingAreaM2 },
  };
}

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

export function generateDesigns(ctx: Ctx): DesignSet {
  const [low, high] = ctx.limits;
  const [envLow, envHigh] = ctx.envelopes;
  const label = (id: RuleId | null) => (id ? ctx.rows.find((r) => r.id === id)?.label ?? id : 'a rule');
  const designs: Design[] = [];
  const also: AlsoConsidered[] = [];
  const highOk = high.allowed && high.maxGfaM2 > 0 && envHigh !== null;
  const lowOk = low.allowed && low.maxGfaM2 > 0 && envLow !== null;

  let tower: Design | null = null;
  if (highOk) {
    tower = build(ctx, envHigh, high, { id: 'tower', name: 'Tower', sizeClass: 'high', placement: 'basement', platesFor: 'tower' });
    const podium = build(ctx, envHigh, high, { id: 'podium-tower', name: 'Podium + tower', sizeClass: 'high', placement: 'podium', platesFor: 'tower' });
    if (tower) designs.push(tower); else also.push({ id: 'tower', name: 'Tower', lostBecause: 'Does not fit: basements or floors outside the allowed space.', rule: 'bma.skyplane' });
    if (podium) designs.push(podium); else also.push({ id: 'podium-tower', name: 'Podium + tower', lostBecause: 'Does not fit: the parking podium breaks the open-space minimum.', rule: 'plan.osr' });
  } else {
    const why = high.blockedBy ? `Not allowed: ${label(high.blockedBy).toLowerCase()} (${ctx.rows.find((r) => r.id === high.blockedBy)?.value ?? ''}).` : 'No allowed space for a high-rise.';
    also.push({ id: 'tower', name: 'Tower', lostBecause: why, rule: high.blockedBy });
    also.push({ id: 'podium-tower', name: 'Podium + tower', lostBecause: why, rule: high.blockedBy });
  }

  if (lowOk) {
    const lowB = build(ctx, envLow, low, { id: 'low-rise', name: 'Low-rise block', sizeClass: 'low', placement: 'basement', platesFor: 'full' });
    const lowP = build(ctx, envLow, low, { id: 'low-rise-podium', name: 'Low-rise on a parking podium', sizeClass: 'low', placement: 'podium', platesFor: 'full', shown: !highOk });
    if (lowB) designs.push(lowB);
    if (!highOk && lowP) designs.push(lowP);
    else if (lowP && lowB) {
      const podiumFloors = lowP.floors.filter((f) => f.use === 'parking').length;
      also.push({
        id: 'low-rise-podium', name: 'Low-rise on a parking podium', rule: 'bma.highrise',
        lostBecause: lowP.gfaM2 < lowB.gfaM2
          ? `${fmt(lowB.gfaM2 - lowP.gfaM2)} m² less than the low-rise block: parking takes ${podiumFloors} of the floors under 23 m.`
          : 'Same floor area as the low-rise block, with parking on lower floors in place of homes.',
      });
    }
  }

  if (highOk && envHigh && tower) {
    const slab = build(ctx, envHigh, high, { id: 'tower', name: 'Slab', sizeClass: 'high', placement: 'basement', platesFor: 'full', shown: false });
    if (slab) also.push({
      id: 'slab', name: 'Slab on the full plate', rule: null,
      lostBecause: `${fmt(slab.gfaM2)} m² in ${slab.floors.filter((f) => f.level > 0).length} floors, as the tower; ${fmt(slab.coverageM2)} m² of ground covered against ${fmt(tower.coverageM2)} m²: less open, planted ground and a longer street wall.`,
    });
  }

  let noBuilding: NoBuilding | null = null;
  if (designs.length === 0) {
    const env = envLow ?? envHigh;
    if (!env || areaM2(env.footprint) <= AREA_TOL_M2) {
      const c = low.allowed ? low : high;
      const blockedBy = c.setbackNeighbourRule ?? c.setbackRoadRule ?? 'bma.openings3';
      noBuilding = { none: true, blockedBy, reason: `The setbacks, ${c.setbackRoadM} m from the road and ${c.setbackNeighbourM} m from the other edges, leave no ground to build on.` };
    } else if (low.maxGfaM2 <= 0) {
      noBuilding = { none: true, blockedBy: low.gfaBinding, reason: `No floor area is allowed here: ${label(low.gfaBinding)}.` };
    } else {
      noBuilding = { none: true, blockedBy: 'bma.skyplane', reason: 'No floor and its parking fit under the sky plane on this plot.' };
    }
  }
  return { designs, alsoConsidered: also, noBuilding };
}
