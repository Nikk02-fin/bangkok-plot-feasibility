// The verdict sentence names what the user gets and the rule that stops it (plan M6 step 1, pulled forward
// for the layout options). Thresholds are stated as thresholds, not as a sliding scale.
import { describe, expect, it } from 'vitest';
import { compute, type AppInput } from '../../src/compute';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';
import { verdict, verdictPending, verdictSecond } from '../../src/ui/verdict';

const O: [number, number] = [100.5724, 13.7363];
const KX = 111320 * Math.cos((O[1] * Math.PI) / 180);
const ll = (pts: [number, number][]): [number, number][] => pts.map(([x, y]) => [O[0] + x / KX, O[1] + y / 110574]);
const base: AppInput = { ringLngLat: ll([[0, 0], [40, 0], [40, 60], [0, 60]]), frontageEdge: 0, roadWidthM: 16, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto' };
const v = (i: AppInput) => verdict(compute(i), i);

describe('verdict', () => {
  it('16 m road: the design with the most floor area leads, with its binding rule; the low-rise on line two', () => {
    expect(v(base)).toBe('An 18-storey condo fits here, as a tower. Floor area is what stops it.');
    expect(verdictSecond(compute(base), base)).toMatch(/^Kept under 23 m, a low-rise block reaches \d+ storeys and 9,999 m²\.$/);
  });
  it('8 m road: the threshold, stated plainly', () => {
    expect(v({ ...base, roadWidthM: 8 })).toBe('A 5-storey condo fits here, as a low-rise block. Road under 10 m: it stays below 23 m and 10,000 m².');
    expect(verdictSecond(compute({ ...base, roadWidthM: 8 }), { ...base, roadWidthM: 8 })).toBeNull();
  });
  it('office', () => {
    expect(v({ ...base, type: 'office' })).toMatch(/^An? \d+-storey office fits here, as a /);
  });
  it('nothing to say without an envelope', () => {
    expect(v({ ...base, roadWidthM: null })).toBeNull();
  });
});

describe('the heading in every other state (M7 audit)', () => {
  it('a plot too small to build on says so, with the reason and its clause on line two', () => {
    const tiny: AppInput = { ...base, ringLngLat: ll([[0, 0], [5, 0], [5, 8], [0, 8]]) };
    expect(v(tiny)).toBe('No building fits on this plot.');
    expect(verdictSecond(compute(tiny), tiny)).toBe('The setbacks, 1.6 m from the road and 3 m from the other edges, leave no ground to build on. (BMA ข้อ 54)');
  });
  it('outside the traced block, the verdict is a what-if, and says why', () => {
    const away: AppInput = { ...base, ringLngLat: base.ringLngLat.map(([x, y]) => [x - 0.0424, y - 0.0113]) };
    expect(compute(away).zone.inside).toBe('none');
    expect(v(away)).toBe('What-if, outside ย.10-4: An 18-storey condo fits here, as a tower. Floor area is what stops it.');
    const both = { ...away, options: { ...DEFAULT_OPTIONS, parkingCountsInFar: false } };
    expect(v(both)).toMatch(/^What-if, outside ย\.10-4 and parking not counted: /);
  });
  it('before there is a verdict, the heading names the one thing to do next', () => {
    expect(verdictPending(compute({ ...base, ringLngLat: ll([[0, 0], [40, 40], [40, 0], [0, 40]]) }))).toBe('Fix the outline to see what fits.');
    expect(verdictPending(compute({ ...base, roadWidthM: null }))).toBe('Set the road width to see what fits.');
    expect(verdictPending(compute({ ...base, frontageEdge: null }))).toBe('Click the edge that faces the road to see what fits.');
    expect(verdictPending(compute({ ...base, ringLngLat: [] }))).toBe('Draw a plot, or start from an example.');
  });
});
