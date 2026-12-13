#!/usr/bin/env node
// Named street centre lines in the site extract (OpenStreetMap, ODbL), for the panel header's "street the plot
// faces". From the committed site file; writes data/site/streets.json (bundled, so it works without the site files).
// Usage: node scripts/build_streets.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = JSON.parse(readFileSync(join(root, 'public/data/site.geojson'), 'utf8'));
const round = (p) => [Math.round(p[0] * 1e6) / 1e6, Math.round(p[1] * 1e6) / 1e6];
const byName = new Map();
for (const f of site.features) {
  const name = f.properties.kind === 'road' ? f.properties.name : null;
  if (!name || f.geometry.type !== 'LineString') continue;
  if (!byName.has(name)) byName.set(name, []);
  byName.get(name).push(f.geometry.coordinates.map(round));
}
const streets = [...byName].sort((a, b) => a[0].localeCompare(b[0])).map(([name, lines]) => ({ name, lines }));
writeFileSync(join(root, 'data/site/streets.json'), JSON.stringify(streets) + '\n');
console.log(`${streets.length} named streets, ${streets.reduce((s, x) => s + x.lines.length, 0)} lines`);
