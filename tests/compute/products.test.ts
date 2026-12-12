// Every product on screen reproduces from the numbers shown beside it (candidate's rule, 13 Dec): plot areas are
// whole square metres (nearest), and the floor-area sum is exact.
import { describe, expect, it } from 'vitest';
import { compute, type AppInput } from '../../src/compute';
import { answers } from '../../src/designs/answers';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';
import { PRESETS } from '../../src/site/presets';

const soi39 = (): AppInput => {
  const p = [100.572441, 13.738314] as const;
  const KX = 111320 * Math.cos((p[1] * Math.PI) / 180), KY = 110574;
  const at = (x: number, y: number): [number, number] => [Number((p[0] + x / KX).toFixed(7)), Number((p[1] + y / KY).toFixed(7))];
  return { ringLngLat: [at(8, -15), at(48, -15), at(48, 15), at(8, 15)], frontageEdge: 3, roadWidthM: 10, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto', plannedWidthM: 16 };
};
const inputs: [string, AppInput][] = [
  ...PRESETS.map((p): [string, AppInput] => [p.id, { ringLngLat: p.ring, frontageEdge: p.frontageEdge, roadWidthM: 16, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto' }]),
  ['soi39 with a 16 m planned road', soi39()],
];

describe('displayed products reproduce from their displayed inputs', () => {
  for (const [name, i] of inputs) {
    it(name, () => {
      const r = compute(i);
      expect(Number.isInteger(r.plotAreaM2)).toBe(true);
      expect(Number.isInteger(r.stripAreaM2)).toBe(true);
      expect(r.ratioPlotAreaM2).toBe(r.plotAreaM2 - r.stripAreaM2);
      const a = answers(r, i)!;
      expect(a.big.farM2).toBe(a.big.far * a.big.ratioPlotAreaM2);
      expect(a.big.floorAreaM2).toBeLessThanOrEqual(Math.min(a.big.farM2, a.big.capM2));
      expect(a.big.floorAreaM2).toBe(a.lead.gfaM2);
    });
  }
  it('the Soi 39 strip: 3 m deep on a 30 m road edge reads 90 m² (3 x 30), the ratio area 8 x that sum exactly', () => {
    const r = compute(soi39());
    expect(r.stripAreaM2).toBe(90);
    expect(Math.round(r.frontageM ?? 0)).toBe(30);
    expect(r.ratioPlotAreaM2).toBe(1110);
    expect(answers(r, soi39())!.big.farM2).toBe(8880);
  });
});
