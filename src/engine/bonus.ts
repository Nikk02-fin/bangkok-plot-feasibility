// Rainwater retention bonus (Plan ข้อ 55) under the cap on all bonuses (ข้อ 57). Holding at least 1 m³ of rain
// per 50 m² of plot earns up to 5 % more floor area; more earns in proportion (read as a straight line,
// docs/research/followup-research.md section 2), never more than 20 % in all. The share is on the title area.
import { rule } from './rules';

/** Plot area that 1 m³ of retention covers for the first step (ข้อ 55). */
export const RETENTION_M2_PER_M3 = 50;

/**
 * The bonus share in percent for `retentionM3` on a plot of `titleAreaM2`, and whether the cap cut it.
 * `capPct` is ข้อ 57's 20 %, or Infinity when that rule is switched off.
 */
export function retentionBonus(retentionM3: number, titleAreaM2: number, capPct: number = rule('plan.bonus.cap').value): { pct: number; capped: boolean } {
  if (!Number.isFinite(retentionM3) || retentionM3 <= 0 || !(titleAreaM2 > 0)) return { pct: 0, capped: false };
  const steps = (retentionM3 * RETENTION_M2_PER_M3) / titleAreaM2;
  if (steps < 1) return { pct: 0, capped: false };
  const pct = rule('plan.bonus.retention').value * steps;
  return pct > capPct ? { pct: capPct, capped: true } : { pct, capped: false };
}

/** Extra floor area the share earns on a base allowance, whole square metres, rounded down. */
export const bonusM2 = (baseM2: number, pct: number) => Math.floor((baseM2 * pct) / 100 + 1e-9);

/**
 * The share as shown: the fewest decimals (up to 6) at which `bonusM2(base, shown)` still gives the same whole
 * square metres, so "+ x % of base = + extra" reproduces by hand (15.0875... % of 66,280 m² shows as 15.088 %).
 */
export function shownPct(baseM2: number, pct: number): number {
  const extra = bonusM2(baseM2, pct);
  for (let d = 0; d <= 6; d++) {
    const k = 10 ** d;
    const p = Math.round(pct * k) / k;
    if (bonusM2(baseM2, p) === extra) return p;
  }
  return pct;
}
