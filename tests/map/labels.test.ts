// Plan M7 step 1: labels on the 3D (from zoom 15): each edge's length and setback; the road edge also carries the
// planned road strip and the sky-plane height at the front building line. Their text equals the derivation values.
import { describe, expect, it } from 'vitest';
import { compute, type AppInput } from '../../src/compute';
import { derivations } from '../../src/derive';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';
import { skyPlaneHeightM } from '../../src/engine/limits';
import { LABEL_MIN_ZOOM } from '../../src/map/finder';
import { plotLabels } from '../../src/map/labels';
import { PRESETS } from '../../src/site/presets';

const O: [number, number] = [100.5724, 13.7363];
const KX = 111320 * Math.cos((O[1] * Math.PI) / 180);
const ring = ([[0, 0], [40, 0], [40, 60], [0, 60]] as [number, number][]).map(([x, y]) => [O[0] + x / KX, O[1] + y / 110574] as [number, number]);
const at = (w: number, extra: Partial<AppInput> = {}): AppInput => ({
  ringLngLat: ring, frontageEdge: 0, roadWidthM: w, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto', ...extra,
});
const texts = (i: AppInput, cls?: 'low' | 'high') => plotLabels(compute(i), i, cls).features.map((f) => [f.properties.text, ...f.properties.details].join('\n'));

describe('labels on the 3D', () => {
  it('start at zoom 15, the zoom the finder hides labels below', () => {
    expect(LABEL_MIN_ZOOM).toBe(15);
  });
  it('worked example at 16 m (tower): the road edge, three other edges, and the sky plane at the building line', () => {
    expect(texts(at(16))).toEqual([
      'Road 40 m · setback 6 m\nsky plane 44 m at the building line',
      '60 m · 6 m\nsetback 6 m',
      '40 m · 6 m\nsetback 6 m',
      '60 m · 6 m\nsetback 6 m',
    ]);
  });
  it('8 m road (low-rise block): 6 m from the centre line is 2 m from the boundary; sky plane 2 x (2 + 8) = 20 m; the 23 m limit', () => {
    expect(texts(at(8))).toEqual([
      'Road 40 m · setback 2 m\nsky plane 20 m at the building line, 23 m limit',
      '60 m · 3 m\nsetback 3 m',
      '40 m · 3 m\nsetback 3 m',
      '60 m · 3 m\nsetback 3 m',
    ]);
  });
  it('a planned road: the strip is labelled, and the road setback counts from its line', () => {
    const t = texts(at(10, { plannedWidthM: 16 }), 'high');
    // T1: setback 3 + 6 = 9 m; sky plane 2 x (9 + 10) = 38 m at the building line.
    expect(t[0]).toBe('Road 40 m · setback 9 m\n3 m kept for the planned road, then 6 m\nsky plane 38 m at the building line');
  });
  it('a water edge shows its own setback', () => {
    expect(texts(at(16, { waterEdges: [{ edge: 2, wide: true }] }))[2]).toBe('40 m · 6 m\nsetback 6 m, water edge');
    expect(texts(at(8, { waterEdges: [{ edge: 2, wide: true }] }))[2]).toBe('40 m · 6 m\nsetback 6 m, water edge');
  });
  it('no labels while the outline is carried over or broken', () => {
    const r = compute(at(16));
    expect(plotLabels({ ...r, lastValid: true }, at(16)).features).toEqual([]);
    const broken = at(16, { roadWidthM: null });
    expect(plotLabels(compute(broken), broken).features).toEqual([]);
  });
});

describe('label text equals the derivation values', () => {
  for (const p of PRESETS) {
    for (const w of [8, 16, 30]) {
      it(`${p.id} at ${w} m`, () => {
        const i: AppInput = { ringLngLat: p.ring, frontageEdge: p.frontageEdge, roadWidthM: w, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto' };
        const r = compute(i);
        const d = derivations(r, i);
        const t = plotLabels(r, i).features.map((f) => [f.properties.text, ...f.properties.details].join('\n'));
        const road = t.find((x) => x.startsWith('Road '))!;
        expect(road).toContain(`Road ${Math.round(d.frontage!.value * 10) / 10} m`);
        expect(road).toContain(`setback ${Math.round(d.setback!.value * 10) / 10} m`);
        const L = r.limits[r.designs[0]!.sizeClass === 'low' ? 0 : 1];
        expect(road).toContain(`sky plane ${Math.round(skyPlaneHeightM(L.setbackRoadM, w) * 10) / 10} m at the building line`);
        for (const x of t.filter((s) => /^\d/.test(s))) expect(x).toMatch(new RegExp(`setback (${L.setbackNeighbourM}|\\d+(\\.\\d)?) m`));
      });
    }
  }
});
