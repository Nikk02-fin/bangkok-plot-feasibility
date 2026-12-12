// Plan M3 step 6 (Review Focus 1 and 4): random simple plots with random per-edge distances, plus the
// orientation, self-intersection and empty-inset cases.
import { describe, expect, it } from 'vitest';
import { insetPerEdge } from '../../src/geo/inset';
import { areaM2, normalise, type MultiPoly, type Pt, type Ring } from '../../src/geo/project';

export function mulberry32(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Star-shaped around the origin: jittered angles with every gap under 180 degrees, random radii. Always simple. */
export function randomPlot(rnd: () => number): Ring {
  const n = 3 + Math.floor(rnd() * 10);
  const angles = Array.from({ length: n }, (_, k) => ((k + rnd() * 0.4) * 2 * Math.PI) / n);
  return angles.map((t) => { const r = 10 + rnd() * 70; return [r * Math.cos(t), r * Math.sin(t)] as Pt; });
}

export function distToSegment(p: Pt, a: Pt, b: Pt): number {
  const vx = b[0] - a[0], vy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / (vx * vx + vy * vy)));
  return Math.hypot(p[0] - a[0] - t * vx, p[1] - a[1] - t * vy);
}

function inRing(p: Pt, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]!, [xj, yj] = ring[j]!;
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const inMulti = (p: Pt, mp: MultiPoly) => mp.some((poly) => inRing(p, poly[0]!) && !poly.slice(1).some((h) => inRing(p, h)));

export const POLYGONS = Number(process.env.GEO_PROPERTY_N ?? 200);

describe(`inset property, ${POLYGONS} seeded random plots`, () => {
  it('every sampled inset point is at least distM[i] from edge i, and the inset is no larger than the plot', { timeout: 5000 + POLYGONS * 40 }, () => {
    const rnd = mulberry32(20261212);
    let sampled = 0;
    for (let k = 0; k < POLYGONS; k++) {
      const raw = randomPlot(rnd);
      const res = normalise(raw);
      expect("ring" in res, `plot ${k}: ${JSON.stringify(res)} ${JSON.stringify(raw)}`).toBe(true);
      if (!('ring' in res)) continue;
      const ring = res.ring;
      const dist = ring.map(() => rnd() * 10);
      const inset = insetPerEdge(ring, dist);
      expect(areaM2(inset)).toBeLessThanOrEqual(areaM2([[ring]]) + 1e-6);
      if (inset.length === 0) continue;
      let lo: Pt = [Infinity, Infinity], hi: Pt = [-Infinity, -Infinity];
      for (const poly of inset) for (const [x, y] of poly[0]!) { lo = [Math.min(lo[0], x), Math.min(lo[1], y)]; hi = [Math.max(hi[0], x), Math.max(hi[1], y)]; }
      let got = 0;
      for (let tries = 0; got < 50 && tries < 20000; tries++) {
        const p: Pt = [lo[0] + rnd() * (hi[0] - lo[0]), lo[1] + rnd() * (hi[1] - lo[1])];
        if (!inMulti(p, inset)) continue;
        got++;
        expect(inRing(p, ring), `plot ${k}: inset point outside the plot`).toBe(true);
        ring.forEach((a, i) => {
          const d = distToSegment(p, a, ring[(i + 1) % ring.length]!);
          expect(d, `plot ${k}, edge ${i}`).toBeGreaterThanOrEqual(dist[i]! - 1e-6);
        });
      }
      sampled += got;
    }
    expect(sampled).toBeGreaterThan(POLYGONS * 10); // the test really sampled points
  });
});

describe('ring edge cases', () => {
  const L: Ring = [[0, 0], [40, 0], [40, 30], [20, 30], [20, 60], [0, 60]];
  const dist = [6, 3, 2, 4, 5, 1];

  it('a clockwise ring gives the same inset as its reverse, edges remapped', () => {
    const cw = [...L].reverse();
    const res = normalise(cw);
    if (!('ring' in res)) throw new Error('expected a ring');
    const n = cw.length;
    // Normalising reverses: input edge i becomes edge (n - 2 - i) mod n. Give each input edge its own distance.
    const cwDist = cw.map((_, i) => dist[(((n - 2 - i) % n) + n) % n]!);
    const mapped = res.ring.map((_, j) => cwDist[(((n - 2 - j) % n) + n) % n]!);
    expect(areaM2(insetPerEdge(res.ring, mapped))).toBeCloseTo(areaM2(insetPerEdge(L, dist)), 6);
    expect(areaM2([[res.ring]])).toBeCloseTo(40 * 30 + 20 * 30, 6);
  });

  it('a bow-tie is self-intersecting', () => {
    expect(normalise([[0, 0], [10, 10], [10, 0], [0, 10]])).toEqual({ error: 'self-intersecting' });
  });

  it('a ring that folds back on itself is self-intersecting', () => {
    expect(normalise([[0, 0], [10, 0], [10, 10], [10, 5], [0, 10]])).toEqual({ error: 'self-intersecting' });
  });

  it('too few points and zero area', () => {
    expect(normalise([[0, 0], [1, 1], [0, 0]])).toEqual({ error: 'too-few-points' });
    expect(normalise([[0, 0], [5, 0], [10, 0]])).toEqual({ error: 'zero-area' });
  });

  it('a closing point is dropped', () => {
    expect(normalise([[0, 0], [10, 0], [10, 10], [0, 0]])).toEqual({ ring: [[0, 0], [10, 0], [10, 10]] });
  });

  it('a 5 x 5 m plot with 3 m distances has an empty inset, without throwing', () => {
    expect(insetPerEdge([[0, 0], [5, 0], [5, 5], [0, 5]], [3, 3, 3, 3])).toEqual([]);
  });
});
