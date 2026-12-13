#!/usr/bin/env node
// Public road centre lines in the site extract (OpenStreetMap, ODbL), named or not, for the panel header's "street
// the plot faces": a plot on an unnamed lane must not borrow the name of a street further off. Service roads
// (driveways, parking aisles) are left out. From the committed site file; writes data/site/streets.json (bundled).
// Usage: node scripts/build_streets.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = JSON.parse(readFileSync(join(root, 'public/data/site.geojson'), 'utf8'));
const PUBLIC = new Set(['trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street']);
const round = (p) => [Math.round(p[0] * 1e6) / 1e6, Math.round(p[1] * 1e6) / 1e6];
const byName = new Map();
for (const f of site.features) {
  const pr = f.properties;
  if (pr.kind !== 'road' || !PUBLIC.has(pr.highway) || f.geometry.type !== 'LineString') continue;
  const name = pr.name ?? '';
  if (!byName.has(name)) byName.set(name, []);
  byName.get(name).push(f.geometry.coordinates.map(round));
}
const streets = [...byName].sort((a, b) => a[0].localeCompare(b[0])).map(([name, lines]) => ({ name: name || null, lines }));
writeFileSync(join(root, 'data/site/streets.json'), JSON.stringify(streets) + '\n');
console.log(`${streets.length} streets (unnamed lanes as one entry), ${streets.reduce((s, x) => s + x.lines.length, 0)} lines`);
