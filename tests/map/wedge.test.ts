import { describe, expect, it } from 'vitest';
import { workedExampleWedge } from '../../src/map/wedge';

function extent(m: ReturnType<typeof workedExampleWedge>) {
  const xs: number[] = []; const ys: number[] = []; const zs: number[] = [];
  for (let k = 0; k < m.positions.length; k += 3) { xs.push(m.positions[k]!); ys.push(m.positions[k + 1]!); zs.push(m.positions[k + 2]!); }
  return { xs, ys, zs };
}

describe('worked-example wedge, built from engine output (no typed numbers in src)', () => {
  it('16 m road: 28 x 48 m base, 44 m at the front line, 140 m at the back line', () => {
    const m = workedExampleWedge(16);
    const { xs, ys, zs } = extent(m);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(28, 6);
    expect(Math.max(...ys) - Math.min(...ys)).toBeCloseTo(48, 6);
    const tops = zs.filter((z) => z > 0).sort((a, b) => a - b);
    expect(tops[0]).toBeCloseTo(44, 6);
    expect(tops.at(-1)).toBeCloseTo(140, 6);
    expect(m.indices.length % 3).toBe(0);
    expect(Math.max(...m.indices)).toBeLessThan(m.positions.length / 3);
  });
  it('8 m road: low class, 34 x 55 m base, 20 m at the front, capped at 23 m', () => {
    const { xs, ys, zs } = extent(workedExampleWedge(8));
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(34, 6);
    expect(Math.max(...ys) - Math.min(...ys)).toBeCloseTo(55, 6);
    expect(Math.max(...zs)).toBeCloseTo(23, 6);
    expect(Math.min(...zs.filter((z) => z > 0))).toBeCloseTo(20, 6);
  });
});
