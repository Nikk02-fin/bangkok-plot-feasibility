// Plan M6 steps 6 and 7: the sellable share splits by size class with sourced defaults, and an optional land
// price gives the land cost per sellable m². Worked example: 40 x 60 m, condo.
import { describe, expect, it } from 'vitest';
import { compute, type AppInput } from '../../src/compute';
import { answers } from '../../src/designs/answers';
import { landCostPerSellableM2, SALE_DEFAULTS, SALE_SOURCES, saleFor } from '../../src/designs/sale';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';

const O: [number, number] = [100.5724, 13.7363];
const KX = 111320 * Math.cos((O[1] * Math.PI) / 180);
const ring = ([[0, 0], [40, 0], [40, 60], [0, 60]] as [number, number][]).map(([x, y]) => [O[0] + x / KX, O[1] + y / 110574] as [number, number]);
const at = (w: number, extra: Partial<AppInput> = {}): AppInput => ({
  ringLngLat: ring, frontageEdge: 0, roadWidthM: w, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto', ...extra,
});
const big = (i: AppInput) => answers(compute(i), i)!.big;

describe('sellable defaults, split by size class', () => {
  it('conservative defaults: the low end of each sourced range', () => {
    expect(SALE_DEFAULTS).toEqual({ highRisePct: 50, lowRisePct: 60, avgUnitM2: 35 });
    expect(SALE_SOURCES.highRisePct.range).toBe('50 to 60 %');
    expect(SALE_SOURCES.lowRisePct.range).toBe('60 to 70 %');
    expect(SALE_SOURCES.avgUnitM2.range).toBe('26.5 to 57 m²');
    for (const s of Object.values(SALE_SOURCES)) expect(s.source.length).toBeGreaterThan(10);
  });
  it('16 m road, high class: floor(19,200 x 0.50) = 9,600 m², 274 units of 35 m²', () => {
    expect(big(at(16))).toMatchObject({ floorAreaM2: 19200, sellableM2: 9600, units: 274, sharePct: 50 });
  });
  it('8 m road, low class: floor(9,999 x 0.60) = 5,999 m², 171 units', () => {
    expect(big(at(8))).toMatchObject({ floorAreaM2: 9999, sellableM2: 5999, units: 171, sharePct: 60 });
  });
  it('each class reads its own field', () => {
    expect(saleFor('high', { highRisePct: 55 }).sharePct).toBe(55);
    expect(saleFor('low', { highRisePct: 55 }).sharePct).toBe(60);
    expect(saleFor('low', { lowRisePct: 65 }).sharePct).toBe(65);
    expect(big(at(8, { sale: { lowRisePct: 70 } })).sellableM2).toBe(Math.floor(9999 * 0.7));
    expect(big(at(16, { sale: { lowRisePct: 70 } })).sellableM2).toBe(9600);
  });
});

describe('land cost per sellable m²', () => {
  it('2,000,000 baht per sq wah on 2,400 m² selling 9,600 m²: 2,000,000 / 4 x 2,400 / 9,600 = 125,000 baht', () => {
    expect(landCostPerSellableM2(2_000_000, 2400, 9600)).toBe(125_000);
    expect(big(at(16, { landPriceBahtPerSqWah: 2_000_000 })).landCostPerSellableM2).toBe(125_000);
  });
  it('no price, or nothing to sell: no line', () => {
    expect(landCostPerSellableM2(null, 2400, 9600)).toBeNull();
    expect(landCostPerSellableM2(2_000_000, 2400, 0)).toBeNull();
    expect(big(at(16)).landCostPerSellableM2).toBeNull();
  });
});
