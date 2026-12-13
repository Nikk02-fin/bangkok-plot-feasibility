// The street a plot's road edge faces, for the panel header: the public road whose centre line passes closest to the
// middle of the road edge, within STREET_SNAP_M; "unnamed lane" when OSM has no name for it. From OpenStreetMap via the committed site file
// (data/site/streets.json, built by scripts/build_streets.mjs).
import streetsData from '../../data/site/streets.json';

export const STREET_SNAP_M = 40;
export interface Street { name: string | null; lines: number[][][] }
const STREETS = streetsData as Street[];

export function streetFaced(ringLngLat: [number, number][], frontageEdge: number | null, streets: Street[] = STREETS): string | null {
  if (frontageEdge === null || ringLngLat.length < 2 || frontageEdge >= ringLngLat.length) return null;
  const a = ringLngLat[frontageEdge]!, b = ringLngLat[(frontageEdge + 1) % ringLngLat.length]!;
  const mid: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const kx = 111320 * Math.cos((mid[1] * Math.PI) / 180), ky = 110574;
  const xy = (p: number[]): [number, number] => [(p[0]! - mid[0]) * kx, (p[1]! - mid[1]) * ky];
  let best: { d: number; name: string | null } | null = null;
  for (const s of streets) for (const line of s.lines) for (let k = 0; k < line.length - 1; k++) {
    const [ax, ay] = xy(line[k]!), [bx, by] = xy(line[k + 1]!);
    const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
    const t = L ? Math.max(0, Math.min(1, (-ax * dx - ay * dy) / L)) : 0;
    const d = Math.hypot(ax + t * dx, ay + t * dy);
    if (!best || d < best.d) best = { d, name: s.name };
  }
  return best && best.d <= STREET_SNAP_M ? best.name ?? 'unnamed lane' : null;
}
