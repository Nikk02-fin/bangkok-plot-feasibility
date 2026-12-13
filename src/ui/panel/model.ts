// The Answer tab as data (M7.1): the verdict label and its one line, the sellable and units pair, and the rows in
// three groups. Plain factual labels only; every number is the one "why this number" explains. Pure, so the copy
// and the arithmetic are unit-tested.
import type { AppInput, Result } from '../../compute';
import { answers, storeys, type Answers } from '../../designs/answers';
import type { FigureId } from '../../derive';
import { HIGH_RISE_M, PARKING_M2_PER_SPACE } from '../../engine/assumptions';
import { bonusM2, RETENTION_M2_PER_M3, shownPct } from '../../engine/bonus';
import { classLimits, farBonus, openSpaceMin, parkingMin } from '../../engine/limits';
import { param, rule } from '../../engine/rules';
import type { ClassLimits, RuleId } from '../../engine/types';
import { heightRange } from '../../designs/reach';
import { TOWER_PLATE_SHARE } from '../../designs/generate';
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

/** Where a rule comes from, named on screen next to the number it gives. */
export function sourceOf(id: RuleId): string {
  if (id === 'plan.roadstrip' || id === 'plan.roadline') return '2013 plan';
  if (id.startsWith('plan.')) return 'zone ย.10';
  if (id.startsWith('bma.')) return 'BMA rule';
  if (id.startsWith('mr33.')) return 'MR 33 rule';
  if (id.startsWith('mr55.')) return 'MR 55 rule';
  return rule(id).clause;
}

/** What limits the lead design, as a plain label: "road width: under 18 m, max 30,000 m² floor area". */
export function limitLabel(r: Result, a: Answers): string {
  const L = leadLimits(r, a);
  const road10 = rule('mr33.road10').value;
  if (L.gfaBinding === 'bma.park15road6' && reachesCap(r, a)) {
    return `road width: under ${rule('bma.park15road6').value} m (BMA rule), so a car park under ${param('bma.park15road6', 'spaces')} spaces, max ${m2(L.maxGfaM2)} floor area`;
  }
  if (a.lead.sizeClass === 'low' && r.limits[1].blockedBy === 'mr33.road10') {
    const short = r.plot !== null && r.plot.roadWidthM < road10;
    return short
      ? `road width: under ${road10} m (MR 33 rule), so under ${HIGH_RISE_M} m high and under 10,000 m² floor area`
      : `road edge: under ${param('mr33.road10', 'frontageM')} m on the road (MR 33 rule), so under ${HIGH_RISE_M} m high and under 10,000 m² floor area`;
  }
  if (!reachesCap(r, a)) return a.lead.sizeClass === 'low' ? `height: under ${HIGH_RISE_M} m for a low-rise (BMA rule)` : 'height: the sky plane (BMA rule)';
  const bonus = farBonus(r.engine).pct;
  switch (L.gfaBinding) {
    case 'plan.far': return `floor area ratio: FAR ${rule('plan.far').value} (zone ย.10)${bonus > 0 ? ` + ${shownPct(Math.floor(r.ratioPlotAreaM2 * rule('plan.far').value), bonus)} % rainwater bonus` : ''}`;
    case 'bma.xl': return 'size: under 10,000 m² floor area, the extra-large threshold (BMA rule)';
    case 'mr33.road18': return `road width: under ${rule('mr33.road18').value} m (MR 33 rule), max ${n0(param('mr33.road18', 'areaM2'))} m² floor area`;
    case 'plan.office12': return `road width: an office over 10,000 m² needs ${rule('plan.office12').value} m (zone ย.10), max ${m2(L.maxGfaM2)} floor area`;
    default: return `${rule(L.gfaBinding).label.toLowerCase()} (${sourceOf(L.gfaBinding)}), max ${m2(L.maxGfaM2)} floor area`;
  }
}

/** Why the floor area stops at its cap, as a short reason ending in its source (shown in brackets). */
function capReason(id: RuleId): string {
  switch (id) {
    case 'mr33.road18': return `road under ${rule('mr33.road18').value} m, MR 33 rule`;
    case 'bma.xl': return 'extra-large threshold, BMA rule';
    case 'bma.park15road6': return `road under ${rule('bma.park15road6').value} m: car park under ${param('bma.park15road6', 'spaces')} spaces, BMA rule`;
    case 'plan.office12': return `office on a road under ${rule('plan.office12').value} m, zone ย.10`;
    case 'mr33.far10': return 'FAR 10, MR 33 rule';
    default: return `${rule(id).label.toLowerCase()}, ${sourceOf(id)}`;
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
    sub: b.parkingInFloorArea
      ? `${b.sharePct} % ${i.type === 'condo' ? 'sellable' : 'lettable'} (our assumption) × ${m2(b.floorAreaM2)} floor area`
      : `${b.sharePct} % ${i.type === 'condo' ? 'sellable' : 'lettable'} (our assumption) × ${m2(built)} built (floor area + parking)`,
  };
  if (b.units !== null) return [sell, { id: 'units', label: 'Units', value: n0(b.units), sub: `${m2(b.sellableM2)} ÷ ${m2(b.avgUnitM2)} per unit (our assumption)` }];
  return [sell, { id: 'parking', label: 'Parking', value: plural(b.parkingSpaces, 'space'), sub: `${m2(b.parkingAreaM2)} of floor area, ${PARKING_M2_PER_SPACE} m² per space (our assumption)` }];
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

/** Each setback with its inputs named: the rule, the numbers it takes, and its source. */
function setbackBasis(id: RuleId | null, roadWidthM: number): string {
  switch (id) {
    case null: return 'rule switched off';
    case 'mr33.setback6': return `${rule(id).value} m for a high-rise (MR 33 rule)`;
    case 'bma.road6c': return `${rule(id).value} m from the road's centre line − ${m1(roadWidthM / 2)} half the ${m1(roadWidthM)} road (BMA rule)`;
    case 'bma.road10pct': return `1/10 × ${m1(roadWidthM)} road (BMA rule)`;
    case 'bma.road2m': return `${rule(id).value} m on a road over 20 m (BMA rule)`;
    case 'bma.openings3': return `${rule(id).value} m for walls with windows, building over 9 m (BMA rule)`;
    case 'bma.blank55': return 'blank walls (BMA rule)';
    default: return `${rule(id).label.toLowerCase()} (${sourceOf(id)})`;
  }
}

export function groups(r: Result, i: AppInput): Group[] {
  const a = answers(r, i);
  if (!a) return [];
  const lead = a.lead, L = leadLimits(r, a), eng = r.engine;
  const capped = reachesCap(r, a);
  const far = rule('plan.far').value;
  const base = Math.floor(r.ratioPlotAreaM2 * far + 1e-9);
  const bonus = farBonus(eng);
  const n = storeys(lead);
  const W = r.plot?.roadWidthM ?? 0;
  const bonusTotal = base + bonusM2(base, bonus.pct);

  // Floor area: FAR (zone) × plot, the bonus, the cap that stops it, each named with its source.
  const floorCalc = [
    `FAR ${far} (zone ย.10) × ${m2(r.ratioPlotAreaM2)} plot${r.stripAreaM2 > 0 && !i.options.stripInPlotArea ? ' outside the planned road strip' : ''} = ${m2(base)}`,
    bonus.pct > 0 ? `, + ${shownPct(base, bonus.pct)} % rainwater bonus (zone ย.10) = ${m2(bonusTotal)}` : '',
    L.maxGfaM2 < bonusTotal ? `, capped at ${m2(L.maxGfaM2)} (${capReason(L.gfaBinding)})` : '',
  ].join('');

  // Floors: the floor area above ground over the floor plate it stacks on.
  const above = lead.floors.filter((f) => f.level > 0);
  const homes = above.filter((f) => f.use !== 'parking');
  const podium = above.length - homes.length;
  const homesM2 = homes.reduce((s, f) => s + f.areaM2, 0);
  const plate = Math.max(0, ...homes.map((f) => f.areaM2));
  const below = lead.floors.filter((f) => f.level < 0).reduce((s, f) => s + f.areaM2, 0);
  const plateName = lead.id === 'tower' || lead.id === 'podium-tower'
    ? `tower floor plate: ${Math.round(TOWER_PLATE_SHARE * 100)} % of the plot, our assumption`
    : 'floor plate: inside the setbacks (BMA rule), less the open space (zone ย.10)';
  const word = i.type === 'condo' ? 'homes' : 'offices';
  const homesFrom = below > 0 && i.options.parkingCountsInFar ? ` (${m2(lead.gfaM2)} floor area − ${m2(below)} parking below ground)` : '';
  const exactFloors = plate > 0 ? homesM2 / plate : 0;
  const floorsCalc = plate > 0 && Math.ceil(exactFloors - 1e-9) === homes.length
    ? `${podium ? `${plural(podium, 'parking floor')} + ` : ''}${m2(homesM2)} of ${word}${homesFrom} ÷ ${m2(plate)} per floor (${plateName}) = ${Math.round(exactFloors * 10) / 10} floors, rounded up: ${plural(homes.length, 'floor')}`
    : `${podium ? `${plural(podium, 'parking floor')} + ` : ''}${m2(homesM2)} of ${word}${homesFrom} on floors of up to ${m2(plate)} (${plateName}), smaller higher up under the sky plane: ${plural(homes.length, 'floor')}`;

  const env = r.envelopes[lead.sizeClass === 'low' ? 0 : 1];
  const range = env ? heightRange({ ...r, envelope: env }) : null;
  const heightOf = lead.sizeClass === 'low' ? HIGH_RISE_M : L.skyPlane ? range?.backM ?? null : null;
  const units60 = a.big.avgUnitM2 >= 60 && a.big.units !== null ? a.big.units : 0;
  const park = parkingMin(eng, lead.gfaM2, units60, lead.heightM);
  const parkCalc = lead.parking.spaces === 0 ? 'no parking rule applies: under 2,000 m², or under 15 m high (BMA rule)'
    : park.binding === 'bma.park120' ? `${m2(lead.gfaM2)} floor area ÷ ${rule('bma.park120').value} m² per space (BMA rule)`
      : park.binding === 'bma.park60' ? `${m2(lead.gfaM2)} office floor area ÷ ${rule('bma.park60').value} m² per space (BMA rule)`
        : `${plural(units60, 'unit')} of 60 m² or more × 1 space each (BMA rule)`;
  const building: Group = {
    title: 'Building',
    rows: [
      { id: 'floorArea', label: 'Floor area', calc: floorCalc, value: m2(lead.gfaM2), limit: capped, action: 'why',
        bar: { used: lead.gfaM2, of: L.maxGfaM2, note: `${Math.round((lead.gfaM2 / Math.max(1, L.maxGfaM2)) * 100)} % of allowed` } },
      { id: 'height', label: 'Floors', calc: floorsCalc, value: plural(n, 'floor'), limit: false, action: 'why', bar: null },
      { id: 'height', label: 'Height', calc: `${plural(n, 'floor')} × ${m1(i.options.floorToFloorM)} floor to floor (our assumption)${L.skyPlane ? '' : lead.sizeClass === 'high' ? ', no height rule (sky plane off)' : ', sky plane off'}`, value: m1(lead.heightM), limit: !capped && L.skyPlane, action: 'why',
        bar: heightOf ? { used: lead.heightM, of: heightOf, note: lead.sizeClass === 'low' ? `${HIGH_RISE_M} m limit (BMA rule)` : `sky plane limit: ${m1(heightOf)} at rear (BMA rule)` } : null },
      { id: 'parking', label: 'Parking', calc: `${parkCalc}, ${lead.parking.placement === 'basement' ? 'below ground' : 'in the podium'}`, value: plural(lead.parking.spaces, 'space'), limit: false, action: 'why', bar: null },
    ],
  };

  const os = openSpaceMin(eng, lead.gfaM2);
  const provided = r.ratioPlotAreaM2 - lead.coverageM2;
  const osCalc = os.binding === 'plan.osr'
    ? `OSR ${Math.round(rule('plan.osr').value * 100)} % (zone ย.10) × ${m2(lead.gfaM2)} floor area`
    : `${Math.round(rule(os.binding).value * 100)} % (BMA rule) × ${m2(r.ratioPlotAreaM2)} plot`;
  const strip = L.stripDepthM > 0 ? `${m1(L.stripDepthM)} planned road strip (2013 plan) + ` : '';
  const same = L.setbackRoadM === L.setbackNeighbourM && L.setbackRoadRule === L.setbackNeighbourRule && !strip;
  const water = (r.plot?.edgeMinM ?? []).some((x) => x > L.setbackNeighbourM) ? ', more on water edges (MR 55 rule)' : '';
  const setbacks: Row[] = same
    ? [{ id: 'setback', label: 'Setback', calc: `every edge: ${setbackBasis(L.setbackRoadRule, W)}${water}`, value: m1(L.setbackRoadM), limit: false, action: 'why', bar: null }]
    : [
      { id: 'setback', label: 'Setback from the road', calc: `${strip}${setbackBasis(L.setbackRoadRule, W)}`, value: m1(L.setbackRoadM), limit: false, action: 'why', bar: null },
      { id: 'setback', label: 'Setback from other edges', calc: `${setbackBasis(L.setbackNeighbourRule, W)}${water}`, value: m1(L.setbackNeighbourM), limit: false, action: 'why', bar: null },
    ];
  const open: Group = {
    title: 'Open space and setbacks',
    rows: [
      { id: 'open', label: 'Open space', calc: osCalc, value: m2(os.m2), limit: false, action: 'why', bar: { used: os.m2, of: Math.max(provided, 1), note: `provided: ${m2(provided)} (plot − ground covered)` } },
      ...setbacks,
    ],
  };

  // The rainwater bonus: what the largest tank would add, or what the tank set in More adds.
  const cap = rule('plan.bonus.cap').value, step = rule('plan.bonus.retention').value;
  const fullM3 = Math.ceil((r.plotAreaM2 * (cap / step)) / RETENTION_M2_PER_M3);
  const withM3 = (m3: number) => classLimits({ ...eng, options: { ...eng.options, retentionM3: m3 } })[lead.sizeClass === 'low' ? 0 : 1].maxGfaM2;
  const without = withM3(0);
  const on = i.options.retentionM3 > 0;
  const gain = (on ? L.maxGfaM2 : withM3(fullM3)) - without;
  const bonusRow: Row = on
    ? { id: 'bonus', label: `Rainwater tank, ${n0(i.options.retentionM3)} m³`, calc: bonus.pct > 0 ? `+${shownPct(base, bonus.pct)} % (zone ย.10 bonus for ${n0(i.options.retentionM3)} m³, your input) × ${m2(base)} floor area` : `under ${n0(Math.ceil(r.plotAreaM2 / RETENTION_M2_PER_M3))} m³ (1 m³ per 50 m² of plot, zone ย.10): no bonus`, value: `+${m2(gain)}`, limit: false, action: 'why', bar: null }
    : { id: 'bonus', label: `Rainwater tank, ${n0(fullM3)} m³`, calc: `+${cap} % (zone ย.10 bonus: +${step} % per 1 m³ per 50 m² of plot) × ${m2(base)} floor area${gain <= 0 ? `, capped at ${m2(L.maxGfaM2)} (${capReason(L.gfaBinding)})` : ''}`, value: `+${m2(gain)}`, limit: false, action: 'try', bar: null, tryRetentionM3: fullM3 };
  const out: Group[] = [building, open, { title: 'Bonus options', rows: [bonusRow] }];

  if (a.big.landCostPerSellableM2 !== null && i.landPriceBahtPerSqWah) {
    out.push({ title: 'Land', rows: [{ id: 'landCost', label: 'Land cost per sellable m²', calc: `${n0(i.landPriceBahtPerSqWah)} baht per sq wah (your input) ÷ 4 m² per sq wah × ${m2(r.plotAreaM2)} plot ÷ ${m2(a.big.sellableM2)} sellable`, value: `${n0(a.big.landCostPerSellableM2)} baht`, limit: false, action: 'why', bar: null }] });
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
