// Asserts the engine against the verifier's fixture. The fixture is never edited here.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';
import { autoClass, classLimits, openSpaceMin, parkingMin, roadGfaCap, skyPlaneHeightM } from '../../src/engine/limits';
import type { EngineInput } from '../../src/engine/types';

interface Expect { value: number | boolean | null; unit: string; source: string; clause: string; alt?: { value: number | boolean | null; clause: string } }
interface Fixture {
  plot: { ring_m: [number, number][]; frontage_edge: number; zone: string; type: 'condo' | 'office' };
  cases: { id: string; road_width_m: number; expect: Record<string, Expect> }[];
}

const fx = JSON.parse(readFileSync(new URL('../fixtures/worked-example.json', import.meta.url), 'utf8')) as Fixture;
const xs = fx.plot.ring_m.map((p) => p[0]);
const ys = fx.plot.ring_m.map((p) => p[1]);
const plotW = Math.max(...xs) - Math.min(...xs); // frontage edge 0 runs along x
const plotD = Math.max(...ys) - Math.min(...ys);

function engineValues(roadWidthM: number): Record<string, number | boolean | null> {
  const i: EngineInput = {
    plotAreaM2: plotW * plotD, roadWidthM, frontageM: plotW, type: fx.plot.type,
    withinStation500m: false, options: { ...DEFAULT_OPTIONS, openingsOnAllSides: true },
  };
  const limits = classLimits(i);
  const [, high] = limits;
  const c = autoClass(limits);
  const gfa = c.maxGfaM2;
  const fw = plotW - 2 * c.setbackNeighbourM;
  const fd = plotD - c.setbackRoadM - c.setbackNeighbourM;
  const os = openSpaceMin(i, gfa);
  return {
    highrise_allowed: high.allowed,
    extra_large_allowed: high.allowed && high.maxGfaM2 >= 10000,
    gfa_cap_from_road_m2: roadGfaCap(i)?.m2 ?? null,
    max_gfa_m2: gfa,
    setback_road_m: c.setbackRoadM,
    setback_side_m: c.setbackNeighbourM,
    setback_rear_m: c.setbackNeighbourM,
    footprint_w_m: fw,
    footprint_d_m: fd,
    footprint_m2: fw * fd,
    open_space_min_m2: os.m2,
    permeable_min_m2: os.permeableM2,
    height_front_line_m: skyPlaneHeightM(c.setbackRoadM, roadWidthM),
    height_rear_line_m: skyPlaneHeightM(plotD - c.setbackNeighbourM, roadWidthM),
    height_abs_cap_m: c.heightCapM,
    parking_min_spaces: parkingMin(i, gfa, 0).spaces,
  };
}

describe('worked example vs verifier fixture', () => {
  for (const kase of fx.cases) {
    const actual = engineValues(kase.road_width_m);
    for (const [key, exp] of Object.entries(kase.expect)) {
      it(`${kase.id} ${key} = ${String(exp.value)} (${exp.clause})`, () => {
        expect(key in actual, `engine has no value for ${key}`).toBe(true);
        const got = actual[key];
        if (typeof exp.value === 'number' && typeof got === 'number') expect(got).toBeCloseTo(exp.value, 6);
        else expect(got).toBe(exp.value);
      });
    }
  }
});
