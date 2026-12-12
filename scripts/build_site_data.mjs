#!/usr/bin/env node
// Raw OSM tiles (data/raw/osm/osm_*.xml) -> public/data/site.geojson.
// Keeps buildings, roads and water within the traced ย.10-4 block plus a margin (default 300 m).
// Building height: `height` tag, else `building:levels` x 3.2 m, else 9 m, labelled by height_source.
// Usage: node scripts/build_site_data.mjs [marginM]
// Data: (c) OpenStreetMap contributors, ODbL.
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const MARGIN_M = Number(process.argv[2] ?? 300);
const LEVEL_M = 3.2;
const DEFAULT_H = 9;
const ROAD_TYPES = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential',
  'service', 'living_street', 'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link']);

const block = JSON.parse(readFileSync(join(root, 'data/zones/y10-4-demo-block.geojson'), 'utf8')).features[0];
const ring = block.geometry.coordinates[0];
const lat0 = ring.reduce((s, p) => s + p[1], 0) / ring.length;
const lon0 = ring.reduce((s, p) => s + p[0], 0) / ring.length;
const KX = 111320 * Math.cos((lat0 * Math.PI) / 180);
const KY = 110574;
const xy = ([lon, lat]) => [(lon - lon0) * KX, (lat - lat0) * KY];
const ringM = ring.map(xy);

function inside([x, y], poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]; const [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function distToRing([x, y], poly) {
  let best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[j]; const [bx, by] = poly[i];
    const dx = bx - ax; const dy = by - ay; const L = dx * dx + dy * dy;
    const t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)) : 0;
    best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return best;
}
/** Any vertex of the line or ring within the block or within the margin of it. */
function near(coords) {
  return coords.some((c) => { const p = xy(c); return inside(p, ringM) || distToRing(p, ringM) <= MARGIN_M; });
}

const nodes = new Map();
const ways = new Map();
const rels = new Map();
const attr = (s, k) => { const m = s.match(new RegExp(`(?:^|\\s)${k}="([^"]*)"`)); return m ? m[1] : null; };
const unxml = (s) => s.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const tagsOf = (body) => Object.fromEntries([...body.matchAll(/<tag k="([^"]*)" v="([^"]*)"\/>/g)].map((m) => [unxml(m[1]), unxml(m[2])]));

const dir = join(root, 'data/raw/osm');
const files = readdirSync(dir).filter((f) => /^osm_.*\.xml$/.test(f)).sort();
if (!files.length) { console.error('No data/raw/osm/osm_*.xml. Run scripts/fetch_osm.sh first.'); process.exit(1); }
for (const f of files) {
  const x = readFileSync(join(dir, f), 'utf8');
  for (const m of x.matchAll(/<node ([^>]*?)\/?>/g)) {
    const id = attr(m[1], 'id'); const lat = attr(m[1], 'lat'); const lon = attr(m[1], 'lon');
    if (id && lat && lon) nodes.set(id, [Number(lon), Number(lat)]);
  }
  for (const m of x.matchAll(/<way ([^>]*)>([\s\S]*?)<\/way>/g)) {
    const id = attr(m[1], 'id');
    ways.set(id, { refs: [...m[2].matchAll(/<nd ref="(\d+)"\/>/g)].map((r) => r[1]), tags: tagsOf(m[2]) });
  }
  for (const m of x.matchAll(/<relation ([^>]*)>([\s\S]*?)<\/relation>/g)) {
    const id = attr(m[1], 'id');
    const members = [...m[2].matchAll(/<member type="way" ref="(\d+)" role="([^"]*)"\/>/g)].map((r) => ({ ref: r[1], role: r[2] }));
    rels.set(id, { members, tags: tagsOf(m[2]) });
  }
}

const r6 = (n) => Math.round(n * 1e6) / 1e6;
const coordsOf = (w) => { const c = w.refs.map((r) => nodes.get(r)); return c.every(Boolean) ? c.map(([a, b]) => [r6(a), r6(b)]) : null; };
const closed = (c) => c && c.length >= 4 && c[0][0] === c.at(-1)[0] && c[0][1] === c.at(-1)[1];

function heightOf(t) {
  const h = parseFloat(String(t.height ?? '').replace(/[^\d.]/g, ''));
  if (Number.isFinite(h) && h > 0) return { height_m: Math.round(h * 10) / 10, height_source: 'tag' };
  const lv = parseFloat(t['building:levels']);
  if (Number.isFinite(lv) && lv > 0) return { height_m: Math.round(lv * LEVEL_M * 10) / 10, height_source: 'levels' };
  return { height_m: DEFAULT_H, height_source: 'estimate' };
}

const features = [];
const counts = { tag: 0, levels: 0, estimate: 0, road: 0, water: 0, skippedIncomplete: 0, relationBuildings: 0 };
const isWater = (t) => t.natural === 'water' || t.landuse === 'reservoir' || t.landuse === 'basin' || ['canal', 'river', 'stream', 'drain', 'ditch'].includes(t.waterway);
const inRelation = new Set();

for (const [id, r] of rels) {
  const t = r.tags;
  if (t.type !== 'multipolygon' || !(t.building || t['building:part'] || isWater(t))) continue;
  for (const m of r.members) {
    if (m.role !== 'outer') continue;
    const w = ways.get(m.ref); const c = w && coordsOf(w);
    if (!closed(c) || !near(c)) { if (w && !closed(c)) counts.skippedIncomplete++; continue; }
    inRelation.add(m.ref);
    if (t.building || t['building:part']) {
      const h = heightOf({ ...t, ...w.tags });
      counts[h.height_source]++; counts.relationBuildings++;
      features.push({ type: 'Feature', id: `r${id}w${m.ref}`, properties: { kind: 'building', ...h }, geometry: { type: 'Polygon', coordinates: [c] } });
    } else {
      counts.water++;
      features.push({ type: 'Feature', id: `r${id}w${m.ref}`, properties: { kind: 'water', name: t.name ?? null }, geometry: { type: 'Polygon', coordinates: [c] } });
    }
  }
}

for (const [id, w] of ways) {
  if (inRelation.has(id)) continue;
  const t = w.tags;
  const kind = t.building || t['building:part'] ? 'building' : ROAD_TYPES.has(t.highway) ? 'road' : isWater(t) ? 'water' : null;
  if (!kind) continue;
  const c = coordsOf(w);
  if (!c) { counts.skippedIncomplete++; continue; }
  if (!near(c)) continue;
  if (kind === 'building') {
    if (!closed(c)) { counts.skippedIncomplete++; continue; }
    const h = heightOf(t);
    counts[h.height_source]++;
    features.push({ type: 'Feature', id: `w${id}`, properties: { kind, ...h }, geometry: { type: 'Polygon', coordinates: [c] } });
  } else if (kind === 'road') {
    counts.road++;
    const lanes = parseInt(t.lanes, 10);
    features.push({ type: 'Feature', id: `w${id}`, properties: { kind, name: t['name:en'] ?? t.name ?? null, highway: t.highway, lanes: Number.isFinite(lanes) ? lanes : null }, geometry: { type: 'LineString', coordinates: c } });
  } else {
    counts.water++;
    const poly = closed(c) && !t.waterway;
    features.push({ type: 'Feature', id: `w${id}`, properties: { kind, name: t['name:en'] ?? t.name ?? null }, geometry: poly ? { type: 'Polygon', coordinates: [c] } : { type: 'LineString', coordinates: c } });
  }
}

const out = { type: 'FeatureCollection', properties: { source: '(c) OpenStreetMap contributors, ODbL', margin_m: MARGIN_M, level_m: LEVEL_M, default_height_m: DEFAULT_H, built: new Date().toISOString().slice(0, 10) }, features };
mkdirSync(join(root, 'public/data'), { recursive: true });
writeFileSync(join(root, 'public/data/site.geojson'), JSON.stringify(out));
const buildings = counts.tag + counts.levels + counts.estimate;
console.log(`margin ${MARGIN_M} m: ${buildings} buildings (height_source tag ${counts.tag}, levels ${counts.levels}, estimate ${counts.estimate}; ${counts.relationBuildings} from multipolygons), ${counts.road} roads, ${counts.water} water, ${counts.skippedIncomplete} incomplete skipped`);
