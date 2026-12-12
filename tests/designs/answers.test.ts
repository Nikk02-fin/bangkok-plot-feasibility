// Plan M4.3: the three answers the brief asks for (how big, how tall, what it might look like), from the
// engine and the geometry, with the sale assumptions stated (docs/research/followup-research.md section 4).
import { describe, expect, it } from 'vitest';
import { compute, type AppInput } from '../../src/compute';
import { answers, SALE_DEFAULTS } from '../../src/designs/answers';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';

const O: [number, number] = [100.5724, 13.7363];
const KX = 111320 * Math.cos((O[1] * Math.PI) / 180);
const ll = (pts: [number, number][]): [number, number][] => pts.map(([x, y]) => [O[0] + x / KX, O[1] + y / 110574]);
const base: AppInput = { ringLngLat: ll([[0, 0], [40, 0], [40, 60], [0, 60]]), frontageEdge: 0, roadWidthM: 16, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto' };
const of = (i: AppInput) => answers(compute(i), i)!;

describe('answers', () => {
  it('defaults from docs/research/followup-research.md section 4, stated, not hidden', () => {
    // Sellable share of gross floor area (in-building parking included): low end of each working range.
    expect(SALE_DEFAULTS).toEqual({ highRiseSharePct: 50, lowRiseSharePct: 60, avgUnitM2: 35 });
  });
  it('worked example at 16 m (high-rise): how big', () => {
    expect(of(base).big).toEqual({ floorAreaM2: 19200, parkingSpaces: 160, parkingAreaM2: 4800, parkingInFloorArea: true, sellableM2: 9600, units: 274, sharePct: 50, avgUnitM2: 35, defaultSharePct: 50 });
  });
  it('worked example at 16 m: how tall', () => {
    const t = of(base).tall;
    expect(t).toMatchObject({ floors: 15, heightM: 48, limitedBy: 'floor-area', frontM: 44 });
    expect(t.stepsBack).toBe(true);
  });
  it('8 m road (low-rise): the low-rise share, 60 % of 9,999 m2', () => {
    expect(of({ ...base, roadWidthM: 8 }).big).toMatchObject({ floorAreaM2: 9999, sellableM2: 5999, units: 171, sharePct: 60, defaultSharePct: 60 });
  });
  it('the assumptions move the answer: 80 % and 50 m2 units give 15,360 m2 and 307 units', () => {
    expect(of({ ...base, sale: { efficiencyPct: 80, avgUnitM2: 50 } }).big).toMatchObject({ sellableM2: 15360, units: 307, sharePct: 80, defaultSharePct: 50 });
  });
  it('units of 60 m2 or more need a space each; the large-building rule still sets the floor', () => {
    expect(of({ ...base, sale: { efficiencyPct: 50, avgUnitM2: 60 } }).big).toMatchObject({ units: 160, parkingSpaces: 160, sellableM2: 9600 });
    expect(of({ ...base, sale: { efficiencyPct: 50, avgUnitM2: 80 } }).big).toMatchObject({ units: 120, parkingSpaces: 160, sellableM2: 9600 });
  });
  it('parking outside the floor area adds to the gross the share is taken of', () => {
    const off = { ...base, options: { ...DEFAULT_OPTIONS, parkingCountsInFar: false } };
    expect(of(off).big).toMatchObject({ parkingInFloorArea: false, sellableM2: 12000, units: 342 });
  });
  it('office: lettable area, no unit count', () => {
    const b = of({ ...base, type: 'office' }).big;
    expect(b.units).toBeNull();
    expect(b.parkingSpaces).toBe(320);
  });
  it('what it looks like: three options, low-rise stays under 23 m and 9,999 m2, the tower goes higher than the slab', () => {
    const look = of(base).look;
    expect(look.map((d) => d.id)).toEqual(['tower', 'slab', 'low-rise']);
    const [tower, slab, low] = look;
    expect(low!.heightM).toBeLessThan(23);
    expect(low!.floorAreaM2).toBeLessThanOrEqual(9999);
    expect(tower!.floors).toBeGreaterThan(slab!.floors);
    expect(tower!.footprintM2).toBeLessThanOrEqual(Math.ceil(2400 * 0.35));
  });
  it('no envelope, no answers', () => {
    const i = { ...base, roadWidthM: null };
    expect(answers(compute(i), i)).toBeNull();
  });
});
