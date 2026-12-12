// Sale assumptions shared by the answers and the designs (not law; docs/research/followup-research.md section 4).

export interface Sale {
  /** Sellable area as a share of gross floor area (in-building parking included), high-rise, percent. */
  highRisePct?: number;
  /** The same for a low-rise, percent. */
  lowRisePct?: number;
  /** Average unit size, m². */
  avgUnitM2?: number;
}

/** The low end of each sourced range (stricter where unsure; candidate's call, Sat 12 Dec 23:00). */
export const SALE_DEFAULTS = { highRisePct: 50, lowRisePct: 60, avgUnitM2: 35 } as const;

export const SALE_SOURCES: Record<keyof typeof SALE_DEFAULTS, { range: string; source: string }> = {
  highRisePct: { range: '50 to 60 %', source: 'Thai feasibility studies, 2016 to 2023' },
  lowRisePct: { range: '60 to 70 %', source: 'two samples of Bangkok low-rise condos' },
  avgUnitM2: { range: '26.5 to 57 m²', source: 'one-bedroom units in Thong Lo and Ekkamai listings, December 2026' },
};

/** Where the ranges come from, for the screen. */
export const SALE_SOURCE_URL = 'https://github.com/Nikk02-fin/bangkok-plot-feasibility/blob/main/docs/research/followup-research.md#4-the-developer-side';

/** One square wah is 4 m². */
export const M2_PER_SQ_WAH = 4;

/** Land cost per sellable m², baht, on the title area; null with no price or nothing to sell. */
export function landCostPerSellableM2(pricePerSqWah: number | null | undefined, titleAreaM2: number, sellableM2: number): number | null {
  if (pricePerSqWah === null || pricePerSqWah === undefined || !(pricePerSqWah > 0) || !(sellableM2 > 0)) return null;
  return Math.round(((pricePerSqWah / M2_PER_SQ_WAH) * titleAreaM2) / sellableM2);
}

/** The share and unit size that apply to a size class, and the class's default share. */
export function saleFor(sizeClass: 'low' | 'high', sale?: Sale) {
  const high = sizeClass === 'high';
  const defaultSharePct = high ? SALE_DEFAULTS.highRisePct : SALE_DEFAULTS.lowRisePct;
  return { sharePct: (high ? sale?.highRisePct : sale?.lowRisePct) ?? defaultSharePct, avgUnitM2: sale?.avgUnitM2 ?? SALE_DEFAULTS.avgUnitM2, defaultSharePct };
}
