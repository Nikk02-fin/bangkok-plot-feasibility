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
    expect(SALE_DEFAULTS).toEqual({ highRisePct: 50, lowRisePct: 60, avgUnitM2: 35 });
  });
  it('worked example at 16 m: the tower leads (19,200 m², first of the two that reach it); how big', () => {
    expect(of(base).lead.id).toBe('tower');
    expect(of(base).big).toEqual({ floorAreaM2: 19200, far: 8, ratioPlotAreaM2: 2400, farM2: 19200, capM2: 19200, capRule: 'plan.far',
      parkingSpaces: 160, parkingAreaM2: 4800, parkingInFloorArea: true, sellableM2: 9600, units: 274, sharePct: 50, avgUnitM2: 35, defaultSharePct: 50, landCostPerSellableM2: null });
  });
  it('worked example at 16 m: how tall is the tower (14,400 m² of homes on an 840 m² back plate: 18 floors, 57.6 m)', () => {
    expect(of(base).tall).toMatchObject({ floors: 18, heightM: 57.6, frontM: 44, capM: null });
    expect(of(base).lowRise?.id).toBe('low-rise');
  });
  it('8 m road: the low-rise block leads, 60 % of 9,999 m² sellable; 5 floors (7,479 m² of homes on 1,680 m² plates)', () => {
    const a = of({ ...base, roadWidthM: 8 });
    expect(a.lead.id).toBe('low-rise');
    expect(a.big).toMatchObject({ floorAreaM2: 9999, sellableM2: 5999, units: 171, sharePct: 60, defaultSharePct: 60 });
    expect(a.tall).toMatchObject({ floors: 5, heightM: 16, capM: 23 });
    expect(a.lowRise).toBeNull();
  });
  it('the assumptions move the answer: 80 % and 50 m2 units give 15,360 m2 and 307 units', () => {
    expect(of({ ...base, sale: { highRisePct: 80, avgUnitM2: 50 } }).big).toMatchObject({ sellableM2: 15360, units: 307, sharePct: 80, defaultSharePct: 50 });
  });
  it('units of 60 m2 or more need a space each; the large-building rule still sets the floor', () => {
    expect(of({ ...base, sale: { highRisePct: 50, avgUnitM2: 60 } }).big).toMatchObject({ units: 160, parkingSpaces: 160, sellableM2: 9600 });
    expect(of({ ...base, sale: { highRisePct: 50, avgUnitM2: 80 } }).big).toMatchObject({ units: 120, parkingSpaces: 160, sellableM2: 9600 });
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
  it('no envelope, no answers', () => {
    const i = { ...base, roadWidthM: null };
    expect(answers(compute(i), i)).toBeNull();
  });
});
