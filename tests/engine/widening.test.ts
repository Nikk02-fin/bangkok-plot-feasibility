// Plan M5 step 4: planned road widening (Plan ข้อ 36 last paragraph, ข้อ 45), stricter readings
// (docs/research/followup-research.md section 1; docs/decisions.md). Worked example: 40 x 60 m, frontage 40 m.
import { describe, expect, it } from 'vitest';
import { compute, type AppInput } from '../../src/compute';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';
import { openSpaceMin, stripDepthM } from '../../src/engine/limits';
import { areaM2 } from '../../src/geo/project';

const O: [number, number] = [100.5724, 13.7363];
const KX = 111320 * Math.cos((O[1] * Math.PI) / 180);
const ring = ([[0, 0], [40, 0], [40, 60], [0, 60]] as [number, number][]).map(([x, y]) => [O[0] + x / KX, O[1] + y / 110574] as [number, number]);
const at = (w: number, planned: number | null, extra: Partial<AppInput> = {}): AppInput => ({
  ringLngLat: ring, frontageEdge: 0, roadWidthM: w, plannedWidthM: planned, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto', ...extra,
});

describe('planned road widening', () => {
  it('strip depth: half the widening each side of the existing centre line, never negative', () => {
    expect(stripDepthM(10, 16)).toBe(3);
    expect(stripDepthM(8, 16)).toBe(4);
    expect(stripDepthM(16, 16)).toBe(0);
    expect(stripDepthM(18, 16)).toBe(0);
    expect(stripDepthM(10, null)).toBe(0);
  });
  it('T1: W 10, planned 16, high class', () => {
    const r = compute({ ...at(10, 16), chosenClass: 'high' });
    expect(r.chosen!.allowed).toBe(true);
    expect(r.chosen!.stripDepthM).toBe(3);
    expect(r.stripAreaM2).toBeCloseTo(120, 6);
    expect(r.ratioPlotAreaM2).toBeCloseTo(2280, 6);
    expect(r.chosen!.maxGfaM2).toBe(18240);
    expect(r.chosen!.setbackRoadM).toBe(9);
    expect(areaM2(r.envelope!.footprint)).toBeCloseTo(1260, 1);
    expect(r.envelope!.heightAtM([20, 9])).toBeCloseTo(38, 6);
    const os = openSpaceMin({ plotAreaM2: r.ratioPlotAreaM2, roadWidthM: 10, frontageM: 40, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS }, 18240);
    expect(os).toMatchObject({ m2: 730, binding: 'plan.osr' });
  });
  it('T2: strip counted in plot area (toggle): floor area back to 19,200, footprint and sky plane unchanged', () => {
    const r = compute({ ...at(10, 16), chosenClass: 'high', options: { ...DEFAULT_OPTIONS, stripInPlotArea: true } });
    expect(r.ratioPlotAreaM2).toBeCloseTo(2400, 6);
    expect(r.chosen!.maxGfaM2).toBe(19200);
    expect(areaM2(r.envelope!.footprint)).toBeCloseTo(1260, 1);
    expect(r.envelope!.heightAtM([20, 9])).toBeCloseTo(38, 6);
  });
  it('T3: W 8, planned 16: the planned width never unlocks the high class; low class carries the strip', () => {
    const r = compute(at(8, 16));
    expect(r.limits[1].allowed).toBe(false);
    expect(r.limits[1].blockedBy).toBe('mr33.road10');
    const low = r.limits[0];
    expect(low.stripDepthM).toBe(4);
    expect(r.stripAreaM2).toBeCloseTo(160, 6);
    expect(low.setbackRoadM).toBeCloseTo(5.6, 9);
    expect(r.ratioPlotAreaM2).toBeCloseTo(2240, 6);
    expect(low.maxGfaM2).toBe(9999);
  });
  it('T4: planned equal to existing, or none: the same result', () => {
    const a = compute({ ...at(16, 16), chosenClass: 'high' });
    const b = compute({ ...at(16, null), chosenClass: 'high' });
    expect(a.chosen!.maxGfaM2).toBe(19200);
    expect(a.chosen!.setbackRoadM).toBe(6);
    expect(a.envelope!.heightAtM([20, 6])).toBeCloseTo(44, 6);
    expect(a.chosen).toEqual(b.chosen);
    expect(a.ratioPlotAreaM2).toBe(b.ratioPlotAreaM2);
    expect(areaM2(a.envelope!.footprint)).toBeCloseTo(areaM2(b.envelope!.footprint), 6);
  });
  it('T5: W 10, planned 12: strip 1 m; high 1 + 6 = 7 m, low 1 + 1.2 = 2.2 m', () => {
    const r = compute(at(10, 12));
    expect(r.limits[1].stripDepthM).toBe(1);
    expect(r.limits[1].setbackRoadM).toBe(7);
    expect(r.limits[0].setbackRoadM).toBeCloseTo(2.2, 9);
  });
});
