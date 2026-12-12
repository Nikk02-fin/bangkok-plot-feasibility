// The height card's lead number for any plot shape: a slab that takes the widest legal plate on each floor
// (capped by the open space it must leave) until the allowed floor area is used. Same hand check as
// tests/map/reach.test.ts, now through compute() and plateAt.
import { describe, expect, it } from 'vitest';
import { compute, type AppInput } from '../../src/compute';
import { slabReach } from '../../src/designs/reach';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';
import { PLOT12 } from '../geo/plots';

const O: [number, number] = [100.5724, 13.7363];
const KX = 111320 * Math.cos((O[1] * Math.PI) / 180);
const ll = (pts: [number, number][]): [number, number][] => pts.map(([x, y]) => [O[0] + x / KX, O[1] + y / 110574]);
const base: AppInput = { ringLngLat: ll([[0, 0], [40, 0], [40, 60], [0, 60]]), frontageEdge: 0, roadWidthM: 16, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto' };

describe('slabReach', () => {
  it('worked example, 16 m road: 15 floors, 48 m, floor area is the limit', () => {
    expect(slabReach(compute(base), base)).toEqual({ floors: 15, heightM: 48, gfaM2: 19200, limitedBy: 'floor-area' });
  });
  it('worked example, 8 m road: 6 floors, 19.2 m, floor area is the limit', () => {
    expect(slabReach(compute({ ...base, roadWidthM: 8 }), { ...base, roadWidthM: 8 })).toEqual({ floors: 6, heightM: 19.2, gfaM2: 9999, limitedBy: 'floor-area' });
  });
  it('no envelope gives null; an irregular plot gives whole floors and never more than the cap', () => {
    expect(slabReach(compute({ ...base, roadWidthM: null }), { ...base, roadWidthM: null })).toBeNull();
    const i = { ...base, ringLngLat: ll(PLOT12) };
    const r = compute(i);
    const s = slabReach(r, i)!;
    expect(Number.isInteger(s.floors)).toBe(true);
    expect(s.gfaM2).toBeLessThanOrEqual(r.chosen!.maxGfaM2);
    expect(s.heightM).toBeCloseTo(s.floors * 3.2, 9);
  });
});
