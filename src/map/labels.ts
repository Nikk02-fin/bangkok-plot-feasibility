// Labels on the 3D (plan M7 step 1, placement reworked 13 Dec), from zoom 15: one compact line per edge, its length
// and setback ("Road 48.5 m · setback 6 m", "28.7 m · 6 m"); the sky plane, the planned road strip and water edges
// on hover or click. Pure: the text comes from the same limits the plot facts and "why this number" read, so a label
// and a popover never disagree.
import type { FeatureCollection, Point } from 'geojson';
import { toLngLat, type AppInput, type Result } from '../compute';
import { skyPlaneHeightM } from '../engine/limits';
import type { SizeClass } from '../engine/types';

export type LabelKind = 'road' | 'edge';
export interface LabelProps {
  kind: LabelKind;
  /** The one compact line shown by default: "Road 48.5 m · setback 6 m", "28.7 m · 6 m". */
  text: string;
  /** The fallback when the full line has no room: the length only. */
  short: string;
  /** Shown on hover or click: the sky plane, the planned road strip, a water edge. */
  details: string[];
  /** A point outside the plot, square to the edge from its midpoint: the way the label is pushed out. */
  out: [number, number];
}
export type PlotLabels = FeatureCollection<Point, LabelProps>;

/** Edges shorter than this get no label: it would sit on its neighbours'. */
const MIN_LABELLED_EDGE_M = 4;
/** How far out the `out` point sits: only its direction is used. */
const OUT_M = 10;
const m = (x: number) => `${(Math.round(x * 10) / 10).toLocaleString('en-US')} m`;
const EMPTY: PlotLabels = { type: 'FeatureCollection', features: [] };

/**
 * Labels for the class on screen (the design picked, else the lead design's class), anchored at each edge's midpoint.
 * Empty while the outline is carried over, incomplete or has no allowed class. labelPills.ts places them on screen.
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

  const sky = skyPlaneHeightM(L.setbackRoadM, w);
  const tallest = Math.max(0, ...r.designs.filter((d) => d.sizeClass === cls).map((d) => d.heightM));
  const skyLine = !L.skyPlane
    ? L.heightCapM !== null ? `sky plane off, ${L.heightCapM} m limit` : `No height rule: shown up to ${m(tallest)}`
    : `sky plane ${m(sky)} at the building line${L.heightCapM !== null ? `, ${L.heightCapM} m limit` : ''}`;
  for (let j = 0; j < ring.length; j++) {
    const k = (f + j) % ring.length;
    const a = ring[k]!, b = ring[(k + 1) % ring.length]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < MIN_LABELLED_EDGE_M && k !== f) continue;
    let ox = -(b[1] - a[1]) / len, oy = (b[0] - a[0]) / len;
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    if (ox * (cx - mx) + oy * (cy - my) > 0) { ox = -ox; oy = -oy; }
    const mid = at([mx, my]);
    const outPt = at([mx + ox * OUT_M, my + oy * OUT_M]);
    let props: LabelProps;
    if (k === f) {
      props = {
        kind: 'road', text: `Road ${m(len)} · setback ${m(L.setbackRoadM)}`, short: `Road ${m(len)}`, out: outPt,
        details: [...(L.stripDepthM > 0 ? [`${m(L.stripDepthM)} kept for the planned road, then ${m(L.setbackRoadM - L.stripDepthM)}`] : []), skyLine],
      };
    } else {
      const water = edgeMinM?.[k] ?? 0;
      const s = Math.max(L.setbackNeighbourM, water);
      const isWater = water > 0 && water >= L.setbackNeighbourM;
      props = { kind: 'edge', text: `${m(len)} · ${m(s)}`, short: m(len), out: outPt, details: [`setback ${m(s)}${isWater ? ', water edge' : ''}`] };
    }
    out.push({ type: 'Feature', properties: props, geometry: { type: 'Point', coordinates: mid } });
  }
  return { type: 'FeatureCollection', features: out };
}
