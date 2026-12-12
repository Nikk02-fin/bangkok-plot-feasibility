#!/usr/bin/env node
// Modelled building heights from 3D-GloBFP (Che et al. 2024, ESSD 16, 5357; CC BY 4.0,
// https://zenodo.org/records/15487006), joined onto the OpenStreetMap buildings in public/data/site.geojson.
//
// Precedence: OSM `height` tag > OSM `building:levels` x 3.2 m > 3D-GloBFP modelled > 9 m default.
// Join: an OSM building takes a modelled height when 3D-GloBFP footprints cover at least half of its area;
// the height is the overlap-weighted mean of those footprints.
// Measures, and writes to data/site/heights-summary.json: coverage by source inside the traced block and in
// the whole site file, and the modelled error against buildings that carry an OSM height tag.
//
// Inputs: public/data/site.geojson (scripts/build_site_data.mjs), data/raw/globfp/*.zip (scripts/fetch_globfp.sh).
// Usage: node scripts/build_heights.mjs
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { areaPathsD, FillRule, intersectD } from 'clipper2-ts';
import { readPolygons, readRows } from './lib/shapefile.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const RAW = join(root, 'data/raw/globfp');
const X = join(RAW, 'x');
const SITE = join(root, 'public/data/site.geojson');
const CELL_M = 50;

// Same local projection as build_site_data.mjs: flat earth around the block's vertex mean.
const block = JSON.parse(readFileSync(join(root, 'data/zones/y10-4-demo-block.geojson'), 'utf8')).features[0];
const blockRing = block.geometry.coordinates[0];
const lat0 = blockRing.reduce((s, p) => s + p[1], 0) / blockRing.length;
const lon0 = blockRing.reduce((s, p) => s + p[0], 0) / blockRing.length;
const KX = 111320 * Math.cos((lat0 * Math.PI) / 180);
const KY = 110574;
const xy = ([lon, lat]) => ({ x: (lon - lon0) * KX, y: (lat - lat0) * KY });
const blockM = blockRing.map(xy);

function inside(p, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]; const b = poly[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) c = !c;
  }
  return c;
}
const centroid = (path) => ({ x: path.reduce((s, p) => s + p.x, 0) / path.length, y: path.reduce((s, p) => s + p.y, 0) / path.length });
const bboxOf = (paths) => {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const p of paths) for (const q of p) { a = Math.min(a, q.x); b = Math.min(b, q.y); c = Math.max(c, q.x); d = Math.max(d, q.y); }
  return [a, b, c, d];
};

// 1. 3D-GloBFP footprints in the site's box.
const site = JSON.parse(readFileSync(SITE, 'utf8'));
const buildings = site.features.filter((f) => f.properties.kind === 'building');
let box = [Infinity, Infinity, -Infinity, -Infinity];
for (const f of buildings) for (const [lon, lat] of f.geometry.coordinates[0]) box = [Math.min(box[0], lon), Math.min(box[1], lat), Math.max(box[2], lon), Math.max(box[3], lat)];

const zips = readdirSync(RAW).filter((f) => f.endsWith('.zip')).sort();
if (!zips.length) { console.error('No data/raw/globfp/*.zip. Run scripts/fetch_globfp.sh (WITH_NORTH=1 for the tile north of 13.75 N).'); process.exit(1); }
mkdirSync(X, { recursive: true });
const model = [];
for (const z of zips) {
  const stem = z.replace(/\.zip$/, '');
  if (!existsSync(join(X, `${stem}.shp`))) execFileSync('unzip', ['-o', '-j', '-q', join(RAW, z), '*.shp', '*.dbf', '-d', X]);
  const { records } = readPolygons(join(X, `${stem}.shp`), box);
  const rows = readRows(join(X, `${stem}.dbf`), records.map((r) => r.index));
  for (const r of records) {
    const h = rows.get(r.index)?.Height;
    if (!(Number.isFinite(h) && h > 0)) continue;
    const paths = r.rings.map((ring) => ring.map(xy));
    model.push({ paths, h, bbox: bboxOf(paths), tile: stem.split('_')[0] });
  }
}

// 2. Grid index over the modelled footprints.
const grid = new Map();
const cells = ([a, b, c, d]) => {
  const out = [];
  for (let i = Math.floor(a / CELL_M); i <= Math.floor(c / CELL_M); i++) for (let j = Math.floor(b / CELL_M); j <= Math.floor(d / CELL_M); j++) out.push(`${i},${j}`);
  return out;
};
model.forEach((m, k) => { for (const c of cells(m.bbox)) { if (!grid.has(c)) grid.set(c, []); grid.get(c).push(k); } });

// 3. Join. For each OSM building: the overlap-weighted mean height of the footprints that cover it, and the
// single footprint that best matches it as the same building (intersection over union).
const LEVEL_M = site.properties.level_m;
const DEFAULT_H = site.properties.default_height_m;
const r1 = (n) => Math.round(n * 10) / 10;
const joined = [];
for (const f of buildings) {
  const p = f.properties;
  if (p.height_source === 'modelled') { p.height_source = 'estimate'; p.height_m = DEFAULT_H; } // rerun safe
  const subject = f.geometry.coordinates.map((ring) => ring.map(xy));
  const area = Math.abs(areaPathsD(subject));
  const seen = new Set();
  let covered = 0, weighted = 0, best = null;
  for (const c of cells(bboxOf(subject))) for (const k of grid.get(c) ?? []) {
    if (seen.has(k)) continue;
    seen.add(k);
    const a = Math.abs(areaPathsD(intersectD(subject, model[k].paths, FillRule.NonZero, 3)));
    if (a <= 0) continue;
    covered += a; weighted += a * model[k].h;
    model[k].area ??= Math.abs(areaPathsD(model[k].paths));
    const iou = a / (area + model[k].area - a);
    if (!best || iou > best.iou) best = { iou, h: model[k].h };
  }
  joined.push({ f, inBlock: inside(centroid(subject[0]), blockM), cover: area > 0 ? covered / area : 0, mean: covered > 0 ? weighted / covered : null, best });
}

/** Height a rule assigns from the model, or null. */
const RULES = {
  cover50: (j) => (j.cover >= 0.5 ? j.mean : null),
  iou30: (j) => (j.best && j.best.iou >= 0.3 ? j.best.h : null),
  iou50: (j) => (j.best && j.best.iou >= 0.5 ? j.best.h : null),
};
// 4. Error of each rule against OSM heights, and what it would fill. The rule used is RULE.
function errors(list) {
  if (!list.length) return { n: 0 };
  const d = list.map(([ref, m]) => m - ref);
  const abs = d.map(Math.abs).sort((a, b) => a - b);
  return {
    n: list.length,
    bias_m: r1(d.reduce((s, v) => s + v, 0) / d.length),
    mae_m: r1(abs.reduce((s, v) => s + v, 0) / abs.length),
    rmse_m: r1(Math.sqrt(d.reduce((s, v) => s + v * v, 0) / d.length)),
    median_abs_m: r1(abs[abs.length >> 1]),
    p90_abs_m: r1(abs[Math.floor(abs.length * 0.9)]),
  };
}
function evaluate(rule) {
  const tag = [], levels = [];
  let fills = 0, fillsBlock = 0;
  for (const j of joined) {
    const m = rule(j);
    if (m === null) continue;
    if (j.f.properties.height_source === 'tag') tag.push([j.f.properties.height_m, m]);
    else if (j.f.properties.height_source === 'levels') levels.push([j.f.properties.height_m, m]);
    else { fills++; if (j.inBlock) fillsBlock++; }
  }
  const band = (lo, hi) => errors(tag.filter(([ref]) => ref >= lo && ref < hi));
  return { vs_tag: { all: errors(tag), under_20m: band(0, 20), from_20_to_60m: band(20, 60), from_60m: band(60, Infinity) },
    vs_levels: errors(levels), would_fill: { site: fills, block: fillsBlock } };
}
const tagged = joined.filter((j) => j.f.properties.height_source === 'tag');
const baseline = { default_9m_vs_tag: errors(tagged.map((j) => [j.f.properties.height_m, DEFAULT_H])),
  default_9m_vs_tag_under_20m: errors(tagged.filter((j) => j.f.properties.height_m < 20).map((j) => [j.f.properties.height_m, DEFAULT_H])) };
const rules = Object.fromEntries(Object.entries(RULES).map(([k, r]) => [k, evaluate(r)]));

// 5. Heights shipped. Measured on this block the model has no building-scale skill (RMSE about 40 m against
// OSM tags, buildings under 20 m come out about 30 m too tall), so by default it does not replace the 9 m
// default (HEIGHT_RULE=none). It is still written as `height_model` (rule MODEL_RULE) on the buildings that
// would take it, so the map can show it behind a labelled switch. See docs/decisions.md.
const RULE = process.env.HEIGHT_RULE ?? 'none';
const MODEL_RULE = 'cover50';
const count = () => ({ tag: 0, levels: 0, modelled: 0, estimate: 0, total: 0 });
const cover = { block: count(), site: count() };
const coverIfModelled = { block: count(), site: count() };
for (const j of joined) {
  const p = j.f.properties;
  delete p.height_model;
  const m = RULES[RULE]?.(j) ?? null;
  const shown = RULES[MODEL_RULE](j);
  if (shown !== null && p.height_source === 'estimate') p.height_model = r1(shown);
  if (m !== null && p.height_source === 'estimate') { p.height_m = r1(m); p.height_source = 'modelled'; }
  const asModelled = p.height_model !== undefined ? 'modelled' : p.height_source;
  for (const [scope, alt] of j.inBlock ? [[cover.block, coverIfModelled.block], [cover.site, coverIfModelled.site]] : [[cover.site, coverIfModelled.site]]) {
    scope[p.height_source]++; scope.total++;
    alt[asModelled]++; alt.total++;
  }
}
const summary = {
  built: new Date().toISOString().slice(0, 10),
  source: {
    name: '3D-GloBFP', authors: 'Che, Y. et al. (2024), Earth System Science Data 16, 5357',
    licence: 'CC BY 4.0', url: 'https://zenodo.org/records/15487006', tiles: zips, reference_year: 2020,
    published_rmse_m: [1.9, 14.6], published_rmse_note: 'range across the paper\'s 33 subregion models; no Bangkok figure published',
  },
  precedence: ['tag', 'levels', 'modelled', 'estimate'], level_m: LEVEL_M, default_height_m: DEFAULT_H,
  footprints_in_box: model.length,
  rule_applied: RULE,
  model_rule_on_switch: MODEL_RULE,
  coverage: cover,
  coverage_with_model_switch_on: coverIfModelled,
  rules_measured: rules,
  baseline,
};
mkdirSync(join(root, 'data/site'), { recursive: true });
writeFileSync(join(root, 'data/site/heights-summary.json'), `${JSON.stringify(summary, null, 2)}\n`);
if (RULE !== 'none') site.properties.heights = `3D-GloBFP modelled heights (CC BY 4.0), rule ${RULE}, where OSM has no height or levels tag`;
writeFileSync(SITE, JSON.stringify(site));
const pct = (a, b) => `${((100 * a) / b).toFixed(1)} %`;
for (const [k, c] of [...Object.entries(cover), ...Object.entries(coverIfModelled).map(([scope, counts]) => [`${scope}, switch on`, counts])]) {
  console.log(`${k}: ${c.total} buildings; tag ${c.tag} (${pct(c.tag, c.total)}), levels ${c.levels} (${pct(c.levels, c.total)}), modelled ${c.modelled} (${pct(c.modelled, c.total)}), default ${c.estimate} (${pct(c.estimate, c.total)})`);
}
for (const [k, r] of Object.entries(rules)) console.log(k, JSON.stringify(r));
console.log('baseline', JSON.stringify(baseline));
