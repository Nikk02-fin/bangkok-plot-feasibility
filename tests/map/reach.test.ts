import { describe, expect, it } from 'vitest';
import { slabReach } from '../../src/map/wedge';

// Hand check (docs/research/worked-example.md): W = 16, 3.2 m floors. 13 floors of 28 x 48 = 1,344 m2;
// floor 14 (top 44.8 m) starts 6.4 m back: 1,332 m2; floor 15 (top 48 m) starts 8 m back: 1,288 m2.
// 17,472 + 1,332 = 18,804 < 19,200, so floor 15 is needed: 15 floors, 48 m.
describe('height a full-footprint slab reaches at full floor area', () => {
  it('16 m road: 15 floors, 48 m, floor area is the limit', () => {
    expect(slabReach(16)).toEqual({ floors: 15, heightM: 48, gfaM2: 19200, limitedBy: 'floor-area' });
  });
  it('8 m road: coverage capped by open space (1,680 m2), 6 floors, 19.2 m', () => {
    expect(slabReach(8)).toEqual({ floors: 6, heightM: 19.2, gfaM2: 9999, limitedBy: 'floor-area' });
  });
});
