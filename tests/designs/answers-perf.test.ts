// Per frame the screen needs compute() and the three answers. Together they stay inside the 8 ms budget
// (4x in CI, tests/budget.ts), on every example plot and the 12-vertex test plot.
import { describe, expect, it } from 'vitest';
import { compute, type AppInput } from '../../src/compute';
import { answers } from '../../src/designs/answers';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';
import { PRESETS } from '../../src/site/presets';
import { budgetMs } from '../budget';
import { PLOT12 } from '../geo/plots';

const O: [number, number] = [100.5724, 13.7363];
const KX = 111320 * Math.cos((O[1] * Math.PI) / 180);
const plots: [string, AppInput][] = [
  ...PRESETS.map((p): [string, AppInput] => [p.id, { ringLngLat: p.ring, frontageEdge: p.frontageEdge, roadWidthM: 16, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto' }]),
  ['plot12', { ringLngLat: PLOT12.map(([x, y]) => [O[0] + x / KX, O[1] + y / 110574] as [number, number]), frontageEdge: 0, roadWidthM: 16, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto' }],
];

describe('compute() plus answers() per frame', () => {
  for (const [id, i] of plots) {
    it(`${id}: median under ${budgetMs()} ms`, () => {
      const frame = () => answers(compute(i), i);
      for (let k = 0; k < 10; k++) frame();
      const ms: number[] = [];
      for (let k = 0; k < 40; k++) { const t0 = performance.now(); frame(); ms.push(performance.now() - t0); }
      ms.sort((a, b) => a - b);
      process.stderr.write(`\nPERF compute + answers, ${id}: median ${ms[20]!.toFixed(2)} ms, p95 ${ms[38]!.toFixed(2)} ms`);
      expect(ms[20]).toBeLessThan(budgetMs());
    });
  }
});
