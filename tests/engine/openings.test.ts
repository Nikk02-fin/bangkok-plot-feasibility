// R4 regression (docs/research/followup-recheck.md part 2 and part 4): over 9 m, every wall with openings
// stays 3 m from a neighbour, for the whole building (MR 55 ข้อ 50 (2), stricter than BKK ข้อ 54's per-storey
// band; both apply, the stricter binds). Not 2 m on floors 1 and 2.
import { describe, expect, it } from 'vitest';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';
import { classLimits } from '../../src/engine/limits';

const base = { plotAreaM2: 2400, frontageM: 40, type: 'condo' as const, withinStation500m: false, options: DEFAULT_OPTIONS };

describe('neighbour setback with openings', () => {
  it('low class on an 8 m road: 3 m from every neighbour edge, from bma.openings3', () => {
    const [low] = classLimits({ ...base, roadWidthM: 8 });
    expect(low.setbackNeighbourM).toBe(3);
    expect(low.setbackNeighbourRule).toBe('bma.openings3');
  });
  it('the same 3 m holds for every road width the low class can take', () => {
    for (const w of [4, 6, 8, 9.99, 12, 16]) expect(classLimits({ ...base, roadWidthM: w })[0].setbackNeighbourM).toBe(3);
  });
});
