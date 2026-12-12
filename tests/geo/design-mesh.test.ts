// One mesh for a design's floors above ground: a closed prism per floor, a slab gap under each floor's top.
import { describe, expect, it } from 'vitest';
import { designMesh } from '../../src/geo/mesh';

const sq = [[[[0, 0], [10, 0], [10, 10], [0, 10]]]] as [number, number][][][];
const floor = (level: number) => ({ level, bottomM: (level - 1) * 3, topM: level * 3, plate: sq });

describe('designMesh', () => {
  it('a square floor is 12 triangles (top, bottom, four walls) on 8 shared corners... per floor', () => {
    const m = designMesh([floor(1)], [100, 13]);
    expect(m.indices.length / 3).toBe(12);
    const zs = new Set<number>();
    for (let k = 2; k < m.positions.length; k += 3) zs.add(Math.round(m.positions[k]! * 100) / 100);
    expect([...zs].sort((a, b) => a - b)).toEqual([0, 2.8]);
  });
  it('basements are not drawn; floors add up', () => {
    const m = designMesh([{ ...floor(1), level: -1, bottomM: -3, topM: 0 }, floor(1), floor(2)], [100, 13]);
    expect(m.indices.length / 3).toBe(24);
  });
});
