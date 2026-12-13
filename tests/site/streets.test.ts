// The street a plot faces (M7.1 header): the nearest public road within 40 m of the road edge's middle, named or not.
import { describe, expect, it } from 'vitest';
import { PRESETS } from '../../src/site/presets';
import { STREET_SNAP_M, streetFaced } from '../../src/site/streets';

describe('streetFaced', () => {
  it('the examples: an unnamed lane, Sukhumvit Road twice', () => {
    expect(PRESETS.map((p) => streetFaced(p.ring, p.frontageEdge))).toEqual(['unnamed lane', 'Sukhumvit Road', 'Sukhumvit Road']);
  });
  it('nothing without a road edge, or with no public road within 40 m', () => {
    expect(STREET_SNAP_M).toBe(40);
    expect(streetFaced(PRESETS[0]!.ring, null)).toBeNull();
    const far: [number, number][] = [[100.53, 13.725], [100.5304, 13.725], [100.5304, 13.7254]];
    expect(streetFaced(far, 0)).toBeNull();
  });
});
