// Writes tests/fixtures/attack.json:  node tests/fixtures/attack.gen.mjs
// Every expected number below was worked by hand from docs/research/rules.md and the primary texts in
// docs/research/sources/pdf/; the working is stored with each case. Only ring coordinates (staircases, one
// rotation) are generated; no expected value is computed by code.
import { writeFileSync } from 'node:fs';

const out = new URL('./attack.json', import.meta.url);

// ---------- clauses ----------
const C = {
  hr: 'MR 33 ข้อ 2 para 1 (one side >= 12.00 m on a public road with right-of-way >= 10.00 m)',
  hrFront: 'MR 33 ข้อ 2 para 1 (no side of 12.00 m on the road)',
  far8: 'Plan ข้อ 17 para 3 (1) (FAR 8 : 1)',
  far10: 'MR 33 ข้อ 5 (FAR 10 : 1, high-rise or extra-large)',
  lowCap: 'BMA ข้อ 5 (102) (extra-large is 10,000 m2 and more); MR 33 ข้อ 2 para 1',
  road30k: 'MR 33 ข้อ 2 para 1 (up to 30,000 m2 on W >= 10 m); para 2 (over 30,000 m2 needs W >= 18 m)',
  office10k: 'Plan ข้อ 17 para 2 (10) (office over 10,000 m2 only on W >= 12 m or within 500 m of a station)',
  park15: 'BMA ข้อ 90 (car park of 15+ spaces needs a public road >= 6 m); ข้อ 84 (16), (6), ข้อ 85',
  roadC: 'BMA ข้อ 50 para 2 (1) (W < 10 m: 6 m from the road centre line)',
  road10: 'BMA ข้อ 50 para 2 (2) (10 m <= W <= 20 m: W / 10 from the road boundary)',
  road2: 'BMA ข้อ 50 para 2 (3) (W > 20 m: 2 m from the road boundary)',
  mr33s: 'MR 33 ข้อ 4 (6.00 m from a neighbour boundary or a public road)',
  side3: 'BMA ข้อ 54; MR 55 ข้อ 50 (2) (openings, over 9 m: 3 m)',
  side2: 'BMA ข้อ 55 para 2 (blank walls, over 15 m: 2 m all round)',
  cap23: 'BMA ข้อ 5 (110); MR 33 ข้อ 1, ข้อ 2 (low class: under 23 m to the roof-deck floor)',
  noCap: 'Plan ข้อ 17 (no zone height cap); sky plane only (BMA ข้อ 49)',
  os30: 'BMA ข้อ 52 (1); MR 33 ข้อ 6 (1) (residential: 30 % of the plot)',
  os10: 'BMA ข้อ 52 (2); MR 33 ข้อ 6 (2) (non-residential: 10 % of the plot)',
  osr: 'Plan ข้อ 17 para 3 (2) (OSR 4 % of total floor area)',
  pkCondo: 'BMA ข้อ 83 (3), ข้อ 84 (3) (per unit only for units >= 60 m2; units unknown = 0); ข้อ 84 (16) (large building > 2,000 m2: 1 per 120 m2); ข้อ 85 (fractions round up)',
  pkOffice: 'BMA ข้อ 83 (6), ข้อ 84 (6) (office: 1 per 60 m2 of floor area); ข้อ 84 (16) (the larger); ข้อ 85 (fractions round up)',
  pkLarge: 'BMA ข้อ 84 (16) (large building: 1 per 120 m2); ข้อ 85',
  pkOfficeSmall: 'BMA ข้อ 83 (6) (office parking only from 300 m2 of work rooms); ข้อ 84 (16) (not over 2,000 m2)',
  geomFew: 'docs/spec/geometry.md 2.1 step 2',
  geomZero: 'docs/spec/geometry.md 2.1 step 3 (all points on one line)',
  geomSelf: 'docs/spec/geometry.md 2.1 step 4',
  noRoad: 'docs/plan.md Result.problems: no road width given',
  badRoad: 'BMA ข้อ 5 (4) (right-of-way): a width of 0 or less is not a road',
  noFront: 'docs/spec/geometry.md 1 (frontage edge index 0 to n - 1)',
};

const e = (value, clause, alt) => (alt ? { value, clause, alt } : { value, clause });
const prob = (value, clause) => ({ problem: e(value, clause) });

// ---------- plots ----------
const P = [[0, 0], [100, 0], [100, 50], [0, 50]]; // 5,000 m2, frontage edge 0 = 100 m
const P11 = [[0, 0], [11, 0], [11, 200], [0, 200]]; // 2,200 m2, frontage 11 m (< 12)
const R = [[0, 0], [40, 0], [40, 60], [0, 60]]; // 2,400 m2, frontage 40 m

// Staircase: base (0,0)-(L,0), right side up to (L,10), then strips stripW wide stepping up 1 m to the west.
function stair(stripW, strips) {
  const L = stripW * strips;
  const pts = [[0, 0], [L, 0], [L, 10]];
  for (let j = 1; j < strips; j++) { pts.push([L - stripW * j, 9 + j]); pts.push([L - stripW * j, 10 + j]); }
  pts.push([0, 9 + strips]);
  return pts;
}
const S50 = stair(4, 24);   // 3 + 2 x 23 + 1 = 50 points; area 4 x sum_{j=1..24}(9 + j) = 4 x (216 + 300) = 2,064 m2
const S200 = stair(2, 99);  // 3 + 2 x 98 + 1 = 200 points; area 2 x sum_{j=1..99}(9 + j) = 2 x (891 + 4,950) = 11,682 m2
if (S50.length !== 50 || S200.length !== 200) throw new Error('vertex count');

const rot = (pts, deg) => { const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return pts.map(([x, y]) => [x * c - y * s, x * s + y * c]); };

const cases = [];
const add = (id, ring_m, frontage_edge, road_width_m, type, expect, working, disabled_rules = []) =>
  cases.push({ id, input: { ring_m, frontage_edge, road_width_m, type, disabled_rules }, expect, working });

// ---------- shared expectation blocks ----------
const lowSide = e(3, C.side3, { value: 2, clause: C.side2 });
const low = (gfa, gfaClause, roadSb, roadClause, os, osClause, pk, pkClause, hrClause = C.hr) => ({
  highrise_allowed: e(false, hrClause), max_gfa_m2: e(gfa, gfaClause), setback_road_m: e(roadSb, roadClause),
  setback_side_m: lowSide, height_cap_m: e(23, C.cap23), open_space_min_m2: e(os, osClause), parking_min_spaces: e(pk, pkClause),
});
const high = (gfa, gfaClause, os, osClause, pk, pkClause) => ({
  highrise_allowed: e(true, C.hr), max_gfa_m2: e(gfa, gfaClause), setback_road_m: e(6, C.mr33s), setback_side_m: e(6, C.mr33s),
  height_cap_m: e(null, C.noCap), open_space_min_m2: e(os, osClause), parking_min_spaces: e(pk, pkClause),
});

// Low-class road setback by hand, W from the case list (rules.md section 3):
//   5.99 -> 6 - 2.995 = 3.005; 6 -> 3; 9.99 -> 1.005; 10 -> 1; 11.99 -> 1.199; 12 -> 1.2; 17.99 -> 1.799; 18 -> 1.8;
//   20 -> 2 (W/10, W <= 20); 20.01 -> 2 (W > 20); 80 -> 2.
const LOW_SB = { 5.99: [3.005, C.roadC], 6: [3, C.roadC], 9.99: [1.005, C.roadC], 10: [1, C.road10], 11.99: [1.199, C.road10], 12: [1.2, C.road10],
  17.99: [1.799, C.road10], 18: [1.8, C.road10], 20: [2, C.road10], 20.01: [2, C.road2], 80: [2, C.road2] };

// ---------- 1. road widths on P (100 x 50 = 5,000 m2, frontage 100 m) ----------
const widths = [0, 5.99, 6, 9.99, 10, 11.99, 12, 17.99, 18, 20, 20.01, 80];
for (const w of widths) {
  const id = `P-condo-w${w}`;
  if (w === 0) { add(id, P, 0, w, 'condo', prob('bad-road-width', C.badRoad), 'W = 0: no right-of-way, no road.'); continue; }
  const [sb, sbc] = LOW_SB[w];
  if (w < 6) add(id, P, 0, w, 'condo', low(2000, C.park15, sb, sbc, 1500, C.os30, 0, C.pkCondo),
    'W 5.99 < 10: high class barred (MR 33 ข้อ 2). Low: 8 x 5,000 = 40,000, under 10,000 -> 9,999; but W < 6 so the car park must stay under 15 spaces (BMA ข้อ 90). Condo, units unknown: parking only as a large building (> 2,000 m2, 1 per 120): 2,001 m2 -> ceil(16.68) = 17 >= 15, so 2,000 m2. Road setback 6 - 5.99 / 2 = 3.005 m. Open space max(0.30 x 5,000 = 1,500, 0.04 x 2,000 = 80) = 1,500. Parking at 2,000 m2: not a large building, 0.');
  else if (w < 10) add(id, P, 0, w, 'condo', low(9999, C.lowCap, sb, sbc, 1500, C.os30, 84, C.pkCondo),
    `W ${w} < 10: high class barred. Low: 8 x 5,000 = 40,000 capped under 10,000 -> 9,999. W >= 6 so BMA ข้อ 90 is met. Road setback 6 - ${w} / 2 = ${sb} m. Open space max(1,500, 0.04 x 9,999 = 399.96) = 1,500. Parking 9,999 / 120 = 83.325 -> 84.`);
  else if (w < 18) add(id, P, 0, w, 'condo', high(30000, C.road30k, 1500, C.os30, 250, C.pkCondo),
    `W ${w} in [10, 18): high class allowed, total floor area up to 30,000 (MR 33 ข้อ 2 para 1; above needs 18 m). 8 x 5,000 = 40,000 -> 30,000. Setbacks 6 / 6 (MR 33 ข้อ 4 beats W/10 <= 1.8). Open space max(1,500, 0.04 x 30,000 = 1,200) = 1,500. Parking 30,000 / 120 = 250.`);
  else add(id, P, 0, w, 'condo', high(40000, C.far8, 1600, C.osr, 334, C.pkCondo),
    `W ${w} >= 18: FAR is the only cap, 8 x 5,000 = 40,000 (MR 33 FAR 10 = 50,000 does not bind). Setbacks 6 / 6 (MR 33 ข้อ 4 beats BMA's ${w <= 20 ? 'W/10' : '2 m'}). Open space max(1,500, 0.04 x 40,000 = 1,600) = 1,600. Parking 40,000 / 120 = 333.33 -> 334.`);
}
for (const w of widths) {
  const id = `P-office-w${w}`;
  if (w === 0) { add(id, P, 0, w, 'office', prob('bad-road-width', C.badRoad), 'W = 0: no road.'); continue; }
  const [sb, sbc] = LOW_SB[w];
  if (w < 6) add(id, P, 0, w, 'office', low(840, C.park15, sb, sbc, 500, C.os10, 14, C.pkOffice),
    'W 5.99: low class only. Office parking 1 per 60 m2 (BMA ข้อ 84 (6)); 15 spaces from 841 m2 (ceil(14.02)); W < 6 so the car park stays under 15 (BMA ข้อ 90): 840 m2 (14 spaces). Road setback 3.005. Open space max(0.10 x 5,000 = 500, 0.04 x 840 = 33.6) = 500. Parking ceil(840 / 60) = 14.');
  else if (w < 10) add(id, P, 0, w, 'office', low(9999, C.lowCap, sb, sbc, 500, C.os10, 167, C.pkOffice),
    `W ${w}: low class, 9,999. Road setback 6 - ${w} / 2 = ${sb}. Open space max(500, 399.96) = 500. Parking max(ceil(9,999 / 60 = 166.65) = 167, ceil(9,999 / 120) = 84) = 167.`);
  else if (w < 12) add(id, P, 0, w, 'office', high(10000, C.office10k, 500, C.os10, 167, C.pkOffice),
    `W ${w} in [10, 12): high class allowed, but an office over 10,000 m2 needs W >= 12 (Plan ข้อ 17 para 2 (10)); exactly 10,000 is not "over", and 10,000 > low class 9,999, so high at 10,000. Setbacks 6 / 6. Open space max(500, 400) = 500. Parking ceil(10,000 / 60 = 166.67) = 167.`);
  else if (w < 18) add(id, P, 0, w, 'office', high(30000, C.road30k, 1200, C.osr, 500, C.pkOffice),
    `W ${w} in [12, 18): office limit lifted; MR 33 ข้อ 2 caps 30,000. Open space max(500, 1,200) = 1,200. Parking 30,000 / 60 = 500.`);
  else add(id, P, 0, w, 'office', high(40000, C.far8, 1600, C.osr, 667, C.pkOffice),
    `W ${w} >= 18: 8 x 5,000 = 40,000. Open space max(500, 1,600) = 1,600. Parking 40,000 / 60 = 666.67 -> 667.`);
}

// ---------- 2. road widths on P11 (11 x 200 = 2,200 m2, frontage 11 m < 12: low class only) ----------
for (const w of widths.filter((x) => x > 0)) {
  const [sb, sbc] = LOW_SB[w];
  if (w < 6) {
    add(`P11-condo-w${w}`, P11, 0, w, 'condo', low(2000, C.park15, sb, sbc, 660, C.os30, 0, C.pkCondo, C.hrFront),
      'Frontage 11 < 12 and W < 10: low only. Under 15 spaces on W < 6: 2,000 m2 (2,001 -> 17 spaces). Road 6 - 2.995 = 3.005. Open space max(0.30 x 2,200 = 660, 80) = 660. Parking 0.');
    add(`P11-office-w${w}`, P11, 0, w, 'office', low(840, C.park15, sb, sbc, 220, C.os10, 14, C.pkOffice, C.hrFront),
      'Office on W < 6: 840 m2 (14 spaces). Road 3.005. Open space max(220, 33.6) = 220. Parking 14.');
    continue;
  }
  add(`P11-condo-w${w}`, P11, 0, w, 'condo', low(9999, C.lowCap, sb, sbc, 660, C.os30, 84, C.pkCondo, C.hrFront),
    `Frontage 11 m < 12: no high class on any road (MR 33 ข้อ 2). Low: 8 x 2,200 = 17,600 -> 9,999. Road setback for W ${w}: ${w < 10 ? `6 - ${w} / 2` : w <= 20 ? `${w} / 10` : '2 (W > 20)'} = ${sb}. Open space max(660, 399.96) = 660. Parking ceil(83.325) = 84.`);
  add(`P11-office-w${w}`, P11, 0, w, 'office', low(9999, C.lowCap, sb, sbc, 399.96, C.osr, 167, C.pkOffice, C.hrFront),
    `Frontage 11: low only, 9,999. Road setback ${sb}. Open space max(0.10 x 2,200 = 220, 0.04 x 9,999 = 399.96) = 399.96. Parking ceil(166.65) = 167.`);
}

// ---------- 3. vertex counts ----------
add('v3-tri-condo-w16', [[0, 0], [60, 0], [0, 60]], 0, 16, 'condo', high(14400, C.far8, 576, C.osr, 120, C.pkCondo),
  'Triangle, area 60 x 60 / 2 = 1,800, frontage 60. 8 x 1,800 = 14,400 (> 9,999, <= 30,000). Open space max(540, 576) = 576. Parking 14,400 / 120 = 120.');
add('v3-tri-office-w11.99', [[0, 0], [60, 0], [0, 60]], 0, 11.99, 'office', high(10000, C.office10k, 400, C.osr, 167, C.pkOffice),
  'Triangle 1,800 m2, office on 11.99: 14,400 capped at 10,000 (Plan ข้อ 17 para 2 (10)). Open space max(180, 400) = 400. Parking ceil(166.67) = 167.');
add('v4-rect-condo-w16', R, 0, 16, 'condo', high(19200, C.far8, 768, C.osr, 160, C.pkCondo),
  '40 x 60 = 2,400. 8 x 2,400 = 19,200. Open space max(720, 768) = 768. Parking 19,200 / 120 = 160.');
add('v50-stair-condo-w16', S50, 0, 16, 'condo', high(16512, C.far8, 660.48, C.osr, 138, C.pkCondo),
  '50-vertex staircase: 24 strips 4 m wide, heights 10 to 33. Area 4 x sum(10..33) = 4 x 516 = 2,064. Frontage 96. 8 x 2,064 = 16,512. Open space max(619.2, 660.48) = 660.48. Parking 16,512 / 120 = 137.6 -> 138.');
add('v200-stair-condo-w20', S200, 0, 20, 'condo', high(93456, C.far8, 3738.24, C.osr, 779, C.pkCondo),
  '200-vertex staircase: 99 strips 2 m wide, heights 10 to 108. Area 2 x sum(10..108) = 2 x 5,841 = 11,682. Frontage 198. W 20 >= 18: 8 x 11,682 = 93,456 (FAR 10 = 116,820 does not bind). Open space max(3,504.6, 3,738.24) = 3,738.24. Parking 93,456 / 120 = 778.8 -> 779.');
add('v200-stair-office-w20', S200, 0, 20, 'office', high(93456, C.far8, 3738.24, C.osr, 1558, C.pkOffice),
  'Same plot, office: 93,456. Open space max(1,168.2, 3,738.24) = 3,738.24. Parking 93,456 / 60 = 1,557.6 -> 1,558.');

// ---------- 4. collinear and duplicate points ----------
const rectExpect = high(19200, C.far8, 768, C.osr, 160, C.pkCondo);
add('collinear-sides', [[0, 0], [40, 0], [40, 30], [40, 60], [20, 60], [0, 60], [0, 30]], 0, 16, 'condo', rectExpect,
  '40 x 60 with extra points on the side and rear edges: same land, same answers as v4-rect-condo-w16.');
add('collinear-frontage-split', [[0, 0], [10, 0], [20, 0], [30, 0], [40, 0], [40, 60], [0, 60]], 1, 16, 'condo', rectExpect,
  '40 x 60 with the road side drawn as four 10 m collinear pieces, frontage edge 1. The land side on the road is still 40 m; MR 33 ข้อ 2 asks for one side of the land >= 12 m on the road, so the high class is allowed: same answers as the rectangle.');
add('collinear-only', [[0, 0], [10, 0], [20, 0], [30, 0]], 0, 16, 'condo', prob('zero-area', C.geomZero), 'Four points on one line.');
add('collinear-closed', [[0, 0], [10, 0], [20, 0], [0, 0]], 0, 16, 'condo', prob('zero-area', C.geomZero), 'Closing point dropped, three collinear points left.');
add('dup-consecutive-and-closing', [[0, 0], [0, 0], [40, 0], [40, 60], [40, 60], [0, 60], [0, 0]], 1, 16, 'condo', rectExpect,
  'Rectangle with a doubled first point, a doubled third point and a closing point. Input edge 1 runs (0,0) to (40,0), the road side. Same answers as the rectangle.');
add('dup-all-same', [[5, 5], [5, 5], [5, 5], [5, 5]], 0, 16, 'condo', prob('too-few-points', C.geomFew), 'All points equal: one point after merging.');
add('dup-vertex-touch', [[0, 0], [20, 30], [40, 0], [40, 60], [20, 30], [0, 60]], 0, 16, 'condo', prob('self-intersecting', C.geomSelf),
  'Point (20,30) appears twice, not consecutively: edges 0 and 3 (not neighbours) share it.');

// ---------- 5. broken inputs ----------
add('bowtie', [[0, 0], [40, 60], [40, 0], [0, 60]], 0, 16, 'condo', prob('self-intersecting', C.geomSelf), 'Edges 0 and 2 cross at (20, 30).');
add('foldback', [[0, 0], [40, 0], [20, 0], [20, 30]], 0, 16, 'condo', prob('self-intersecting', C.geomSelf), 'Edges 0 and 1 overlap from x 20 to 40.');
add('vertex-on-edge', [[0, 0], [40, 0], [40, 60], [20, 0], [0, 60]], 0, 16, 'condo', prob('self-intersecting', C.geomSelf), 'Point (20,0) lies inside edge 0; edges 2 and 3 (not neighbours of edge 0) touch it.');
add('spike-overlap', [[0, 0], [40, 0], [40, 60], [0, 60], [20, 0]], 0, 16, 'condo', prob('self-intersecting', C.geomSelf), 'Edge 4 runs (20,0) to (0,0) back over edge 0: neighbours overlapping along 20 m.');
add('two-points', [[0, 0], [10, 0]], 0, 16, 'condo', prob('too-few-points', C.geomFew), 'Two points.');
add('empty-ring', [], 0, 16, 'condo', prob('too-few-points', C.geomFew), 'No points.');
add('road-null', R, 0, null, 'condo', prob('no-road-width', C.noRoad), 'No road width.');
add('road-negative', R, 0, -5, 'condo', prob('bad-road-width', C.badRoad), 'Negative width.');
add('frontage-out-of-range', R, 4, 16, 'condo', prob('no-frontage', C.noFront), 'A 4-point ring has edges 0 to 3.');
add('frontage-negative', R, -1, 16, 'condo', prob('no-frontage', C.noFront), 'Edge -1 does not exist.');
add('frontage-null', R, null, 16, 'condo', prob('no-frontage', C.noFront), 'No frontage edge.');

// ---------- 6. plot areas 20 to 50,000 m2 ----------
add('a20-condo-w8', [[0, 0], [4, 0], [4, 5], [0, 5]], 0, 8, 'condo', low(160, C.far8, 2, C.roadC, 6.4, C.osr, 0, C.pkCondo, C.hrFront),
  '4 x 5 = 20 m2. W 8: low. 8 x 20 = 160. Road 6 - 4 = 2. Open space max(6, 6.4) = 6.4. Parking 0 (not large, units unknown).');
add('a20-office-w8', [[0, 0], [4, 0], [4, 5], [0, 5]], 0, 8, 'office', low(160, C.far8, 2, C.roadC, 6.4, C.osr, 0, C.pkOfficeSmall, C.hrFront),
  'Office 160 m2: under 300 m2 of work rooms, so no office parking (BMA ข้อ 83 (6)); not large. Open space max(2, 6.4) = 6.4.');
add('a250-condo-w16', [[0, 0], [10, 0], [10, 25], [0, 25]], 0, 16, 'condo', low(2000, C.far8, 1.6, C.road10, 80, C.osr, 0, C.pkCondo, C.hrFront),
  '10 x 25 = 250, frontage 10 < 12: low only. 8 x 250 = 2,000. Road 16 / 10 = 1.6. Open space max(75, 80) = 80. 2,000 is not over 2,000: parking 0.');
add('a251-condo-w16', [[0, 0], [10, 0], [10, 25.1], [0, 25.1]], 0, 16, 'condo', low(2008, C.far8, 1.6, C.road10, 80.32, C.osr, 17, C.pkCondo, C.hrFront),
  '10 x 25.1 = 251. 8 x 251 = 2,008 (a large building). Open space max(75.3, 80.32) = 80.32. Parking 2,008 / 120 = 16.73 -> 17.');
add('a251-condo-w5.99', [[0, 0], [10, 0], [10, 25.1], [0, 25.1]], 0, 5.99, 'condo', low(2000, C.park15, 3.005, C.roadC, 80, C.osr, 0, C.pkCondo, C.hrFront),
  '251 m2 on a 5.99 m road: 2,008 would need 17 spaces on a road under 6 m (BMA ข้อ 90), so 2,000. Open space max(75.3, 80) = 80. Parking 0.');
add('a1000-condo-w16', [[0, 0], [25, 0], [25, 40], [0, 40]], 0, 16, 'condo', {
  highrise_allowed: e(true, C.hr), max_gfa_m2: e(8000, C.far8), open_space_min_m2: e(320, C.osr), parking_min_spaces: e(67, C.pkCondo),
}, '25 x 40 = 1,000. 8,000 in either class (tie), so class-specific keys are not asserted. Open space max(300, 320) = 320. Parking 8,000 / 120 = 66.67 -> 67.');
add('a1250-condo-w16', [[0, 0], [25, 0], [25, 50], [0, 50]], 0, 16, 'condo', high(10000, C.far8, 400, C.osr, 84, C.pkCondo),
  '25 x 50 = 1,250. 8 x 1,250 = 10,000: extra-large, allowed on 16 m; 10,000 > low 9,999. Open space max(375, 400) = 400. Parking 10,000 / 120 = 83.33 -> 84.');
add('a3750-condo-w16', [[0, 0], [50, 0], [50, 75], [0, 75]], 0, 16, 'condo', high(30000, C.far8, 1200, C.osr, 250, C.pkCondo),
  '50 x 75 = 3,750. 8 x 3,750 = 30,000, exactly the MR 33 ข้อ 2 para 1 limit (not over). Open space max(1,125, 1,200) = 1,200. Parking 250.');
add('a50000-condo-w20', [[0, 0], [250, 0], [250, 200], [0, 200]], 0, 20, 'condo', high(400000, C.far8, 16000, C.osr, 3334, C.pkCondo),
  '250 x 200 = 50,000. W 20: 8 x 50,000 = 400,000. Open space max(15,000, 16,000) = 16,000. Parking 400,000 / 120 = 3,333.33 -> 3,334.');
add('a50000-office-w80', [[0, 0], [250, 0], [250, 200], [0, 200]], 0, 80, 'office', high(400000, C.far8, 16000, C.osr, 6667, C.pkOffice),
  'Office on an 80 m road: 400,000. Open space max(5,000, 16,000) = 16,000. Parking 400,000 / 60 = 6,666.67 -> 6,667.');

// ---------- 7. orientation ----------
add('cw-rect-frontage3', [[0, 0], [0, 60], [40, 60], [40, 0]], 3, 16, 'condo', rectExpect,
  'Rectangle drawn clockwise; input edge 3 runs (40,0) to (0,0), the 40 m road side. Same as the rectangle.');
add('rect-rotated-37deg', rot(R, 37), 0, 16, 'condo', rectExpect,
  'Rectangle rotated 37 degrees: area still 2,400. Same as the rectangle.');

// ---------- 7b. frontage length at the 12 m line, and the frontage index through reversal and duplicates ----------
add('frontage-12.00', [[0, 0], [12, 0], [12, 200], [0, 200]], 0, 16, 'condo', high(19200, C.far8, 768, C.osr, 160, C.pkCondo),
  '12 x 200 = 2,400, frontage exactly 12.00 m: MR 33 ข้อ 2 says not less than 12.00 m, so the high class is allowed. 19,200; open space 768; parking 160.');
add('frontage-12.00-rotated-37deg', rot([[0, 0], [12, 0], [12, 200], [0, 200]], 37), 0, 16, 'condo', high(19200, C.far8, 768, C.osr, 160, C.pkCondo),
  'Same plot rotated 37 degrees: the 12.00 m frontage must survive the lng/lat round trip.');
add('frontage-11.99', [[0, 0], [11.99, 0], [11.99, 200], [0, 200]], 0, 16, 'condo', low(9999, C.lowCap, 1.6, C.road10, 719.4, C.os30, 84, C.pkCondo, C.hrFront),
  '11.99 x 200 = 2,398, frontage 11.99 < 12: low only, 9,999. Road 1.6. Open space max(0.30 x 2,398 = 719.4, 399.96) = 719.4. Parking 84.');
// Semicircle, radius 40 about (40, 0): frontage (0,0)-(80,0) is the only edge >= 12 m; the 24 arc chords are
// 80 x sin(3.75 deg) = 5.23 m. Area = 0.5 x 24 x 40^2 x sin(7.5 deg) = 19,200 x 0.1305262 = 2,506.10 m2.
const arc = []; for (let k = 1; k <= 23; k++) { const t = (7.5 * k * Math.PI) / 180; arc.push([40 + 40 * Math.cos(t), 40 * Math.sin(t)]); }
const semiCCW = [[0, 0], [80, 0], ...arc];
const semiExpect = high(20048, C.far8, 801.92, C.osr, 168, C.pkCondo);
const semiWork = '8 x 2,506.10 = 20,048.8 -> 20,048 (> 9,999, high class). Open space max(0.30 x 2,506.10 = 751.83, 0.04 x 20,048 = 801.92) = 801.92. Parking 20,048 / 120 = 167.07 -> 168.';
add('semicircle-ccw', semiCCW, 0, 16, 'condo', semiExpect, `Semicircle, frontage edge 0 = 80 m, every other edge 5.23 m. ${semiWork}`);
// Clockwise with a doubled arc point and a closing point: [(0,0), p23 .. p1 with p20 doubled, (80,0), (0,0)].
const rev = [...arc].reverse();
const semiCW = [[0, 0], ...rev.slice(0, 4), rev[3], ...rev.slice(4), [80, 0], [0, 0]];
add('semicircle-cw-dups', semiCW, 25, 16, 'condo', semiExpect,
  `Same semicircle drawn clockwise, one arc point doubled (index 5) and a closing point (index 26). Input edge 25 runs (80,0) to (0,0), the road side. If the index is mapped to any other edge, the frontage is 5.23 m and the high class is lost. ${semiWork}`);
if (semiCW.length !== 27 || semiCW[25][0] !== 80) throw new Error('semicircle cw');

// ---------- 8. every rule switched off in turn, plot P (100 x 50, frontage 100) ----------
const base16 = high(30000, C.road30k, 1500, C.os30, 250, C.pkCondo);
const base20 = high(40000, C.far8, 1600, C.osr, 334, C.pkCondo);
const base8 = low(9999, C.lowCap, 2, C.roadC, 1500, C.os30, 84, C.pkCondo);
const off = (id, rule, w, type, expect, working) => add(id, P, 0, w, type, expect, working, [rule]);
const omit = (o, ...keys) => Object.fromEntries(Object.entries(o).filter(([k]) => !keys.includes(k)));

off('off-plan.far', 'plan.far', 20, 'condo', { ...base20, max_gfa_m2: e(50000, C.far10), open_space_min_m2: e(2000, C.osr), parking_min_spaces: e(417, C.pkCondo) },
  'FAR 8 off, W 20: next cap is MR 33 ข้อ 5 FAR 10: 50,000. Open space max(1,500, 2,000) = 2,000. Parking 50,000 / 120 = 416.67 -> 417.');
off('off-mr33.far10', 'mr33.far10', 20, 'condo', base20, 'FAR 10 never binds under FAR 8: unchanged from P-condo-w20.');
off('off-plan.osr', 'plan.osr', 20, 'condo', { ...base20, open_space_min_m2: e(1500, C.os30) }, 'OSR off at 40,000: open space falls to 30 % of the plot, 1,500.');
off('off-plan.permeable', 'plan.permeable', 16, 'condo', base16, 'Permeable share does not touch these keys: unchanged from P-condo-w16.');
off('off-plan.office12', 'plan.office12', 10, 'office', high(30000, C.road30k, 1200, C.osr, 500, C.pkOffice),
  'Office 10,000 limit off, W 10: MR 33 ข้อ 2 para 1 caps 30,000. Open space 1,200. Parking 500.');
off('off-plan.roadstrip', 'plan.roadstrip', 16, 'condo', base16, 'No planned road on this plot: unchanged.');
off('off-plan.roadline', 'plan.roadline', 16, 'condo', base16, 'No planned road on this plot: unchanged.');
off('off-plan.bonus.retention', 'plan.bonus.retention', 16, 'condo', base16, 'No retention claimed: unchanged.');
off('off-plan.bonus.cap', 'plan.bonus.cap', 16, 'condo', base16, 'No bonus claimed: unchanged.');
off('off-mr33.road10', 'mr33.road10', 8, 'condo', high(30000, C.road30k, 1500, C.os30, 250, C.pkCondo),
  'The 10 m road test off, W 8: high class allowed; MR 33 ข้อ 2 para 2 (over 30,000 needs 18 m) still caps 30,000. W >= 6 so BMA ข้อ 90 is met. Road setback max(MR 33 6 m from the boundary, 6 - 4 = 2) = 6. Open space 1,500. Parking 250.');
off('off-mr33.road18', 'mr33.road18', 16, 'condo', high(40000, C.far8, 1600, C.osr, 334, C.pkCondo),
  'The 18 m road test off, W 16: nothing limits a building over 30,000; FAR 8 gives 40,000. Open space 1,600. Parking 334.');
off('off-mr33.setback6', 'mr33.setback6', 16, 'condo', { ...base16, setback_road_m: e(1.6, C.road10), setback_side_m: e(3, C.side3, { value: 2, clause: C.side2 }) },
  'MR 33 ข้อ 4 off, W 16: road setback falls to 16 / 10 = 1.6 (BMA ข้อ 50 para 2 (2)); neighbours 3 m for walls with openings over 9 m (BMA ข้อ 54). The fire lane (MR 33 ข้อ 3) is not a setback in rules.md. Other keys unchanged.');
off('off-bma.road6c', 'bma.road6c', 8, 'condo', omit(base8, 'setback_road_m'),
  'Centre-line setback off, W 8: no other road-edge clause in rules.md for 6 <= W < 10, so the road setback is not asserted. Other keys unchanged from P-condo-w8.');
off('off-bma.road10pct', 'bma.road10pct', 16, 'condo', base16, 'High class on 16 m keeps MR 33 ข้อ 4: unchanged.');
off('off-bma.road2m', 'bma.road2m', 20.01, 'condo', base20, 'High class on 20.01 m keeps MR 33 ข้อ 4: unchanged.');
off('off-bma.openings3', 'bma.openings3', 8, 'condo', omit(base8, 'setback_side_m'),
  'Openings rule off, W 8: the side value then depends on which part of BMA ข้อ 54 / ข้อ 55 remains, not fixed by the texts; not asserted. Other keys unchanged.');
off('off-bma.skyplane', 'bma.skyplane', 16, 'condo', base16, 'Sky plane does not touch these keys: unchanged.');
off('off-bma.open30', 'bma.open30', 16, 'condo', { ...base16, open_space_min_m2: e(1200, C.osr) }, '30 % of the plot off, 30,000 m2: open space falls to OSR 0.04 x 30,000 = 1,200.');
off('off-bma.open10', 'bma.open10', 10, 'office', high(10000, C.office10k, 400, C.osr, 167, C.pkOffice), '10 % of the plot off, office at 10,000 m2: open space falls to OSR 400.');
off('off-bma.parkUnit', 'bma.parkUnit', 16, 'condo', base16, 'Units unknown (0): unchanged.');
off('off-bma.park60', 'bma.park60', 12, 'office', high(30000, C.road30k, 1200, C.osr, 250, C.pkLarge),
  'Office 1 per 60 off, W 12, 30,000 m2: the large-building rule 1 per 120 remains: 250.');
off('off-bma.park120', 'bma.park120', 16, 'condo', { ...base16, parking_min_spaces: e(0, C.pkCondo) }, 'Large-building 1 per 120 off; condo units unknown (0 per-unit spaces): 0.');
off('off-bma.park120-w5.99', 'bma.park120', 5.99, 'condo', low(9999, C.lowCap, 3.005, C.roadC, 1500, C.os30, 0, C.pkCondo),
  'Large-building parking off, W 5.99: the condo needs 0 spaces, so BMA ข้อ 90 never triggers: 9,999. Road 3.005. Parking 0.');
off('off-bma.park15road6', 'bma.park15road6', 5.99, 'condo', low(9999, C.lowCap, 3.005, C.roadC, 1500, C.os30, 84, C.pkCondo),
  'The 6 m car park road rule off, W 5.99: low class 9,999. Parking 84.');
off('off-bma.park15road6-office', 'bma.park15road6', 5.99, 'office', low(9999, C.lowCap, 3.005, C.roadC, 500, C.os10, 167, C.pkOffice),
  'Same, office: 9,999, open space max(500, 399.96) = 500, parking 167.');
off('off-mr55.water', 'mr55.water', 16, 'condo', base16, 'No water edge: unchanged.');
off('off-bma.xl', 'bma.xl', 8, 'condo', base8, 'Extra-large is a definition (BMA ข้อ 5 (102)); switching the id off cannot let a 10,000 m2 building onto an 8 m road (MR 33 ข้อ 2). Unchanged from P-condo-w8.');
off('off-bma.highrise', 'bma.highrise', 8, 'condo', base8, 'High-rise is a definition (BMA ข้อ 5 (110)); the low class stays under 23 m on an 8 m road. Unchanged.');

const ids = new Set();
for (const c of cases) { if (ids.has(c.id)) throw new Error(`dup id ${c.id}`); ids.add(c.id); }
const json = JSON.stringify(cases, null, 2).replace(/\[\s+(-?[\d.e+-]+),\s+(-?[\d.e+-]+)\s+\]/g, '[$1, $2]');
writeFileSync(out, json + '\n');
console.log(cases.length, 'cases', cases.reduce((n, c) => n + Object.keys(c.expect).length, 0), 'assertions');
