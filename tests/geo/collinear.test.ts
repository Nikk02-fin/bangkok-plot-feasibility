// M8 verifier break-it, cause 1: a side drawn as several collinear edges is one side of the land (MR 33 ข้อ 2 para 1
// measures "one side of the land" on the road). Corners on a straight line, to the millimetre, are merged.
import { describe, expect, it } from 'vitest';
import { compute, type AppInput } from '../../src/compute';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';
import { normalise } from '../../src/geo/project';

const O: [number, number] = [100.5724, 13.7363];
const KX = 111320 * Math.cos((O[1] * Math.PI) / 180);
const ll = (pts: [number, number][]): [number, number][] => pts.map(([x, y]) => [O[0] + x / KX, O[1] + y / 110574]);

describe('collinear corners', () => {
  it('are merged: a 40 x 60 rectangle drawn with the road side in four 10 m pieces has four corners', () => {
    const r = normalise([[0, 0], [10, 0], [20, 0], [30, 0], [40, 0], [40, 60], [0, 60]]);
    expect('ring' in r && r.ring.length).toBe(4);
  });
  it('a corner 2 mm off the line stays; a fold back is still an error', () => {
    const r = normalise([[0, 0], [20, 0.002], [40, 0], [40, 60], [0, 60]]);
    expect('ring' in r && r.ring.length).toBe(5);
    expect(normalise([[0, 0], [40, 0], [20, 0], [20, 60]])).toEqual({ error: 'self-intersecting' });
  });
  it('the frontage picked on one 10 m piece is the whole 40 m side: high-rise allowed, 19,200 m², 6 m setbacks', () => {
    const i: AppInput = { ringLngLat: ll([[0, 0], [10, 0], [20, 0], [30, 0], [40, 0], [40, 60], [0, 60]]), frontageEdge: 1, roadWidthM: 16, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto' };
    const r = compute(i);
    expect(Math.round(r.frontageM!)).toBe(40);
    expect(r.limits[1]).toMatchObject({ allowed: true, maxGfaM2: 19200, setbackRoadM: 6, setbackNeighbourM: 6 });
    expect(r.problems).toEqual([]);
  });
  it('a 12.00 m frontage stays 12.00 m after the lng/lat round trip, at any angle (cause 2)', () => {
    for (const deg of [0, 37, 61, 90, 143]) {
      const t = (deg * Math.PI) / 180;
      const rot = (pts: [number, number][]) => pts.map(([x, y]) => [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)] as [number, number]);
      const i: AppInput = { ringLngLat: ll(rot([[0, 0], [12, 0], [12, 200], [0, 200]])), frontageEdge: 0, roadWidthM: 16, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto' };
      const r = compute(i);
      expect(r.frontageM, `${deg}°`).toBe(12);
      expect(r.limits[1].allowed, `${deg}°`).toBe(true);
    }
  });
});
