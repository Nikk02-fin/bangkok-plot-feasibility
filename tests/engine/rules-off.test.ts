// Every rule in the table switched off in turn (the verifier's sweep could not read the table file): the result is
// whole, finite and free of new problems, on the worked example at 8 and 16 m, condo and office.
import { describe, expect, it } from 'vitest';
import table from '../../data/rules/y10.json';
import { compute, type AppInput } from '../../src/compute';
import { checkDesign } from '../../src/designs/check';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';

const O: [number, number] = [100.5724, 13.7363];
const KX = 111320 * Math.cos((O[1] * Math.PI) / 180);
const ring = ([[0, 0], [40, 0], [40, 60], [0, 60]] as [number, number][]).map(([x, y]) => [O[0] + x / KX, O[1] + y / 110574] as [number, number]);

describe('each rule switched off in turn', () => {
  for (const { id } of table.rules) {
    it(id, () => {
      for (const w of [8, 16]) for (const type of ['condo', 'office'] as const) {
        const i: AppInput = { ringLngLat: ring, frontageEdge: 0, roadWidthM: w, type, withinStation500m: false, options: { ...DEFAULT_OPTIONS, disabledRules: [id] }, chosenClass: 'auto' };
        const r = compute(i);
        expect(r.problems, `${id} ${w} ${type}`).toEqual([]);
        for (const L of r.limits) expect(Number.isFinite(L.maxGfaM2) && Number.isFinite(L.setbackRoadM) && Number.isFinite(L.setbackNeighbourM), `${id} ${w} ${type}`).toBe(true);
        expect(r.designs.length + (r.noBuilding ? 1 : 0), `${id} ${w} ${type}`).toBeGreaterThan(0);
        for (const d of r.designs) {
          expect(Number.isFinite(d.gfaM2) && Number.isFinite(d.heightM), `${id} ${w} ${type} ${d.id}`).toBe(true);
          expect(checkDesign(d, r, i).filter((c) => c.status === 'fail').map((c) => c.rule), `${id} ${w} ${type} ${d.id}`).toEqual([]);
        }
      }
    });
  }
});
