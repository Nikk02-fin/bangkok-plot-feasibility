// Plan M3 step 7: the geometry share of compute() for a 12-vertex plot, under the 8 ms budget.
// compute() itself arrives in M4; this times everything it will call in the geo layer for one input:
// normalise, both class limits, one envelope per class, a plate for every floor up to the envelope top,
// and the envelope mesh. Node (V8), same engine as Chromium.
import { describe, expect, it } from 'vitest';
import { DEFAULT_OPTIONS, FLOOR_TO_FLOOR_M } from '../../src/engine/assumptions';
import { classLimits } from '../../src/engine/limits';
import { buildEnvelope } from '../../src/geo/envelope';
import { envelopeMesh } from '../../src/geo/mesh';
import { plateAt } from '../../src/geo/plates';
import { areaM2, normalise, type Ring } from '../../src/geo/project';
import { budgetMs } from '../budget';
import { PLOT12 } from './plots';


function geometryPass(ring: Ring, roadWidthM: number): number {
  const res = normalise(ring);
  if (!('ring' in res)) throw new Error(res.error);
  const plot = { ring: res.ring, frontageEdge: 0, roadWidthM };
  const area = areaM2([[res.ring]]);
  const input = { plotAreaM2: area, roadWidthM, frontageM: 46.1, type: 'condo' as const, withinStation500m: false, options: DEFAULT_OPTIONS };
  let plates = 0;
  for (const limits of classLimits(input)) {
    const env = buildEnvelope(plot, limits);
    for (let k = 1; ; k++) {
      const p = plateAt(env, k * FLOOR_TO_FLOOR_M.condo);
      if (p.length === 0) break;
      plates++;
    }
    envelopeMesh(env, [100.5724, 13.7363]);
  }
  return plates;
}

const report = (line: string) => process.stderr.write(`\nPERF ${line}`);

function timeIt(f: () => unknown, runs = 200): { median: number; p95: number; max: number } {
  for (let k = 0; k < 20; k++) f(); // warm up the JIT
  const ms: number[] = [];
  for (let k = 0; k < runs; k++) { const t0 = performance.now(); f(); ms.push(performance.now() - t0); }
  ms.sort((a, b) => a - b);
  return { median: ms[Math.floor(runs / 2)]!, p95: ms[Math.floor(runs * 0.95)]!, max: ms[runs - 1]! };
}
const fmt = (t: { median: number; p95: number; max: number }) => `median ${t.median.toFixed(2)} ms, p95 ${t.p95.toFixed(2)} ms, max ${t.max.toFixed(2)} ms`;

describe('geometry share of compute(), 12-vertex plot', () => {
  it(`median under ${budgetMs()} ms (8 ms locally, 4x in CI)`, { timeout: 60000 }, () => {
    const plates = geometryPass(PLOT12, 16);
    const t = timeIt(() => geometryPass(PLOT12, 16));
    report(`12-vertex plot, ${plates} plates: ${fmt(t)}`);
    const ring = (normalise(PLOT12) as { ring: Ring }).ring;
    const high = classLimits({ plotAreaM2: areaM2([[ring]]), roadWidthM: 16, frontageM: 46.1, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS })[1];
    const env = buildEnvelope({ ring, frontageEdge: 0, roadWidthM: 16 }, high);
    report(`  one envelope (inset): ${fmt(timeIt(() => buildEnvelope({ ring, frontageEdge: 0, roadWidthM: 16 }, high)))}`);
    report(`  one plate at 60 m: ${fmt(timeIt(() => plateAt(env, 60)))}`);
    report(`  envelope mesh: ${fmt(timeIt(() => envelopeMesh(env, [100.5724, 13.7363])))}`);
    expect(t.median).toBeLessThan(budgetMs());
  });
  it('large plot, same shape x 4 (edges over 95 m use the exact BigInt path): reported, not gated', { timeout: 60000 }, () => {
    const big: Ring = PLOT12.map(([x, y]) => [4 * x, 4 * y]);
    const plates = geometryPass(big, 16);
    report(`large plot (about 43,000 m2), ${plates} plates: ${fmt(timeIt(() => geometryPass(big, 16), 50))}`);
  });
});
