// Corner and edge picking in screen pixels: no dependency on what the map has rendered yet.
import { describe, expect, it } from 'vitest';
import { hitTest } from '../../src/map/draw';

const sq = [{ x: 100, y: 100 }, { x: 300, y: 100 }, { x: 300, y: 300 }, { x: 100, y: 300 }];

describe('hitTest', () => {
  it('a corner wins within its radius', () => {
    expect(hitTest(sq, { x: 104, y: 97 })).toEqual({ kind: 'vertex', i: 0 });
    expect(hitTest(sq, { x: 298, y: 305 })).toEqual({ kind: 'vertex', i: 2 });
  });
  it('an edge is picked near its line, including the closing edge', () => {
    expect(hitTest(sq, { x: 200, y: 108 })).toEqual({ kind: 'edge', i: 0 });
    expect(hitTest(sq, { x: 95, y: 200 })).toEqual({ kind: 'edge', i: 3 });
  });
  it('the middle of the plot and far away miss', () => {
    expect(hitTest(sq, { x: 200, y: 200 })).toBeNull();
    expect(hitTest(sq, { x: 600, y: 600 })).toBeNull();
    expect(hitTest([], { x: 0, y: 0 })).toBeNull();
  });
});
