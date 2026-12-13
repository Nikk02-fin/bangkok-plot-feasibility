// The checklist for a design, worked out from the design's floors and the rules alone: it does not trust the
// generator. Each item names its rule, what the rule requires and what the design has, as ✓ pass, ✕ fail or
// ! to confirm (a requirement the tool cannot prove from the geometry; never shown as a pass).
import type { AppInput, Result } from '../compute';
import { shownPct } from '../engine/bonus';
import { farBonus, farCapM2, isOn, openSpaceMin, parkingMin, permeableMin, skyPlaneHeightM } from '../engine/limits';
import { param, rule } from '../engine/rules';
import { buildEnvelope } from '../geo/envelope';
import { clip } from '../geo/clip';
import { areaM2, signedArea, type MultiPoly, type Ring } from '../geo/project';
import { rooftopFits } from './generate';
import type { CheckItem, CheckStatus, Design } from './types';

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
const m = (n: number) => `${Math.round(n * 10) / 10} m`;
const ok = (b: boolean): CheckStatus => (b ? 'pass' : 'fail');
const SLACK_M2 = 0.5;
/**
 * Heights and distances agree within a millimetre: the floor plates come out of polygon clipping, whose arithmetic
 * leaves a corner up to about a micrometre past the line it was cut on (found on the L-shaped Sukhumvit example).
 */
const TOL_M = 1e-3;

function convex(ring: Ring): boolean {
  let sign = 0;
  for (let k = 0; k < ring.length; k++) {
    const a = ring[k]!, b = ring[(k + 1) % ring.length]!, c = ring[(k + 2) % ring.length]!;
    const z = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (Math.abs(z) < 1e-9) continue;
    if (sign === 0) sign = Math.sign(z); else if (Math.sign(z) !== sign) return false;
  }
  return true;
}

/** Area of `plate` outside `allowed`. */
function outside(plate: MultiPoly, allowed: MultiPoly): number {
  if (plate.length === 0) return 0;
  const clips = allowed.map((poly) => poly[0]!).filter((r) => signedArea(r) > 0);
  return areaM2(clip('difference', plate.flat(), clips));
}

export function checkDesign(d: Design, r: Result, i: AppInput): CheckItem[] {
  const limits = r.limits[d.sizeClass === 'low' ? 0 : 1];
  if (!r.plot) return [];
  const env = buildEnvelope(r.plot, limits);
  const W = r.plot.roadWidthM;
  const engine = r.engine;
  const above = d.floors.filter((f) => f.level > 0);
  const below = d.floors.filter((f) => f.level < 0);
  const items: CheckItem[] = [];
  // A rule the user switched off is not checked: the design was built without it (M8 rule-off sweep).
  const add = (id: string, label: string, required: string, actual: string, status: CheckStatus, note?: string) => {
    if (!isOn(engine, id)) return;
    items.push({ rule: id, label, required, actual, status, clause: rule(id).clause, ...(note ? { note } : {}) });
  };

  // Floor area: the zone's ratio with any rainwater bonus (Plan ข้อ 55, ข้อ 57), then the class's own cap.
  const far = rule('plan.far').value;
  const farCap = farCapM2(engine);
  const base = Math.floor(r.ratioPlotAreaM2 * far + 1e-9);
  const bonus = farBonus(engine).pct;
  add('plan.far', 'Floor area ratio', `≤ ${far} : 1${bonus > 0 ? ` + ${shownPct(base, bonus)} % bonus` : ''} (${fmt(farCap)} m²)`, `${(d.gfaM2 / r.ratioPlotAreaM2).toFixed(2)} : 1`, ok(d.gfaM2 <= farCap));
  if (limits.gfaBinding !== 'plan.far') add(limits.gfaBinding, rule(limits.gfaBinding).label, `≤ ${fmt(limits.maxGfaM2)} m²`, `${fmt(d.gfaM2)} m²`, ok(d.gfaM2 <= limits.maxGfaM2));

  // Sky plane: every corner of every floor above ground under 2 x (d + W).
  let worst = Infinity, worstLevel = 0;
  for (const f of above) for (const poly of f.plate) for (const ring of poly) for (const p of ring) {
    const gap = skyPlaneHeightM(env.dAt(p), W) - f.topM;
    if (gap < worst) { worst = gap; worstLevel = f.level; }
  }
  add('bma.skyplane', 'Sky plane from the road', 'every floor under 2 x (distance from the road + road width)',
    worst >= -TOL_M ? `clears it by ${m(Math.max(0, worst))} at its tightest` : `floor ${worstLevel} is ${m(-worst)} over it`, ok(worst >= -TOL_M));
  const top = above.at(-1);
  const roofOk = !!top && rooftopFits(env, top.plate, top.topM, d.rooftopM);
  add('bma.rooftop', 'Rooftop structures under the sky plane', `room for ${m(d.rooftopM)} of rooftop rooms (our assumption) under the sky plane`,
    roofOk ? `they fit, the roof tops out at ${m(d.heightM + d.rooftopM)}` : 'no room for them under the sky plane', ok(roofOk));
  if (d.sizeClass === 'low') add('bma.highrise', 'Low-rise height', `under ${rule('bma.highrise').value} m to the roof deck`, m(d.heightM), ok(d.heightM < rule('bma.highrise').value));

  // Setbacks: every plate inside the allowed footprint (below ground too for a high-rise, MR 33 ข้อ 4).
  const checked = d.sizeClass === 'high' ? d.floors : above;
  const spill = Math.max(0, ...checked.map((f) => outside(f.plate, env.footprint)));
  add(limits.setbackRoadRule ?? 'bma.road2m', 'Setbacks', `≥ ${m(limits.setbackRoadM)} from the road, ≥ ${m(limits.setbackNeighbourM)} from the other edges`,
    spill <= SLACK_M2 ? 'every floor inside the building lines' : `${fmt(spill)} m² past a building line`, ok(spill <= SLACK_M2));
  if (limits.stripDepthM > 0) {
    const inStrip = Math.max(0, ...d.floors.map((f) => f.plate.flat(2).reduce((lo, p) => Math.min(lo, env.dAt(p)), Infinity)));
    add('plan.roadstrip', 'Clear of the planned road strip', `nothing within ${m(limits.stripDepthM)} of today's road edge`,
      `nearest floor ${m(inStrip)} back`, ok(d.floors.every((f) => f.plate.flat(2).every((p) => env.dAt(p) >= limits.stripDepthM - TOL_M))));
  }

  // Open space and planted ground.
  const os = openSpaceMin(engine, d.gfaM2);
  const open = r.ratioPlotAreaM2 - d.coverageM2;
  add(os.binding, 'Open space', `≥ ${fmt(os.m2)} m²`, `${fmt(open)} m²`, ok(open + 1e-6 >= os.m2));
  const underground = Math.max(0, ...below.map((f) => f.areaM2));
  const soil = r.ratioPlotAreaM2 - Math.max(d.coverageM2, underground);
  const perm = permeableMin(engine, open, d.gfaM2);
  add('plan.permeable', 'Planted, permeable ground', `≥ ${fmt(perm.m2)} m² planted`, `${fmt(soil)} m² of open ground with no basement under it`, ok(soil + 1e-6 >= perm.m2));

  // Parking.
  const need = parkingMin(engine, d.gfaM2, d.units !== null && (i.sale?.avgUnitM2 ?? 0) >= 60 ? d.units : 0, d.heightM);
  add(need.binding, 'Parking', `≥ ${need.spaces} spaces`, `${d.parking.spaces} spaces (${d.parking.placement})`, ok(d.parking.spaces >= need.spaces));
  if (d.parking.spaces >= param('bma.park15road6', 'spaces')) {
    add('bma.park15road6', 'Road for the car park', `≥ ${m(rule('bma.park15road6').value)} road for ${param('bma.park15road6', 'spaces')} or more spaces`, m(W), ok(W >= rule('bma.park15road6').value));
  }

  // High-rise access.
  if (d.sizeClass === 'high') {
    const f = r.frontageM ?? 0;
    const roadOk = W >= rule('mr33.road10').value && f >= param('mr33.road10', 'frontageM');
    add('mr33.road10', 'Road for a high-rise', `≥ ${m(rule('mr33.road10').value)} road, ≥ ${m(param('mr33.road10', 'frontageM'))} of plot on it`, `${m(W)} road, ${m(f)} on it`, ok(roadOk));
    const need12 = rule('mr33.strip12').value;
    if (f < need12) add('mr33.strip12', '12 m clear strip to the building', `≥ ${need12} m wide from the road to the building`, `frontage ${m(f)}`, 'fail');
    else if (convex(r.plot.ring)) add('mr33.strip12', '12 m clear strip to the building', `≥ ${need12} m wide from the road to the building`, `frontage ${m(f)}, plot convex`, 'pass');
    else add('mr33.strip12', '12 m clear strip to the building', `≥ ${need12} m wide from the road to the building`, `frontage ${m(f)}`, 'confirm', 'The plot is not convex: check the strip stays 12 m wide all the way to the building.');
  }
  return items;
}
