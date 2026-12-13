// Pure rule engine for zone ย.10. Every threshold is read from data/rules/y10.json.
// Where rules overlap the strictest applies (docs/research/rules.md C1 to C4).
import { MAX_ROAD_M, PARKING_M2_PER_SPACE, UNDER_EXTRA_LARGE_M2 } from './assumptions';
import { bonusM2, retentionBonus } from './bonus';
import { param, rule, RULES } from './rules';
import type { ClassLimits, EngineInput, InputProblem, RuleId, RuleRow } from './types';

/** Definitions of the size classes. They cannot be switched off. */
export const FIXED_RULES: readonly RuleId[] = ['bma.highrise', 'bma.xl'];
/**
 * Rules that stay on whatever the switches say. Empty: the sky plane was locked in the M8 review, then unlocked by
 * the candidate's call; with it off the allowed space is drawn flat up to the tallest design (src/compute.ts).
 */
export const LOCKED_RULES: readonly RuleId[] = [];

const EPS = 1e-9;
/** Whole square metres or spaces, rounded up: a requirement is never rounded in the owner's favour. */
const ceilWhole = (x: number) => Math.max(0, Math.ceil(x - EPS));
/** Whole square metres, rounded down: an allowance is never rounded in the owner's favour. */
const floorWhole = (x: number) => Math.max(0, Math.floor(x + EPS));

export function isOn(i: EngineInput, id: RuleId): boolean {
  return FIXED_RULES.includes(id) || LOCKED_RULES.includes(id) || !i.options.disabledRules.includes(id);
}

export function validRoad(w: number | null): w is number {
  return w !== null && Number.isFinite(w) && w > 0 && w <= MAX_ROAD_M;
}

function validFrontage(f: number | null): f is number {
  return f !== null && Number.isFinite(f) && f > 0;
}

function safeArea(a: number): number {
  return Number.isFinite(a) && a > 0 ? a : 0;
}

export function inputProblems(i: EngineInput): InputProblem[] {
  const out: InputProblem[] = [];
  if (i.roadWidthM === null) out.push('no-road-width');
  else if (!validRoad(i.roadWidthM)) out.push('bad-road-width');
  if (!validFrontage(i.frontageM)) out.push('no-frontage');
  else if (i.frontageM < param('mr33.road10', 'frontageM')) out.push('frontage-under-12');
  return out;
}

export function skyPlaneHeightM(distFromRoadBoundaryM: number, roadWidthM: number): number {
  return rule('bma.skyplane').value * (distFromRoadBoundaryM + roadWidthM);
}

interface Setback { m: number; rule: RuleId | null }

/**
 * Planned road widening (Plan ข้อ 36, 45): the strip between today's road edge and the planned right-of-way
 * line, half the widening each side of the existing centre line (the plan does not say; stricter reading).
 */
export function stripDepthM(roadWidthM: number | null, plannedWidthM: number | null | undefined): number {
  if (!validRoad(roadWidthM) || plannedWidthM === null || plannedWidthM === undefined || !Number.isFinite(plannedWidthM)) return 0;
  return plannedWidthM > roadWidthM ? (plannedWidthM - roadWidthM) / 2 : 0;
}

/** The width the road setback rule is read at: the planned width on a widened road (ข้อ 36), else today's. */
function setbackWidth(i: EngineInput): number | null {
  return isOn(i, 'plan.roadline') && stripDepthM(i.roadWidthM, i.plannedWidthM) > 0 ? i.plannedWidthM! : i.roadWidthM;
}

/** MR 55 ข้อ 42: the distance an edge facing a public waterway keeps from the water, 0 when switched off. */
export function waterSetbackM(i: Pick<EngineInput, 'options'>, wide: boolean): number {
  if (i.options.disabledRules.includes('mr55.water')) return 0;
  return wide ? param('mr55.water', 'wideSetbackM') : rule('mr55.water').value;
}

/** BMA ข้อ 50 para 2: road-edge setback from the road boundary, by right-of-way. */
function bmaRoadSetback(i: EngineInput): Setback {
  const ws = setbackWidth(i);
  const w = validRoad(ws) ? ws : 0; // unknown road: centre line at the boundary, strictest
  const pct = rule('bma.road10pct');
  let id: RuleId;
  let m: number;
  if (w < param('bma.road10pct', 'minRoadM')) { id = 'bma.road6c'; m = Math.max(0, rule(id).value - w / 2); }
  else if (w <= param('bma.road10pct', 'maxRoadM')) { id = pct.id; m = w * pct.value; }
  else { id = 'bma.road2m'; m = rule(id).value; }
  return isOn(i, id) ? { m, rule: id } : { m: 0, rule: null };
}

/** BMA ข้อ 54 (openings) or ข้อ 55 (blank wall). The whole-building value is the upper band, the stricter. */
function bmaNeighbourSetback(i: EngineInput): Setback {
  const id = i.options.openingsOnAllSides ? 'bma.openings3' : 'bma.blank55';
  return isOn(i, id) ? { m: rule(id).value, rule: id } : { m: 0, rule: null };
}

function stricter(a: Setback, b: Setback): Setback {
  return b.m >= a.m && b.rule ? b : a;
}

/** FAR allowance, plus the retention bonus (Plan ข้อ 55) under the cap on all bonuses (ข้อ 57). */
export function farCapM2(i: EngineInput): number {
  const base = floorWhole(safeArea(i.plotAreaM2) * rule('plan.far').value);
  return base + bonusM2(base, farBonus(i).pct);
}

/** The bonus share this input earns, 0 when the bonus rule is off. */
export function farBonus(i: EngineInput): { pct: number; capped: boolean } {
  if (!isOn(i, 'plan.bonus.retention')) return { pct: 0, capped: false };
  return retentionBonus(i.options.retentionM3, i.titleAreaM2 ?? i.plotAreaM2, isOn(i, 'plan.bonus.cap') ? rule('plan.bonus.cap').value : Number.POSITIVE_INFINITY);
}

function pickCap(caps: { id: RuleId; m2: number }[]): { id: RuleId; m2: number } {
  let best = caps[0]!;
  for (const c of caps) if (c.m2 < best.m2) best = c;
  return best;
}

/**
 * BKK ข้อ 90: on a road under 6 m no car park of 15 or more spaces, so the floor area stops where the minimum
 * parking would reach 15. Parking only grows with floor area, so a binary search finds the largest such area.
 */
function park15Cap(i: EngineInput, capM2: number): number | null {
  const w = validRoad(i.roadWidthM) ? i.roadWidthM : 0;
  if (!isOn(i, 'bma.park15road6') || w >= rule('bma.park15road6').value) return null;
  const limit = param('bma.park15road6', 'spaces');
  if (parkingMin(i, capM2, 0).spaces < limit) return null;
  let lo = 0, hi = Math.floor(capM2);
  while (lo < hi) { const mid = Math.ceil((lo + hi) / 2); if (parkingMin(i, mid, 0).spaces < limit) lo = mid; else hi = mid - 1; }
  return lo;
}

/** The class's floor-area cap after BKK ข้อ 90. */
function withPark15(i: EngineInput, cap: { id: RuleId; m2: number }): { id: RuleId; m2: number } {
  const m2 = park15Cap(i, cap.m2);
  return m2 === null ? cap : { id: 'bma.park15road6', m2 };
}

export function classLimits(i: EngineInput): [ClassLimits, ClassLimits] {
  const area = safeArea(i.plotAreaM2);
  const w = validRoad(i.roadWidthM) ? i.roadWidthM : null;
  const f = validFrontage(i.frontageM) ? i.frontageM : null;
  const strip = isOn(i, 'plan.roadstrip') ? stripDepthM(i.roadWidthM, i.plannedWidthM) : 0;
  // From the planned right-of-way line (ข้อ 36) when the line is on; never inside the strip (ข้อ 45).
  const lineOffset = isOn(i, 'plan.roadline') ? stripDepthM(i.roadWidthM, i.plannedWidthM) : 0;
  const fromLine = (s: Setback): Setback => (lineOffset > 0 || strip > 0
    ? { m: Math.max(strip, lineOffset + s.m), rule: s.rule ?? (strip > 0 ? 'plan.roadstrip' : null) }
    : s);
  const road = bmaRoadSetback(i);
  const nb = bmaNeighbourSetback(i);

  // Low class: under 23 m and under 10,000 m2. No road test of its own (rules.md section 2).
  const lowCaps = [{ id: 'bma.xl', m2: UNDER_EXTRA_LARGE_M2 }];
  if (isOn(i, 'plan.far')) lowCaps.unshift({ id: 'plan.far', m2: farCapM2(i) });
  const lowCap = withPark15(i, pickCap(lowCaps));
  const low: ClassLimits = {
    sizeClass: 'low', allowed: true, blockedBy: null,
    maxGfaM2: lowCap.m2, gfaBinding: lowCap.id,
    heightCapM: rule('bma.highrise').value,
    setbackRoadM: fromLine(road).m, setbackNeighbourM: nb.m,
    setbackRoadRule: fromLine(road).rule, setbackNeighbourRule: nb.rule, stripDepthM: strip, skyPlane: isOn(i, 'bma.skyplane'),
  };

  // High class: high-rise or extra-large (MR 33).
  const front12 = param('mr33.road10', 'frontageM');
  const roadOk = !isOn(i, 'mr33.road10') || (w !== null && w >= rule('mr33.road10').value && f !== null && f >= front12);
  const highCaps: { id: RuleId; m2: number }[] = [];
  if (isOn(i, 'plan.far')) highCaps.push({ id: 'plan.far', m2: farCapM2(i) });
  const officeRoadOk = w !== null && w >= rule('plan.office12').value && f !== null && f >= param('plan.office12', 'frontageM');
  if (i.type === 'office' && isOn(i, 'plan.office12') && !i.withinStation500m && !officeRoadOk) {
    highCaps.push({ id: 'plan.office12', m2: param('plan.office12', 'areaM2') });
  }
  const road18Ok = w !== null && w >= rule('mr33.road18').value && f !== null && f >= param('mr33.road18', 'frontageM');
  if (isOn(i, 'mr33.road18') && !road18Ok) highCaps.push({ id: 'mr33.road18', m2: param('mr33.road18', 'areaM2') });
  if (isOn(i, 'mr33.far10') || highCaps.length === 0) highCaps.push({ id: 'mr33.far10', m2: floorWhole(area * rule('mr33.far10').value) });
  const highCap = withPark15(i, pickCap(highCaps));

  const six: Setback = isOn(i, 'mr33.setback6') ? { m: rule('mr33.setback6').value, rule: 'mr33.setback6' } : { m: 0, rule: null };
  const hRoad = stricter(road, six);
  const hNb = stricter(nb, six);
  const high: ClassLimits = {
    sizeClass: 'high', allowed: roadOk, blockedBy: roadOk ? null : 'mr33.road10',
    maxGfaM2: roadOk ? highCap.m2 : 0, gfaBinding: roadOk ? highCap.id : 'mr33.road10',
    heightCapM: null,
    setbackRoadM: fromLine(hRoad).m, setbackNeighbourM: hNb.m,
    setbackRoadRule: fromLine(hRoad).rule, setbackNeighbourRule: hNb.rule, stripDepthM: strip, skyPlane: isOn(i, 'bma.skyplane'),
  };
  return [low, high];
}

/** The allowed class with the larger floor area; low wins a tie (no high-rise needed for the same area). */
export function autoClass(limits: [ClassLimits, ClassLimits]): ClassLimits {
  const [low, high] = limits;
  return high.allowed && high.maxGfaM2 > low.maxGfaM2 ? high : low;
}

export function openSpaceMin(i: EngineInput, gfaM2: number): { m2: number; binding: RuleId; permeableM2: number } {
  const typeId = i.type === 'condo' ? 'bma.open30' : 'bma.open10';
  const byPlot = isOn(i, typeId) ? ceilWhole(safeArea(i.plotAreaM2) * rule(typeId).value) : 0;
  const byOsr = isOn(i, 'plan.osr') ? ceilWhole(safeArea(gfaM2) * rule('plan.osr').value) : 0;
  const m2 = Math.max(byPlot, byOsr);
  const binding = byOsr > byPlot ? 'plan.osr' : typeId;
  const permeableM2 = isOn(i, 'plan.permeable') ? ceilWhole(m2 * rule('plan.permeable').value) : 0;
  return { m2, binding, permeableM2 };
}

/** Plan ข้อ 17 para 3 (2): planted, permeable ground. Half of the ground left open by default (stricter);
 *  half of the required open space when options.permeableBase is 'required'. */
export function permeableMin(i: EngineInput, openLeftM2: number, gfaM2: number): { m2: number; base: 'left-open' | 'required' } {
  const base = i.options.permeableBase;
  if (!isOn(i, 'plan.permeable')) return { m2: 0, base };
  const open = base === 'required' ? openSpaceMin(i, gfaM2).m2 : safeArea(openLeftM2);
  return { m2: ceilWhole(open * rule('plan.permeable').value), base };
}

/**
 * Minimum parking (BMA ข้อ 83, ข้อ 84). The 1 per 120 m² rule is for a large building (BMA ข้อ 5 (101)): over
 * 2,000 m², or `heightM` of 15 m and higher with over 1,000 m². Height is the building's, once its floors are stacked.
 */
export function parkingMin(i: EngineInput, gfaM2: number, units60: number, heightM = 0): { spaces: number; binding: RuleId } {
  const gfa = safeArea(gfaM2);
  const units = Number.isFinite(units60) && units60 > 0 ? Math.floor(units60) : 0;
  const useId = i.type === 'condo' ? 'bma.parkUnit' : 'bma.park60';
  let byUse = 0;
  // An office parks from 300 m² of work rooms (BMA ข้อ 83 (6)); floor area stands in for them (it is never less).
  if (isOn(i, useId)) byUse = i.type === 'condo' ? units * rule(useId).value : gfa >= param(useId, 'minAreaM2') ? ceilWhole(gfa / rule(useId).value) : 0;
  const isLarge = gfa > param('bma.park120', 'areaM2') || (heightM >= param('bma.park120', 'tallM') && gfa > param('bma.park120', 'tallAreaM2'));
  const large = isOn(i, 'bma.park120') && isLarge ? ceilWhole(gfa / rule('bma.park120').value) : 0;
  return large > byUse ? { spaces: large, binding: 'bma.park120' } : { spaces: byUse, binding: useId };
}

export function areaBreakdown(i: EngineInput, gfaM2: number, units60: number, heightM = 0):
  { farGfaM2: number; parkingSpaces: number; parkingAreaM2: number; usableM2: number; totalBuiltM2: number } {
  const gfa = safeArea(gfaM2);
  const parkingSpaces = parkingMin(i, gfa, units60, heightM).spaces;
  const parkingAreaM2 = parkingSpaces * PARKING_M2_PER_SPACE;
  if (i.options.parkingCountsInFar) {
    return { farGfaM2: gfa, parkingSpaces, parkingAreaM2, usableM2: Math.max(0, gfa - parkingAreaM2), totalBuiltM2: gfa };
  }
  return { farGfaM2: gfa, parkingSpaces, parkingAreaM2, usableM2: gfa, totalBuiltM2: gfa + parkingAreaM2 };
}

function appliesTo(i: EngineInput, id: RuleId): boolean {
  const w = validRoad(i.roadWidthM) ? i.roadWidthM : null;
  switch (id) {
    case 'plan.office12': case 'bma.open10': case 'bma.park60': return i.type === 'office';
    case 'bma.open30': case 'bma.parkUnit': return i.type === 'condo';
    case 'bma.road6c': return w === null || w < param('bma.road10pct', 'minRoadM');
    case 'bma.road10pct': return w !== null && w >= param('bma.road10pct', 'minRoadM') && w <= param('bma.road10pct', 'maxRoadM');
    case 'bma.road2m': return w !== null && w > param('bma.road10pct', 'maxRoadM');
    case 'bma.openings3': return i.options.openingsOnAllSides;
    case 'mr55.water': return i.hasWaterEdge === true;
    case 'bma.park15road6': return w === null || w < rule('bma.park15road6').value;
    case 'plan.roadstrip': case 'plan.roadline': return stripDepthM(i.roadWidthM, i.plannedWidthM) > 0;
    case 'plan.bonus.retention': case 'plan.bonus.cap': return i.options.retentionM3 > 0;
    case 'bma.blank55': return !i.options.openingsOnAllSides;
    default: return true;
  }
}

export function ruleRows(i: EngineInput): RuleRow[] {
  const limits = classLimits(i);
  const chosen = autoClass(limits);
  const binding = new Set<RuleId | null>([
    chosen.gfaBinding, chosen.setbackRoadRule, chosen.setbackNeighbourRule, 'bma.skyplane',
    openSpaceMin(i, chosen.maxGfaM2).binding, parkingMin(i, chosen.maxGfaM2, 0).binding,
  ]);
  if (chosen.sizeClass === 'low') binding.add('bma.highrise');
  if (limits[1].blockedBy) binding.add(limits[1].blockedBy);
  if (openSpaceMin(i, chosen.maxGfaM2).permeableM2 > 0) binding.add('plan.permeable');
  return RULES.map((r) => {
    const enabled = isOn(i, r.id);
    const applies = appliesTo(i, r.id);
    return {
      id: r.id, label: r.label, value: r.display, condition: r.condition, clause: r.clause,
      source: r.source, confidence: r.confidence, applies, enabled,
      binding: enabled && applies && binding.has(r.id),
    };
  });
}

/** The floor-area cap the road alone sets, or null when the road sets none (MR 33 ข้อ 2). */
export function roadGfaCap(i: EngineInput): { m2: number; rule: RuleId } | null {
  const [, high] = classLimits({ ...i, options: { ...i.options, disabledRules: [] } });
  if (!high.allowed) return { m2: UNDER_EXTRA_LARGE_M2, rule: 'mr33.road10' };
  const w = validRoad(i.roadWidthM) ? i.roadWidthM : 0;
  const f = validFrontage(i.frontageM) ? i.frontageM : 0;
  if (w >= rule('mr33.road18').value && f >= param('mr33.road18', 'frontageM')) return null;
  return { m2: param('mr33.road18', 'areaM2'), rule: 'mr33.road18' };
}
