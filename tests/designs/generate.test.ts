// Plan M5 steps 1, 3 and 5; recheck R3 (rooftop structures count in height under the sky plane).
import { describe, expect, it } from 'vitest';
import { compute, type AppInput } from '../../src/compute';
import { checkDesign } from '../../src/designs/check';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';
import { skyPlaneHeightM } from '../../src/engine/limits';
import { PARKING_M2_PER_SPACE } from '../../src/engine/assumptions';

const O: [number, number] = [100.5724, 13.7363];
const KX = 111320 * Math.cos((O[1] * Math.PI) / 180);
const ll = (pts: [number, number][]): [number, number][] => pts.map(([x, y]) => [O[0] + x / KX, O[1] + y / 110574]);
const RECT = ll([[0, 0], [40, 0], [40, 60], [0, 60]]);
const at = (extra: Partial<AppInput> = {}): AppInput => ({ ringLngLat: RECT, frontageEdge: 0, roadWidthM: 16, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto', ...extra });
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);

describe('generateDesigns, worked example at 16 m', () => {
  const i = at();
  const r = compute(i);
  it('three designs: tower, podium + tower, low-rise block', () => {
    expect(r.designs.map((d) => d.id)).toEqual(['tower', 'podium-tower', 'low-rise']);
    expect(r.noBuilding).toBeNull();
  });
  it('every floor table sums to its header, in whole square metres', () => {
    for (const d of r.designs) {
      expect(sum(d.floors.map((f) => f.areaM2))).toBe(d.gfaM2);
      for (const f of d.floors) expect(Number.isInteger(f.areaM2)).toBe(true);
    }
  });
  it('parking floors count in floor area and total spaces x 30 m²', () => {
    for (const d of r.designs) {
      const parking = sum(d.floors.filter((f) => f.use === 'parking').map((f) => f.areaM2));
      expect(parking).toBe(d.parking.spaces * PARKING_M2_PER_SPACE);
      expect(d.parking.areaM2).toBe(parking);
    }
  });
  it('the tower parks below ground, the podium + tower above it', () => {
    const [tower, podium] = r.designs;
    expect(tower!.parking.placement).toBe('basement');
    expect(tower!.floors.filter((f) => f.use === 'parking').every((f) => f.level < 0)).toBe(true);
    expect(podium!.parking.placement).toBe('podium');
    expect(podium!.floors.filter((f) => f.use === 'parking').every((f) => f.level > 0)).toBe(true);
  });
  it('no design exceeds the floor-area cap, and the high-rise designs reach it', () => {
    for (const d of r.designs) expect(d.gfaM2).toBeLessThanOrEqual(d.sizeClass === 'high' ? 19200 : 9999);
    expect(r.designs[0]!.gfaM2).toBe(19200);
    expect(r.designs[1]!.gfaM2).toBe(19200);
  });
  it('every check item of every design passes or is "to confirm"; none fails', () => {
    for (const d of r.designs) for (const c of checkDesign(d, r, i)) expect([d.id, c.rule, c.status]).not.toEqual([d.id, c.rule, 'fail']);
  });
  it('R3: the top floor plus its rooftop structures stays under the sky plane at the back of the top plate', () => {
    for (const d of r.designs) {
      expect(d.rooftopM).toBe(3);
      const top = d.floors.filter((f) => f.level > 0).at(-1)!;
      const backD = Math.max(...top.plate.flat(2).map(([, y]) => y));
      expect(top.topM + d.rooftopM).toBeLessThanOrEqual(skyPlaneHeightM(backD, 16) + 1e-6);
    }
  });
  it('also considered: each option that lost says why', () => {
    expect(r.alsoConsidered.length).toBeGreaterThan(0);
    for (const a of r.alsoConsidered) expect(a.lostBecause.length).toBeGreaterThan(10);
  });
});

describe('generateDesigns on an 8 m road (low class only)', () => {
  const i = at({ roadWidthM: 8 });
  const r = compute(i);
  it('low-rise designs only: under 23 m and 9,999 m²', () => {
    expect(r.designs.length).toBeGreaterThanOrEqual(2);
    for (const d of r.designs) {
      expect(d.sizeClass).toBe('low');
      expect(d.heightM).toBeLessThan(23);
      expect(d.gfaM2).toBeLessThanOrEqual(9999);
      for (const c of checkDesign(d, r, i)) expect(c.status).not.toBe('fail');
    }
  });
  it('tower and podium + tower appear in also considered, blocked by mr33.road10', () => {
    const ids = r.alsoConsidered.filter((a) => a.rule === 'mr33.road10').map((a) => a.id);
    expect(ids).toEqual(expect.arrayContaining(['tower', 'podium-tower']));
  });
});

describe('no legal building', () => {
  it('a 5 x 5 m plot: none, blocked by a setback rule, with a reason', () => {
    const r = compute(at({ ringLngLat: ll([[0, 0], [5, 0], [5, 5], [0, 5]]) }));
    expect(r.designs).toEqual([]);
    expect(r.noBuilding).not.toBeNull();
    expect(r.noBuilding!.blockedBy).toMatch(/setback|openings|road/);
    expect(r.noBuilding!.reason.length).toBeGreaterThan(10);
  });
});

describe('every example plot gets designs or a reason', () => {
  it('the three examples at their estimated roads', async () => {
    const { PRESETS } = await import('../../src/site/presets');
    for (const p of PRESETS) {
      const r = compute({ ringLngLat: p.ring, frontageEdge: p.frontageEdge, roadWidthM: p.roadEstimateM, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto' });
      expect(r.designs.length > 0 || r.noBuilding !== null).toBe(true);
      expect(r.designs.length).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('no shown design fails its own checklist', () => {
  it('every example plot, at its estimate and at 10, 16 and 30 m, both building types', async () => {
    const { PRESETS } = await import('../../src/site/presets');
    const fails: string[] = [];
    for (const p of PRESETS) for (const w of [p.roadEstimateM, 10, 16, 30]) for (const type of ['condo', 'office'] as const) {
      const i: AppInput = { ringLngLat: p.ring, frontageEdge: p.frontageEdge, roadWidthM: w, type, withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto' };
      const r = compute(i);
      for (const d of r.designs) for (const c of checkDesign(d, r, i)) if (c.status === 'fail') fails.push(`${p.id} ${w} m ${type} ${d.id}: ${c.rule} needs ${c.required}, has ${c.actual}`);
    }
    expect(fails).toEqual([]);
  });
});
