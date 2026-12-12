"""Trace zone block ย.10-4 of the Bangkok Comprehensive Plan B.E. 2556 (approximate).

Boundary text: gazetted annex "รายการประกอบแผนผังกำหนดการใช้ประโยชน์ที่ดินตามที่ได้จำแนกประเภท",
entry ย.๑๐-๔ (annex p. 71) and road ข ๔๑ in the transport annex.
Geometry: OpenStreetMap centre lines of the features that text names (ODbL), fetched 2026-12-12
from api.openstreetmap.org as four bbox tiles (osm_a.xml .. osm_d.xml in the folder given as argv[1]).

Usage: python3 -I trace_y10_4.py <folder with osm_*.xml> <output.geojson>
"""
import sys, math, json, heapq
import xml.etree.ElementTree as ET

src, out = sys.argv[1], sys.argv[2]
nodes, ways = {}, {}
for t in 'abcd':
    for el in ET.parse(f'{src}/osm_{t}.xml').getroot():
        if el.tag == 'node':
            nodes[el.get('id')] = (float(el.get('lon')), float(el.get('lat')))
        elif el.tag == 'way':
            ways[el.get('id')] = {'nd': [n.get('ref') for n in el.findall('nd') if n.get('ref')],
                                  'tags': {g.get('k'): g.get('v') for g in el.findall('tag')}}

LON0, LAT0 = 100.5600, 13.7300
KX, KY = 111320 * math.cos(math.radians(LAT0)), 110574
def m(nid):
    lon, lat = nodes[nid]
    return ((lon - LON0) * KX, (lat - LAT0) * KY)
def ll(p):
    return [round(LON0 + p[0] / KX, 6), round(LAT0 + p[1] / KY, 6)]
def dist(a, b):
    return math.hypot(a[0] - b[0], a[1] - b[1])

def graph(pred):
    g = {}
    for wid, w in ways.items():
        if not pred(w['tags']):
            continue
        nd = [n for n in w['nd'] if n in nodes]
        for a, b in zip(nd, nd[1:]):
            d = dist(m(a), m(b))
            g.setdefault(a, []).append((b, d, wid))
            g.setdefault(b, []).append((a, d, wid))
    return g
def path(g, start, goals):
    goals = set(goals); pq = [(0, start)]; best = {start: 0}; prev = {}
    while pq:
        d, u = heapq.heappop(pq)
        if u in goals:
            seq = [u]
            while u in prev:
                u = prev[u][0]; seq.append(u)
            return seq[::-1]
        if d > best.get(u, 1e18):
            continue
        for v, w, wid in g.get(u, []):
            nd = d + w
            if nd < best.get(v, 1e18):
                best[v] = nd; prev[v] = (u, wid); heapq.heappush(pq, (nd, v))
    raise SystemExit('no path')
def nearest(ids, p):
    return min(ids, key=lambda n: dist(m(n), p))
def name_is(n):
    return lambda t: t.get('name') == n and 'highway' in t

# --- named features
soi49 = graph(name_is('ซอยสุขุมวิท 49'))
soi55 = graph(name_is('ซอยสุขุมวิท 55'))
drivable = graph(lambda t: t.get('highway') in ('primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street', 'service'))
suk_east = {}   # eastbound carriageway = north side (Thailand drives on the left)
for wid, w in ways.items():
    if w['tags'].get('name') == 'ถนนสุขุมวิท' and 'highway' in w['tags']:
        nd = [n for n in w['nd'] if n in nodes]
        if m(nd[0])[0] < m(nd[-1])[0]:
            for a, b in zip(nd, nd[1:]):
                d = dist(m(a), m(b))
                suk_east.setdefault(a, []).append((b, d, wid)); suk_east.setdefault(b, []).append((a, d, wid))
canal = []
for wid in ('836466771', '156591242'):           # คลองแสนแสบ, west to east
    canal += [m(n) for n in ways[wid]['nd'] if n in nodes]
campus = [m(n) for n in ways['329745926']['nd'] if n in nodes]   # มศว ประสานมิตร

def on_canal(x):
    for a, b in zip(canal, canal[1:]):
        if a[0] <= x <= b[0]:
            f = (x - a[0]) / (b[0] - a[0]); return (x, a[1] + f * (b[1] - a[1]))
    raise SystemExit('x outside canal')

# --- west edge: 200 m east of the Asok Montri right-of-way (east-most carriageway centre line + 7 m kerb allowance)
asok = [m(n) for wid, w in ways.items() if w['tags'].get('name') == 'ถนนอโศกมนตรี' and 'highway' in w['tags'] for n in w['nd'] if n in nodes]
def asok_east(y):
    band = [x for x, yy in asok if abs(yy - y) <= 60]
    return max(band) if band else None
west = []
for y in range(700, 1500, 100):
    xe = asok_east(y)
    if xe is not None:
        west.append((xe + 7 + 200, y))
# campus boundary from where the west line meets it, clockwise round the south and east sides to the canal
c_start = min(range(len(campus)), key=lambda i: dist(campus[i], (west[-1][0] + 20, 1492)))
c_end = max(range(len(campus)), key=lambda i: campus[i][0])        # north-east corner, on the canal
ring = campus[:-1]
i = c_start; campus_leg = []
step = -1 if ring[(c_start - 1) % len(ring)][0] > ring[c_start][0] else 1   # walk towards the east
while True:
    campus_leg.append(ring[i % len(ring)])
    if i % len(ring) == c_end % len(ring):
        break
    i += step

# --- north edge: canal from the campus corner east to the line of Soi 49
n49 = max(soi49, key=lambda n: m(n)[1])               # north end of Soi 49
p49 = on_canal(m(n49)[0])
north = [p for p in canal if campus_leg[-1][0] < p[0] < p49[0]] + [p49]

# --- east edge: Soi 49 south to Soi 49/4, east along 49/4 to Soi 55, south along Soi 55 to Sukhumvit
w494 = [n for n in ways['27650316']['nd'] if n in nodes]            # ซอยสุขุมวิท 49/4
j49 = nearest(w494, m(nearest(list(soi49), (1849, 520))))            # junction of Soi 49 and 49/4
leg1 = path(soi49, n49, [j49] if j49 in soi49 else [nearest(list(soi49), m(j49))])
e494 = w494 if w494[0] == j49 else w494[::-1]
leg2 = e494 + path(drivable, e494[-1], list(soi55))[1:]
used = []
for a, b in zip(leg2, leg2[1:]):
    for v, d, wid in drivable.get(a, []):
        if v == b:
            nm = ways[wid]['tags'].get('name', '(unnamed)')
            if not used or used[-1] != nm: used.append(nm)
            break
suk_nodes = list(suk_east)
j55s = min(soi55, key=lambda n: min(dist(m(n), m(s)) for s in suk_nodes))   # Soi 55 meets Sukhumvit
leg3 = path(soi55, leg2[-1], [j55s])
# --- south edge: Sukhumvit north carriageway west to the west line
s0 = nearest(suk_nodes, m(j55s))
sw_x = west[0][0]
s1 = min(suk_nodes, key=lambda n: abs(m(n)[0] - sw_x))
leg4 = path(suk_east, s0, [s1])

east = [m(n) for n in leg1] + [m(n) for n in leg2[1:]] + [m(n) for n in leg3[1:]]
south = [m(n) for n in leg4]
sw = (sw_x, south[-1][1])
poly = [sw] + west + campus_leg + north + east + south + [sw]
# drop consecutive duplicates
ring_m = [poly[0]] + [p for p, q in zip(poly[1:], poly) if dist(p, q) > 0.5]
area = abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring_m, ring_m[1:]))) / 2

fc = {"type": "FeatureCollection", "features": [{"type": "Feature", "properties": {
    "zone": "ย.10", "block": "ย.10-4", "plan": "Bangkok Comprehensive Plan B.E. 2556 (2013)",
    "status": "approximate trace, not an official boundary",
    "accuracy_m": "about 20 on street and canal edges (centre lines used, the legal line is the near side), about 50 on the west edge",
    "boundary_text": "Gazetted annex, entry ย.๑๐-๔: north Khlong Saen Saep south bank; east Soi Sukhumvit 49 west side, road ข ๔๑ west and south sides, Soi Sukhumvit 55 west side; south Sukhumvit Road north side; west the line 200 m from the Asok Montri Road right-of-way (east side), Srinakharinwirot University Prasarnmit and its demonstration school",
    "sources": ["Royal Gazette vol. 130 part 41 ก, 16 May 2013: land use plan map and its annex (docs/research/sources/pdf/bkk-plan-2556-blocks-and-roads.pdf, annex p. 71)",
                "OpenStreetMap contributors, ODbL: centre lines of the named canal, roads and campus, fetched 2026-12-12"],
    "area_ha": round(area / 1e4, 1), "traced": "2026-12-12"},
    "geometry": {"type": "Polygon", "coordinates": [[ll(p) for p in ring_m]]}}]}
json.dump(fc, open(out, 'w'), ensure_ascii=False, indent=1)
print('vertices', len(ring_m), 'area_ha', round(area / 1e4, 1))
print('west line', [(round(x), y) for x, y in west])
print('campus leg', [(round(x), round(y)) for x, y in campus_leg])
print('north end of Soi 49', tuple(round(v) for v in m(n49)), '-> canal', tuple(round(v) for v in p49))
print('49/4 to Soi 55 via:', used, '| reaches Soi 55 at', tuple(round(v) for v in m(leg2[-1])))
print('Soi 55 meets Sukhumvit at', tuple(round(v) for v in m(j55s)), '| SW corner', tuple(round(v) for v in sw))
