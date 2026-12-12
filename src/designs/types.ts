// Design types, fixed by the plan (Task M5). Declared in M4 so compute() has its final shape; the generator
// and the checklist arrive in M5. Until then compute() returns designs: [] and noBuilding: null.
import type { AppInput } from '../compute';
import type { ClassLimits, RuleId, SizeClass } from '../engine/types';
import type { Envelope, PlotGeom } from '../geo/envelope';
import type { MultiPoly } from '../geo/project';

export interface Floor { index: number; topM: number; plate: MultiPoly; areaM2: number; use: 'parking' | 'residential' | 'office' }
export interface Design {
  id: 'slab' | 'tower' | 'stepped'; name: string; sizeClass: SizeClass; floors: Floor[];
  gfaM2: number; coverageM2: number; heightM: number; units60: number; parkingSpaces: number;
}
export interface Ctx { input: AppInput; plot: PlotGeom; plotAreaM2: number; limits: [ClassLimits, ClassLimits]; envelopes: (Envelope | null)[] }
export type NoBuilding = { none: true; blockedBy: RuleId; reason: string };
