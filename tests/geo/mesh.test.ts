// Envelope mesh (spec 2.6): closed, outward-facing, roof at heightAtM. Checked by its enclosed volume,
// which only comes out right if every face is present and wound outwards.
import { describe, expect, it } from 'vitest';
import { envelopeFromDistances } from '../../src/geo/envelope';
import { envelopeMesh, type EnvelopeMesh } from '../../src/geo/mesh';

function volume(m: EnvelopeMesh): number {
  const P = m.positions, I = m.indices;
  let v = 0;
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t]! * 3, I[t + 1]! * 3, I[t + 2]! * 3];
    v += P[a]! * (P[b + 1]! * P[c + 2]! - P[b + 2]! * P[c + 1]!)
      - P[a + 1]! * (P[b]! * P[c + 2]! - P[b + 2]! * P[c]!)
      + P[a + 2]! * (P[b]! * P[c + 1]! - P[b + 1]! * P[c]!);
  }
  return v / 6;
}

const rect = { ring: [[0, 0], [40, 0], [40, 60], [0, 60]] as [number, number][], frontageEdge: 0 };

describe('envelope mesh', () => {
  it('16 m road, no cap: volume = 28 x integral of 2 (y + 16) from 6 to 54', () => {
    const env = envelopeFromDistances({ ...rect, roadWidthM: 16 }, [6, 6, 6, 6], 'high', null);
    const m = envelopeMesh(env, [100.5, 13.7]);
    expect(volume(m)).toBeCloseTo(28 * (70 ** 2 - 22 ** 2), 0);
    expect(m.indices.length % 3).toBe(0);
    expect(Math.max(...m.indices)).toBeLessThan(m.positions.length / 3);
  });
  it('8 m road, 23 m cap: sloped strip to the crease at d = 3.5, flat beyond', () => {
    const env = envelopeFromDistances({ ...rect, roadWidthM: 8 }, [2, 3, 3, 3], 'low', 23);
    const m = envelopeMesh(env, [100.5, 13.7]);
    expect(volume(m)).toBeCloseTo(34 * (11.5 ** 2 - 10 ** 2 + 23 * (57 - 3.5)), 0);
    let zMax = 0;
    for (let k = 2; k < m.positions.length; k += 3) zMax = Math.max(zMax, m.positions[k]!);
    expect(zMax).toBeCloseTo(23, 4);
  });
  it('L shape with a rounded reflex corner is still closed', () => {
    const L = { ring: [[0, 0], [40, 0], [40, 30], [20, 30], [20, 60], [0, 60]] as [number, number][], frontageEdge: 0, roadWidthM: 20 };
    const env = envelopeFromDistances(L, [3, 3, 3, 3, 3, 3], 'high', null);
    // Volume from the mesh equals the footprint integral of the roof, sampled on a fine grid.
    let grid = 0; const s = 0.1;
    for (let x = s / 2; x < 40; x += s) for (let y = s / 2; y < 60; y += s) {
      const inside = (x >= 3 && x <= 37 && y >= 3 && y <= 27) || (x >= 3 && x <= 17 && y >= 3 && y <= 57) || (x < 20 && y < 30 && Math.hypot(x - 20, y - 30) >= 3 && x >= 3 && y >= 3);
      if (inside) grid += env.heightAtM([x, y]) * s * s;
    }
    expect(Math.abs(volume(envelopeMesh(env, [0, 0])) - grid) / grid).toBeLessThan(1e-3);
  });
});
