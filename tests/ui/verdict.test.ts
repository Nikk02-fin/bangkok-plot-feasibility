// The verdict (M7.1): a plain label, "Up to N storeys, H m", and one line naming the form, the limit and the
// low-rise option. No narrative. Thresholds are named as thresholds.
import { describe, expect, it } from 'vitest';
import { compute, type AppInput } from '../../src/compute';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';
import { verdict, verdictLine, verdictPending } from '../../src/ui/panel/model';

const O: [number, number] = [100.5724, 13.7363];
const KX = 111320 * Math.cos((O[1] * Math.PI) / 180);
const ll = (pts: [number, number][]): [number, number][] => pts.map(([x, y]) => [O[0] + x / KX, O[1] + y / 110574]);
const base: AppInput = { ringLngLat: ll([[0, 0], [40, 0], [40, 60], [0, 60]]), frontageEdge: 0, roadWidthM: 16, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto' };
const v = (i: AppInput) => verdict(compute(i), i);
const line = (i: AppInput) => verdictLine(compute(i), i);

describe('verdict', () => {
  it('16 m road: the tower with the most floor area leads; FAR limits it; the low-rise option follows', () => {
    expect(v(base)).toBe('Up to 18 storeys, 57.6 m');
    expect(line(base)).toMatch(/^A condo tower\. The limit is the floor area: zone ย\.10 allows 8 times the plot\. A low-rise under 23 m would have \d+ storeys\.$/);
  });
  it('8 m road: the threshold, named', () => {
    expect(v({ ...base, roadWidthM: 8 })).toBe('Up to 5 storeys, 16 m');
    expect(line({ ...base, roadWidthM: 8 })).toBe('A condo low-rise block. The limit is your road: under 10 m wide, the law only allows a building under 23 m high and under 10,000 m².');
  });
  it('office', () => {
    expect(line({ ...base, type: 'office' })).toMatch(/^An office [a-z -]+\. The limit is /);
  });
  it('nothing to say without an envelope', () => {
    expect(v({ ...base, roadWidthM: null })).toBeNull();
  });
  it('no narrative anywhere in the verdict', () => {
    for (const w of [6, 8, 10, 16, 30]) {
      for (const t of ['condo', 'office'] as const) {
        const i = { ...base, roadWidthM: w, type: t };
        expect(`${v(i)} ${line(i)}`).not.toMatch(/fits here|is what stops it|stays below|Kept under|reaches/);
      }
    }
  });
});

describe('the heading in every other state', () => {
  it('a plot too small to build on says so, with the reason and its clause on the line', () => {
    const tiny: AppInput = { ...base, ringLngLat: ll([[0, 0], [5, 0], [5, 8], [0, 8]]) };
    expect(v(tiny)).toBe('No building fits on this plot.');
    expect(line(tiny)).toBe('The setbacks, 1.6 m from the road and 3 m from the other edges, leave no ground to build on. (BMA ข้อ 54)');
  });
  it('outside the traced block, the verdict is a what-if, and the line says why', () => {
    const away: AppInput = { ...base, ringLngLat: base.ringLngLat.map(([x, y]) => [x - 0.0424, y - 0.0113]) };
    expect(compute(away).zone.inside).toBe('none');
    expect(v(away)).toBe('What-if: up to 18 storeys, 57.6 m');
    expect(line(away)).toMatch(/^Outside ย\.10-4\. A condo tower\./);
    const both = { ...away, options: { ...DEFAULT_OPTIONS, parkingCountsInFar: false } };
    expect(line(both)).toMatch(/^Outside ย\.10-4; parking not counted\. /);
  });
  it('before there is a verdict, the heading names the next step', () => {
    expect(verdictPending(compute({ ...base, ringLngLat: ll([[0, 0], [40, 40], [40, 0], [0, 40]]) }))).toBe('Outline crosses itself: drag a corner back.');
    expect(verdictPending(compute({ ...base, roadWidthM: null }))).toBe('Road width: pick it on the map, or set it above.');
    expect(verdictPending(compute({ ...base, frontageEdge: null }))).toBe('Pick the road side on the map.');
    expect(verdictPending(compute({ ...base, ringLngLat: [] }))).toBe('Draw a plot, or pick an example.');
  });
});
