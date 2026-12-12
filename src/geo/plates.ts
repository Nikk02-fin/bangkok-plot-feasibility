// Spec 2.4: where a floor with its top at topM is legal. Empty at or above the class cap (exclusive);
// otherwise the footprint on the far side of the line d = topM / k - W, k the sky-plane slope.
import { clip } from './clip';
import { dForHeight, type Envelope } from './envelope';
import type { MultiPoly } from './project';

/** Footprint where d >= dMin (dMin in metres from the frontage line). */
export function clipFromFrontage(env: Envelope, fp: MultiPoly, dMin: number): MultiPoly {
  let lo = Infinity, hi = -Infinity, sLo = Infinity, sHi = -Infinity;
  const { a, u, n } = env.frontage;
  for (const poly of fp) for (const ring of poly) for (const p of ring) {
    const d = env.dAt(p);
    lo = Math.min(lo, d); hi = Math.max(hi, d);
    const s = (p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1];
    sLo = Math.min(sLo, s); sHi = Math.max(sHi, s);
  }
  if (fp.length === 0) return [];
  if (dMin <= lo) return fp;
  if (dMin >= hi) return [];
  // The far side of the line, as a rectangle just larger than the footprint (short edges keep the
  // clipper on its fast path).
  const at = (s: number, t: number): [number, number] => [a[0] + u[0] * s + n[0] * t, a[1] + u[1] * s + n[1] * t];
  const far = [at(sLo - 1, dMin), at(sHi + 1, dMin), at(sHi + 1, hi + 1), at(sLo - 1, hi + 1)];
  return clip('intersection', fp.flat(), [far]);
}

export function plateAt(env: Envelope, topM: number): MultiPoly {
  if (!Number.isFinite(topM)) return [];
  if (env.capM !== null && topM >= env.capM) return [];
  return clipFromFrontage(env, env.footprint, dForHeight(topM, env.roadWidthM));
}
