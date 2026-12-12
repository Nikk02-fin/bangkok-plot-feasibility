// Plan M4 step 1: the zone check against the traced ย.10-4 block (data/zones/y10-4-demo-block.geojson).
import { describe, expect, it } from 'vitest';
import { zoneCheck } from '../../src/site/zone';

/** Square of side 2h metres centred on [lng, lat], counter-clockwise. */
function square([lng, lat]: [number, number], h: number): [number, number][] {
  const dx = h / (111320 * Math.cos((lat * Math.PI) / 180));
  const dy = h / 110574;
  return [[lng - dx, lat - dy], [lng + dx, lat - dy], [lng + dx, lat + dy], [lng - dx, lat + dy]];
}

describe('zoneCheck', () => {
  it('a plot in the middle of the block is all inside', () => {
    const z = zoneCheck(square([100.5724, 13.7363], 20));
    expect(z.inside).toBe('all');
    expect(z.nearestEdgeM).toBeGreaterThan(100);
  });
  it('a plot at Asok, about 300 m west of the block, is outside', () => {
    const z = zoneCheck(square([100.5604, 13.737], 20));
    expect(z.inside).toBe('none');
    expect(z.nearestEdgeM).toBeGreaterThan(200);
    expect(z.nearestEdgeM).toBeLessThan(400);
  });
  it('a plot straddling Soi Sukhumvit 55 (the east edge) is part inside', () => {
    const z = zoneCheck(square([100.5805, 13.7274], 30));
    expect(z.inside).toBe('part');
    expect(z.nearestEdgeM).toBe(0);
  });
  it('orientation and a closing point do not change the answer', () => {
    const r = square([100.5724, 13.7363], 20);
    expect(zoneCheck([...r].reverse()).inside).toBe('all');
    expect(zoneCheck([...r, r[0]!]).inside).toBe('all');
  });
  it('a broken outline still gets an answer, never a throw', () => {
    const [a, b, c, d] = square([100.5724, 13.7363], 20);
    expect(zoneCheck([a!, c!, b!, d!]).inside).toBe('all'); // bow-tie
    expect(zoneCheck([a!, b!]).inside).toBe('all'); // too few points: judged by the points it has
    expect(zoneCheck([]).inside).toBe('none');
  });
});
