// The verdict: the design that reaches the most floor area, and the rule that stops it; a low-rise alternative
// on a second line. Thresholds are stated as thresholds (a road under 10 m does not give a smaller tower, it rules
// a tower out), because people read them as a sliding scale.
import type { AppInput, Result } from '../compute';
import { answers, storeys, type Answers } from '../designs/answers';
import { EXTRA_LARGE_M2, HIGH_RISE_M } from '../engine/assumptions';
import { param, rule } from '../engine/rules';
import { BLOCK_NAME } from '../site/zone';

const WORD = { condo: 'condo', office: 'office' } as const;
const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
/** "An 8-storey", "An 11-storey", "An 18-storey", "An 80-storey"; "A" otherwise. */
const article = (n: number) => (/^(8|11|18|8\d)$/.test(String(n)) ? 'An' : 'A');

function stopsIt(r: Result, a: Answers): string {
  const d = a.lead;
  const limits = r.limits[d.sizeClass === 'low' ? 0 : 1];
  const road10 = rule('mr33.road10').value;
  const blockedByRoad = d.sizeClass === 'low' && r.limits[1].blockedBy === 'mr33.road10';
  if (limits.gfaBinding === 'bma.park15road6' && d.gfaM2 >= limits.maxGfaM2) {
    return `Road under ${rule('bma.park15road6').value} m: a car park of ${param('bma.park15road6', 'spaces')} or more spaces is not allowed here, so it stays at or under ${fmt(limits.maxGfaM2)} m².`;
  }
  if (blockedByRoad) {
    const roadShort = r.plot !== null && r.plot.roadWidthM < road10;
    return `${roadShort ? `Road under ${road10} m` : `Road edge under ${param('mr33.road10', 'frontageM')} m`}: it stays below ${HIGH_RISE_M} m and ${fmt(EXTRA_LARGE_M2)} m².`;
  }
  if (d.gfaM2 < limits.maxGfaM2) return `Height is what stops it: ${d.sizeClass === 'low' ? `the ${HIGH_RISE_M} m limit` : 'the sky plane from the road'}.`;
  if (limits.gfaBinding === 'plan.far') return 'Floor area is what stops it.';
  if (limits.gfaBinding === 'mr33.road18') return `The road is under ${rule('mr33.road18').value} m, which caps floor area at ${fmt(param('mr33.road18', 'areaM2'))} m².`;
  return `Floor area is what stops it: ${r.rows.find((row) => row.id === limits.gfaBinding)?.label ?? limits.gfaBinding}.`;
}

export function verdict(r: Result, i: AppInput): string | null {
  if (r.noBuilding && !r.lastValid) return 'No building fits on this plot.';
  const a = answers(r, i);
  if (!a) return null;
  const n = a.tall.floors;
  const line = `${article(n)} ${n}-storey ${WORD[i.type]} fits here, as a ${a.lead.name.toLowerCase()}. ${stopsIt(r, a)}`;
  const ifs = [r.zone.inside === 'none' ? `outside ${BLOCK_NAME}` : null, i.options.parkingCountsInFar ? null : 'parking not counted'].filter(Boolean);
  return ifs.length ? `What-if, ${ifs.join(' and ')}: ${line}` : line;
}

/** The heading before there is a verdict: the one thing to do next. */
export function verdictPending(r: Result): string {
  const p = new Set<string>(r.problems);
  if (p.has('self-intersecting') || p.has('zero-area')) return 'Fix the outline to see what fits.';
  if (p.has('too-few-points')) return 'Draw a plot, or start from an example.';
  if (p.has('no-frontage')) return 'Click the edge that faces the road to see what fits.';
  if (p.has('no-road-width') || p.has('bad-road-width')) return 'Set the road width to see what fits.';
  return 'Set the plot and its road to see what fits.';
}

/** The low-rise alternative, when the verdict leads with a high-rise. */
export function verdictSecond(r: Result, i: AppInput): string | null {
  if (r.noBuilding && !r.lastValid) return `${r.noBuilding.reason} (${rule(r.noBuilding.blockedBy).clause})`;
  const a = answers(r, i);
  if (!a?.lowRise) return null;
  return `Kept under ${HIGH_RISE_M} m, a ${a.lowRise.name.toLowerCase()} reaches ${storeys(a.lowRise)} storeys and ${fmt(a.lowRise.gfaM2)} m².`;
}
