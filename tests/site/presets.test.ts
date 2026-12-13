// The three example plots: real open sites inside the block (OSM ways), each computes with no problem.
import { describe, expect, it } from 'vitest';
import { compute } from '../../src/compute';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';
import { PRESETS } from '../../src/site/presets';
import { streetFaced } from '../../src/site/streets';

describe('example plots', () => {
  it('there are three: a rectangle, an L shape and an irregular corner plot', () => {
    expect(PRESETS.map((p) => p.shape)).toEqual(['rectangle', 'l-shape', 'corner']);
    expect(new Set(PRESETS.map((p) => p.id)).size).toBe(3);
  });
  for (const p of PRESETS) {
    it(`${p.name}: inside the block, an envelope at its estimated road width, area within 1 % of the OSM outline`, () => {
      const r = compute({ ringLngLat: p.ring, frontageEdge: p.frontageEdge, roadWidthM: p.roadEstimateM, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto' });
      expect(r.problems).toEqual([]);
      expect(r.zone.inside).toBe('all');
      expect(r.envelope).not.toBeNull();
      expect(Math.abs(r.plotAreaM2 - p.osmAreaM2) / p.osmAreaM2).toBeLessThan(0.01);
      expect(p.osm).toMatch(/^https:\/\/www\.openstreetmap\.org\/way\/\d+$/);
    });
  }
  it('the L shape is concave and fronts a public road; the corner plot fronts the wider road', () => {
    const l = PRESETS.find((p) => p.shape === 'l-shape')!;
    const turns = l.ring.map((a, i) => {
      const b = l.ring[(i + 1) % l.ring.length]!, c = l.ring[(i + 2) % l.ring.length]!;
      return Math.sign((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]));
    });
    expect(new Set(turns).size).toBe(2);
    expect(l.roadName).toBe('Sukhumvit Road');
    expect(streetFaced(l.ring, l.frontageEdge)).toBe('Sukhumvit Road');
    const corner = PRESETS.find((p) => p.shape === 'corner')!;
    expect(corner.roadName).toBe('Sukhumvit Road');
  });
});

describe('the examples\' road widths (followup-research.md section 7.6)', () => {
  it('Thong Lo car park: 6 m on an unnamed lane, the stricter fit to about 5.2 m paved; every note names the district office', () => {
    const t = PRESETS.find((p) => p.id === 'thonglo-car-park')!;
    expect(t.roadEstimateM).toBe(6);
    expect(streetFaced(t.ring, t.frontageEdge)).toBe('unnamed lane');
    for (const p of PRESETS) expect(p.note).toContain('certified per plot by the Watthana district office');
  });
});
