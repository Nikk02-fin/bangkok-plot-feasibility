// Area of a plot within a given depth of its frontage line: the planned road strip (Plan ข้อ 45).
import { clip } from './clip';
import { areaM2, type MultiPoly, type Ring } from './project';

/** Area of the part of `ring` (normalised, counter-clockwise) less than `depthM` in from its frontage edge's line. */
export function areaWithin(ring: Ring, frontageEdge: number, depthM: number): number {
  return areaM2(stripOf(ring, frontageEdge, depthM));
}

/** The part of `ring` less than `depthM` in from its frontage edge's line: the planned road strip. */
export function stripOf(ring: Ring, frontageEdge: number, depthM: number): MultiPoly {
  if (depthM <= 0 || ring.length < 3) return [];
  const a = ring[frontageEdge]!, b = ring[(frontageEdge + 1) % ring.length]!;
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const u: [number, number] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  const n: [number, number] = [-u[1], u[0]];
  let sLo = Infinity, sHi = -Infinity, dHi = -Infinity;
  for (const p of ring) {
    const s = (p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1];
    const d = (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1];
    sLo = Math.min(sLo, s); sHi = Math.max(sHi, s); dHi = Math.max(dHi, d);
  }
  const at = (s: number, t: number): [number, number] => [a[0] + u[0] * s + n[0] * t, a[1] + u[1] * s + n[1] * t];
  const band = [at(sLo - 1, -1), at(sHi + 1, -1), at(sHi + 1, Math.min(depthM, dHi + 1)), at(sLo - 1, Math.min(depthM, dHi + 1))];
  return clip('intersection', [ring], [band]);
}
