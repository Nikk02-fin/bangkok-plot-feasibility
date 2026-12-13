// Labels on the 3D (plan M7 step 1), from zoom 15: each edge's length and setback; on the road edge, also the
// planned road strip and the sky-plane height at the front building line (one label for the road side, so the
// three never hide each other). Pure: the text comes from the same limits the plot facts and "why this number"
// read, so a label and a popover never disagree.
import type { FeatureCollection, Point } from 'geojson';
import { toLngLat, type AppInput, type Result } from '../compute';
import { skyPlaneHeightM } from '../engine/limits';
import type { SizeClass } from '../engine/types';

export type LabelKind = 'road' | 'edge';
export type PlotLabels = FeatureCollection<Point, { text: string; kind: LabelKind }>;

/** Edges shorter than this get no label: it would sit on its neighbours'. */
const MIN_LABELLED_EDGE_M = 4;
/** Edge labels sit this far outside the plot, so they never cover the allowed space. */
const OUTSIDE_M = 3;
const m = (x: number) => `${(Math.round(x * 10) / 10).toLocaleString('en-US')} m`;
const EMPTY: PlotLabels = { type: 'FeatureCollection', features: [] };

/**
 * Labels for the class on screen (the design picked, else the lead design's class). Empty while the outline is
 * carried over, incomplete or has no allowed class.
 */
export function plotLabels(r: Result, _i: AppInput, sizeClass?: SizeClass): PlotLabels {
  if (r.lastValid || !r.plot || !r.origin || r.designs.length === 0) return EMPTY;
  const cls = sizeClass ?? r.designs[0]!.sizeClass;
  const L = r.limits[cls === 'low' ? 0 : 1];
  if (!L.allowed) return EMPTY;
  const { ring, frontageEdge: f, roadWidthM: w, edgeMinM } = r.plot;
  const at = (p: [number, number]) => toLngLat([p], r.origin!)[0]!;
  const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length, cy = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  const out: PlotLabels['features'] = [];
  const add = (p: [number, number], text: string, kind: LabelKind) => out.push({ type: 'Feature', properties: { text, kind }, geometry: { type: 'Point', coordinates: at(p) } });

  const sky = skyPlaneHeightM(L.setbackRoadM, w);
  const tallest = Math.max(0, ...r.designs.filter((d) => d.sizeClass === cls).map((d) => d.heightM));
  const skyLine = !L.skyPlane
    ? L.heightCapM !== null ? `sky plane off, ${L.heightCapM} m limit` : `No height rule: shown up to ${m(tallest)}`
    : `sky plane ${m(sky)} at the building line${L.heightCapM !== null ? `, ${L.heightCapM} m limit` : ''}`;
  const roadSetback = L.stripDepthM > 0
    ? `setback ${m(L.setbackRoadM)}: ${m(L.stripDepthM)} planned road (no building) + ${m(L.setbackRoadM - L.stripDepthM)}`
    : `setback ${m(L.setbackRoadM)}`;
  for (let j = 0; j < ring.length; j++) {
    const k = (f + j) % ring.length;
    const a = ring[k]!, b = ring[(k + 1) % ring.length]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < MIN_LABELLED_EDGE_M && k !== f) continue;
    let ox = -(b[1] - a[1]) / len, oy = (b[0] - a[0]) / len;
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    if (ox * (cx - mx) + oy * (cy - my) > 0) { ox = -ox; oy = -oy; }
    const at2: [number, number] = [mx + ox * OUTSIDE_M, my + oy * OUTSIDE_M];
    if (k === f) {
      add(at2, `Road edge ${m(len)}\n${roadSetback}\n${skyLine}`, 'road');
    } else {
      const water = edgeMinM?.[k] ?? 0;
      const s = Math.max(L.setbackNeighbourM, water);
      add(at2, `${m(len)}\nsetback ${m(s)}${water > 0 && water >= L.setbackNeighbourM ? ' (water)' : ''}`, 'edge');
    }
  }
  return { type: 'FeatureCollection', features: out };
}
