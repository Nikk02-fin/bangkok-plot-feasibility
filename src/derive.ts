// "Why this number" (plan M6): every headline figure on screen with the sum that gives it, in the numbers on screen, the
// rule and Thai clause it rests on with a link to the source page, whether that rule sets it, and the switches that
// move it. It reads the lead design (the verdict's), so a popover and the figure beside it are one object.
// Sits beside compute.ts because it spans the engine and the designs.
import type { AppInput, Result } from './compute';
import { answers } from './designs/answers';
import { RETENTION_M2_PER_M3, shownPct } from './engine/bonus';
import { HIGH_RISE_M, PARKING_M2_PER_SPACE } from './engine/assumptions';
import { FIXED_RULES, LOCKED_RULES, farBonus, isOn, openSpaceMin, parkingMin } from './engine/limits';
import { param, rule, RULES } from './engine/rules';
import type { ClassLimits, Options, RuleId } from './engine/types';
import { M2_PER_SQ_WAH } from './designs/sale';
import { areaM2 } from './geo/project';

export type FigureId =
  | 'plot' | 'frontage' | 'setback' | 'open' | 'floorArea' | 'bonus' | 'sellable' | 'units' | 'parking'
  | 'landCost' | 'height' | 'footprint';

/** An option the popover can switch, besides the rules. */
export type OptionSwitch = 'stripInPlotArea' | 'parkingCountsInFar' | 'permeableBase';

export interface Derivation {
  id: FigureId;
  label: string;
  value: number;
  unit: string;
  /** The sum with the real numbers, as on screen. */
  formula: string;
  ruleId: RuleId | null;
  clause: string | null;
  /** The source PDF at the clause's page. */
  sourceUrl: string | null;
  /** True when ruleId is what sets the figure here. */
  binds: boolean;
  tag: 'Assumption' | 'What-if' | null;
  /** Rules with a switch in the popover: ruleId first, then the others that move this figure. */
  toggles: RuleId[];
  options: OptionSwitch[];
  note: string | null;
}

/** The ASA law library copies the rules were read from (docs/research/sources/README.md). */
const SOURCE_URLS: Record<string, string> = {
  plan: 'https://download.asa.or.th/03media/04law/cpa/mr56-bma.pdf',
  bma: 'https://download.asa.or.th/03media/04law/cba/bb/bb44-03.pdf',
  mr33: 'https://download.asa.or.th/03media/04law/cba/mr/mr35-33-upd69.pdf',
  mr55: 'https://download.asa.or.th/03media/04law/cba/mr/mr43-55-upd68.pdf',
  ann281: 'https://download.asa.or.th/03media/04law/cba/bm/ba35-281.pdf',
};

const SOURCE_NAMES: Record<string, string> = {
  plan: 'Bangkok Comprehensive Plan 2556', bma: 'BMA Building Control Ordinance 2544', mr33: 'Ministerial Regulation 33',
  mr55: 'Ministerial Regulation 55', ann281: 'Bangkok announcement ป.281/2535',
};
export const sourceName = (id: RuleId) => SOURCE_NAMES[rule(id).source.split(' ')[0]!] ?? rule(id).source;

/** "plan p. 37" becomes the plan PDF opened at page 37. */
export function sourceUrl(id: RuleId): string | null {
  const m = /^(\w+) p\. (\d+)$/.exec(rule(id).source);
  const base = m ? SOURCE_URLS[m[1]!] : undefined;
  return m && base ? `${base}#page=${m[2]}` : null;
}

const n = (x: number) => Math.round(x).toLocaleString('en-US');
const m2 = (x: number) => `${n(x)} m²`;
const m = (x: number) => `${(Math.round(x * 10) / 10).toLocaleString('en-US')} m`;
const pct = (x: number) => `${Math.round(x * 100) / 100} %`;

const SETBACK_RULES: RuleId[] = ['mr33.setback6', 'bma.road6c', 'bma.road10pct', 'bma.road2m', 'bma.openings3', 'bma.blank55', 'mr55.water', 'plan.roadstrip', 'plan.roadline'];
const PARKING_RULES: RuleId[] = ['bma.park120', 'bma.parkUnit', 'bma.park60', 'bma.park15road6'];

let memo: { r: Result; i: AppInput; d: Partial<Record<FigureId, Derivation>> } | null = null;

/** Every headline figure's derivation for this frame's result; empty while there is no design. Memoised per result. */
export function derivations(r: Result, i: AppInput): Partial<Record<FigureId, Derivation>> {
  if (memo && memo.r === r && memo.i === i) return memo.d;
  const d = build(r, i);
  memo = { r, i, d };
  return d;
}

function build(r: Result, i: AppInput): Partial<Record<FigureId, Derivation>> {
  const a = answers(r, i);
  if (!a) return {};
  const lead = a.lead;
  const L: ClassLimits = r.limits[lead.sizeClass === 'low' ? 0 : 1];
  const eng = { ...r.engine };
  const o = i.options;
  const off = (id: RuleId) => !isOn(eng, id);
  const applies = (id: RuleId) => r.rows.some((row) => row.id === id && row.applies) || off(id);
  const switchable = (ids: RuleId[]) => [...new Set(ids)].filter((id) => !FIXED_RULES.includes(id) && !LOCKED_RULES.includes(id) && applies(id));
  const whatIf = !o.parkingCountsInFar;
  const of = (id: RuleId | null) => (id === null ? { clause: null, sourceUrl: null } : { clause: rule(id).clause, sourceUrl: sourceUrl(id) });
  const make = (x: Omit<Derivation, 'clause' | 'sourceUrl' | 'tag' | 'toggles' | 'options' | 'note'> & Partial<Pick<Derivation, 'tag' | 'toggles' | 'options' | 'note'>>): Derivation => ({
    tag: null, toggles: x.ruleId && !FIXED_RULES.includes(x.ruleId) && !LOCKED_RULES.includes(x.ruleId) ? [x.ruleId] : [], options: [], note: null, ...of(x.ruleId), ...x,
  });
  const out: Partial<Record<FigureId, Derivation>> = {};

  const strip = r.stripAreaM2;
  out.plot = make({
    id: 'plot', label: 'Plot', value: r.plotAreaM2, unit: 'm²',
    formula: strip > 0
      ? o.stripInPlotArea
        ? `${m2(r.plotAreaM2)}, the ${m2(strip)} planned road strip counted in (switch on)`
        : `${m2(r.plotAreaM2)} of plot − ${m2(strip)} in the planned road strip = ${m2(r.ratioPlotAreaM2)} for the floor area ratio`
      : `${m2(r.plotAreaM2)}, measured from the outline (to the nearest square metre)`,
    ruleId: strip > 0 ? 'plan.roadstrip' : null, binds: strip > 0 && !o.stripInPlotArea,
    options: strip > 0 ? ['stripInPlotArea'] : [],
  });

  if (r.frontageM !== null) {
    const need = param('mr33.road10', 'frontageM');
    out.frontage = make({
      id: 'frontage', label: 'Road edge', value: r.frontageM, unit: 'm',
      formula: `${m(r.frontageM)} road edge; high-rise minimum ${need} m: ${r.frontageM >= need ? 'met' : 'not met'}.`,
      ruleId: 'mr33.road10', binds: r.frontageM < need,
    });
  }

  const setbackIds = SETBACK_RULES.filter((id) => (lead.sizeClass === 'high' || !id.startsWith('mr33.')));
  out.setback = make({
    id: 'setback', label: 'Setback', value: L.setbackRoadM, unit: 'm',
    formula: `${m(L.setbackRoadM)} from the road${L.stripDepthM > 0 ? ` (${m(L.stripDepthM)} planned road strip + ${m(L.setbackRoadM - L.stripDepthM)} from its line)` : ''}${L.setbackRoadRule ? ` (${rule(L.setbackRoadRule).clause})` : ', no rule switched on'}; ${m(L.setbackNeighbourM)} from the other edges${L.setbackNeighbourRule ? ` (${rule(L.setbackNeighbourRule).clause})` : ', no rule switched on'}.`,
    ruleId: L.setbackRoadRule, binds: L.setbackRoadRule !== null,
    toggles: switchable([...(L.setbackRoadRule ? [L.setbackRoadRule] : []), ...(L.setbackNeighbourRule ? [L.setbackNeighbourRule] : []), ...setbackIds.filter(off)]),
  });

  const open = openSpaceMin(eng, lead.gfaM2);
  const lawId = i.type === 'condo' ? 'bma.open30' : 'bma.open10';
  const byLaw = isOn(eng, lawId) ? Math.ceil(r.ratioPlotAreaM2 * rule(lawId).value - 1e-9) : 0;
  const byOsr = isOn(eng, 'plan.osr') ? Math.ceil(lead.gfaM2 * rule('plan.osr').value - 1e-9) : 0;
  out.open = make({
    id: 'open', label: 'Open space', value: open.m2, unit: 'm²',
    formula: `The larger of OSR ${pct(rule('plan.osr').value * 100)} (zone ย.10) × ${m2(lead.gfaM2)} floor area = ${m2(byOsr)} and ${pct(rule(lawId).value * 100)} (BMA rule) × ${m2(r.ratioPlotAreaM2)} plot = ${m2(byLaw)}: ${m2(open.m2)}. Planted soil: at least half of the open ground (${rule('plan.permeable').clause}).`,
    ruleId: open.binding, binds: true,
    toggles: switchable(['plan.osr', lawId, 'plan.permeable']), options: ['permeableBase'],
  });

  const far = rule('plan.far').value;
  const base = Math.floor(r.ratioPlotAreaM2 * far + 1e-9);
  const bonus = farBonus(eng);
  const extra = Math.floor((base * bonus.pct) / 100 + 1e-9);
  const reachesCap = lead.gfaM2 >= L.maxGfaM2;
  const capLabel = RULES.find((x) => x.id === L.gfaBinding)?.label.toLowerCase() ?? L.gfaBinding;
  out.floorArea = make({
    id: 'floorArea', label: 'Floor area', value: lead.gfaM2, unit: 'm²',
    formula: [
      `FAR ${far} (zone ย.10) × ${m2(r.ratioPlotAreaM2)} plot = ${m2(base)}`,
      bonus.pct > 0 ? `, + ${shownPct(base, bonus.pct)} % rainwater bonus (zone ย.10, ${m2(extra)}) = ${m2(base + extra)}` : '',
      L.maxGfaM2 < base + extra ? `; capped at ${m2(L.maxGfaM2)} (${capLabel})` : '',
      reachesCap ? '.' : `; this ${lead.name.toLowerCase()}: ${m2(lead.gfaM2)} (height limit: ${lead.sizeClass === 'low' ? `${HIGH_RISE_M} m` : 'the sky plane'}).`,
    ].join(''),
    ruleId: L.gfaBinding, binds: reachesCap,
    toggles: switchable([L.gfaBinding, ...(o.retentionM3 > 0 ? ['plan.bonus.retention', 'plan.bonus.cap'] : [])]),
    options: [...(strip > 0 ? ['stripInPlotArea' as const] : []), 'parkingCountsInFar'],
    note: whatIf
      ? `What-if: "If parking didn't count" is on: its ${m2(lead.parking.areaM2)} is built on top of this floor area. Legal reading: parking counts.`
      : `Parking counts in this floor area (Plan ข้อ 4 and ข้อ 54, Bangkok announcement ป.281/2535).`,
  });

  if (o.retentionM3 > 0) {
    const steps = (o.retentionM3 * RETENTION_M2_PER_M3) / r.plotAreaM2;
    out.bonus = make({
      id: 'bonus', label: 'Rainwater bonus', value: shownPct(base, bonus.pct), unit: '%',
      formula: steps < 1
        ? `${n(o.retentionM3)} m³ is under 1 m³ per ${RETENTION_M2_PER_M3} m² of plot (${n(Math.ceil(r.plotAreaM2 / RETENTION_M2_PER_M3))} m³ here): no bonus.`
        : `${n(o.retentionM3)} m³ tank (your input) × ${RETENTION_M2_PER_M3} / ${m2(r.plotAreaM2)} plot = ${Math.round(steps * 10000) / 10000} steps × ${rule('plan.bonus.retention').value} % (zone ย.10) = ${bonus.capped ? `${pct(rule('plan.bonus.retention').value * steps)}, capped at ${rule('plan.bonus.cap').value} %` : `${shownPct(base, bonus.pct)} %`}; ${shownPct(base, bonus.pct)} % × ${m2(base)} floor area = +${m2(extra)}.`,
      ruleId: bonus.capped ? 'plan.bonus.cap' : 'plan.bonus.retention', binds: bonus.pct > 0,
      toggles: switchable(['plan.bonus.retention', 'plan.bonus.cap']),
      note: 'Energy-saving (ข้อ 56) and below-market housing (ข้อ 52) bonuses are not modelled. No costs.',
    });
  }

  const built = o.parkingCountsInFar ? lead.gfaM2 : lead.gfaM2 + lead.parking.areaM2;
  const rest = built - a.big.sellableM2 - lead.parking.areaM2;
  out.sellable = make({
    id: 'sellable', label: i.type === 'condo' ? 'Sellable' : 'Lettable', value: a.big.sellableM2, unit: 'm²',
    formula: `${pct(a.big.sharePct)} ${i.type === 'condo' ? 'sellable' : 'lettable'} (our assumption) × ${m2(built)} built = ${m2(a.big.sellableM2)}. Of the ${m2(built)}: ${m2(a.big.sellableM2)} to sell, ${m2(lead.parking.areaM2)} of parking, ${rest >= 0 ? `${m2(rest)} for corridors, lifts and plant` : `${m2(-rest)} short for corridors, lifts and plant: check the share`}.`,
    ruleId: null, binds: false, tag: whatIf ? 'What-if' : 'Assumption',
  });

  if (a.big.units !== null) {
    out.units = make({
      id: 'units', label: 'Units', value: a.big.units, unit: '',
      formula: `${m2(a.big.sellableM2)} sellable ÷ ${m2(a.big.avgUnitM2)} per unit (our assumption) = ${n(a.big.units)} units, rounded down.`,
      ruleId: null, binds: false, tag: whatIf ? 'What-if' : 'Assumption',
    });
  }

  const park = parkingMin(eng, lead.gfaM2, a.big.avgUnitM2 >= 60 && a.big.units !== null ? a.big.units : 0, lead.heightM);
  const parkWhy = park.binding === 'bma.park120'
    ? `${m2(lead.gfaM2)} floor area ÷ ${rule('bma.park120').value} m² per space (BMA rule, a large building) = ${n(park.spaces)} spaces`
    : park.binding === 'bma.park60'
      ? `${m2(lead.gfaM2)} office floor area ÷ ${rule('bma.park60').value} m² per space (BMA rule) = ${n(park.spaces)} spaces`
      : `1 space per unit of 60 m² or more (BMA rule): ${n(park.spaces)} spaces`;
  out.parking = make({
    id: 'parking', label: 'Parking', value: lead.parking.spaces, unit: 'spaces',
    formula: `${parkWhy}; ${n(lead.parking.spaces)} × ${PARKING_M2_PER_SPACE} m² (a space with its share of driveway, our assumption) = ${m2(lead.parking.areaM2)}, ${lead.parking.placement === 'basement' ? 'below ground' : 'on the lower floors'}.`,
    ruleId: park.binding, binds: true, toggles: switchable([park.binding, ...PARKING_RULES.filter(off)]),
    options: ['parkingCountsInFar'],
  });

  if (a.big.landCostPerSellableM2 !== null && i.landPriceBahtPerSqWah) {
    const perM2 = i.landPriceBahtPerSqWah / M2_PER_SQ_WAH;
    out.landCost = make({
      id: 'landCost', label: 'Land cost per sellable m²', value: a.big.landCostPerSellableM2, unit: 'baht',
      formula: `${n(i.landPriceBahtPerSqWah)} baht per sq wah (your input) / ${M2_PER_SQ_WAH} m² per sq wah = ${n(perM2)} baht per m²; × ${m2(r.plotAreaM2)} plot = ${n(perM2 * r.plotAreaM2)} baht; / ${m2(a.big.sellableM2)} sellable = ${n(a.big.landCostPerSellableM2)} baht.`,
      ruleId: null, binds: false, tag: 'Assumption', note: 'No construction cost, margin or verdict on the price.',
    });
  }

  const storeys = lead.floors.filter((f) => f.level > 0).length;
  out.height = make({
    id: 'height', label: 'Height', value: lead.heightM, unit: 'm',
    formula: `${storeys} ${storeys === 1 ? 'floor' : 'floors'} × ${m(o.floorToFloorM)} floor to floor (our assumption) = ${m(lead.heightM)} to the roof deck, + ${m(lead.rooftopM)} rooftop rooms (our assumption) = ${m(lead.heightM + lead.rooftopM)}. ${lead.sizeClass === 'low' ? `Low-rise limit: under ${HIGH_RISE_M} m to the roof deck.` : L.skyPlane ? 'Every floor under the sky plane: 2 × (distance from the road + road width).' : 'No height rule: the sky plane is switched off.'}`,
    ruleId: lead.sizeClass === 'low' ? 'bma.highrise' : 'bma.skyplane', binds: !reachesCap && L.skyPlane,
    toggles: lead.sizeClass === 'high' ? switchable(['bma.skyplane']) : [],
  });

  const env = r.envelopes[lead.sizeClass === 'low' ? 0 : 1];
  const fp = env ? Math.round(areaM2(env.footprint)) : null;
  out.footprint = make({
    id: 'footprint', label: 'Inside the building lines', value: fp ?? 0, unit: 'm²',
    formula: `${fp !== null ? `Inside the building lines: ${m2(fp)} of the ${m2(r.plotAreaM2)} plot (${m(L.setbackRoadM)} from the road, ${m(L.setbackNeighbourM)} from the other edges). ` : ''}Largest floor of this ${lead.name.toLowerCase()}: ${m2(lead.coverageM2)}.`,
    ruleId: L.setbackRoadRule, binds: L.setbackRoadRule !== null,
    toggles: out.setback.toggles,
  });

  return out;
}

/** Options' current state, for the popover's switches. */
export function optionOn(o: Options, s: OptionSwitch): boolean {
  return s === 'permeableBase' ? o.permeableBase === 'required' : o[s];
}
