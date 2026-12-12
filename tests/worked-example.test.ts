// Independent check of the worked example. Expected values in tests/fixtures/worked-example.json
// were derived by hand from the primary texts; the "working" field on each key shows the arithmetic.
import { describe, expect, it } from 'vitest';
import fixture from './fixtures/worked-example.json';
import { rule, param } from '../src/engine/rules';
import { HIGH_RISE_M, EXTRA_LARGE_M2, UNDER_EXTRA_LARGE_M2 } from '../src/engine/assumptions';

const KEYS = [
  'highrise_allowed', 'extra_large_allowed', 'gfa_cap_from_road_m2', 'max_gfa_m2',
  'setback_road_m', 'setback_side_m', 'setback_rear_m', 'footprint_w_m', 'footprint_d_m',
  'footprint_m2', 'open_space_min_m2', 'permeable_min_m2', 'height_front_line_m',
  'height_rear_line_m', 'height_abs_cap_m', 'parking_min_spaces',
] as const;

type Entry = { value: number | boolean | null; unit: string; source: string; clause: string };
const cases = fixture.cases as unknown as { id: string; road_width_m: number; expect: Record<string, Entry> }[];
const num = (c: (typeof cases)[number], k: string) => c.expect[k].value as number;

const LAND = 40 * 60;

describe('fixture shape', () => {
  it('plot is the 40 x 60 rectangle fronting edge AB', () => {
    expect(fixture.plot.ring_m).toEqual([[0, 0], [40, 0], [40, 60], [0, 60]]);
    expect(fixture.plot.frontage_edge).toBe(0);
  });
  for (const c of cases) {
    it(`${c.id} has every key with unit, source and clause`, () => {
      for (const k of KEYS) {
        const e = c.expect[k];
        expect(e, k).toBeDefined();
        expect(['m', 'm2', 'spaces', 'none']).toContain(e.unit);
        expect(e.source.length).toBeGreaterThan(0);
        expect(e.clause.length).toBeGreaterThan(0);
      }
    });
  }
});

describe('fixture arithmetic is internally consistent', () => {
  for (const c of cases) {
    const W = c.road_width_m;
    it(`${c.id}: footprint = plot minus setbacks`, () => {
      expect(num(c, 'footprint_w_m')).toBeCloseTo(40 - 2 * num(c, 'setback_side_m'), 9);
      expect(num(c, 'footprint_d_m')).toBeCloseTo(60 - num(c, 'setback_road_m') - num(c, 'setback_rear_m'), 9);
      expect(num(c, 'footprint_m2')).toBeCloseTo(num(c, 'footprint_w_m') * num(c, 'footprint_d_m'), 9);
    });
    it(`${c.id}: sky plane h = 2 x (W + d)`, () => {
      expect(num(c, 'height_front_line_m')).toBeCloseTo(2 * (W + num(c, 'setback_road_m')), 9);
      expect(num(c, 'height_rear_line_m')).toBeCloseTo(2 * (W + 60 - num(c, 'setback_rear_m')), 9);
    });
    it(`${c.id}: open space >= 4% GFA and >= 30% plot; permeable = half`, () => {
      const os = num(c, 'open_space_min_m2');
      expect(os).toBeCloseTo(Math.max(0.04 * num(c, 'max_gfa_m2'), 0.3 * LAND), 9);
      expect(num(c, 'permeable_min_m2')).toBeCloseTo(os / 2, 9);
    });
    it(`${c.id}: parking = ceil(GFA / 120)`, () => {
      expect(num(c, 'parking_min_spaces')).toBe(Math.ceil(num(c, 'max_gfa_m2') / 120));
    });
    it(`${c.id}: max GFA <= FAR 8 x plot and <= road cap`, () => {
      expect(num(c, 'max_gfa_m2')).toBeLessThanOrEqual(8 * LAND);
      expect(num(c, 'max_gfa_m2')).toBeLessThanOrEqual(num(c, 'gfa_cap_from_road_m2'));
    });
  }
});

describe('rule table matches values derived from the texts', () => {
  it('plan ข้อ 17 para 3: FAR 8, OSR 4%, permeable 50% of open space', () => {
    expect(rule('plan.far').value).toBe(8);
    expect(rule('plan.osr').value).toBeCloseTo(0.04, 12);
    expect(rule('plan.permeable').value).toBeCloseTo(0.5, 12);
  });
  it('class thresholds: high-rise 23 m, extra-large 10,000 m2, under-XL 9,999', () => {
    expect(HIGH_RISE_M).toBe(23);
    expect(EXTRA_LARGE_M2).toBe(10000);
    expect(UNDER_EXTRA_LARGE_M2).toBe(9999);
  });
  it('MR33 ข้อ 2: 10 m road up to 30,000 m2, 18 m above; 12 m frontage', () => {
    expect(rule('mr33.road10').value).toBe(10);
    expect(param('mr33.road10', 'maxGfaM2')).toBe(30000);
    expect(param('mr33.road10', 'frontageM')).toBe(12);
    expect(rule('mr33.road18').value).toBe(18);
  });
  it('MR33 ข้อ 4 setback 6 m; ข้อ 5 FAR 10', () => {
    expect(rule('mr33.setback6').value).toBe(6);
    expect(rule('mr33.far10').value).toBe(10);
  });
  it('BMA ข้อ 50 para 2 road setbacks', () => {
    expect(rule('bma.road6c').value).toBe(6);
    expect(rule('bma.road10pct').value).toBeCloseTo(0.1, 12);
    expect(param('bma.road10pct', 'minRoadM')).toBe(10);
    expect(param('bma.road10pct', 'maxRoadM')).toBe(20);
    expect(rule('bma.road2m').value).toBe(2);
  });
  it('openings 3 m, sky plane 2, open space 30% of plot, parking 120 m2 / 1 per unit', () => {
    expect(rule('bma.openings3').value).toBe(3);
    expect(rule('bma.skyplane').value).toBe(2);
    expect(rule('bma.open30').value).toBeCloseTo(0.3, 12);
    expect(rule('bma.park120').value).toBe(120);
    expect(param('bma.park120', 'areaM2')).toBe(2000);
    expect(rule('bma.parkUnit').value).toBe(1);
  });
  it('fixture numbers rebuilt from the rule table', () => {
    const [w16, w8] = cases;
    const far = rule('plan.far').value * LAND;
    expect(num(w16, 'max_gfa_m2')).toBe(far);
    expect(num(w16, 'setback_road_m')).toBe(rule('mr33.setback6').value);
    expect(num(w16, 'open_space_min_m2')).toBeCloseTo(rule('plan.osr').value * far, 9);
    expect(num(w8, 'max_gfa_m2')).toBe(UNDER_EXTRA_LARGE_M2);
    expect(num(w8, 'setback_road_m')).toBeCloseTo(rule('bma.road6c').value - 8 / 2, 9);
    expect(num(w8, 'setback_side_m')).toBe(rule('bma.openings3').value);
    expect(num(w8, 'open_space_min_m2')).toBeCloseTo(rule('bma.open30').value * LAND, 9);
    expect(num(w8, 'parking_min_spaces')).toBe(Math.ceil(UNDER_EXTRA_LARGE_M2 / rule('bma.park120').value));
  });
});
