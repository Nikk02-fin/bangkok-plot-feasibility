// Sale assumptions shared by the answers and the designs.
/**
 * Sale assumptions (not law), docs/research/followup-research.md section 4. Sellable area as a share of gross
 * floor area, in-building parking included: working ranges 50 to 60 % (high-rise) and 60 to 70 % (low-rise);
 * the default is the low end of each (stricter where unsure). No average unit size was found; 35 m2 sits in its
 * one-bedroom range (26.5 to 57 m2).
 */
export const SALE_DEFAULTS = { highRiseSharePct: 50, lowRiseSharePct: 60, avgUnitM2: 35 } as const;
