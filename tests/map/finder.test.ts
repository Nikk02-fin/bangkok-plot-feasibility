// Plan M4.2: when to offer "Back to my plot", when to show the pin, and where the pin goes.
import { describe, expect, it } from 'vitest';
import { BACK_BELOW_ZOOM, LABEL_MIN_ZOOM, needsBack, PIN_BELOW_ZOOM, pinAt } from '../../src/map/finder';

describe('finder', () => {
  it('thresholds', () => {
    expect([BACK_BELOW_ZOOM, PIN_BELOW_ZOOM, LABEL_MIN_ZOOM]).toEqual([15, 14, 15]);
  });
  it('back button: zoomed out, or no corner of the plot on screen', () => {
    expect(needsBack(16, 4)).toBe(false);
    expect(needsBack(14.9, 4)).toBe(true);
    expect(needsBack(17, 0)).toBe(true);
    expect(needsBack(15, 1)).toBe(false);
  });
  it('pin sits at the mean of the corners; no corners, no pin', () => {
    const [lng, lat] = pinAt([[100, 13], [100.002, 13], [100.002, 13.002], [100, 13.002]])!;
    expect(lng).toBeCloseTo(100.001, 9);
    expect(lat).toBeCloseTo(13.001, 9);
    expect(pinAt([])).toBeNull();
  });
});
