// The three answers the brief asks for: how big, how tall, and what it might look like, led by the design that
// reaches the most floor area (compute() orders the designs that way). Every product shown is reproducible from
// the numbers shown beside it; the sale assumptions are stated defaults the user can change.
import type { AppInput, Result } from '../compute';
import { rule } from '../engine/rules';
import { parkingFor } from './parking';
import { heightRange } from './reach';
import { landCostPerSellableM2, saleFor } from './sale';
import type { Design } from './types';

export { SALE_DEFAULTS, SALE_SOURCES } from './sale';

export interface Answers {
  lead: Design;
  /** A low-rise design to name on the verdict's second line, when the lead is a high-rise. */
  lowRise: Design | null;
  big: {
    floorAreaM2: number;
    /** The zone's ratio and the plot area it is taken on, and their product (shown as a sum). */
    far: number; ratioPlotAreaM2: number; farM2: number;
    /** The class's floor-area cap and the rule that sets it. */
    capM2: number; capRule: string;
    parkingSpaces: number; parkingAreaM2: number; parkingInFloorArea: boolean;
    sellableM2: number; units: number | null; sharePct: number; avgUnitM2: number; defaultSharePct: number;
    /** Land cost per sellable m², baht; null with no land price. */
    landCostPerSellableM2: number | null;
  };
  tall: { floors: number; heightM: number; frontM: number; backM: number; capM: number | null };
}

const storeys = (d: Design) => d.floors.filter((f) => f.level > 0).length;

/** The panels and the verdict all ask for the same frame's answers: compute them once per result. */
let memo: { r: Result; i: AppInput; a: Answers | null } | null = null;

export function answers(r: Result, i: AppInput): Answers | null {
  if (memo && memo.r === r && memo.i === i) return memo.a;
  const a = answersOf(r, i);
  memo = { r, i, a };
  return a;
}

function answersOf(r: Result, i: AppInput): Answers | null {
  const lead = r.designs[0];
  if (!lead || r.lastValid) return null;
  const limits = r.limits[lead.sizeClass === 'low' ? 0 : 1];
  const env = r.envelopes[lead.sizeClass === 'low' ? 0 : 1];
  const range = env ? heightRange({ ...r, envelope: env }) : null;
  const eng = { plotAreaM2: r.ratioPlotAreaM2, roadWidthM: i.roadWidthM, plannedWidthM: r.plannedWidthM, frontageM: r.frontageM, type: i.type, withinStation500m: i.withinStation500m, options: i.options };
  const sale = parkingFor(eng, lead.gfaM2, lead.sizeClass, i.sale, lead.heightM);
  const { sharePct, avgUnitM2, defaultSharePct } = saleFor(lead.sizeClass, i.sale);
  const far = rule('plan.far').value;
  return {
    lead,
    lowRise: lead.sizeClass === 'high' ? r.designs.find((d) => d.sizeClass === 'low') ?? null : null,
    big: {
      floorAreaM2: lead.gfaM2, far, ratioPlotAreaM2: r.ratioPlotAreaM2, farM2: far * r.ratioPlotAreaM2,
      capM2: limits.maxGfaM2, capRule: limits.gfaBinding,
      parkingSpaces: lead.parking.spaces, parkingAreaM2: lead.parking.areaM2, parkingInFloorArea: i.options.parkingCountsInFar,
      sellableM2: sale.sellableM2, units: sale.units, sharePct, avgUnitM2, defaultSharePct,
      landCostPerSellableM2: landCostPerSellableM2(i.landPriceBahtPerSqWah, r.plotAreaM2, sale.sellableM2),
    },
    tall: { floors: storeys(lead), heightM: lead.heightM, frontM: range?.frontM ?? 0, backM: range?.backM ?? 0, capM: limits.heightCapM },
  };
}

export { storeys };
