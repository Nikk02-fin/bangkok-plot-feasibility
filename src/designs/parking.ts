// Parking a design needs, and its units: parking counted in floor area takes sellable area, and units of
// 60 m2 or more each need a space. Sellable is a share of gross floor area (docs/research/followup-research.md
// section 4; defaults in answers.ts).
import { areaBreakdown } from '../engine/limits';
import type { EngineInput, SizeClass } from '../engine/types';
import { SALE_DEFAULTS } from './sale';

const UNIT_PARKING_M2 = 60;

export function saleFor(sizeClass: SizeClass, sale?: { efficiencyPct?: number; avgUnitM2?: number }) {
  const defaultSharePct = sizeClass === 'high' ? SALE_DEFAULTS.highRiseSharePct : SALE_DEFAULTS.lowRiseSharePct;
  return { sharePct: sale?.efficiencyPct ?? defaultSharePct, avgUnitM2: sale?.avgUnitM2 ?? SALE_DEFAULTS.avgUnitM2, defaultSharePct };
}

/** Spaces, sellable area and units for a building of `gfaM2`. Units only for a condo. */
export function parkingFor(eng: EngineInput, gfaM2: number, sizeClass: SizeClass, sale?: { efficiencyPct?: number; avgUnitM2?: number }) {
  const { sharePct, avgUnitM2 } = saleFor(sizeClass, sale);
  const bigUnits = eng.type === 'condo' && avgUnitM2 >= UNIT_PARKING_M2;
  const unitsFor = (b: { totalBuiltM2: number }) => Math.floor(Math.floor(b.totalBuiltM2 * (sharePct / 100)) / avgUnitM2);
  let b = areaBreakdown(eng, gfaM2, 0);
  let units = unitsFor(b);
  for (let k = 0; k < 50; k++) {
    if (!bigUnits) break;
    b = areaBreakdown(eng, gfaM2, units);
    const next = unitsFor(b);
    if (next === units) break;
    units = next;
  }
  return { spaces: b.parkingSpaces, areaM2: b.parkingAreaM2, sellableM2: Math.floor(b.totalBuiltM2 * (sharePct / 100)), units: eng.type === 'condo' ? units : null };
}
