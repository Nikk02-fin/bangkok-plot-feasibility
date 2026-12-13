// Shared copy for the Answer tab, "why this number" and the report: short spoken sentences that name who sets each
// input (zone ย.10, the 2013 plan, the law, our assumption, or what the user entered).
import { param, rule } from './engine/rules';
import type { RuleId } from './engine/types';

const n0 = (x: number) => Math.round(x).toLocaleString('en-US');
const m2 = (x: number) => `${n0(x)} m²`;
/** A percentage as spoken copy writes it: "35%", "12.5%". */
export const pc = (x: number) => `${Math.round(x * 100) / 100}%`;

/** Who a rule belongs to, in words: "zone ย.10", "the 2013 plan" or "the law". */
export function whoSays(id: RuleId): string {
  if (id === 'plan.roadstrip' || id === 'plan.roadline') return 'the 2013 plan';
  if (id.startsWith('plan.')) return 'zone ย.10';
  return 'the law';
}

/** Why the floor area stops at its cap, as a sentence. */
export function capSentence(id: RuleId, cap: number): string {
  switch (id) {
    case 'mr33.road18': return `Your road is under ${rule('mr33.road18').value} m, so the law caps it at ${m2(cap)}.`;
    case 'bma.xl': return `The law makes 10,000 m² and over an extra-large building, so it stops at ${m2(cap)}.`;
    case 'bma.park15road6': return `Your road is under ${rule('bma.park15road6').value} m, so the law keeps the car park under ${param('bma.park15road6', 'spaces')} spaces. That caps it at ${m2(cap)}.`;
    case 'plan.office12': return `An office over 10,000 m² needs a ${rule('plan.office12').value} m road in zone ย.10, so it stops at ${m2(cap)}.`;
    case 'mr33.far10': return `The law's cap of 10 times the plot stops it at ${m2(cap)}.`;
    default: return `${rule(id).label}, under ${whoSays(id)}, stops it at ${m2(cap)}.`;
  }
}

