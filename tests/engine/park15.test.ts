// R1 (BKK 2544 ข้อ 90): a car park of 15 or more spaces needs a public road at least 6 m wide. On a narrower
// road the building is capped at the most floor area whose minimum parking stays under 15 spaces.
import { describe, expect, it } from 'vitest';
import { compute, type AppInput } from '../../src/compute';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';
import { classLimits, parkingMin } from '../../src/engine/limits';
import { verdictLine } from '../../src/ui/panel/model';

const base = { plotAreaM2: 2400, frontageM: 40, type: 'condo' as const, withinStation500m: false, options: DEFAULT_OPTIONS };

describe('bma.park15road6', () => {
  it('condo, 2,400 m² plot, road 5.9 m: capped at 2,000 m² (2,001 m² would need 17 spaces)', () => {
    const [low, high] = classLimits({ ...base, roadWidthM: 5.9 });
    expect(low.allowed).toBe(true);
    expect(low.maxGfaM2).toBe(2000);
    expect(low.gfaBinding).toBe('bma.park15road6');
    expect(parkingMin({ ...base, roadWidthM: 5.9 }, 2001, 0).spaces).toBe(17);
    expect(high.allowed).toBe(false);
  });
  it('road 6 m: no cap from it (the low class is back to 9,999 m²)', () => {
    const [low] = classLimits({ ...base, roadWidthM: 6 });
    expect(low.maxGfaM2).toBe(9999);
    expect(low.gfaBinding).not.toBe('bma.park15road6');
  });
  it('office on a 5.9 m road: under 15 spaces at 1 per 60 m² means at most 840 m²', () => {
    const [low] = classLimits({ ...base, roadWidthM: 5.9, type: 'office' });
    expect(low.maxGfaM2).toBe(840);
    expect(low.gfaBinding).toBe('bma.park15road6');
  });
  it('switched off, the cap goes', () => {
    const [low] = classLimits({ ...base, roadWidthM: 5.9, options: { ...DEFAULT_OPTIONS, disabledRules: ['bma.park15road6'] } });
    expect(low.maxGfaM2).toBe(9999);
  });
  it('the verdict says why', () => {
    const O: [number, number] = [100.5724, 13.7363];
    const KX = 111320 * Math.cos((O[1] * Math.PI) / 180);
    const ring = ([[0, 0], [40, 0], [40, 60], [0, 60]] as [number, number][]).map(([x, y]) => [O[0] + x / KX, O[1] + y / 110574] as [number, number]);
    const i: AppInput = { ringLngLat: ring, frontageEdge: 0, roadWidthM: 5.9, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto' };
    expect(verdictLine(compute(i), i)).toMatch(/^A condo low-rise[a-z ]*\. The limit is your road: under 6 m wide, the law keeps the car park under 15 spaces, and that caps the floor area at 2,000 m²\.$/);
  });
});
