// Plan M3 step 3: the worked-example rectangle and the L shape, against the definitions in docs/spec/geometry.md.
import { describe, expect, it } from 'vitest';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';
import { classLimits } from '../../src/engine/limits';
import type { EngineInput } from '../../src/engine/types';
import { buildEnvelope } from '../../src/geo/envelope';
import { plateAt } from '../../src/geo/plates';
import { insetPerEdge } from '../../src/geo/inset';
import { areaM2, type Ring } from '../../src/geo/project';

const rect: Ring = [[0, 0], [40, 0], [40, 60], [0, 60]];
const input = (roadWidthM: number): EngineInput =>
  ({ plotAreaM2: 2400, roadWidthM, frontageM: 40, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS });
const high16 = classLimits(input(16))[1];
const low8 = classLimits(input(8))[0];

describe('worked-example rectangle', () => {
  it('high class, 16 m road', () => {
    const env = buildEnvelope({ ring: rect, frontageEdge: 0, roadWidthM: 16 }, high16);
    expect(areaM2(env.footprint)).toBeCloseTo(1344, 1);
    expect(env.heightAtM([20, 6])).toBeCloseTo(44, 6);
    expect(env.heightAtM([20, 54])).toBeCloseTo(140, 6);
    expect(areaM2(plateAt(env, 44))).toBeCloseTo(1344, 1);
    expect(areaM2(plateAt(env, 44.8))).toBeCloseTo(1332.8, 1);
    expect(areaM2(plateAt(env, 48))).toBeCloseTo(1288, 1);
  });
  it('low class, 8 m road', () => {
    const env = buildEnvelope({ ring: rect, frontageEdge: 0, roadWidthM: 8 }, low8);
    expect(areaM2(env.footprint)).toBeCloseTo(1870, 1);
    expect(env.heightAtM([20, 2])).toBeCloseTo(20, 6);
    expect(env.heightAtM([20, 30])).toBe(23); // class cap; designs keep the roof-deck floor under it
    expect(areaM2(plateAt(env, 22.4))).toBeCloseTo(34 * (57 - 3.2), 1); // d >= 22.4 / 2 - 8 = 3.2
    expect(plateAt(env, 23)).toEqual([]); // cap is exclusive
  });
});

describe('L shape, 3 m all round', () => {
  // The plan's hand check (1,236 m2) mitred the reflex corner at (20, 30). By the spec (distance to the edge
  // as a segment), the inset keeps the 3 x 3 m square at that corner minus a quarter disc of radius 3:
  // 1,236 + 9 - 9 * pi / 4 = 1,237.93 m2.
  it('rounds the reflex corner', () => {
    const L: Ring = [[0, 0], [40, 0], [40, 30], [20, 30], [20, 60], [0, 60]];
    expect(areaM2(insetPerEdge(L, [3, 3, 3, 3, 3, 3]))).toBeCloseTo(1236 + 9 - (9 * Math.PI) / 4, 1);
  });
});
