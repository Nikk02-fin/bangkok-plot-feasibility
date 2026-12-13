// The Answer tab as data (M7.1): the verdict label and its one line, the sellable and units pair, and the rows in
// three groups. Labels are plain; each explanation is a short spoken sentence that names its inputs and who sets
// them. Every number is the one "why this number" explains. Pure, so the copy and the arithmetic are unit-tested.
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
import { M2_PER_SQ_WAH } from '../../designs/sale';
import { BLOCK_NAME } from '../../site/zone';
import { capSentence, pc, whoSays } from '../../words';

export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;
const n0 = (x: number) => Math.round(x).toLocaleString('en-US');
const m1 = (x: number) => `${(Math.round(x * 10) / 10).toLocaleString('en-US')} m`;
const m2 = (x: number) => `${n0(x)} m²`;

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

const nameOf = (a: Answers) => a.lead.name.toLowerCase().replace(' + ', ' and ');

/** What limits the lead design, said plainly: "The limit is your road: under 18 m wide, the law allows at most 30,000 m² of floor area." */
export function limitSentence(r: Result, a: Answers): string {
  const L = leadLimits(r, a);
  const road10 = rule('mr33.road10').value;
  if (L.gfaBinding === 'bma.park15road6' && reachesCap(r, a)) {
    return `The limit is your road: under ${rule('bma.park15road6').value} m wide, the law keeps the car park under ${param('bma.park15road6', 'spaces')} spaces, and that caps the floor area at ${m2(L.maxGfaM2)}.`;
  }
  if (a.lead.sizeClass === 'low' && r.limits[1].blockedBy === 'mr33.road10') {
    const short = r.plot !== null && r.plot.roadWidthM < road10;
    return short
      ? `The limit is your road: under ${road10} m wide, the law only allows a building under ${HIGH_RISE_M} m high and under 10,000 m².`
      : `The limit is your road edge: with under ${param('mr33.road10', 'frontageM')} m of it, the law only allows a building under ${HIGH_RISE_M} m high and under 10,000 m².`;
  }
  if (!reachesCap(r, a)) return a.lead.sizeClass === 'low' ? `The limit is height: the law keeps a low-rise under ${HIGH_RISE_M} m.` : 'The limit is height: every floor must stay under the sky plane, a rule in the law.';
  const bonus = farBonus(r.engine).pct;
  const far = rule('plan.far').value;
  switch (L.gfaBinding) {
    case 'plan.far': return `The limit is the floor area: zone ย.10 allows ${far} times the plot${bonus > 0 ? `, plus ${shownPct(Math.floor(r.ratioPlotAreaM2 * far + 1e-9), bonus)}% for the rainwater tank` : ''}.`;
    case 'bma.xl': return `The limit is size: the law makes 10,000 m² and over an extra-large building, so this stays at ${m2(L.maxGfaM2)}.`;
    case 'mr33.road18': return `The limit is your road: under ${rule('mr33.road18').value} m wide, the law allows at most ${m2(param('mr33.road18', 'areaM2'))} of floor area.`;
    case 'plan.office12': return `The limit is your road: zone ย.10 asks for ${rule('plan.office12').value} m for an office over 10,000 m², so it stops at ${m2(L.maxGfaM2)}.`;
    default: return `The limit is ${rule(L.gfaBinding).label.toLowerCase()}, under ${whoSays(L.gfaBinding)}: at most ${m2(L.maxGfaM2)} of floor area.`;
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
    `${i.type === 'condo' ? 'A condo' : 'An office'} ${nameOf(a)}.`,
    limitSentence(r, a),
    low ? `A low-rise under ${HIGH_RISE_M} m would have ${plural(storeys(low), 'storey')}.` : '',
  ].filter(Boolean).join(' ');
}

/** The heading before there is a verdict: the one thing to do next. */
export function verdictPending(r: Result): string {
  const p = new Set<string>(r.problems);
  if (p.has('self-intersecting') || p.has('zero-area')) return 'Outline crosses itself: drag a corner back.';
  if (p.has('too-few-points')) return 'Draw a plot, or pick an example.';
  if (p.has('no-frontage')) return 'Pick the road side on the map.';
  if (p.has('no-road-width') || p.has('bad-road-width')) return 'Road width: pick it on the map, or set it above.';
  return 'Plot and road: set them.';
}

export interface Hero { id: FigureId; label: string; value: string; sub: string }

export function hero(r: Result, i: AppInput): Hero[] {
  const a = answers(r, i);
  if (!a) return [];
  const b = a.big;
  const built = b.parkingInFloorArea ? b.floorAreaM2 : b.floorAreaM2 + b.parkingAreaM2;
  const share = b.sharePct === 50 ? 'half' : pc(b.sharePct);
  const Share = share[0]!.toUpperCase() + share.slice(1);
  const verb = i.type === 'condo' ? 'sold' : 'let';
  const sell: Hero = {
    id: 'sellable', label: i.type === 'condo' ? 'Sellable area' : 'Lettable area', value: m2(b.sellableM2),
    sub: b.parkingInFloorArea
      ? `We assume ${share} of the floor area can be ${verb}; the rest is corridors, lifts and parking. ${Share} of ${m2(b.floorAreaM2)} is ${m2(b.sellableM2)}.`
      : `We assume ${share} of all that is built, parking included, can be ${verb}; the rest is corridors, lifts and parking. ${Share} of ${m2(built)} is ${m2(b.sellableM2)}.`,
  };
  if (b.units !== null) return [sell, { id: 'units', label: 'Units', value: n0(b.units), sub: `${m2(b.sellableM2)} in flats of about ${b.avgUnitM2.toLocaleString('en-US')} m² each (our assumption) is ${plural(b.units, 'flat')}.` }];
  return [sell, { id: 'parking', label: 'Parking', value: plural(b.parkingSpaces, 'space'), sub: `${plural(b.parkingSpaces, 'space')} at ${PARKING_M2_PER_SPACE} m² each, driveway included (our assumption), take ${m2(b.parkingAreaM2)}.` }];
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

/** Each setback said plainly, with who asks for it. `where`: "every edge", "the road" or "the other edges". */
function setbackWords(id: RuleId | null, roadWidthM: number, where: string): string {
  if (id === null) return 'No setback rule is switched on.';
  const v = rule(id).value;
  switch (id) {
    case 'mr33.setback6': return `The law keeps a high-rise ${m1(v)} back from ${where}.`;
    case 'bma.road6c': return `The law wants the building ${m1(v)} from the road's centre line. Half the ${m1(roadWidthM)} road is ${m1(roadWidthM / 2)}, so it stands ${m1(v - roadWidthM / 2)} from your edge.`;
    case 'bma.road10pct': return `The law wants the building back a tenth of the road width: a tenth of ${m1(roadWidthM)} is ${m1(roadWidthM / 10)}.`;
    case 'bma.road2m': return `On a road over 20 m wide, the law wants ${m1(v)}.`;
    case 'bma.openings3': return `The law keeps walls with windows ${m1(v)} from ${where} once a building is over 9 m high.`;
    case 'bma.blank55': return `The law lets blank walls, with no windows, stand ${m1(v)} from ${where}.`;
    default: return `${rule(id).label}, under ${whoSays(id)}.`;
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
  const extra = bonusM2(base, bonus.pct);
  const bonusTotal = base + extra;

  // Floor area: the zone's ratio times the plot, the bonus, the cap that stops it.
  const stripOut = r.stripAreaM2 > 0 && !i.options.stripInPlotArea;
  const floorCalc = [
    `Zone ย.10 lets you build ${far} times the plot${stripOut ? ' outside the planned road strip' : ''}: ${far} × ${n0(r.ratioPlotAreaM2)} = ${m2(base)}.`,
    bonus.pct > 0 ? `The rainwater tank adds ${shownPct(base, bonus.pct)}%: ${n0(base)} + ${n0(extra)} = ${m2(bonusTotal)}.` : '',
    L.maxGfaM2 < bonusTotal ? capSentence(L.gfaBinding, L.maxGfaM2) : '',
    capped ? '' : `${lead.sizeClass === 'low' ? `The ${HIGH_RISE_M} m low-rise limit` : 'The sky plane'} holds this ${nameOf(a)} to ${m2(lead.gfaM2)}.`,
  ].filter(Boolean).join(' ');

  // Floors: the floor area above ground over the floor plate it stacks on.
  const above = lead.floors.filter((f) => f.level > 0);
  const homes = above.filter((f) => f.use !== 'parking');
  const podium = above.length - homes.length;
  const homesM2 = homes.reduce((s, f) => s + f.areaM2, 0);
  const plate = Math.max(0, ...homes.map((f) => f.areaM2));
  const below = lead.floors.filter((f) => f.level < 0).reduce((s, f) => s + f.areaM2, 0);
  const word = i.type === 'condo' ? 'homes' : 'offices';
  const isTower = lead.id === 'tower' || lead.id === 'podium-tower';
  const share = Math.round(r.ratioPlotAreaM2 * TOWER_PLATE_SHARE);
  const room = r.ratioPlotAreaM2 - openSpaceMin(eng, L.maxGfaM2).m2;
  const plateWords = !isTower ? `At about ${m2(plate)} a floor (the ground inside the law's setbacks, less zone ย.10's open space)`
    : plate === share ? `At about ${m2(plate)} a floor (we assume ${pc(TOWER_PLATE_SHARE * 100)} of the plot)`
      : room < share && plate === room ? `At about ${m2(plate)} a floor (${pc(TOWER_PLATE_SHARE * 100)} of the plot would be ${m2(share)}, but the open space leaves ${m2(room)})`
        : `At up to ${m2(plate)} a floor, trimmed by the sky plane`;
  const lead1 = [
    podium ? `Parking fills the first ${plural(podium, 'floor')}.` : '',
    below > 0 && i.options.parkingCountsInFar ? `Take away ${m2(below)} of underground parking and ${m2(homesM2)} is left above ground.`
      : podium ? `${m2(homesM2)} of ${word} go above it.` : `${m2(homesM2)} of floor area goes above ground.`,
  ].filter(Boolean).join(' ');
  const steady = plate > 0 && Math.ceil(homesM2 / plate - 1e-9) === homes.length;
  const tail = podium ? `that's ${plural(homes.length, 'floor')} of ${word}, ${plural(n, 'floor')} in all.` : `that's ${plural(homes.length, 'floor')}.`;
  const floorsCalc = steady
    ? `${lead1} ${plateWords}, ${tail}`
    : `${lead1} On floors of up to ${m2(plate)} that get smaller higher up under the sky plane, ${tail}`;

  const env = r.envelopes[lead.sizeClass === 'low' ? 0 : 1];
  const range = env ? heightRange({ ...r, envelope: env }) : null;
  const heightOf = lead.sizeClass === 'low' ? HIGH_RISE_M : L.skyPlane ? range?.backM ?? null : null;
  const units60 = a.big.avgUnitM2 >= 60 && a.big.units !== null ? a.big.units : 0;
  const park = parkingMin(eng, lead.gfaM2, units60, lead.heightM);
  const per = (perM2: number, what: string) => {
    const q = lead.gfaM2 / perM2;
    const sum = Number.isInteger(q) ? `${n0(lead.gfaM2)} ÷ ${perM2} = ${plural(lead.parking.spaces, 'space')}` : `${n0(lead.gfaM2)} ÷ ${perM2} is ${(Math.round(q * 10) / 10).toLocaleString('en-US')}, so ${plural(lead.parking.spaces, 'space')}`;
    return `The law asks for 1 space per ${perM2} m² of ${what}: ${sum}.`;
  };
  const parkCalc = lead.parking.spaces === 0 ? 'The law asks for no parking here: the building is under 2,000 m², or under 15 m high.'
    : `${park.binding === 'bma.park120' ? per(rule('bma.park120').value, 'floor area')
      : park.binding === 'bma.park60' ? per(rule('bma.park60').value, 'office floor area')
        : `The law asks for 1 space for each flat of 60 m² or more: ${plural(units60, 'flat')}, ${plural(lead.parking.spaces, 'space')}.`} ${lead.parking.placement === 'basement' ? 'They go underground.' : 'They fill the lower floors.'}`;
  const building: Group = {
    title: 'Building',
    rows: [
      { id: 'floorArea', label: 'Floor area', calc: floorCalc, value: m2(lead.gfaM2), limit: capped, action: 'why',
        bar: { used: lead.gfaM2, of: L.maxGfaM2, note: `${Math.round((lead.gfaM2 / Math.max(1, L.maxGfaM2)) * 100)}% of what's allowed` } },
      { id: 'height', label: 'Floors', calc: floorsCalc, value: plural(n, 'floor'), limit: false, action: 'why', bar: null },
      { id: 'height', label: 'Height', calc: `${plural(n, 'floor')} at ${m1(i.options.floorToFloorM)} each (our assumption) is ${m1(lead.heightM)}.${L.skyPlane ? '' : ' With the sky plane switched off, there is no height rule.'}`, value: m1(lead.heightM), limit: !capped && L.skyPlane, action: 'why',
        bar: heightOf ? { used: lead.heightM, of: heightOf, note: lead.sizeClass === 'low' ? `the low-rise limit is ${HIGH_RISE_M} m` : `the sky plane allows ${m1(heightOf)} at the back` } : null },
      { id: 'parking', label: 'Parking', calc: parkCalc, value: plural(lead.parking.spaces, 'space'), limit: false, action: 'why', bar: null },
    ],
  };

  const os = openSpaceMin(eng, lead.gfaM2);
  const provided = r.ratioPlotAreaM2 - lead.coverageM2;
  const osPct = pc(rule(os.binding).value * 100);
  const osCalc = os.binding === 'plan.osr'
    ? `Zone ย.10 asks for open space of at least ${osPct} of the floor area: ${osPct} of ${m2(lead.gfaM2)} is ${m2(os.m2)}.`
    : `The law says at least ${osPct} of the plot must stay open: ${osPct} of ${m2(r.ratioPlotAreaM2)} is ${m2(os.m2)}.`;
  const stripFirst = L.stripDepthM > 0 ? `The first ${m1(L.stripDepthM)} is kept for the planned road, under the 2013 plan. ` : '';
  const same = L.setbackRoadM === L.setbackNeighbourM && L.setbackRoadRule === L.setbackNeighbourRule && !stripFirst;
  const water = (r.plot?.edgeMinM ?? []).some((x) => x > L.setbackNeighbourM) ? ' Edges on a canal need more, by law.' : '';
  const roadTotal = stripFirst ? ` That's ${m1(L.setbackRoadM)} in all.` : '';
  const setbacks: Row[] = same
    ? [{ id: 'setback', label: 'Setback', calc: `${setbackWords(L.setbackRoadRule, W, 'every edge')}${water}`, value: m1(L.setbackRoadM), limit: false, action: 'why', bar: null }]
    : [
      { id: 'setback', label: 'Setback from the road', calc: `${stripFirst}${setbackWords(L.setbackRoadRule, W, 'the road')}${roadTotal}`, value: m1(L.setbackRoadM), limit: false, action: 'why', bar: null },
      { id: 'setback', label: 'Setback from other edges', calc: `${setbackWords(L.setbackNeighbourRule, W, 'the other edges')}${water}`, value: m1(L.setbackNeighbourM), limit: false, action: 'why', bar: null },
    ];
  const open: Group = {
    title: 'Open space and setbacks',
    rows: [
      { id: 'open', label: 'Open space', calc: osCalc, value: m2(os.m2), limit: false, action: 'why', bar: { used: os.m2, of: Math.max(provided, 1), note: `this design leaves ${m2(provided)} open` } },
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
  const capNote = (full: number) => (gain < full ? ` ${capSentence(L.gfaBinding, L.maxGfaM2)} So it adds ${m2(gain)}.` : '');
  const bonusRow: Row = on
    ? { id: 'bonus', label: `Rainwater tank, ${n0(i.options.retentionM3)} m³`, calc: bonus.pct > 0
      ? `The ${n0(i.options.retentionM3)} m³ tank you entered earns ${shownPct(base, bonus.pct)}% in zone ย.10: ${shownPct(base, bonus.pct)}% of ${m2(base)} is ${m2(extra)}.${capNote(extra)}`
      : `Zone ย.10 gives a bonus from ${n0(Math.ceil(r.plotAreaM2 / RETENTION_M2_PER_M3))} m³ here, 1 m³ per 50 m² of plot. The tank you entered is smaller, so there is no bonus.`, value: `+${m2(gain)}`, limit: false, action: 'why', bar: null }
    : { id: 'bonus', label: `Rainwater tank, ${n0(fullM3)} m³`, calc: `Zone ย.10 gives ${step}% more floor area for each 1 m³ of tank per 50 m² of plot, up to ${cap}%. A ${n0(fullM3)} m³ tank earns the full ${cap}%: ${cap}% of ${m2(base)} is ${m2(bonusM2(base, cap))}.${capNote(bonusM2(base, cap))}`, value: `+${m2(gain)}`, limit: false, action: 'try', bar: null, tryRetentionM3: fullM3 };
  const out: Group[] = [building, open, { title: 'Bonus options', rows: [bonusRow] }];

  if (a.big.landCostPerSellableM2 !== null && i.landPriceBahtPerSqWah) {
    const perM2 = i.landPriceBahtPerSqWah / M2_PER_SQ_WAH;
    out.push({ title: 'Land', rows: [{ id: 'landCost', label: 'Land cost per sellable m²', calc: `You entered ${n0(i.landPriceBahtPerSqWah)} baht per square wah, which is ${n0(perM2)} baht per m², as a square wah is ${M2_PER_SQ_WAH} m². The ${m2(r.plotAreaM2)} plot costs ${n0(perM2 * r.plotAreaM2)} baht: ${n0(a.big.landCostPerSellableM2)} baht for each of the ${m2(a.big.sellableM2)} you can sell.`, value: `${n0(a.big.landCostPerSellableM2)} baht`, limit: false, action: 'why', bar: null }] });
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
