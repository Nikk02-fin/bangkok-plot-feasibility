export type BuildingType = 'condo' | 'office';
/** low: under 23 m and under 10,000 m2. high: high-rise or extra-large. */
export type SizeClass = 'low' | 'high';
/** One of the ids in data/rules/y10.json. */
export type RuleId = string;

export interface Options {
  parkingCountsInFar: boolean;
  /** Rainwater retention on the plot, m³ (Plan ข้อ 55); 0 earns no bonus. */
  retentionM3: number;
  openingsOnAllSides: boolean;
  floorToFloorM: number;
  disabledRules: RuleId[];
  /** Plan ข้อ 17 para 3 (2) "50 % of the open space". left-open: of the ground the design leaves open (default,
   *  stricter). required: of the required open space only (lenient reading, labelled toggle). */
  permeableBase: 'left-open' | 'required';
  /** Planned road widening: count the strip inside the planned right-of-way in plot area for FAR and the
   *  open-space percentages. Off by default (stricter reading). */
  stripInPlotArea: boolean;
}

export interface EngineInput {
  plotAreaM2: number;
  /** Title area, the planned road strip included, when it differs from plotAreaM2 (the retention bonus share). */
  titleAreaM2?: number;
  roadWidthM: number | null;
  /** Planned right-of-way of the frontage road (Plan ข้อ 44), null when none. Never used for road-width tests. */
  plannedWidthM?: number | null;
  frontageM: number | null;
  /** At least one edge is marked as facing a public waterway (MR 55 ข้อ 42). */
  hasWaterEdge?: boolean;
  type: BuildingType;
  withinStation500m: boolean;
  options: Options;
}

export interface ClassLimits {
  sizeClass: SizeClass;
  allowed: boolean;
  blockedBy: RuleId | null;
  maxGfaM2: number;
  gfaBinding: RuleId;
  /** 23 means "under 23 m to the roof-deck floor". null: no cap. */
  heightCapM: number | null;
  /** Distance from the title road edge to the building line, the planned road strip included. */
  setbackRoadM: number;
  setbackNeighbourM: number;
  /** Depth of the planned road strip on the frontage (Plan ข้อ 45), 0 when there is none. */
  stripDepthM: number;
  /** Rule ids that set the two setbacks; null when that rule is switched off. */
  setbackRoadRule: RuleId | null;
  setbackNeighbourRule: RuleId | null;
  /** The sky plane (BMA ข้อ 49) shapes this class's space; false when the user switched it off. */
  skyPlane: boolean;
}

export interface RuleRow {
  id: RuleId;
  label: string;
  value: string;
  condition: string;
  clause: string;
  source: string;
  confidence: 'high' | 'medium';
  applies: boolean;
  binding: boolean;
  enabled: boolean;
}

export type InputProblem = 'no-road-width' | 'no-frontage' | 'frontage-under-12' | 'bad-road-width';
