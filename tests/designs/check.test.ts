// Plan M5 step 2: the checklist is independent of how a design was made. Three hand-built failures, and R2.
import { describe, expect, it } from 'vitest';
import { compute, type AppInput } from '../../src/compute';
import { checkDesign } from '../../src/designs/check';
import type { Design, Floor } from '../../src/designs/types';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';
import type { MultiPoly } from '../../src/geo/project';

const O: [number, number] = [100.5724, 13.7363];
const KX = 111320 * Math.cos((O[1] * Math.PI) / 180);
const ll = (pts: [number, number][]): [number, number][] => pts.map(([x, y]) => [O[0] + x / KX, O[1] + y / 110574]);
const i: AppInput = { ringLngLat: ll([[0, 0], [40, 0], [40, 60], [0, 60]]), frontageEdge: 0, roadWidthM: 16, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto' };
const r = compute(i);
const rect = (x0: number, y0: number, x1: number, y1: number): MultiPoly => [[[[x0, y0], [x1, y0], [x1, y1], [x0, y1]]]];

function design(floors: { topM: number; plate: MultiPoly; areaM2: number }[], spaces = 160): Design {
  const fl: Floor[] = floors.map((f, k) => ({ index: k, level: k + 1, bottomM: f.topM - 3.2, topM: f.topM, plate: f.plate, areaM2: f.areaM2, use: 'residential' }));
  const gfaM2 = fl.reduce((s, f) => s + f.areaM2, 0);
  return { id: 'tower', name: 'Test', sizeClass: 'high', floors: fl, gfaM2, coverageM2: Math.max(...fl.map((f) => f.areaM2)), heightM: fl.at(-1)!.topM, rooftopM: 0, units: 100, parking: { placement: 'basement', spaces, areaM2: spaces * 30 } };
}
const item = (d: Design, rule: string) => checkDesign(d, r, i).find((c) => c.rule === rule)!;

describe('checkDesign', () => {
  it('20,000 m² on the 2,400 m² plot fails plan.far, actual 8.33 : 1', () => {
    const d = design(Array.from({ length: 20 }, (_, k) => ({ topM: 3.2 * (k + 1), plate: rect(10, 20, 30, 50), areaM2: 1000 })));
    const c = item(d, 'plan.far');
    expect(c.status).toBe('fail');
    expect(c.actual).toBe('8.33 : 1');
  });
  it('a floor top at 50 m over a plate starting 6 m from the road fails bma.skyplane (44 m allowed there)', () => {
    const d = design([{ topM: 50, plate: rect(6, 6, 34, 54), areaM2: 1344 }]);
    expect(item(d, 'bma.skyplane').status).toBe('fail');
  });
  it('1,700 m² of coverage at 19,200 m² fails plan.osr', () => {
    const plate = rect(0.5, 6, 39.5, 49.59);
    const d = design(Array.from({ length: 11 }, (_, k) => ({ topM: 3.2 * (k + 1), plate, areaM2: k < 10 ? 1700 : 2200 })));
    expect(d.gfaM2).toBe(19200);
    expect(item(d, 'plan.osr').status).toBe('fail');
  });
});

describe('R2: 12 m clear strip from the road to the building (MR 33 ข้อ 2 วรรคสาม)', () => {
  it('a 40 x 60 m rectangle with a 40 m frontage passes', () => {
    const d = r.designs[0]!;
    expect(item(d, 'mr33.strip12').status).toBe('pass');
  });
  it('an L plot with a 12 m frontage is "to confirm", never a pass that is not proved', () => {
    const L: AppInput = { ...i, ringLngLat: ll([[0, 0], [20, 0], [20, 30], [60, 30], [60, 80], [0, 80]]), frontageEdge: 0 };
    const rl = compute(L);
    const d = rl.designs.find((x) => x.sizeClass === 'high')!;
    const c = checkDesign(d, rl, L).find((x) => x.rule === 'mr33.strip12')!;
    expect(c.status).toBe('confirm');
    expect(c.note).toMatch(/not convex/);
  });
  it('a 10 m frontage fails', () => {
    const n: AppInput = { ...i, ringLngLat: ll([[0, 0], [10, 0], [40, 40], [40, 80], [0, 80]]), frontageEdge: 0 };
    const rn = compute({ ...n, chosenClass: 'high' });
    const d = design([{ topM: 3.2, plate: rect(10, 20, 30, 50), areaM2: 600 }]);
    expect(checkDesign(d, rn, n).find((x) => x.rule === 'mr33.strip12')!.status).toBe('fail');
  });
});
