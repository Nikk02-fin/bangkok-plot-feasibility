// Planned road widening presets (Plan ข้อ 44, transport annex): which planned road a frontage edge lies on.
// The lines are bundled (data/site/planned-roads.json, built by scripts/build_planned_roads.mjs), so the preset
// works without the site files.

export const PLANNED_ROAD_SNAP_M = 20;
export interface PlannedRoad { id: string; street: string; plannedWidthM: number; draftNote: string; lines: number[][][] }
export interface PlannedMatch { id: string; street: string; plannedWidthM: number; draftNote: string }

/** The planned road whose centre line passes within 20 m of the frontage edge's midpoint, or null. */
export function plannedRoadFor(ringLngLat: [number, number][], frontageEdge: number | null, roads: PlannedRoad[]): PlannedMatch | null {
  if (frontageEdge === null || ringLngLat.length < 2 || frontageEdge >= ringLngLat.length) return null;
  const a = ringLngLat[frontageEdge]!, b = ringLngLat[(frontageEdge + 1) % ringLngLat.length]!;
  const mid: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const kx = 111320 * Math.cos((mid[1] * Math.PI) / 180), ky = 110574;
  const xy = (p: number[]): [number, number] => [(p[0]! - mid[0]) * kx, (p[1]! - mid[1]) * ky];
  let best: { d: number; r: PlannedRoad } | null = null;
  for (const r of roads) for (const line of r.lines) for (let k = 0; k < line.length - 1; k++) {
    const [ax, ay] = xy(line[k]!), [bx, by] = xy(line[k + 1]!);
    const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
    const t = L ? Math.max(0, Math.min(1, (-ax * dx - ay * dy) / L)) : 0;
    const d = Math.hypot(ax + t * dx, ay + t * dy);
    if (!best || d < best.d) best = { d, r };
  }
  if (!best || best.d > PLANNED_ROAD_SNAP_M) return null;
  const { id, street, plannedWidthM, draftNote } = best.r;
  return { id, street, plannedWidthM, draftNote };
}
