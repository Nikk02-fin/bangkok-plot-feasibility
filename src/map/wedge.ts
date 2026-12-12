// M2 spike: the allowed-space wedge for the worked-example plot (40 x 60 m, frontage on the south edge),
// built only from engine output. M3 replaces this with the general envelope for any plot shape.
import { DEFAULT_OPTIONS } from '../engine/assumptions';
import { FLOOR_TO_FLOOR_M } from '../engine/assumptions';
import { autoClass, classLimits, openSpaceMin, skyPlaneHeightM } from '../engine/limits';
import type { EnvelopeMesh } from './mesh-types';

export const DEMO_ORIGIN: [number, number] = [100.5724, 13.7363];
const PLOT_W = 40;
const PLOT_D = 60;

/** Prism over [x0, x1] whose y-z profile is the convex polygon base -> top polyline. */
function prism(x0: number, x1: number, top: [number, number][], origin: [number, number]): EnvelopeMesh {
  const y0 = top[0]![0];
  const y1 = top[top.length - 1]![0];
  const profile: [number, number][] = [[y0, 0], [y1, 0], ...[...top].reverse()]; // counter-clockwise seen from +x
  const n = profile.length;
  const pos: number[] = [];
  for (const x of [x0, x1]) for (const [y, z] of profile) pos.push(x, y, z);
  const idx: number[] = [];
  for (let k = 1; k < n - 1; k++) { idx.push(0, k + 1, k); idx.push(n, n + k, n + k + 1); } // two end caps
  for (let k = 0; k < n; k++) { const a = k; const b = (k + 1) % n; idx.push(a, b, n + b, a, n + b, n + a); } // sides
  return { positions: new Float32Array(pos), indices: new Uint32Array(idx), origin };
}

export function workedExampleWedge(roadWidthM: number, origin: [number, number] = DEMO_ORIGIN): EnvelopeMesh {
  const input = { plotAreaM2: PLOT_W * PLOT_D, roadWidthM, frontageM: PLOT_W, type: 'condo' as const, withinStation500m: false, options: DEFAULT_OPTIONS };
  const c = autoClass(classLimits(input));
  const yFront = c.setbackRoadM;
  const yBack = PLOT_D - c.setbackNeighbourM;
  const h = (d: number) => Math.min(skyPlaneHeightM(d, roadWidthM), c.heightCapM ?? Infinity);
  const top: [number, number][] = [[yFront, h(yFront)]];
  if (c.heightCapM !== null) {
    const dCap = c.heightCapM / 2 - roadWidthM; // where the sky plane meets the class cap
    if (dCap > yFront && dCap < yBack) top.push([dCap, c.heightCapM]);
  }
  top.push([yBack, h(yBack)]);
  return prism(c.setbackNeighbourM, PLOT_W - c.setbackNeighbourM, top, origin);
}

/** Metres east and north of an origin to lng/lat (local flat-earth, fine at plot scale). */
export function offsetLngLat(origin: [number, number], east: number, north: number): [number, number] {
  const lat = origin[1];
  return [origin[0] + east / (111320 * Math.cos((lat * Math.PI) / 180)), lat + north / 110574];
}

/** The worked-example plot outline in lng/lat, frontage edge first (south). */
export function demoPlotLngLat(origin: [number, number] = DEMO_ORIGIN): [number, number][] {
  return [[0, 0], [PLOT_W, 0], [PLOT_W, PLOT_D], [0, PLOT_D]].map(([e, n]) => offsetLngLat(origin, e!, n!));
}

export const DEMO_PLOT = { widthM: PLOT_W, depthM: PLOT_D };

/**
 * Height a full-footprint slab reaches when it uses the whole allowed floor area: floors of the condo
 * floor-to-floor height, each as wide as the setbacks, the sky plane and the open space allow, stacked until
 * the floor area runs out (or the class cap or the sky plane stops it). Rectangle plot only; M5 replaces this
 * with the general design generator.
 */
export function slabReach(roadWidthM: number): { floors: number; heightM: number; gfaM2: number; limitedBy: 'floor-area' | 'height' } {
  const input = { plotAreaM2: PLOT_W * PLOT_D, roadWidthM, frontageM: PLOT_W, type: 'condo' as const, withinStation500m: false, options: DEFAULT_OPTIONS };
  const c = autoClass(classLimits(input));
  const f2f = FLOOR_TO_FLOOR_M.condo;
  const w = PLOT_W - 2 * c.setbackNeighbourM;
  const yBack = PLOT_D - c.setbackNeighbourM;
  const maxCover = PLOT_W * PLOT_D - openSpaceMin(input, c.maxGfaM2).m2;
  let sum = 0;
  let k = 0;
  while (sum < c.maxGfaM2) {
    const top = Math.round((k + 1) * f2f * 1000) / 1000;
    if (c.heightCapM !== null && top >= c.heightCapM) break;
    // sky plane: top <= 2 (d + W), so the floor starts at d >= top / 2 - W
    const yFront = Math.max(c.setbackRoadM, top / skySlope() - roadWidthM);
    const plate = Math.floor(Math.min(w * Math.max(0, yBack - yFront), maxCover) + 1e-9);
    if (plate <= 0) break;
    sum += plate;
    k += 1;
  }
  const heightM = Math.round(k * f2f * 1000) / 1000;
  return sum >= c.maxGfaM2
    ? { floors: k, heightM, gfaM2: c.maxGfaM2, limitedBy: 'floor-area' }
    : { floors: k, heightM, gfaM2: sum, limitedBy: 'height' };
}

/** Sky-plane slope from the rule table (h <= value x distance). */
function skySlope(): number {
  return skyPlaneHeightM(1, 0);
}
