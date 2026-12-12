// Design types (plan Task M5). A design is a stack of floors: basements (negative levels), then floors above
// ground; every floor's area is whole square metres and the design's floor area is their sum.
import type { RuleId, SizeClass } from '../engine/types';
import type { MultiPoly } from '../geo/project';

export type DesignId = 'tower' | 'podium-tower' | 'low-rise' | 'low-rise-podium';
export type FloorUse = 'parking' | 'residential' | 'office' | 'lobby';

export interface Floor {
  index: number;
  /** 1 is the ground floor; -1 the first basement. */
  level: number;
  bottomM: number;
  topM: number;
  plate: MultiPoly;
  areaM2: number;
  use: FloorUse;
}

export interface Design {
  id: DesignId;
  name: string;
  sizeClass: SizeClass;
  floors: Floor[];
  gfaM2: number;
  /** Ground the building covers: its largest plate above ground. */
  coverageM2: number;
  /** Roof-deck level: the top of the highest floor above ground. */
  heightM: number;
  /** Rooftop structures above the roof deck (assumption, counted under the sky plane). */
  rooftopM: number;
  units: number | null;
  parking: { placement: 'basement' | 'podium'; spaces: number; areaM2: number };
}

export type CheckStatus = 'pass' | 'fail' | 'confirm';
export interface CheckItem { rule: RuleId; label: string; required: string; actual: string; status: CheckStatus; clause: string; note?: string }

export type NoBuilding = { none: true; blockedBy: RuleId; reason: string };
export interface AlsoConsidered { id: string; name: string; lostBecause: string; rule: RuleId | null }
export interface DesignSet { designs: Design[]; alsoConsidered: AlsoConsidered[]; noBuilding: NoBuilding | null }
