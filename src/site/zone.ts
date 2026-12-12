// Is the plot inside the traced ย.10-4 block? Pure; the block outline is bundled (10 KB), so the zone badge
// is right even when the site files fail to load. Works on any outline, broken ones included: it only tests
// points and segments, never areas.
import blockFile from '../../data/zones/y10-4-demo-block.geojson?raw';

export type ZoneInside = 'all' | 'part' | 'none';
export interface ZoneCheck {
  inside: ZoneInside;
  /** Shortest distance in metres between the plot outline and the block boundary; 0 when they cross. */
  nearestEdgeM: number;
}

interface BlockFeature { properties: { zone: string; block: string; status: string }; geometry: { coordinates: [number, number][][] } }
const BLOCK = (JSON.parse(blockFile) as { features: BlockFeature[] }).features[0]!;
/** The block outline, lng/lat, closing point dropped. */
export const BLOCK_RING: [number, number][] = BLOCK.geometry.coordinates[0]!.slice(0, -1);
export const BLOCK_NAME: string = BLOCK.properties.block;

type P = [number, number];
const M_PER_DEG_LAT = 110574;
const M_PER_DEG_LNG_EQUATOR = 111320;

function project(points: P[], origin: P): P[] {
  const kx = M_PER_DEG_LNG_EQUATOR * Math.cos((origin[1] * Math.PI) / 180);
  return points.map(([lng, lat]) => [(lng - origin[0]) * kx, (lat - origin[1]) * M_PER_DEG_LAT]);
}

function inside([x, y]: P, poly: P[]): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!; const [xj, yj] = poly[j]!;
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

const cross = (o: P, a: P, b: P) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
function segmentsMeet(a: P, b: P, c: P, d: P): boolean {
  const d1 = cross(c, d, a), d2 = cross(c, d, b), d3 = cross(a, b, c), d4 = cross(a, b, d);
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return true;
  const on = (p: P, q: P, r: P) => Math.min(p[0], q[0]) <= r[0] && r[0] <= Math.max(p[0], q[0]) && Math.min(p[1], q[1]) <= r[1] && r[1] <= Math.max(p[1], q[1]);
  return (d1 === 0 && on(c, d, a)) || (d2 === 0 && on(c, d, b)) || (d3 === 0 && on(a, b, c)) || (d4 === 0 && on(a, b, d));
}
function pointSegment([x, y]: P, [ax, ay]: P, [bx, by]: P): number {
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
  const t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)) : 0;
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}
const edges = (r: P[]): [P, P][] => (r.length < 2 ? [] : r.map((p, i) => [p, r[(i + 1) % r.length]!]));

export function zoneCheck(ringLngLat: [number, number][]): ZoneCheck {
  const pts = ringLngLat.filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b));
  if (pts.length === 0) return { inside: 'none', nearestEdgeM: Infinity };
  const origin = pts[0]!;
  const plot = project(pts, origin);
  const block = project(BLOCK_RING, origin);
  const plotEdges = edges(plot);
  const blockEdges = edges(block);

  const crosses = plotEdges.some(([a, b]) => blockEdges.some(([c, d]) => segmentsMeet(a, b, c, d)));
  if (crosses) return { inside: 'part', nearestEdgeM: 0 };

  let nearest = Infinity;
  for (const p of plot) for (const [c, d] of blockEdges) nearest = Math.min(nearest, pointSegment(p, c, d));
  for (const q of block) for (const [a, b] of plotEdges) nearest = Math.min(nearest, pointSegment(q, a, b));

  // No crossing: the outline is wholly inside or wholly outside the block, unless it swallows the block.
  if (inside(plot[0]!, block)) return { inside: 'all', nearestEdgeM: nearest };
  if (plot.length >= 3 && inside(block[0]!, plot)) return { inside: 'part', nearestEdgeM: 0 };
  return { inside: 'none', nearestEdgeM: nearest };
}
