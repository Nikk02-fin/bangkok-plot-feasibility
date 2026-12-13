// One mesh for a design's floors above ground: one closed prism per run of floors with the same plate, no slab gap.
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
    // No slab gap (13 Dec): a floor runs its full 3 m, so the mass has no stripes.
    expect([...zs].sort((a, b) => a - b)).toEqual([0, 3]);
  });
  it('basements are not drawn; floors with the same plate stack into one block, with no seam between them', () => {
    const m = designMesh([{ ...floor(1), level: -1, bottomM: -3, topM: 0 }, floor(1), floor(2)], [100, 13]);
    expect(m.indices.length / 3).toBe(12);
    const zs = new Set<number>();
    for (let k = 2; k < m.positions.length; k += 3) zs.add(Math.round(m.positions[k]! * 100) / 100);
    expect([...zs].sort((a, b) => a - b)).toEqual([0, 6]);
  });
  it('a floor with a different plate is its own block', () => {
    const f2 = floor(2);
    const smaller = { ...f2, plate: [[f2.plate[0]![0]!.map(([x, y]) => [x * 0.5, y * 0.5] as [number, number])]] };
    expect(designMesh([floor(1), smaller], [100, 13]).indices.length / 3).toBe(24);
  });
});
