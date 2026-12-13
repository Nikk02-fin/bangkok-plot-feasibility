// "I don't know: use 4 m (the strictest case)" (candidate's call, 13 Dec): an unknown road gets the most cautious
// answer, so the width used must give no more floor area and no more height than any width the step offers.
import { describe, expect, it } from 'vitest';
import { compute, type AppInput } from '../../src/compute';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';
import { GUIDE_WIDTHS, UNKNOWN_ROAD_M } from '../../src/map/guide';
import { PRESETS } from '../../src/site/presets';

const O: [number, number] = [100.5724, 13.7363];
const KX = 111320 * Math.cos((O[1] * Math.PI) / 180);
const worked = ([[0, 0], [40, 0], [40, 60], [0, 60]] as [number, number][]).map(([x, y]) => [O[0] + x / KX, O[1] + y / 110574] as [number, number]);
const plots = [{ id: 'worked example', ring: worked, frontageEdge: 0 }, ...PRESETS.map((p) => ({ id: p.id, ring: p.ring, frontageEdge: p.frontageEdge }))];
const lead = (ring: [number, number][], f: number, w: number, type: 'condo' | 'office') => {
  const i: AppInput = { ringLngLat: ring, frontageEdge: f, roadWidthM: w, type, withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto' };
  const d = compute(i).designs[0];
  return { gfa: d?.gfaM2 ?? 0, height: d?.heightM ?? 0 };
};

describe('the unknown road width is the strictest case', () => {
  it('is 4 m, the narrowest width the step offers', () => {
    expect(UNKNOWN_ROAD_M).toBe(4);
    expect(Math.min(...GUIDE_WIDTHS)).toBe(UNKNOWN_ROAD_M);
  });
  for (const p of plots) {
    for (const type of ['condo', 'office'] as const) {
      it(`${p.id}, ${type}: no offered width gives less floor area or height`, () => {
        const at = lead(p.ring, p.frontageEdge, UNKNOWN_ROAD_M, type);
        for (const w of GUIDE_WIDTHS) {
          const o = lead(p.ring, p.frontageEdge, w, type);
          expect(at.gfa, `${w} m`).toBeLessThanOrEqual(o.gfa);
          expect(at.height, `${w} m`).toBeLessThanOrEqual(o.height);
        }
      });
    }
  }
});
