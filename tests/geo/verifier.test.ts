// Verifier tests for docs/spec/geometry.md. Expected values are derived by hand from the spec and
// docs/research/rules.md (workings in tests/fixtures/geometry.json and in the comments below).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildEnvelope, envelopeFromDistances } from '../../src/geo/envelope';
import { insetPerEdge } from '../../src/geo/inset';
import { envelopeMesh } from '../../src/geo/mesh';
import { plateAt } from '../../src/geo/plates';
import { areaM2, normalise, toLocal, type MultiPoly, type Pt, type Ring } from '../../src/geo/project';

interface Fixture {
  id: string; ring_m: Ring; frontage_edge: number; road_width_m: number; dist_m: number[];
  expect: { inset_area_m2: number; plate_area_m2_at: Record<string, number>; height_at: { p: Pt; m: number }[] };
}
const fixtures = JSON.parse(readFileSync(new URL('../fixtures/geometry.json', import.meta.url), 'utf8')) as Fixture[];
const AREA_TOL = 0.1; // spec s4: areas match to 0.1 m2

const segDist = (p: Pt, a: Pt, b: Pt): number => {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
};
const inRing = (p: Pt, r: Ring): boolean => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j];
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
const inMulti = (p: Pt, mp: MultiPoly): boolean => mp.some((poly) => inRing(p, poly[0]) && !poly.slice(1).some((h) => inRing(p, h)));
// Spec s3: ClassLimits fields other than these four do not affect geometry.
const lim = (l: { sizeClass: 'low' | 'high'; heightCapM: number | null; setbackRoadM: number; setbackNeighbourM: number }) =>
  l as unknown as Parameters<typeof buildEnvelope>[1];
const lowOf = (w: number) => (w < 10 ? { cls: 'low' as const, cap: 23 } : { cls: 'high' as const, cap: null });

describe('verifier: fixtures through the spec signature buildEnvelope where the distances fit it', () => {
  for (const f of fixtures) {
    const others = f.dist_m.filter((_, i) => i !== f.frontage_edge);
    if (!others.every((d) => d === others[0])) continue;
    const { cls, cap } = lowOf(f.road_width_m);
    it(`${f.id}: footprint, plates, heights`, () => {
      const env = buildEnvelope({ ring: f.ring_m, frontageEdge: f.frontage_edge, roadWidthM: f.road_width_m },
        lim({ sizeClass: cls, heightCapM: cap, setbackRoadM: f.dist_m[f.frontage_edge], setbackNeighbourM: others[0] }));
      expect(env.capM).toBe(cap);
      expect(env.sizeClass).toBe(cls);
      expect(Math.abs(areaM2(env.footprint) - f.expect.inset_area_m2)).toBeLessThanOrEqual(AREA_TOL);
      for (const [t, a] of Object.entries(f.expect.plate_area_m2_at)) {
        expect(Math.abs(areaM2(plateAt(env, Number(t))) - a), `plate ${t}`).toBeLessThanOrEqual(AREA_TOL);
      }
      for (const h of f.expect.height_at) expect(env.heightAtM(h.p)).toBeCloseTo(h.m, 6);
    });
  }
});

describe('verifier: inset membership matches the definition (spec s2.2), sampled', () => {
  // A point clearly meeting every distance (by 0.05 m) must be in the inset; one clearly missing one must not.
  for (const f of fixtures) {
    it(f.id, () => {
      const inset = insetPerEdge(f.ring_m, f.dist_m);
      const r = f.ring_m, n = r.length;
      const xs = r.map((p) => p[0]), ys = r.map((p) => p[1]);
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const bad: string[] = [];
      for (let i = 0; i <= 120; i++) for (let j = 0; j <= 120; j++) {
        const p: Pt = [x0 + ((x1 - x0) * (i + 0.37)) / 121, y0 + ((y1 - y0) * (j + 0.61)) / 121];
        if (!inRing(p, r)) { if (inMulti(p, inset)) bad.push(`outside plot ${p}`); continue; }
        let slack = Infinity;
        for (let e = 0; e < n; e++) slack = Math.min(slack, segDist(p, r[e], r[(e + 1) % n]) - f.dist_m[e]);
        if (slack > 0.05 && !inMulti(p, inset)) bad.push(`missing ${p.map((v) => v.toFixed(2))}`);
        if (slack < -0.05 && inMulti(p, inset)) bad.push(`extra ${p.map((v) => v.toFixed(2))}`);
      }
      expect(bad.slice(0, 5)).toEqual([]);
    });
  }
});

describe('verifier: normalise (spec s2.1)', () => {
  it('drops a closing point and merges consecutive duplicates', () => {
    const r = normalise([[0, 0], [10, 0], [10, 0], [10, 10], [0, 10], [0, 0]]);
    expect(r).toEqual({ ring: [[0, 0], [10, 0], [10, 10], [0, 10]] });
  });
  it('too-few-points after merging', () => {
    expect(normalise([[0, 0], [1, 1]])).toEqual({ error: 'too-few-points' });
    expect(normalise([[0, 0], [0, 0], [1, 1], [1, 1], [0, 0]])).toEqual({ error: 'too-few-points' });
  });
  it('zero-area: collinear, and area under 1e-9', () => {
    expect(normalise([[0, 0], [5, 0], [10, 0]])).toEqual({ error: 'zero-area' });
    expect(normalise([[0, 0], [1e-5, 0], [0, 1e-5]])).toEqual({ error: 'zero-area' }); // 5e-11 m2
  });
  it('self-intersecting: crossing, pinched vertex, fold-back', () => {
    // area 50, edges 0 and 2 cross at (20/3, 20/3)
    expect(normalise([[0, 0], [10, 10], [10, 0], [0, 20]])).toEqual({ error: 'self-intersecting' });
    // area 50, edges 1 and 4 share (5,5)
    expect(normalise([[0, 0], [10, 0], [5, 5], [10, 10], [0, 10], [5, 5]])).toEqual({ error: 'self-intersecting' });
    // area 25, edge 1 runs back along edge 0
    expect(normalise([[0, 0], [10, 0], [5, 0], [5, 10]])).toEqual({ error: 'self-intersecting' });
  });
  it('clockwise ring is reversed; input edge i becomes edge (n-2-i) mod n', () => {
    const input: Ring = [[0, 0], [0, 10], [5, 12], [10, 10], [10, 0]];
    const out = normalise(input);
    if (!('ring' in out)) throw new Error(JSON.stringify(out));
    const n = input.length;
    for (let i = 0; i < n; i++) {
      const j = (((n - 2 - i) % n) + n) % n;
      expect([out.ring[j], out.ring[(j + 1) % n]]).toEqual([input[(i + 1) % n], input[i]]);
    }
  });
  it('a counter-clockwise ring is unchanged', () => {
    expect(normalise([[0, 0], [40, 0], [40, 60], [0, 60]])).toEqual({ ring: [[0, 0], [40, 0], [40, 60], [0, 60]] });
  });
});

describe('verifier: plates and heights, edges of the definitions (spec s2.3, s2.4)', () => {
  const rect: Ring = [[0, 0], [40, 0], [40, 60], [0, 60]];
  const low = envelopeFromDistances({ ring: rect, frontageEdge: 0, roadWidthM: 8 }, [2, 3, 3, 3], 'low', 23);
  it('cap is exclusive: just under 23 m keeps a plate, 23 m does not', () => {
    // t = 22.999999: y >= 3.4999995, 34 x 53.5000005 = 1819.0
    expect(areaM2(plateAt(low, 22.999999))).toBeCloseTo(1819, 1);
    expect(areaM2(plateAt(low, 23))).toBe(0);
    expect(areaM2(plateAt(low, 1e6))).toBe(0);
  });
  it('sky plane bound is inclusive: the plate at the far edge collapses to zero, not negative', () => {
    const high = envelopeFromDistances({ ring: rect, frontageEdge: 0, roadWidthM: 16 }, [6, 6, 6, 6], 'high', null);
    expect(areaM2(plateAt(high, 140))).toBeCloseTo(0, 6);
    expect(areaM2(plateAt(high, 139.999))).toBeGreaterThan(0); // 28 x 0.0005 = 0.014
    expect(areaM2(plateAt(high, 139.999))).toBeCloseTo(0.014, 3);
  });
  it('heightAtM behind the road line (d < 0) still follows 2(d + W)', () => {
    const high = envelopeFromDistances({ ring: rect, frontageEdge: 0, roadWidthM: 16 }, [6, 6, 6, 6], 'high', null);
    expect(high.heightAtM([20, -4])).toBeCloseTo(24, 6); // 2(-4 + 16)
  });
});

describe('verifier: break attempts on the inset', () => {
  it('regular 200-gon, R = 50, uniform 6 m: inset apothem shrinks by 6', () => {
    // Convex, all corners obtuse, equal distances: inset is the regular polygon with apothem a0 - 6.
    // Corner projection offset 6 cot(89.1 deg) = 0.094 m < edge 1.57 m, so no arcs. Area = n a^2 tan(pi/n).
    const n = 200, R = 50;
    const ring: Ring = Array.from({ length: n }, (_, k) => [R * Math.cos((2 * Math.PI * k) / n), R * Math.sin((2 * Math.PI * k) / n)] as Pt);
    const a = R * Math.cos(Math.PI / n) - 6;
    expect(Math.abs(areaM2(insetPerEdge(ring, Array(n).fill(6))) - n * a * a * Math.tan(Math.PI / n))).toBeLessThanOrEqual(AREA_TOL);
  });
  it('far from the origin (1e5, 1e5): rectangle inset still 1344', () => {
    const o = 1e5;
    const ring: Ring = [[o, o], [o + 40, o], [o + 40, o + 60], [o, o + 60]];
    expect(Math.abs(areaM2(insetPerEdge(ring, [6, 6, 6, 6])) - 1344)).toBeLessThanOrEqual(AREA_TOL);
  });
  it('zero distances: inset equals the plot (L shape, 1400)', () => {
    const L: Ring = [[0, 0], [40, 0], [40, 20], [20, 20], [20, 50], [0, 50]];
    expect(Math.abs(areaM2(insetPerEdge(L, [0, 0, 0, 0, 0, 0])) - 1400)).toBeLessThanOrEqual(AREA_TOL);
  });
  it('inset splits into two pieces: dumbbell with a 4 m neck, 3 m distances', () => {
    // Two 20 x 20 squares joined by a 10 m long, 4 m wide neck (y 8..12). Neck needs y in [11, 9]: empty.
    // Each square inset 14 x 14 = 196, plus a bump into the neck mouth: for x in (17,20), y in [8,12] the
    // nearest boundary points are the reflex corners (20,8) and (20,12), so with u = 20 - x, s = |y - 10|:
    // u >= sqrt(9 - (2 - s)^2). Bump = 2 [6 - int_0^2 sqrt(9 - w^2) dw] = 2 [6 - (sqrt5 + 4.5 asin(2/3))]
    // = 2 (6 - 5.519843) = 0.960314. Same on the right. Total 2 x 196.960314 = 393.9206, two polygons.
    const ring: Ring = [[0, 0], [20, 0], [20, 8], [30, 8], [30, 0], [50, 0], [50, 20], [30, 20], [30, 12], [20, 12], [20, 20], [0, 20]];
    const mp = insetPerEdge(ring, Array(ring.length).fill(3));
    expect(Math.abs(areaM2(mp) - 393.9206)).toBeLessThanOrEqual(AREA_TOL);
    expect(mp.length).toBe(2);
  });
});

describe('verifier: more break attempts', () => {
  const rect: Ring = [[0, 0], [40, 0], [40, 60], [0, 60]];
  it('collinear split of the road edge with different distances: end point of edge 0 keeps 6 m round it', () => {
    // Edges 0 (x 0..20) 6 m and 1 (x 20..40) 2 m on y = 0. Box [6,34] x [2,54] = 1456; minus x<20, y<6:
    // 14 x 4 = 56; minus the disc r = 6 round (20,0) for x >= 20, y >= 2: 9 pi - (sqrt32 + 18 asin(1/3))
    // = 16.5004. Inset 1383.4996.
    const ring: Ring = [[0, 0], [20, 0], [40, 0], [40, 60], [0, 60]];
    expect(Math.abs(areaM2(insetPerEdge(ring, [6, 2, 6, 6, 6])) - 1383.4996)).toBeLessThanOrEqual(AREA_TOL);
  });
  it('frontage on the last edge (wrap-around): edge 3 runs (0,60)->(0,0), d = x', () => {
    const env = buildEnvelope({ ring: rect, frontageEdge: 3, roadWidthM: 16 },
      lim({ sizeClass: 'high', heightCapM: null, setbackRoadM: 6, setbackNeighbourM: 6 }));
    expect(env.heightAtM([20, 30])).toBeCloseTo(72, 6); // 2(20 + 16)
    // t = 44.8: x >= 6.4, (34 - 6.4) x 48 = 1324.8
    expect(Math.abs(areaM2(plateAt(env, 44.8)) - 1324.8)).toBeLessThanOrEqual(AREA_TOL);
  });
  it('road and neighbour distances land on the right edges in buildEnvelope (frontage 1, road 2 m, others 5 m)', () => {
    // Frontage edge 1 is x = 40. Inset x in [5, 38], y in [5, 55]: 33 x 50 = 1650.
    const env = buildEnvelope({ ring: rect, frontageEdge: 1, roadWidthM: 8 },
      lim({ sizeClass: 'low', heightCapM: 23, setbackRoadM: 2, setbackNeighbourM: 5 }));
    expect(Math.abs(areaM2(env.footprint) - 1650)).toBeLessThanOrEqual(AREA_TOL);
    expect(env.heightAtM([38, 30])).toBeCloseTo(20, 6); // d = 40 - 38 = 2, 2(2 + 8)
  });
  it('neck exactly 2r wide: pieces meet along a zero-area line; area 399.7257', () => {
    // Neck y 7..13, r = 3: neck inset is the line y = 10. Each square 196 plus a bump in x (17,20):
    // u >= sqrt(9 - (3 - s)^2), s = |y - 10|: 2 int_0^3 (3 - sqrt(9 - w^2)) dw = 18 - 4.5 pi = 3.8628.
    const ring: Ring = [[0, 0], [20, 0], [20, 7], [30, 7], [30, 0], [50, 0], [50, 20], [30, 20], [30, 13], [20, 13], [20, 20], [0, 20]];
    expect(Math.abs(areaM2(insetPerEdge(ring, Array(ring.length).fill(3))) - 399.7257)).toBeLessThanOrEqual(AREA_TOL);
  });
  it('needle triangle (0,0),(100,0),(0,1), 0.2 m all round: similar triangle, 17.8796', () => {
    // k = (2A - sum a_i r_i) / 2A = (100 - 0.2 (100 + sqrt10001 + 1)) / 100 = 0.597990; area 50 k^2.
    const k = (100 - 0.2 * (101 + Math.sqrt(10001))) / 100;
    expect(Math.abs(areaM2(insetPerEdge([[0, 0], [100, 0], [0, 1]], [0.2, 0.2, 0.2])) - 50 * k * k)).toBeLessThanOrEqual(0.01);
  });
  it('areaM2: outer minus clockwise hole, polygons summed, empty is 0 (spec s2.5)', () => {
    const outer: Ring = [[0, 0], [10, 0], [10, 10], [0, 10]];
    const hole: Ring = [[2, 2], [2, 4], [4, 4], [4, 2]];
    const other: Ring = [[20, 0], [23, 0], [23, 3], [20, 3]];
    expect(areaM2([[outer, hole], [other]])).toBeCloseTo(105, 9);
    expect(areaM2([])).toBe(0);
  });
  it('40 x 60 rectangle rotated by every whole degree 0..179: inset always 1344, never throws', () => {
    const bad: string[] = [];
    for (let deg = 0; deg < 180; deg++) {
      const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180);
      const ring = ([[0, 0], [40, 0], [40, 60], [0, 60]] as Pt[]).map(([x, y]) => [c * x - s * y, s * x + c * y] as Pt);
      try {
        const a = areaM2(insetPerEdge(ring, [6, 6, 6, 6]));
        if (Math.abs(a - 1344) > AREA_TOL) bad.push(`${deg}: ${a}`);
      } catch (e) { bad.push(`${deg}: throws ${(e as Error).message.slice(0, 40)}`); }
    }
    expect(bad).toEqual([]);
  });
  it('far from the origin (1e6): triangle inset still 330.0417', () => {
    const o = 1e6;
    const ring: Ring = [[o, o], [o + 30, o], [o, o + 40]];
    expect(Math.abs(areaM2(insetPerEdge(ring, [3, 2, 3])) - 330.0417)).toBeLessThanOrEqual(AREA_TOL);
  });
  it('distance larger than the plot: empty, and plates and mesh do not throw', () => {
    const env = envelopeFromDistances({ ring: rect, frontageEdge: 0, roadWidthM: 16 }, [100, 100, 100, 100], 'high', null);
    expect(areaM2(env.footprint)).toBe(0);
    expect(areaM2(plateAt(env, 10))).toBe(0);
    expect(() => envelopeMesh(env, [0, 0])).not.toThrow();
  });
  it('oblique crease: triangle, W = 8, cap 23, mesh volume 7,509.86 m3', () => {
    // d from 2 to 19.8, width L(d) = 37.0833 (19.8 - d)/17.8. Capped part d >= 3.5: 23 x 330.0417 (16.3/17.8)^2
    // = 6365.489. Sloped part: 4.16667 int_2^3.5 (d+8)(19.8-d) dd = 4.16667 x 274.65 = 1144.375. Total 7509.864.
    const env = envelopeFromDistances({ ring: [[0, 0], [30, 0], [0, 40]], frontageEdge: 1, roadWidthM: 8 }, [3, 2, 3], 'low', 23);
    const m = envelopeMesh(env, [0, 0]);
    let v = 0;
    const P = m.positions, I = m.indices;
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
      v += P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c])
        + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c]);
    }
    expect(Math.abs(Math.abs(v / 6) - 7509.864)).toBeLessThan(1);
  });
});

describe('verifier: envelope mesh (spec s2.6)', () => {
  const vol = (P: Float32Array, I: Uint32Array) => {
    let v = 0;
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
      v += P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c])
        + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c]);
    }
    return v / 6;
  };
  const rect: Ring = [[0, 0], [40, 0], [40, 60], [0, 60]];
  it('W = 16: volume = 28 x [(y+16)^2] from 6 to 54 = 28 x 4416 = 123,648 m3', () => {
    const env = envelopeFromDistances({ ring: rect, frontageEdge: 0, roadWidthM: 16 }, [6, 6, 6, 6], 'high', null);
    const m = envelopeMesh(env, [100.5, 13.7]);
    expect(Math.abs(Math.abs(vol(m.positions, m.indices)) - 123648)).toBeLessThan(1);
    expect(m.origin).toEqual([100.5, 13.7]);
  });
  it('W = 8: crease at d = 3.5; volume = 34 x [(11.5^2 - 10^2) + 23 x 53.5] = 42,933.5 m3', () => {
    const env = envelopeFromDistances({ ring: rect, frontageEdge: 0, roadWidthM: 8 }, [2, 3, 3, 3], 'low', 23);
    const m = envelopeMesh(env, [100.5, 13.7]);
    expect(Math.abs(Math.abs(vol(m.positions, m.indices)) - 42933.5)).toBeLessThan(1);
    let zmax = 0;
    for (let k = 2; k < m.positions.length; k += 3) zmax = Math.max(zmax, m.positions[k]);
    expect(zmax).toBeCloseTo(23, 4);
  });
  it('L r = 6, W = 12: volume = 2 int y dA + 24 A = 29,958.4 m3', () => {
    // int y dA: A 28(14^2-6^2)/2 = 2240; B 8(44^2-14^2)/2 = 6960; C 20(36-9pi) - (6*18 - 6^3/3) = 118.513.
    // 2 x 9318.513 + 24 x 471.7257 = 29,958.44
    const L: Ring = [[0, 0], [40, 0], [40, 20], [20, 20], [20, 50], [0, 50]];
    const env = envelopeFromDistances({ ring: L, frontageEdge: 0, roadWidthM: 12 }, [6, 6, 6, 6, 6, 6], 'high', null);
    const m = envelopeMesh(env, [100.5, 13.7]);
    expect(Math.abs(Math.abs(vol(m.positions, m.indices)) - 29958.44)).toBeLessThan(6); // 0.1 m2 x ~60 m
  });
  const cases: [string, Ring, number, number[], number][] = [
    ['rect W16', rect, 16, [6, 6, 6, 6], 0],
    ['rect W8 capped', rect, 8, [2, 3, 3, 3], 0],
    ['L r6 W12', [[0, 0], [40, 0], [40, 20], [20, 20], [20, 50], [0, 50]], 12, [6, 6, 6, 6, 6, 6], 0],
    ['triangle W8 capped', [[0, 0], [30, 0], [0, 40]], 8, [3, 2, 3], 1],
  ];
  for (const [name, ring, w, dist, fe] of cases) {
    const build = () => {
      const env = envelopeFromDistances({ ring, frontageEdge: fe, roadWidthM: w }, dist, w < 10 ? 'low' : 'high', w < 10 ? 23 : null);
      return { env, m: envelopeMesh(env, [0, 0]) };
    };
    it(`${name}: closed, every edge shared by exactly two triangles (welded by position)`, () => {
      const { m } = build();
      const key = (i: number) => `${m.positions[i * 3]},${m.positions[i * 3 + 1]},${m.positions[i * 3 + 2]}`; // exact Float32 values
      const count = new Map<string, number>();
      for (let t = 0; t < m.indices.length; t += 3) {
        const v = [key(m.indices[t]), key(m.indices[t + 1]), key(m.indices[t + 2])];
        for (let k = 0; k < 3; k++) {
          const e = [v[k], v[(k + 1) % 3]].sort().join('|');
          count.set(e, (count.get(e) ?? 0) + 1);
        }
      }
      const open = [...count.entries()].filter(([, c]) => c !== 2);
      expect(open.slice(0, 5)).toEqual([]);
    });
    it(`${name}: every vertex is on the floor (z = 0) or on the roof (z = heightAtM(x, y))`, () => {
      const { env, m } = build();
      const off: string[] = [];
      for (let k = 0; k < m.positions.length; k += 3) {
        const x = m.positions[k], y = m.positions[k + 1], z = m.positions[k + 2];
        if (Math.abs(z) > 1e-3 && Math.abs(z - env.heightAtM([x, y])) > 1e-3) off.push(`${x},${y},${z}`);
      }
      expect(off.slice(0, 5)).toEqual([]);
    });
  }
});

describe('verifier: toLocal (spec s3)', () => {
  it('first point is the origin, x east and y north in metres', () => {
    // Bangkok latitude 13.75: 0.001 deg north is about 110.6 m; 0.001 deg east about 111.3 x cos(13.75) = 108.1 m.
    const { ring, origin } = toLocal([[100.5, 13.75], [100.501, 13.75], [100.501, 13.751], [100.5, 13.751]]);
    expect(origin).toEqual([100.5, 13.75]);
    expect(ring[0][0]).toBeCloseTo(0, 6); expect(ring[0][1]).toBeCloseTo(0, 6);
    expect(ring[1][0]).toBeGreaterThan(107.5); expect(ring[1][0]).toBeLessThan(108.7);
    expect(Math.abs(ring[1][1])).toBeLessThan(0.05);
    expect(ring[3][1]).toBeGreaterThan(110.0); expect(ring[3][1]).toBeLessThan(111.3);
  });
});
