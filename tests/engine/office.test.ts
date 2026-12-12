import { describe, expect, it } from 'vitest';
import { DEFAULT_OPTIONS as defaults } from '../../src/engine/assumptions';
import { areaBreakdown, classLimits, openSpaceMin, parkingMin } from '../../src/engine/limits';

const base = { plotAreaM2: 2400, frontageM: 40, withinStation500m: false, options: defaults };

describe('office and parking toggle', () => {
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
});
