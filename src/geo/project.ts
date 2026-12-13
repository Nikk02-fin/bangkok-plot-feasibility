// Plane geometry basics for the geo layer: types, lng/lat to local metres, ring normalisation, area.
// Definitions: docs/spec/geometry.md sections 1, 2.1 and 2.5. Pure, no DOM.

export type Pt = [number, number]; // metres, x east, y north
export type Ring = Pt[]; // counter-clockwise, not closed
export type MultiPoly = Ring[][]; // polygons, each [outer, ...holes]

const M_PER_DEG_LAT = 110574;
const M_PER_DEG_LNG_EQUATOR = 111320;
const ZERO_AREA_M2 = 1e-9;

/** Lng/lat ring to local metres around its first point (flat ground at plot scale). */
export function toLocal(lngLat: [number, number][]): { ring: Ring; origin: [number, number] } {
  const first = lngLat[0];
  if (!first) return { ring: [], origin: [0, 0] };
  const origin: [number, number] = [first[0], first[1]];
  const kx = M_PER_DEG_LNG_EQUATOR * Math.cos((origin[1] * Math.PI) / 180);
  return { ring: lngLat.map(([lng, lat]) => [(lng - origin[0]) * kx, (lat - origin[1]) * M_PER_DEG_LAT]), origin };
}

/** Shoelace signed area: positive for counter-clockwise. */
export function signedArea(ring: Ring): number {
  let s = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x0, y0] = ring[i]!;
    const [x1, y1] = ring[(i + 1) % ring.length]!;
    s += x0 * y1 - x1 * y0;
  }
  return s / 2;
}

/** Sum of outer areas minus hole areas. */
export function areaM2(mp: MultiPoly): number {
  let s = 0;
  for (const poly of mp) poly.forEach((ring, k) => { s += (k === 0 ? 1 : -1) * Math.abs(signedArea(ring)); });
  return s;
}

const cross = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
const same = (a: Pt, b: Pt) => a[0] === b[0] && a[1] === b[1];

/** Scale-aware tolerance for collinearity tests on a ring of this size. */
function epsFor(ring: Ring): number {
  let m = 1;
  for (const [x, y] of ring) m = Math.max(m, Math.abs(x), Math.abs(y));
  return m * m * 1e-12;
}

function onSegment(p: Pt, a: Pt, b: Pt): boolean {
  return Math.min(a[0], b[0]) <= p[0] && p[0] <= Math.max(a[0], b[0]) && Math.min(a[1], b[1]) <= p[1] && p[1] <= Math.max(a[1], b[1]);
}

/** Closed segments ab and cd share at least one point. */
function segmentsTouch(a: Pt, b: Pt, c: Pt, d: Pt, eps: number): boolean {
  const sgn = (v: number) => (Math.abs(v) <= eps ? 0 : Math.sign(v));
  const d1 = sgn(cross(c, d, a)), d2 = sgn(cross(c, d, b)), d3 = sgn(cross(a, b, c)), d4 = sgn(cross(a, b, d));
  if (d1 * d2 < 0 && d3 * d4 < 0) return true;
  return (d1 === 0 && onSegment(a, c, d)) || (d2 === 0 && onSegment(b, c, d)) || (d3 === 0 && onSegment(c, a, b)) || (d4 === 0 && onSegment(d, a, b));
}

export type NormaliseError = 'self-intersecting' | 'too-few-points' | 'zero-area';

/**
 * Spec 2.1: drop a closing point and repeated points, reject rings with under 3 points, no area or a
 * self-intersection, and return the ring counter-clockwise. Reversing maps input edge i to (n - 2 - i) mod n.
 */
export function normalise(input: Ring): { ring: Ring } | { error: NormaliseError } {
  const ring: Ring = [];
  for (const p of input) {
    if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) return { error: 'too-few-points' };
    if (ring.length === 0 || !same(ring[ring.length - 1]!, p)) ring.push([p[0], p[1]]);
  }
  while (ring.length > 1 && same(ring[0]!, ring[ring.length - 1]!)) ring.pop();
  const n = ring.length;
  if (n < 3) return { error: 'too-few-points' };
  const eps = epsFor(ring);
  if (ring.every((p) => Math.abs(cross(ring[0]!, ring[1]!, p)) <= eps)) return { error: 'zero-area' }; // all on one line
  for (let i = 0; i < n; i++) {
    const a = ring[i]!, b = ring[(i + 1) % n]!;
    // Neighbour i+1 shares b: it folds back if it turns 180 degrees onto edge i.
    const c = ring[(i + 2) % n]!;
    const ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - b[0], vy = c[1] - b[1];
    if (Math.abs(ux * vy - uy * vx) <= eps && ux * vx + uy * vy < 0) return { error: 'self-intersecting' };
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue; // neighbours across the closing point
      if (segmentsTouch(a, b, ring[j]!, ring[(j + 1) % n]!, eps)) return { error: 'self-intersecting' };
    }
  }
  const area = signedArea(ring);
  if (Math.abs(area) < ZERO_AREA_M2) return { error: 'zero-area' };
  return { ring: mergeCollinear(area > 0 ? ring : ring.reverse()) };
}

/** Corners within this distance of the straight line through their neighbours sit on it. */
export const COLLINEAR_M = 1e-3;

/**
 * A side drawn in several straight pieces is one side of the land (MR 33 ข้อ 2 para 1 measures "one side" on the
 * road): drop every corner that lies on the line between its neighbours, to the millimetre, heading the same way.
 */
function mergeCollinear(ring: Ring): Ring {
  const out = [...ring];
  for (let k = 0; out.length > 3 && k < out.length;) {
    const a = out[(k + out.length - 1) % out.length]!, b = out[k]!, c = out[(k + 1) % out.length]!;
    const ac = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const ahead = (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) > 0;
    if (ac > 0 && ahead && Math.abs(cross(a, b, c)) / ac <= COLLINEAR_M) out.splice(k, 1);
    else k++;
  }
  return out;
}
