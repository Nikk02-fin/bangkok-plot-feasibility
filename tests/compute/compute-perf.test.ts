// compute() on the 12-vertex test plot, alone in its own pass (vitest.perf.config.ts): under the 8 ms budget
// locally, 4x in CI (tests/budget.ts).
import { describe, expect, it } from 'vitest';
import { compute, type AppInput } from '../../src/compute';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';
import { budgetMs } from '../budget';
import { PLOT12 } from '../geo/plots';

const ORIGIN: [number, number] = [100.5724, 13.7363];
const KX = 111320 * Math.cos((ORIGIN[1] * Math.PI) / 180);
const KY = 110574;
const ll = (pts: [number, number][], o: [number, number] = ORIGIN): [number, number][] => pts.map(([x, y]) => [o[0] + x / KX, o[1] + y / KY]);
const base: AppInput = { ringLngLat: ll([[0, 0], [40, 0], [40, 60], [0, 60]]), frontageEdge: 0, roadWidthM: 16, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto' };

describe('compute() timing', () => {
  it(`12-vertex plot: median under ${budgetMs()} ms`, () => {
    const input: AppInput = { ...base, ringLngLat: ll(PLOT12), frontageEdge: 0 };
    for (let k = 0; k < 20; k++) compute(input);
    const ms: number[] = [];
    for (let k = 0; k < 100; k++) { const t0 = performance.now(); compute(input); ms.push(performance.now() - t0); }
    ms.sort((x, y) => x - y);
    process.stderr.write(`\nPERF compute(), 12-vertex plot: median ${ms[50]!.toFixed(2)} ms, p95 ${ms[95]!.toFixed(2)} ms\n`);
    expect(compute(input).problems).toEqual([]);
    expect(ms[50]).toBeLessThan(budgetMs());
  });});
