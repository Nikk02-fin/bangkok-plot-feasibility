// The verdict sentence names what the user gets and the rule that stops it (plan M6 step 1, pulled forward
// for the layout options). Thresholds are stated as thresholds, not as a sliding scale.
import { describe, expect, it } from 'vitest';
import { compute, type AppInput } from '../../src/compute';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';
import { verdict } from '../../src/ui/verdict';

const O: [number, number] = [100.5724, 13.7363];
const KX = 111320 * Math.cos((O[1] * Math.PI) / 180);
const ll = (pts: [number, number][]): [number, number][] => pts.map(([x, y]) => [O[0] + x / KX, O[1] + y / 110574]);
const base: AppInput = { ringLngLat: ll([[0, 0], [40, 0], [40, 60], [0, 60]]), frontageEdge: 0, roadWidthM: 16, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto' };
const v = (i: AppInput) => verdict(compute(i), i);

describe('verdict', () => {
  it('16 m road: floor area stops it', () => {
    expect(v(base)).toBe('A 15-storey condo fits here. Floor area is what stops it.');
  });
  it('8 m road: the threshold, stated plainly', () => {
    expect(v({ ...base, roadWidthM: 8 })).toBe('A 6-storey condo fits here. Road under 10 m: it stays below 23 m and 10,000 m².');
  });
  it('office', () => {
    expect(v({ ...base, type: 'office' })).toMatch(/^A \d+-storey office fits here\./);
  });
  it('nothing to say without an envelope', () => {
    expect(v({ ...base, roadWidthM: null })).toBeNull();
  });
});
