// The Answer tab as data (M7.1): the verdict label and its one line, the sellable and units pair, and the rows in
// three groups. Plain factual labels only; every number is the one "why this number" explains. Pure, so the copy
// and the arithmetic are unit-tested.
import type { AppInput, Result } from '../../compute';
import { answers, storeys, type Answers } from '../../designs/answers';
import type { FigureId } from '../../derive';
import { HIGH_RISE_M } from '../../engine/assumptions';
import { bonusM2, RETENTION_M2_PER_M3, shownPct } from '../../engine/bonus';
import { classLimits, farBonus, openSpaceMin, parkingMin } from '../../engine/limits';
import { param, rule } from '../../engine/rules';
import type { ClassLimits, RuleId } from '../../engine/types';
import { heightRange } from '../../designs/reach';
import { BLOCK_NAME } from '../../site/zone';

export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;
const n0 = (x: number) => Math.round(x).toLocaleString('en-US');
const m1 = (x: number) => `${(Math.round(x * 10) / 10).toLocaleString('en-US')} m`;
const m2 = (x: number) => `${n0(x)} m²`;
const TYPE = { condo: 'Condo', office: 'Office' } as const;

const leadLimits = (r: Result, a: Answers): ClassLimits => r.limits[a.lead.sizeClass === 'low' ? 0 : 1];
const reachesCap = (r: Result, a: Answers) => a.lead.gfaM2 >= leadLimits(r, a).maxGfaM2;

/** What-if reasons, in the order they are named. */
export function whatIfs(r: Result, i: AppInput): string[] {
  return [r.zone.inside === 'none' ? `outside ${BLOCK_NAME}` : null, i.options.parkingCountsInFar ? null : 'parking not counted'].filter((x): x is string => x !== null);
}

/** The verdict as a plain label: "Up to 15 storeys, 48 m". Null while there is nothing to say yet. */
export function verdict(r: Result, i: AppInput): string | null {
  if (r.noBuilding && !r.lastValid) return 'No building fits on this plot.';
  const a = answers(r, i);
  if (!a) return null;
  const label = `up to ${plural(a.tall.floors, 'storey')}, ${m1(a.tall.heightM)}`;
  return whatIfs(r, i).length ? `What-if: ${label}` : `${label[0]!.toUpperCase()}${label.slice(1)}`;
}

/** The rule that limits the lead design, as a short label. */
export function limitLabel(r: Result, a: Answers): string {
  const L = leadLimits(r, a);
  const road10 = rule('mr33.road10').value;
  if (L.gfaBinding === 'bma.park15road6' && reachesCap(r, a)) {
    return `road under ${rule('bma.park15road6').value} m: car park under ${param('bma.park15road6', 'spaces')} spaces, up to ${m2(L.maxGfaM2)}`;
  }
  if (a.lead.sizeClass === 'low' && r.limits[1].blockedBy === 'mr33.road10') {
    const short = r.plot !== null && r.plot.roadWidthM < road10;
    return `${short ? `road under ${road10} m` : `road edge under ${param('mr33.road10', 'frontageM')} m`}: under ${HIGH_RISE_M} m and 10,000 m²`;
  }
  if (!reachesCap(r, a)) return a.lead.sizeClass === 'low' ? `the ${HIGH_RISE_M} m height limit` : 'the sky plane';
  const bonus = farBonus(r.engine).pct;
  switch (L.gfaBinding) {
    case 'plan.far': return `floor area ratio (FAR ${rule('plan.far').value}${bonus > 0 ? ` + ${shownPct(Math.floor(r.ratioPlotAreaM2 * rule('plan.far').value), bonus)} % bonus` : ''})`;
    case 'bma.xl': return 'the extra-large threshold (under 10,000 m²)';
    case 'bma.park15road6': return `road under ${rule('bma.park15road6').value} m: car park under ${param('bma.park15road6', 'spaces')} spaces, up to ${m2(L.maxGfaM2)}`;
    case 'mr33.road18': return `road under ${rule('mr33.road18').value} m (up to ${n0(param('mr33.road18', 'areaM2'))} m²)`;
    default: return rule(L.gfaBinding).label.toLowerCase();
  }
}

/** The one line under the verdict: building form, limiting rule, low-rise option. */
export function verdictLine(r: Result, i: AppInput): string | null {
  if (r.noBuilding && !r.lastValid) return `${r.noBuilding.reason} (${rule(r.noBuilding.blockedBy).clause})`;
  const a = answers(r, i);
  if (!a) return null;
  const ifs = whatIfs(r, i);
  const low = a.lowRise;
  return [
    ifs.length ? `${ifs.join('; ').replace(/^./, (c) => c.toUpperCase())}.` : '',
    `${TYPE[i.type]} ${a.lead.name.toLowerCase()}.`,
    `Limited by ${limitLabel(r, a)}.`,
    low ? `Low-rise option, under ${HIGH_RISE_M} m: ${plural(storeys(low), 'storey')}.` : '',
  ].filter(Boolean).join(' ');
}

/** The heading before there is a verdict: the one thing to do next. */
export function verdictPending(r: Result): string {
  const p = new Set<string>(r.problems);
  if (p.has('self-intersecting') || p.has('zero-area')) return 'Outline crosses itself: drag a corner back.';
  if (p.has('too-few-points')) return 'Draw a plot, or pick an example.';
  if (p.has('no-frontage')) return 'Road edge: click it on the map.';
  if (p.has('no-road-width') || p.has('bad-road-width')) return 'Road width: set it above.';
  return 'Plot and road: set them.';
}

export interface Hero { id: FigureId; label: string; value: string; sub: string }

export function hero(r: Result, i: AppInput): Hero[] {
  const a = answers(r, i);
  if (!a) return [];
  const b = a.big;
  const built = b.parkingInFloorArea ? b.floorAreaM2 : b.floorAreaM2 + b.parkingAreaM2;
  const sell: Hero = {
    id: 'sellable', label: i.type === 'condo' ? 'Sellable area' : 'Lettable area', value: m2(b.sellableM2),
    sub: b.parkingInFloorArea ? `${b.sharePct} % of floor area` : `${b.sharePct} % of ${m2(built)} built`,
  };
  if (b.units !== null) return [sell, { id: 'units', label: 'Units', value: n0(b.units), sub: `at ${m2(b.avgUnitM2)} each` }];
  return [sell, { id: 'parking', label: 'Parking', value: plural(b.parkingSpaces, 'space'), sub: `${m2(b.parkingAreaM2)} of floor area` }];
}

export interface Bar { used: number; of: number; note: string }
export interface Row {
  id: FigureId; label: string; calc: string; value: string; limit: boolean; bar: Bar | null;
  /** 'why' opens "why this number"; 'try' applies the option the row offers. */
  action: 'why' | 'try';
  /** For a 'try' row: the retention volume it applies. */
  tryRetentionM3?: number;
}
export interface Group { title: string; rows: Row[] }

const SETBACK_BASIS: Partial<Record<RuleId, string>> = {
  'mr33.setback6': 'high-rise',
  'bma.road6c': "6 m from the road's centre line",
  'bma.road10pct': 'one tenth of the road width',
  'bma.road2m': 'road over 20 m',
  'bma.openings3': 'walls with windows, over 9 m',
  'bma.blank55': 'blank walls',
};
const basis = (id: RuleId | null) => (id === null ? 'rule switched off' : SETBACK_BASIS[id] ?? rule(id).label.toLowerCase());

export function groups(r: Result, i: AppInput): Group[] {
  const a = answers(r, i);
  if (!a) return [];
  const lead = a.lead, L = leadLimits(r, a), eng = r.engine;
  const capped = reachesCap(r, a);
  const far = rule('plan.far').value;
  const base = Math.floor(r.ratioPlotAreaM2 * far + 1e-9);
  const bonus = farBonus(eng);
  const n = storeys(lead);

  const floorCalc = [
    `${far} × ${m2(r.ratioPlotAreaM2)} plot${r.stripAreaM2 > 0 && !i.options.stripInPlotArea ? ' outside the planned road strip' : ''}`,
    bonus.pct > 0 ? ` + ${shownPct(base, bonus.pct)} % rainwater bonus` : '',
    L.maxGfaM2 < base + bonusM2(base, bonus.pct) ? `, capped at ${m2(L.maxGfaM2)}` : '',
  ].join('');
  const env = r.envelopes[lead.sizeClass === 'low' ? 0 : 1];
  const range = env ? heightRange({ ...r, envelope: env }) : null;
  const heightOf = lead.sizeClass === 'low' ? HIGH_RISE_M : L.skyPlane ? range?.backM ?? null : null;
  const park = parkingMin(eng, lead.gfaM2, a.big.avgUnitM2 >= 60 && a.big.units !== null ? a.big.units : 0, lead.heightM);
  const parkCalc = park.binding === 'bma.park120' ? `1 space per ${rule('bma.park120').value} m²`
    : park.binding === 'bma.park60' ? `1 space per ${rule('bma.park60').value} m² of office`
      : '1 space per unit of 60 m² or more';
  const building: Group = {
    title: 'Building',
    rows: [
      { id: 'floorArea', label: 'Floor area', calc: floorCalc, value: m2(lead.gfaM2), limit: capped, action: 'why',
        bar: { used: lead.gfaM2, of: L.maxGfaM2, note: `${Math.round((lead.gfaM2 / Math.max(1, L.maxGfaM2)) * 100)} % of allowed` } },
      { id: 'height', label: 'Height', calc: `${plural(n, 'floor')} × ${m1(i.options.floorToFloorM)}${L.skyPlane ? '' : lead.sizeClass === 'high' ? ', no height rule (sky plane off)' : ', sky plane off'}`, value: m1(lead.heightM), limit: !capped && L.skyPlane, action: 'why',
        bar: heightOf ? { used: lead.heightM, of: heightOf, note: lead.sizeClass === 'low' ? `${HIGH_RISE_M} m limit` : `sky plane limit: ${m1(heightOf)} at rear` } : null },
      { id: 'parking', label: 'Parking', calc: `${parkCalc}, ${lead.parking.placement === 'basement' ? 'below ground' : 'in the podium'}`, value: plural(lead.parking.spaces, 'space'), limit: false, action: 'why', bar: null },
    ],
  };

  const os = openSpaceMin(eng, lead.gfaM2);
  const provided = r.ratioPlotAreaM2 - lead.coverageM2;
  const osCalc = os.binding === 'plan.osr' ? `${Math.round(rule('plan.osr').value * 100)} % of floor area` : `${Math.round(rule(os.binding).value * 100)} % of plot`;
  const strip = L.stripDepthM > 0 ? `${m1(L.stripDepthM)} planned road strip + ` : '';
  const same = L.setbackRoadM === L.setbackNeighbourM && L.setbackRoadRule === L.setbackNeighbourRule && !strip;
  const water = (r.plot?.edgeMinM ?? []).some((x) => x > L.setbackNeighbourM) ? ', more on water edges' : '';
  const setbacks: Row[] = same
    ? [{ id: 'setback', label: 'Setback', calc: `every edge, ${basis(L.setbackRoadRule)}${water}`, value: m1(L.setbackRoadM), limit: false, action: 'why', bar: null }]
    : [
      { id: 'setback', label: 'Setback from the road', calc: `${strip}${basis(L.setbackRoadRule)}`, value: m1(L.setbackRoadM), limit: false, action: 'why', bar: null },
      { id: 'setback', label: 'Setback from other edges', calc: `${basis(L.setbackNeighbourRule)}${water}`, value: m1(L.setbackNeighbourM), limit: false, action: 'why', bar: null },
    ];
  const open: Group = {
    title: 'Open space and setbacks',
    rows: [
      { id: 'open', label: 'Open space', calc: osCalc, value: m2(os.m2), limit: false, action: 'why', bar: { used: os.m2, of: Math.max(provided, 1), note: `provided: ${m2(provided)}` } },
      ...setbacks,
    ],
  };

  // The rainwater bonus: what the largest tank would add, or what the tank set in More adds.
  const fullM3 = Math.ceil((r.plotAreaM2 * (rule('plan.bonus.cap').value / rule('plan.bonus.retention').value)) / RETENTION_M2_PER_M3);
  const withM3 = (m3: number) => classLimits({ ...eng, options: { ...eng.options, retentionM3: m3 } })[lead.sizeClass === 'low' ? 0 : 1].maxGfaM2;
  const without = withM3(0);
  const on = i.options.retentionM3 > 0;
  const gain = (on ? L.maxGfaM2 : withM3(fullM3)) - without;
  const bonusRow: Row = on
    ? { id: 'bonus', label: `Rainwater tank, ${n0(i.options.retentionM3)} m³`, calc: bonus.pct > 0 ? `+${shownPct(base, bonus.pct)} % FAR bonus, up to +${rule('plan.bonus.cap').value} %` : `under ${n0(Math.ceil(r.plotAreaM2 / RETENTION_M2_PER_M3))} m³: no bonus`, value: `+${m2(gain)}`, limit: false, action: 'why', bar: null }
    : { id: 'bonus', label: `Rainwater tank, ${n0(fullM3)} m³`, calc: `FAR bonus, up to +${rule('plan.bonus.cap').value} %${gain <= 0 ? `, capped by the ${rule(L.gfaBinding).label.toLowerCase()}` : ''}`, value: `+${m2(gain)}`, limit: false, action: 'try', bar: null, tryRetentionM3: fullM3 };
  const out: Group[] = [building, open, { title: 'Bonus options', rows: [bonusRow] }];

  if (a.big.landCostPerSellableM2 !== null && i.landPriceBahtPerSqWah) {
    out.push({ title: 'Land', rows: [{ id: 'landCost', label: 'Land cost per sellable m²', calc: `${n0(i.landPriceBahtPerSqWah)} baht per sq wah`, value: `${n0(a.big.landCostPerSellableM2)} baht`, limit: false, action: 'why', bar: null }] });
  }
  return out;
}

/** The More tab's options that are off their default, named for the note on the Answer tab. */
export function changedInMore(i: AppInput, plannedFromPreset: boolean): string[] {
  const o = i.options, out: string[] = [];
  if (i.plannedWidthM !== undefined && i.plannedWidthM !== null) out.push(`planned width ${i.plannedWidthM} m${plannedFromPreset ? ' (preset)' : ''}`);
  if (i.waterEdges?.length) out.push(plural(i.waterEdges.length, 'canal edge'));
  if (i.withinStation500m) out.push('within 500 m of a station');
  if (o.retentionM3 > 0) out.push(`rainwater ${n0(o.retentionM3)} m³`);
  if (!o.parkingCountsInFar) out.push('parking not counted');
  if (i.sale && Object.values(i.sale).some((v) => v !== undefined)) out.push('sale assumptions');
  if (i.landPriceBahtPerSqWah) out.push('land price');
  if (o.disabledRules.length) out.push(plural(o.disabledRules.length, 'rule') + ' off');
  if (o.stripInPlotArea) out.push('strip counted in plot area');
  if (o.permeableBase !== 'left-open') out.push('planted ground on required open space');
  return out;
}
