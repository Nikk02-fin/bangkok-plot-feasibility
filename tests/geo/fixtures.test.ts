// Verifier-written geometry fixtures (tests/fixtures/geometry.json), mapped onto the code as
// docs/spec/geometry.md section 4 says. The fixture file is never edited by the implementer.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { envelopeFromDistances } from '../../src/geo/envelope';
import { insetPerEdge } from '../../src/geo/inset';
import { plateAt } from '../../src/geo/plates';
import { areaM2, type Pt, type Ring } from '../../src/geo/project';

interface Fixture {
  id: string; ring_m: Ring; frontage_edge: number; road_width_m: number; dist_m: number[];
  expect: { inset_area_m2: number; plate_area_m2_at?: Record<string, number>; height_at?: { p: Pt; m: number }[] };
  clause?: string;
}

const path = new URL('../fixtures/geometry.json', import.meta.url);
const raw = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null;
const fixtures: Fixture[] = raw === null ? [] : Array.isArray(raw) ? raw : raw.fixtures ?? raw.cases ?? [];
const AREA_TOL = 0.1;

describe('verifier geometry fixtures', () => {
  it('the fixture file exists and has the six required plots', () => {
    expect(raw, 'tests/fixtures/geometry.json').not.toBeNull();
    expect(fixtures.length).toBeGreaterThanOrEqual(6);
  });
  for (const f of fixtures) {
    describe(f.id, () => {
      // Built inside each test, so one plot that throws fails its own tests and hides no other result.
      const lowClass = f.road_width_m < 10;
      const env = () => envelopeFromDistances({ ring: f.ring_m, frontageEdge: f.frontage_edge, roadWidthM: f.road_width_m },
        f.dist_m, lowClass ? 'low' : 'high', lowClass ? 23 : null);
      it('inset area', () => {
        expect(Math.abs(areaM2(insetPerEdge(f.ring_m, f.dist_m)) - f.expect.inset_area_m2)).toBeLessThanOrEqual(AREA_TOL);
      });
      for (const [t, area] of Object.entries(f.expect.plate_area_m2_at ?? {})) {
        it(`plate area at ${t} m`, () => {
          expect(Math.abs(areaM2(plateAt(env(), Number(t))) - area)).toBeLessThanOrEqual(AREA_TOL);
        });
      }
      for (const h of f.expect.height_at ?? []) {
        it(`height at [${h.p.join(', ')}]`, () => { expect(env().heightAtM(h.p)).toBeCloseTo(h.m, 6); });
      }
    });
  }
});
