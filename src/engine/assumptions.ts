// Working assumptions shown in the UI. These are not law; legal thresholds come from data/rules/y10.json.
import { rule } from './rules';
import type { BuildingType, Options } from './types';

export const FLOOR_TO_FLOOR_M: Record<BuildingType, number> = { condo: 3.2, office: 4.0 };
export const PARKING_M2_PER_SPACE = 30;
/** BMA ข้อ 5 (110), read from the rule table. */
export const HIGH_RISE_M = rule('bma.highrise').value;
/** BMA ข้อ 5 (102), read from the rule table. */
export const EXTRA_LARGE_M2 = rule('bma.xl').value;
/** Floor areas are whole square metres, so "under 10,000 m2" is 9,999. */
export const UNDER_EXTRA_LARGE_M2 = EXTRA_LARGE_M2 - 1;
/** Height allowed for rooftop structures (stair, lift, pump and tank rooms) above the roof deck. Our assumption,
 *  editable, shown on screen; they count under the sky plane (BMA ข้อ 5 (7), recheck R3). */
export const ROOFTOP_M = 3.0;
/** Smallest rooftop core that has to fit under the sky plane on the top floor's plate. */
export const ROOF_CORE_M2 = 20;
/** Road widths outside (0, MAX_ROAD_M] are treated as input errors. */
export const MAX_ROAD_M = 120;

export const DEFAULT_OPTIONS: Options = {
  parkingCountsInFar: true,
  farBonusPct: 0,
  openingsOnAllSides: true,
  floorToFloorM: FLOOR_TO_FLOOR_M.condo,
  disabledRules: [],
  permeableBase: 'left-open',
  stripInPlotArea: false,
};
