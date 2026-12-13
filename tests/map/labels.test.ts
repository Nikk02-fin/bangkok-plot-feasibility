// Dimensions on the map (candidate's call, 13 Dec): each edge's length along it; the setback written once on the
// dashed building line; an edge's own setback only where it differs (the road edge on a narrow road, a canal edge);
// the detail (setback, sky plane) for hover or click. Their numbers equal the derivation values.
import { describe, expect, it } from 'vitest';
import { compute, type AppInput } from '../../src/compute';
import { derivations } from '../../src/derive';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';
import { skyPlaneHeightM } from '../../src/engine/limits';
import { MIN_EDGE_PX, MIN_ZOOM } from '../../src/map/dims';
import { plotDims } from '../../src/map/labels';
import { PRESETS } from '../../src/site/presets';

const O: [number, number] = [100.5724, 13.7363];
const KX = 111320 * Math.cos((O[1] * Math.PI) / 180);
const ring = ([[0, 0], [40, 0], [40, 60], [0, 60]] as [number, number][]).map(([x, y]) => [O[0] + x / KX, O[1] + y / 110574] as [number, number]);
const at = (w: number, extra: Partial<AppInput> = {}): AppInput => ({
  ringLngLat: ring, frontageEdge: 0, roadWidthM: w, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto', ...extra,
});
const dims = (i: AppInput, cls?: 'low' | 'high') => plotDims(compute(i), i, cls);
const texts = (i: AppInput, cls?: 'low' | 'high') => dims(i, cls).edges.map((e) => e.text);

describe('dimensions on the map', () => {
  it('show from zoom 16, on edges at least 60 px long on screen', () => {
    expect([MIN_ZOOM, MIN_EDGE_PX]).toEqual([16, 60]);
  });
  it('worked example at 16 m (tower): lengths only, the road edge named, the 6 m setback once on the building line', () => {
    expect(texts(at(16))).toEqual(['Road · 40 m', '60 m', '40 m', '60 m']);
    const bl = dims(at(16)).buildingLine!;
    expect(bl.labels).toEqual([{ text: 'setback 6 m', side: 'any' }]);
    expect(bl.rings).toHaveLength(1);
    expect(dims(at(16)).edges[0]!.details).toEqual(['Road edge 40 m', 'setback 6 m', 'sky plane 44 m at the building line']);
  });
  it('8 m road (low-rise): the building line carries 2 m on the road side and 3 m on the rest, each once', () => {
    expect(texts(at(8))).toEqual(['Road · 40 m', '60 m', '40 m', '60 m']);
    const d = dims(at(8));
    expect(d.buildingLine!.labels).toEqual([{ text: 'setback 2 m', side: 'road' }, { text: 'setback 3 m', side: 'rest' }]);
    expect(d.buildingLine!.segments.some((x) => x.nearRoad)).toBe(true);
    expect(d.edges[0]!.details).toEqual(['Road edge 40 m', 'setback 2 m', 'sky plane 20 m at the building line, 23 m limit']);
  });
  it('a planned road: the strip is in the road edge detail, and the road setback counts from its line', () => {
    const d = dims(at(10, { plannedWidthM: 16 }), 'high');
    // T1: setback 3 + 6 = 9 m; sky plane 2 x (9 + 10) = 38 m at the building line.
    expect(d.edges[0]!.text).toBe('Road · 40 m');
    expect(d.buildingLine!.labels[0]).toEqual({ text: 'setback 9 m', side: 'road' });
    expect(d.edges[0]!.details).toEqual(['Road edge 40 m', 'setback 9 m: 3 m kept for the planned road, then 6 m', 'sky plane 38 m at the building line']);
  });
  it('a canal edge shows its own setback where it differs from the rest', () => {
    expect(texts(at(16, { waterEdges: [{ edge: 2, wide: true }] }))[2]).toBe('40 m');
    expect(texts(at(8, { waterEdges: [{ edge: 2, wide: true }] }))[2]).toBe('40 m · setback 6 m');
  });
  it('none while the outline is carried over or broken', () => {
    const r = compute(at(16));
    expect(plotDims({ ...r, lastValid: true }, at(16)).edges).toEqual([]);
    const broken = at(16, { roadWidthM: null });
    expect(plotDims(compute(broken), broken).edges).toEqual([]);
  });
});

describe('dimension numbers equal the derivation values', () => {
  for (const p of PRESETS) {
    for (const w of [8, 16, 30]) {
      it(`${p.id} at ${w} m`, () => {
        const i: AppInput = { ringLngLat: p.ring, frontageEdge: p.frontageEdge, roadWidthM: w, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto' };
        const r = compute(i);
        const d = derivations(r, i);
        const dd = plotDims(r, i);
        const road = dd.edges.find((e) => e.road)!;
        expect(road.text).toContain(`Road · ${Math.round(d.frontage!.value * 10) / 10} m`);
        expect(road.details[1]).toContain(`setback ${Math.round(d.setback!.value * 10) / 10} m`);
        const L = r.limits[r.designs[0]!.sizeClass === 'low' ? 0 : 1];
        expect(road.details[2]).toContain(`sky plane ${Math.round(skyPlaneHeightM(L.setbackRoadM, w) * 10) / 10} m at the building line`);
        const written = dd.buildingLine!.labels.map((l) => l.text);
        expect(written).toContain(`setback ${Math.round(L.setbackNeighbourM * 10) / 10} m`);
        expect(written).toContain(`setback ${Math.round(L.setbackRoadM * 10) / 10} m`);
        expect(road.text).not.toContain('setback');
      });
    }
  }
});
