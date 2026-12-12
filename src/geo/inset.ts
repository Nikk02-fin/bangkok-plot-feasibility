// Spec 2.2: the points of the plot at least distM[i] from edge i (as a segment).
// Plot minus the union of one stadium per edge (rectangle of half-width distM[i] around the edge plus a
// half-disc at each end). Built here as the same set in a cheaper form: one rectangle per edge plus one
// full disc per corner, with the larger of the two edge distances there. Every point within r of a corner
// is within r of both edges that meet at it, so a full disc is excluded by either edge, and the union
// equals the union of stadiums.
// Discs are polygons that circumscribe the true circle, so the inset never claims ground closer than
// distM[i] to an edge; the area it gives up is under 0.01 m2 per 90 degrees of arc at 6 m.
import { clip } from './clip';
import type { MultiPoly, Pt, Ring } from './project';

/** Segments per full disc. */
export const DISC_SEGMENTS = 96;

function rect(a: Pt, b: Pt, r: number): Ring {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const nx = (-(b[1] - a[1]) / len) * r, ny = ((b[0] - a[0]) / len) * r;
  return [[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]];
}

function disc(c: Pt, r: number): Ring {
  const step = (2 * Math.PI) / DISC_SEGMENTS;
  const R = r / Math.cos(step / 2);
  const out: Ring = [];
  for (let k = 0; k < DISC_SEGMENTS; k++) out.push([c[0] + R * Math.cos(k * step), c[1] + R * Math.sin(k * step)]);
  return out;
}

/** ring must be normalised (counter-clockwise, simple); distM has one entry per edge, in metres. */
export function insetPerEdge(ring: Ring, distM: number[]): MultiPoly {
  const n = ring.length;
  if (n < 3 || distM.length !== n) return [];
  const r = (i: number) => { const v = distM[(i + n) % n]!; return v > 0 ? v : 0; }; // 0, negative or NaN: no setback
  const cutters: Ring[] = [];
  for (let i = 0; i < n; i++) {
    if (r(i) > 0) cutters.push(rect(ring[i]!, ring[(i + 1) % n]!, r(i)));
    const rc = Math.max(r(i - 1), r(i)); // corner i joins edge i - 1 and edge i
    if (rc > 0) cutters.push(disc(ring[i]!, rc));
  }
  if (cutters.length === 0) return [[ring.map(([x, y]): Pt => [x, y])]];
  return clip('difference', [ring], cutters);
}
