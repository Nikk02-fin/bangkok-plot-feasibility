// Spec 2.3: the allowed space for one size class. Footprint = per-edge inset (road setback on the frontage
// edge, neighbour setback elsewhere); height = min(sky plane, class cap), with d measured from the frontage line.
import { skyPlaneHeightM } from '../engine/limits';
import type { ClassLimits, SizeClass } from '../engine/types';
import { insetPerEdge } from './inset';
import type { MultiPoly, Pt, Ring } from './project';

export interface PlotGeom {
  ring: Ring; frontageEdge: number; roadWidthM: number;
  /** Per edge of `ring`, a minimum distance that overrides a smaller class setback (a waterway, MR 55 ข้อ 42). */
  edgeMinM?: number[];
}

export interface Envelope {
  sizeClass: SizeClass;
  footprint: MultiPoly;
  capM: number | null;
  /** min(sky plane, cap) at p, d measured from the frontage line. */
  heightAtM(p: Pt): number;
  /** Signed distance from the frontage line, positive into the plot. */
  dAt(p: Pt): number;
  /** The frontage line: a point on it and the unit normal pointing into the plot. */
  frontage: { a: Pt; u: Pt; n: Pt };
  roadWidthM: number;
}

/** Sky-plane slope from the rule table: skyPlaneHeightM is k (d + W). */
export function skySlope(): number {
  return skyPlaneHeightM(1, 0) - skyPlaneHeightM(0, 0);
}

/** Distance into the plot at which the sky plane reaches height h. */
export function dForHeight(h: number, roadWidthM: number): number {
  return h / skySlope() - roadWidthM;
}

/** Envelope from explicit per-edge distances: buildEnvelope's core, also used by the fixture tests. */
export function envelopeFromDistances(plot: PlotGeom, distM: number[], sizeClass: SizeClass, capM: number | null): Envelope {
  const { ring, frontageEdge, roadWidthM } = plot;
  const a = ring[frontageEdge] ?? [0, 0];
  const b = ring[(frontageEdge + 1) % Math.max(ring.length, 1)] ?? [1, 0];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const u: Pt = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  const n: Pt = [-u[1], u[0]]; // left of a counter-clockwise edge is inside the plot
  const dAt = (p: Pt) => (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1];
  return {
    sizeClass,
    footprint: insetPerEdge(ring, distM),
    capM,
    dAt,
    heightAtM: (p) => {
      const sky = skyPlaneHeightM(dAt(p), roadWidthM);
      return capM === null ? sky : Math.min(sky, capM);
    },
    frontage: { a, u, n },
    roadWidthM,
  };
}

/** plot.ring must be normalised; frontageEdge indexes that ring. */
export function buildEnvelope(plot: PlotGeom, limits: ClassLimits): Envelope {
  const distM = plot.ring.map((_, i) => Math.max(i === plot.frontageEdge ? limits.setbackRoadM : limits.setbackNeighbourM, plot.edgeMinM?.[i] ?? 0));
  return envelopeFromDistances(plot, distM, limits.sizeClass, limits.heightCapM);
}
