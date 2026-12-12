// Plan M4 step 2: compute(input) is the only entry the UI calls. Pure, never throws, never returns NaN.
import { describe, expect, it } from 'vitest';
import { compute, type AppInput } from '../../src/compute';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';
import { areaM2 } from '../../src/geo/project';
import { budgetMs } from '../budget';
import { PLOT12 } from '../geo/plots';

const ORIGIN: [number, number] = [100.5724, 13.7363];
const KX = 111320 * Math.cos((ORIGIN[1] * Math.PI) / 180);
const KY = 110574;
/** Local metres (x east, y north) around ORIGIN to lng/lat, the inverse of toLocal for a ring starting at ORIGIN. */
const ll = (pts: [number, number][], o: [number, number] = ORIGIN): [number, number][] => pts.map(([x, y]) => [o[0] + x / KX, o[1] + y / KY]);
const RECT = ll([[0, 0], [40, 0], [40, 60], [0, 60]]);
const base: AppInput = { ringLngLat: RECT, frontageEdge: 0, roadWidthM: 16, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto' };

const noNaN = (v: unknown): boolean => {
  if (typeof v === 'number') return !Number.isNaN(v);
  if (Array.isArray(v)) return v.every(noNaN);
  if (v && typeof v === 'object' && !ArrayBuffer.isView(v)) return Object.values(v).every(noNaN);
  return true;
};

describe('compute', () => {
  it('worked example: 40 x 60 m plot on a 16 m road gives the high class envelope', () => {
    const r = compute(base);
    expect(r.problems).toEqual([]);
    expect(r.plotAreaM2).toBeCloseTo(2400, 6);
    expect(r.frontageM).toBeCloseTo(40, 6);
    expect(r.zone.inside).toBe('all');
    expect(r.chosen?.sizeClass).toBe('high');
    // Floating error from the lng/lat round trip must not cost a square metre when FAR is floored.
    expect(r.plotAreaM2).toBe(2400);
    expect(r.chosen?.maxGfaM2).toBe(19200);
    expect(r.envelope).not.toBeNull();
    expect(areaM2(r.envelope!.footprint)).toBeCloseTo(1344, 1);
    expect(r.mesh!.indices.length).toBeGreaterThan(0);
    expect(r.mesh!.origin).toEqual(RECT[0]);
    expect(r.rows.length).toBeGreaterThan(10);
    expect(r.lastValid).toBe(false);
    expect(r.designs).toEqual([]);
    expect(r.noBuilding).toBeNull();
  });

  it('8 m road: auto picks the low class; asking for high gives no envelope and says what blocks it', () => {
    const r = compute({ ...base, roadWidthM: 8 });
    expect(r.chosen?.sizeClass).toBe('low');
    expect(areaM2(r.envelope!.footprint)).toBeCloseTo(1870, 1);
    const h = compute({ ...base, roadWidthM: 8, chosenClass: 'high' });
    expect(h.chosen?.sizeClass).toBe('high');
    expect(h.chosen?.blockedBy).toBe('mr33.road10');
    expect(h.envelope).toBeNull();
    expect(h.mesh).toBeNull();
  });

  it('a clockwise outline keeps the frontage on the same physical edge', () => {
    // Same rectangle drawn clockwise; its edge 3 runs from (40, 0) to (0, 0), the south edge.
    const cw = ll([[0, 0], [0, 60], [40, 60], [40, 0]]);
    const r = compute({ ...base, ringLngLat: cw, frontageEdge: 3 });
    expect(r.problems).toEqual([]);
    expect(r.frontageM).toBeCloseTo(40, 6);
    expect(areaM2(r.envelope!.footprint)).toBeCloseTo(1344, 1);
    expect(r.envelope!.heightAtM([20, 6])).toBeCloseTo(44, 6);
  });

  it('a closing point and repeated points do not move the frontage', () => {
    const [a, b, c, d] = RECT;
    const r = compute({ ...base, ringLngLat: [a!, a!, b!, c!, d!, a!], frontageEdge: 1 });
    expect(r.problems).toEqual([]);
    expect(r.frontageM).toBeCloseTo(40, 6);
    expect(areaM2(r.envelope!.footprint)).toBeCloseTo(1344, 1);
  });

  it('an outline that crosses itself reports it, with no envelope and no throw', () => {
    const [a, b, c, d] = RECT;
    const r = compute({ ...base, ringLngLat: [a!, c!, b!, d!] });
    expect(r.problems).toContain('self-intersecting');
    expect(r.envelope).toBeNull();
    expect(r.mesh).toBeNull();
    expect(r.zone.inside).toBe('all');
    expect(noNaN(r)).toBe(true);
  });

  it('too few points, NaN coordinates and an empty outline report a problem, never throw', () => {
    for (const ring of [[], RECT.slice(0, 2), [[Number.NaN, 13.7], ...RECT.slice(1)]] as [number, number][][]) {
      const r = compute({ ...base, ringLngLat: ring });
      expect(r.problems).toContain('too-few-points');
      expect(r.envelope).toBeNull();
      expect(r.plotAreaM2).toBe(0);
      expect(noNaN(r)).toBe(true);
    }
  });

  it('no road width, a bad road width or no frontage: no envelope, the problem named, no NaN anywhere', () => {
    const cases: [Partial<AppInput>, string][] = [
      [{ roadWidthM: null }, 'no-road-width'], [{ roadWidthM: 0 }, 'bad-road-width'], [{ roadWidthM: 200 }, 'bad-road-width'],
      [{ frontageEdge: null }, 'no-frontage'], [{ frontageEdge: 9 }, 'no-frontage'],
    ];
    for (const [patch, problem] of cases) {
      const r = compute({ ...base, ...patch });
      expect(r.problems).toContain(problem);
      expect(r.envelope).toBeNull();
      expect(r.plotAreaM2).toBeCloseTo(2400, 6);
      expect(noNaN(r)).toBe(true);
    }
  });

  it('a plot outside the block is still computed, with the zone saying so', () => {
    const asok = ll([[0, 0], [40, 0], [40, 60], [0, 60]], [100.5604, 13.737]);
    const r = compute({ ...base, ringLngLat: asok });
    expect(r.zone.inside).toBe('none');
    expect(r.envelope).not.toBeNull();
    expect(areaM2(r.envelope!.footprint)).toBeCloseTo(1344, 1);
  });

  it(`12-vertex plot: median under ${budgetMs()} ms`, () => {
    const input: AppInput = { ...base, ringLngLat: ll(PLOT12), frontageEdge: 0 };
    for (let k = 0; k < 20; k++) compute(input);
    const ms: number[] = [];
    for (let k = 0; k < 100; k++) { const t0 = performance.now(); compute(input); ms.push(performance.now() - t0); }
    ms.sort((x, y) => x - y);
    process.stderr.write(`\nPERF compute(), 12-vertex plot: median ${ms[50]!.toFixed(2)} ms, p95 ${ms[95]!.toFixed(2)} ms\n`);
    expect(compute(input).problems).toEqual([]);
    expect(ms[50]).toBeLessThan(budgetMs());
  });
});
