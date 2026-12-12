// What a plain slab reaches when it uses the whole allowed floor area: each floor takes the widest legal plate
// at its height (plateAt), capped by the ground the open-space rule leaves for building, until the floor area
// runs out (or the plates do: the class cap or the sky plane). The height card leads with this; M5's design
// generator supersedes it. Floors are whole square metres, rounded down (never in the owner's favour).
import type { AppInput, Result } from '../compute';
import { openSpaceMin } from '../engine/limits';
import { plateAt } from '../geo/plates';
import { areaM2 } from '../geo/project';

export interface Reach { floors: number; heightM: number; gfaM2: number; limitedBy: 'floor-area' | 'height' }
// coverCapM2: an upper limit on each floor plate (a tower takes a fraction of the plot, a slab takes all it can).

/** Clipper areas carry about 1e-4 m2 of rounding; this keeps a 1,344 m2 plate from flooring to 1,343. */
const AREA_TOLERANCE_M2 = 1e-3;
const MAX_FLOORS = 400;

export function slabReach(r: Result, input: AppInput, coverCapM2 = Infinity): Reach | null {
  const env = r.envelope;
  const c = r.chosen;
  if (!env || !c || r.lastValid) return null;
  const engine = { plotAreaM2: r.ratioPlotAreaM2, plannedWidthM: r.plannedWidthM, roadWidthM: input.roadWidthM, frontageM: r.frontageM, type: input.type, withinStation500m: input.withinStation500m, options: input.options };
  const f2f = input.options.floorToFloorM;
  const maxCover = Math.min(coverCapM2, r.ratioPlotAreaM2 - openSpaceMin(engine, c.maxGfaM2).m2);
  let sum = 0;
  let k = 0;
  while (sum < c.maxGfaM2 && k < MAX_FLOORS) {
    const top = Math.round((k + 1) * f2f * 1000) / 1000;
    const plate = Math.floor(Math.min(areaM2(plateAt(env, top)), maxCover) + AREA_TOLERANCE_M2);
    if (plate <= 0) break;
    sum += plate;
    k += 1;
  }
  const heightM = Math.round(k * f2f * 1000) / 1000;
  return sum >= c.maxGfaM2
    ? { floors: k, heightM, gfaM2: c.maxGfaM2, limitedBy: 'floor-area' }
    : { floors: k, heightM, gfaM2: sum, limitedBy: 'height' };
}

/** Allowed height at the front and back of the footprint: the sky plane, capped by the class. */
export function heightRange(r: Result): { frontM: number; backM: number } | null {
  const env = r.envelope;
  if (!env || env.footprint.length === 0) return null;
  let lo = Infinity, hi = -Infinity, pLo = env.footprint[0]![0]![0]!, pHi = pLo;
  for (const poly of env.footprint) for (const p of poly[0]!) {
    const d = env.dAt(p);
    if (d < lo) { lo = d; pLo = p; }
    if (d > hi) { hi = d; pHi = p; }
  }
  return { frontM: env.heightAtM(pLo), backM: env.heightAtM(pHi) };
}
