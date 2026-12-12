// The three answers the brief asks for: how big, how tall, and what it might look like. Everything comes from
// compute()'s result, the engine (parking, floor area) and the geometry (plates); the sale assumptions are
// stated defaults the user can change, never silent constants. M5's design generator replaces `look`.
import { compute, type AppInput, type Result } from '../compute';
import { areaBreakdown } from '../engine/limits';
import type { EngineInput } from '../engine/types';
import { heightRange, slabReach, type Reach } from './reach';

/**
 * Sale assumptions (not law), docs/research/followup-research.md section 4. Sellable area as a share of gross
 * floor area, in-building parking included: working ranges 50 to 60 % (high-rise) and 60 to 70 % (low-rise);
 * the default is the low end of each (stricter where unsure). No average unit size was found; 35 m2 sits in its
 * one-bedroom range (26.5 to 57 m2).
 */
export const SALE_DEFAULTS = { highRiseSharePct: 50, lowRiseSharePct: 60, avgUnitM2: 35 } as const;
/** A tower's floor plate as a share of the plot (the plan's M5 strategy). */
export const TOWER_PLATE_SHARE = 0.35;
/** Units of this size or more need their own parking space (bma.parkUnit). */
const UNIT_PARKING_M2 = 60;

export interface Look { id: 'tower' | 'slab' | 'low-rise'; name: string; floors: number; heightM: number; floorAreaM2: number; footprintM2: number; limitedBy: Reach['limitedBy'] }
export interface Answers {
  big: { floorAreaM2: number; parkingSpaces: number; parkingAreaM2: number; parkingInFloorArea: boolean; sellableM2: number; units: number | null; sharePct: number; avgUnitM2: number; defaultSharePct: number };
  tall: { floors: number; heightM: number; limitedBy: Reach['limitedBy']; frontM: number; backM: number; stepsBack: boolean };
  look: Look[];
}

function engineOf(r: Result, i: AppInput): EngineInput {
  return { plotAreaM2: r.ratioPlotAreaM2, plannedWidthM: r.plannedWidthM, roadWidthM: i.roadWidthM, frontageM: r.frontageM, type: i.type, withinStation500m: i.withinStation500m, options: i.options };
}

function firstPlate(r: Result, i: AppInput, cap: number): number {
  const one = slabReach(r, { ...i, options: { ...i.options } }, cap);
  return one && one.floors > 0 ? Math.min(cap, Math.floor(one.gfaM2 / Math.max(1, one.floors))) : 0;
}

/** The panels, the cards and the verdict all ask for the same frame's answers: compute them once per result. */
let memo: { r: Result; i: AppInput; a: Answers | null } | null = null;

export function answers(r: Result, i: AppInput): Answers | null {
  if (memo && memo.r === r && memo.i === i) return memo.a;
  const a = answersOf(r, i);
  memo = { r, i, a };
  return a;
}

function answersOf(r: Result, i: AppInput): Answers | null {
  const c = r.chosen;
  const slab = slabReach(r, i);
  const range = heightRange(r);
  if (!c || !slab || !range) return null;
  const defaultSharePct = c.sizeClass === 'high' ? SALE_DEFAULTS.highRiseSharePct : SALE_DEFAULTS.lowRiseSharePct;
  const sharePct = i.sale?.efficiencyPct ?? defaultSharePct;
  const avgUnitM2 = i.sale?.avgUnitM2 ?? SALE_DEFAULTS.avgUnitM2;
  const eng = engineOf(r, i);
  const gfa = c.maxGfaM2;

  // Sellable is a share of gross floor area (parking inside it when parking counts, added to it when not).
  // Units of 60 m2 or more each need a space: with parking outside the floor area, more units mean more gross,
  // so settle units and parking together. The sequence only rises and converges in a few steps.
  const bigUnits = i.type === 'condo' && avgUnitM2 >= UNIT_PARKING_M2;
  const unitsFor = (b: { totalBuiltM2: number }) => Math.floor(Math.floor(b.totalBuiltM2 * (sharePct / 100)) / avgUnitM2);
  let b = areaBreakdown(eng, gfa, 0);
  let units = unitsFor(b);
  for (let k = 0; k < 50; k++) {
    if (!bigUnits) break;
    b = areaBreakdown(eng, gfa, units);
    const next = unitsFor(b);
    if (next === units) break;
    units = next;
  }
  const sellableM2 = Math.floor(b.totalBuiltM2 * (sharePct / 100));

  const towerCap = Math.floor(r.ratioPlotAreaM2 * TOWER_PLATE_SHARE);
  const tower = slabReach(r, i, towerCap);
  const lowInput: AppInput = { ...i, chosenClass: 'low' };
  const lowResult = compute(lowInput);
  const low = slabReach(lowResult, lowInput);
  const look: Look[] = [];
  if (tower) look.push({ id: 'tower', name: 'Tower', floors: tower.floors, heightM: tower.heightM, floorAreaM2: tower.gfaM2, footprintM2: firstPlate(r, i, towerCap), limitedBy: tower.limitedBy });
  look.push({ id: 'slab', name: 'Slab', floors: slab.floors, heightM: slab.heightM, floorAreaM2: slab.gfaM2, footprintM2: firstPlate(r, i, Infinity), limitedBy: slab.limitedBy });
  if (low && lowResult.chosen) look.push({ id: 'low-rise', name: 'Low-rise block', floors: low.floors, heightM: low.heightM, floorAreaM2: low.gfaM2, footprintM2: firstPlate(lowResult, lowInput, Infinity), limitedBy: low.limitedBy });

  return {
    big: { floorAreaM2: gfa, parkingSpaces: b.parkingSpaces, parkingAreaM2: b.parkingAreaM2, parkingInFloorArea: i.options.parkingCountsInFar, sellableM2, units: i.type === 'condo' ? units : null, sharePct, avgUnitM2, defaultSharePct },
    tall: { floors: slab.floors, heightM: slab.heightM, limitedBy: slab.limitedBy, frontM: range.frontM, backM: range.backM, stepsBack: slab.heightM > range.frontM },
    look,
  };
}
