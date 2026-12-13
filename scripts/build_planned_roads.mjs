#!/usr/bin/env node
// Planned roads in block ย.10-4 (Plan 2556 transport annex p. 12; docs/research/followup-research.md §1.3):
//   ข 38: Soi Sukhumvit 39, its whole length, planned 16 m.
//   ข 41: Soi Sukhumvit 49/11, Soi 49 between its junctions with 49/11 and 49/4, and Soi 49/4, planned 16 m. OSM
//   splits the 49/4 leg: its east 237 m, on to Thong Lo, is named Soi Thong Lo 13 (347 + 237 = 584 m, the annex's
//   600 m; the planning office's statement on the draft names Soi Thong Lo 13: followup-research.md section 7.7).
// Centre lines from the committed site file (OpenStreetMap, ODbL). Writes data/site/planned-roads.json.
// Usage: node scripts/build_planned_roads.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = JSON.parse(readFileSync(join(root, 'public/data/site.geojson'), 'utf8'));
const lines = (name) => site.features.filter((f) => f.properties.kind === 'road' && f.properties.name === name && f.geometry.type === 'LineString').map((f) => f.geometry.coordinates);
const KX = 111320 * Math.cos((13.736 * Math.PI) / 180), KY = 110574;
const xy = ([lng, lat]) => [lng * KX, lat * KY];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

const soi39 = lines('Soi Sukhumvit 39');
const s4911 = lines('Soi Sukhumvit 49/11');
const s494 = lines('Soi Sukhumvit 49/4');
const tl13 = lines('Soi Thong Lo 13');
const soi49 = lines('Soi Sukhumvit 49');
if (!soi39.length || !s4911.length || !s494.length || !soi49.length || !tl13.length) { console.error('A planned street is missing from public/data/site.geojson'); process.exit(1); }

/** The Soi 49 vertex closest to any end of a side street: the junction. */
function junction(side) {
  let best = null;
  for (const l of side) for (const end of [l[0], l.at(-1)]) for (const s of soi49) for (const p of s) {
    const d = dist(xy(end), xy(p));
    if (!best || d < best.d) best = { d, p };
  }
  return best.p;
}
const ja = xy(junction(s4911)), jb = xy(junction(s494));
const ux = jb[0] - ja[0], uy = jb[1] - ja[1], L2 = ux * ux + uy * uy;
/** Soi 49 segments whose midpoint lies between the two junctions (within 40 m of the line joining them). */
const between = [];
for (const l of soi49) for (let k = 0; k < l.length - 1; k++) {
  const a = xy(l[k]), b = xy(l[k + 1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const t = ((m[0] - ja[0]) * ux + (m[1] - ja[1]) * uy) / L2;
  const off = Math.abs((m[0] - ja[0]) * uy - (m[1] - ja[1]) * ux) / Math.sqrt(L2);
  if (t >= -0.02 && t <= 1.02 && off <= 40) between.push([l[k], l[k + 1]]);
}
const r6 = (n) => Math.round(n * 1e6) / 1e6;
const clean = (ls) => ls.map((l) => l.map(([a, b]) => [r6(a), r6(b)]));
const out = {
  source: 'Bangkok Comprehensive Plan B.E. 2556, transport annex p. 12 (roads ข 38, ข 41); centre lines (c) OpenStreetMap contributors, ODbL',
  snapM: 20,
  roads: [
    { id: 'ข 38', street: 'Soi Sukhumvit 39', plannedWidthM: 16, draftNote: 'Status in the draft plan: not confirmed.', lines: clean(soi39) },
    { id: 'ข 41', street: 'Soi Sukhumvit 49/11, 49, 49/4 and Soi Thong Lo 13', plannedWidthM: 16, draftNote: 'The draft plan (April 2026 version) cancels this widening. It is in force until a new plan takes effect.', lines: clean([...s4911, ...between, ...s494, ...tl13]) },
  ],
};
writeFileSync(join(root, 'data/site/planned-roads.json'), `${JSON.stringify(out)}\n`);
console.log(`ข 38: ${soi39.length} lines; ข 41: ${s4911.length} + ${between.length} Soi 49 segments + ${s494.length} + ${tl13.length} (Soi Thong Lo 13) lines`);
