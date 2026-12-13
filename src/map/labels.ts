// Dimensions on the map, the way an architect dimensions a drawing (candidate's call, 13 Dec): each edge's length
// written along the edge; the setback shown once, as the dashed building line with its value written on it; a
// different setback only where it differs (the road side of the building line on a narrow road, a canal edge). The
// road edge keeps its thick line and the word "Road". The full detail (setback, sky plane) shows on hover or click.
// Pure: the numbers come from the same limits the panel and "why this number" read. dims.ts places them on screen.
import { toLngLat, type AppInput, type Result } from '../compute';
import { skyPlaneHeightM } from '../engine/limits';
import type { SizeClass } from '../engine/types';

type LL = [number, number];
export interface EdgeDim {
  /** The edge's index in the ring. */
  i: number;
  a: LL;
  b: LL;
  /** A point outside the plot, square to the edge from its midpoint: the side the text sits on. */
  out: LL;
  road: boolean;
  /** Written along the edge: "Road · 55.8 m", "87.6 m", "40 m · setback 6 m" (a canal edge). */
  text: string;
  /** The fallback when the full text has no room: the length only, or "Road" on the road edge. */
  short: string;
  /** Shown on hover or click. */
  details: string[];
}
export interface BuildingLineSegment { a: LL; b: LL; nearRoad: boolean }
/** A setback written on the building line: on its road side, off it, or anywhere (when every edge is the same). */
export interface BuildingLineLabel { text: string; side: 'road' | 'rest' | 'any' }
export interface PlotDims {
  edges: EdgeDim[];
  /** The dashed building line (the allowed space at the ground) and its setback, written once (twice when the road's differs). */
  buildingLine: { rings: LL[][]; segments: BuildingLineSegment[]; labels: BuildingLineLabel[] } | null;
}

const m = (x: number) => `${(Math.round(x * 10) / 10).toLocaleString('en-US')} m`;
const OUT_M = 10;
export const NO_DIMS: PlotDims = { edges: [], buildingLine: null };

/** Dimensions for the class on screen (the design picked, else the lead design's class). */
export function plotDims(r: Result, _i: AppInput, sizeClass?: SizeClass): PlotDims {
  if (r.lastValid || !r.plot || !r.origin || r.designs.length === 0) return NO_DIMS;
  const cls = sizeClass ?? r.designs[0]!.sizeClass;
  const L = r.limits[cls === 'low' ? 0 : 1];
  if (!L.allowed) return NO_DIMS;
  const origin = r.origin;
  const { ring, frontageEdge: f, roadWidthM: w, edgeMinM } = r.plot;
  const at = (p: LL): LL => toLngLat([p], origin)[0]!;
  const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length, cy = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  const common = L.setbackNeighbourM;
  const roadDiffers = L.setbackRoadM !== common;

  const sky = skyPlaneHeightM(L.setbackRoadM, w);
  const tallest = Math.max(0, ...r.designs.filter((d) => d.sizeClass === cls).map((d) => d.heightM));
  const skyLine = !L.skyPlane
    ? L.heightCapM !== null ? `sky plane off, ${L.heightCapM} m limit` : `No height rule: shown up to ${m(tallest)}`
    : `sky plane ${m(sky)} at the building line${L.heightCapM !== null ? `, ${L.heightCapM} m limit` : ''}`;

  const edges: EdgeDim[] = [];
  for (let k = 0; k < ring.length; k++) {
    const a = ring[k]!, b = ring[(k + 1) % ring.length]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 1e-6) continue;
    let ox = -(b[1] - a[1]) / len, oy = (b[0] - a[0]) / len;
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    if (ox * (cx - mx) + oy * (cy - my) > 0) { ox = -ox; oy = -oy; }
    const base = { i: k, a: at(a), b: at(b), out: at([mx + ox * OUT_M, my + oy * OUT_M]) };
    if (k === f) {
      edges.push({
        ...base, road: true,
        text: `Road · ${m(len)}`,
        short: 'Road',
        details: [`Road edge ${m(len)}`, `setback ${m(L.setbackRoadM)}${L.stripDepthM > 0 ? `: ${m(L.stripDepthM)} kept for the planned road, then ${m(L.setbackRoadM - L.stripDepthM)}` : ''}`, skyLine],
      });
    } else {
      const water = edgeMinM?.[k] ?? 0;
      const s = Math.max(common, water);
      const own = s !== common;
      edges.push({
        ...base, road: false,
        text: `${m(len)}${own ? ` · setback ${m(s)}` : ''}`,
        short: m(len),
        details: [`Edge ${m(len)}`, `setback ${m(s)}${own && water > 0 ? ', canal edge' : ''}`],
      });
    }
  }

  // The building line: where the allowed space meets the ground, for the class on screen.
  const env = r.envelopes[cls === 'low' ? 0 : 1];
  let buildingLine: PlotDims['buildingLine'] = null;
  if (env && env.footprint.length > 0) {
    const ra = ring[f]!, rb = ring[(f + 1) % ring.length]!;
    const rl = Math.hypot(rb[0] - ra[0], rb[1] - ra[1]) || 1;
    // Distance of a point from the road edge's line, in metres.
    const fromRoad = (p: LL) => Math.abs((rb[0] - ra[0]) * (ra[1] - p[1]) - (ra[0] - p[0]) * (rb[1] - ra[1])) / rl;
    const segments: BuildingLineSegment[] = [];
    const rings: LL[][] = [];
    for (const poly of env.footprint) {
      for (const rr of poly) {
        rings.push(toLngLat(rr, origin));
        for (let k = 0; k < rr.length; k++) {
          const p = rr[k]!, q = rr[(k + 1) % rr.length]!;
          const mid: LL = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
          segments.push({ a: at(p), b: at(q), nearRoad: fromRoad(mid) < L.setbackRoadM + 0.5 });
        }
      }
    }
    const labels: BuildingLineLabel[] = roadDiffers
      ? [{ text: `setback ${m(L.setbackRoadM)}`, side: 'road' }, { text: `setback ${m(common)}`, side: 'rest' }]
      : [{ text: `setback ${m(common)}`, side: 'any' }];
    buildingLine = { rings, segments, labels };
  }
  return { edges, buildingLine };
}
