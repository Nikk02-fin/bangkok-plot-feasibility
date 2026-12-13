// Plan M5 step 5: a frontage edge whose midpoint is within 20 m of a planned road's centre line takes its
// planned width as a preset.
import { describe, expect, it } from 'vitest';
import roads from '../../data/site/planned-roads.json';
import site from '../../public/data/site.geojson?raw';
import { PLANNED_ROAD_SNAP_M, plannedRoadFor, type PlannedRoad } from '../../src/site/planned';

const R = roads.roads as PlannedRoad[];
const KX = 111320 * Math.cos((13.736 * Math.PI) / 180), KY = 110574;
/** A 20 m edge centred `offM` metres east of a point. */
const edgeNear = ([lng, lat]: [number, number], offM: number): [number, number][] => {
  const c: [number, number] = [lng + offM / KX, lat];
  return [[c[0], c[1] - 10 / KY], [c[0], c[1] + 10 / KY], [c[0] + 30 / KX, c[1] + 10 / KY], [c[0] + 30 / KX, c[1] - 10 / KY]];
};
const pointOn = (street: string) => {
  const f = (JSON.parse(site) as { features: { properties: { kind: string; name?: string }; geometry: { coordinates: [number, number][] } }[] }).features.find((x) => x.properties.kind === 'road' && x.properties.name === street)!;
  return f.geometry.coordinates[Math.floor(f.geometry.coordinates.length / 2)]!;
};

describe('plannedRoadFor', () => {
  it('snaps within 20 m', () => expect(PLANNED_ROAD_SNAP_M).toBe(20));
  it('a frontage on Soi 39 gets road ข 38 at 16 m', () => {
    const p = R[0]!.lines[0]![1]! as [number, number];
    expect(plannedRoadFor(edgeNear(p, 8), 0, R)).toMatchObject({ id: 'ข 38', plannedWidthM: 16 });
  });
  it('a frontage on Soi 49/4 gets road ข 41', () => {
    expect(plannedRoadFor(edgeNear(pointOn('Soi Sukhumvit 49/4'), 6), 0, R)).toMatchObject({ id: 'ข 41', plannedWidthM: 16 });
  });
  it('a frontage on Soi Thong Lo 13, the east end of the same leg, gets road ข 41 too', () => {
    expect(plannedRoadFor(edgeNear(pointOn('Soi Thong Lo 13'), 6), 0, R)).toMatchObject({ id: 'ข 41', plannedWidthM: 16, street: 'Soi Sukhumvit 49/11, 49, 49/4 and Soi Thong Lo 13' });
  });
  it('a frontage on Soi Sukhumvit 53 gets nothing', () => {
    expect(plannedRoadFor(edgeNear(pointOn('Soi Sukhumvit 53'), 6), 0, R)).toBeNull();
  });
  it('a frontage 40 m off Soi 39 gets nothing; no frontage edge, nothing', () => {
    const p = R[0]!.lines[0]![1]! as [number, number];
    expect(plannedRoadFor(edgeNear(p, 45), 0, R)).toBeNull();
    expect(plannedRoadFor(edgeNear(p, 8), null, R)).toBeNull();
  });
});
