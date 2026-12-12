// R7 (MR 55 ข้อ 42): an edge the user marks as facing a public waterway keeps 3 m from water under 10 m wide,
// 6 m from water 10 m or wider, or its own setback if that is larger. No example plot touches the khlong, so
// nothing is marked by default (docs/decisions.md).
import { describe, expect, it } from 'vitest';
import { compute, type AppInput } from '../../src/compute';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';
import { areaM2 } from '../../src/geo/project';
import { encodeHash, readLink } from '../../src/state/url';

const O: [number, number] = [100.5724, 13.7363];
const KX = 111320 * Math.cos((O[1] * Math.PI) / 180);
const ring = ([[0, 0], [40, 0], [40, 60], [0, 60]] as [number, number][]).map(([x, y]) => [O[0] + x / KX, O[1] + y / 110574] as [number, number]);
const at = (extra: Partial<AppInput>): AppInput => ({ ringLngLat: ring, frontageEdge: 0, roadWidthM: 8, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto', ...extra });
const fp = (i: AppInput) => areaM2(compute(i).envelope!.footprint);

describe('edges facing water', () => {
  it('none marked: the low class footprint is 34 x 55 = 1,870 m²', () => {
    expect(fp(at({}))).toBeCloseTo(1870, 1);
  });
  it('north edge on water 10 m or wider: 6 m there, 34 x 52 = 1,768 m²', () => {
    expect(fp(at({ waterEdges: [{ edge: 2, wide: true }] }))).toBeCloseTo(1768, 1);
  });
  it('north edge on water under 10 m: 3 m, already the neighbour setback, no change', () => {
    expect(fp(at({ waterEdges: [{ edge: 2, wide: false }] }))).toBeCloseTo(1870, 1);
  });
  it('the road edge is never a water edge', () => {
    expect(fp(at({ waterEdges: [{ edge: 0, wide: true }] }))).toBeCloseTo(1870, 1);
  });
  it('switched off, the water setback goes', () => {
    expect(fp(at({ waterEdges: [{ edge: 2, wide: true }], options: { ...DEFAULT_OPTIONS, disabledRules: ['mr55.water'] } }))).toBeCloseTo(1870, 1);
  });
  it('the rule row applies only when an edge is marked', () => {
    expect(compute(at({})).rows.find((r) => r.id === 'mr55.water')!.applies).toBe(false);
    expect(compute(at({ waterEdges: [{ edge: 2, wide: true }] })).rows.find((r) => r.id === 'mr55.water')!.applies).toBe(true);
  });
  it('round-trips through the link', () => {
    const i = at({ waterEdges: [{ edge: 1, wide: false }, { edge: 2, wide: true }] });
    const back = readLink(encodeHash(i));
    expect(back.kind === 'ok' && back.input.waterEdges).toEqual(i.waterEdges);
  });
});
