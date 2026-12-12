// One sentence on top: what fits, and the rule that stops it. Thresholds are stated as thresholds (a road
// under 10 m does not give a smaller tower, it rules a tower out), because people read them as a sliding scale.
import type { AppInput, Result } from '../compute';
import { answers } from '../designs/answers';
import { EXTRA_LARGE_M2, HIGH_RISE_M } from '../engine/assumptions';
import { param, rule } from '../engine/rules';

const WORD = { condo: 'condo', office: 'office' } as const;

export function verdict(r: Result, i: AppInput): string | null {
  const a = answers(r, i);
  const c = r.chosen;
  if (!a || !c) return null;
  const fits = `A ${a.tall.floors}-storey ${WORD[i.type]} fits here.`;
  const road10 = rule('mr33.road10').value;
  if (c.gfaBinding === 'bma.park15road6') {
    return `${fits} Road under ${rule('bma.park15road6').value} m: a car park of ${param('bma.park15road6', 'spaces')} or more spaces is not allowed here, so it stays at or under ${c.maxGfaM2.toLocaleString('en-US')} m².`;
  }
  if (c.sizeClass === 'low' && !r.limits[1].allowed && r.limits[1].blockedBy === 'mr33.road10') {
    const roadShort = i.roadWidthM !== null && i.roadWidthM < road10;
    const why = roadShort ? `Road under ${road10} m` : `Road edge under ${param('mr33.road10', 'frontageM')} m`;
    return `${fits} ${why}: it stays below ${HIGH_RISE_M} m and ${EXTRA_LARGE_M2.toLocaleString('en-US')} m².`;
  }
  if (a.tall.limitedBy === 'height') return `${fits} Height is what stops it: ${c.heightCapM !== null ? `the ${c.heightCapM} m limit` : 'the sky plane from the road'}.`;
  if (c.gfaBinding === 'plan.far') return `${fits} Floor area is what stops it.`;
  if (c.gfaBinding === 'mr33.road18') return `${fits} The road is under ${rule('mr33.road18').value} m, which caps floor area at ${param('mr33.road18', 'areaM2').toLocaleString('en-US')} m².`;
  return `${fits} Floor area is what stops it: ${r.rows.find((row) => row.id === c.gfaBinding)?.label ?? c.gfaBinding}.`;
}
