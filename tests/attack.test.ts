// Verifier attack suite: runs every case in tests/fixtures/attack.json through compute() and checks each key
// against values worked by hand from docs/research/rules.md and the primary texts (working in the fixture,
// generator in tests/fixtures/attack.gen.mjs). The fixture is never edited to match the code.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { compute, type AppInput } from '../src/compute';
import { DEFAULT_OPTIONS } from '../src/engine/assumptions';
import { openSpaceMin, parkingMin } from '../src/engine/limits';
import type { EngineInput } from '../src/engine/types';

type Val = number | boolean | string | null;
interface Exp { value: Val; clause: string; alt?: { value: Val; clause: string } }
interface Case {
  id: string;
  input: { ring_m: [number, number][]; frontage_edge: number | null; road_width_m: number | null; type: 'condo' | 'office'; disabled_rules: string[] };
  expect: Record<string, Exp>;
  working: string;
}

const cases = JSON.parse(readFileSync(new URL('./fixtures/attack.json', import.meta.url), 'utf8')) as Case[];

// Local metres to lng/lat about the origin (brief): 111,320 x cos(lat) m per degree of longitude, 110,574 m per degree of latitude.
const ORIGIN: [number, number] = [100.5724, 13.7363];
const KX = 111320 * Math.cos((ORIGIN[1] * Math.PI) / 180);
const KY = 110574;
const ll = (pts: [number, number][]): [number, number][] => pts.map(([x, y]) => [ORIGIN[0] + x / KX, ORIGIN[1] + y / KY]);

function run(c: Case) {
  const options = { ...DEFAULT_OPTIONS, disabledRules: c.input.disabled_rules };
  const input: AppInput = {
    ringLngLat: ll(c.input.ring_m), frontageEdge: c.input.frontage_edge, roadWidthM: c.input.road_width_m,
    type: c.input.type, withinStation500m: false, options, chosenClass: 'auto',
  };
  const r = compute(input);
  // The class the texts allow: of the allowed classes, the one with the larger floor area (ties: same floor area).
  const allowed = r.limits.filter((l) => l.allowed);
  const chosen = allowed.length ? allowed.reduce((a, b) => (b.maxGfaM2 > a.maxGfaM2 ? b : a)) : null;
  const ei: EngineInput = {
    plotAreaM2: r.plotAreaM2, roadWidthM: c.input.road_width_m, frontageM: r.frontageM ?? null,
    type: c.input.type, withinStation500m: false, options,
  };
  return { r, chosen, ei };
}

describe('attack fixture vs compute()', () => {
  for (const c of cases) {
    describe(c.id, () => {
      const { r, chosen, ei } = run(c);
      // Open space and parking are evaluated at the floor area the texts allow, so each key fails only for its own rule.
      const gfaExp = c.expect.max_gfa_m2?.value;
      for (const [key, exp] of Object.entries(c.expect)) {
        it(`${key} = ${String(exp.value)} (${exp.clause})`, () => {
          const msg = `${c.id} ${key}: expected ${String(exp.value)} [${exp.clause}]`;
          switch (key) {
            case 'problem':
              expect(r.problems, msg).toContain(exp.value);
              break;
            case 'highrise_allowed':
              expect(r.limits[1].allowed, msg).toBe(exp.value);
              break;
            case 'max_gfa_m2': {
              // A cap: whole-m2 flooring may cost under 1 m2, never more, and it may never be exceeded.
              const v = exp.value as number;
              expect(chosen, msg).not.toBeNull();
              expect(chosen!.maxGfaM2, msg).toBeLessThanOrEqual(v + 1e-6);
              expect(chosen!.maxGfaM2, msg).toBeGreaterThanOrEqual(v - 1);
              break;
            }
            case 'setback_road_m':
            case 'setback_side_m': {
              // A minimum: never below; rounding up to the centimetre is fine.
              const v = exp.value as number;
              expect(chosen, msg).not.toBeNull();
              const got = key === 'setback_road_m' ? chosen!.setbackRoadM : chosen!.setbackNeighbourM;
              expect(got, msg).toBeGreaterThanOrEqual(v - 1e-6);
              expect(got, msg).toBeLessThan(v + 0.01);
              break;
            }
            case 'height_cap_m':
              expect(chosen, msg).not.toBeNull();
              expect(chosen!.heightCapM, msg).toBe(exp.value);
              break;
            case 'open_space_min_m2': {
              // A minimum: never below (1e-3 m2 for the lng/lat round trip); rounding up to the whole m2 is fine.
              const v = exp.value as number;
              const got = openSpaceMin(ei, gfaExp as number).m2;
              expect(got, msg).toBeGreaterThanOrEqual(v - 1e-3);
              expect(got, msg).toBeLessThan(v + 1);
              break;
            }
            case 'parking_min_spaces':
              expect(parkingMin(ei, gfaExp as number, 0).spaces, msg).toBe(exp.value);
              break;
            default:
              throw new Error(`unknown key ${key}`);
          }
        });
      }
    });
  }
});
