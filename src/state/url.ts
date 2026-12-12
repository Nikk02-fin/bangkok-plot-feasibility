// The input as a URL hash, so a plot can be shared as a link. Options at their defaults are left out.
// decodeHash never throws: anything it cannot read gives null (the app then opens on the first example).
import type { AppInput } from '../compute';
import { DEFAULT_OPTIONS } from '../engine/assumptions';
import { RULES } from '../engine/rules';

const VERSION = '1';
const RULE_IDS = new Set(RULES.map((r) => r.id));
const num = (s: string | null): number | null => {
  if (s === null || s.trim() === '') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
};
const coord = (n: number) => String(Number(n.toFixed(7)));

export function encodeHash(i: AppInput): string {
  const q = new URLSearchParams();
  q.set('v', VERSION);
  q.set('p', i.ringLngLat.map(([lng, lat]) => `${coord(lng)},${coord(lat)}`).join(';'));
  if (i.frontageEdge !== null) q.set('f', String(i.frontageEdge));
  if (i.roadWidthM !== null) q.set('w', String(i.roadWidthM));
  q.set('t', i.type);
  q.set('c', i.chosenClass);
  if (i.withinStation500m) q.set('s', '1');
  const o = i.options, d = DEFAULT_OPTIONS;
  if (o.parkingCountsInFar !== d.parkingCountsInFar) q.set('pk', o.parkingCountsInFar ? '1' : '0');
  if (o.floorToFloorM !== d.floorToFloorM) q.set('ff', String(o.floorToFloorM));
  if (o.disabledRules.length) q.set('off', o.disabledRules.join(','));
  if (o.permeableBase !== d.permeableBase) q.set('pb', o.permeableBase);
  if (o.openingsOnAllSides !== d.openingsOnAllSides) q.set('op', o.openingsOnAllSides ? '1' : '0');
  if (o.farBonusPct !== d.farBonusPct) q.set('fb', String(o.farBonusPct));
  return `#${q.toString().replaceAll('%2C', ',').replaceAll('%3B', ';')}`;
}

export function decodeHash(hash: string): AppInput | null {
  try {
    const q = new URLSearchParams(hash.replace(/^#/, ''));
    if (q.get('v') !== VERSION) return null;
    const ring: [number, number][] = [];
    for (const pair of (q.get('p') ?? '').split(';')) {
      const [a, b, ...rest] = pair.split(',');
      const lng = num(a ?? null), lat = num(b ?? null);
      if (lng === null || lat === null || rest.length) return null;
      ring.push([lng, lat]);
    }
    const f = num(q.get('f'));
    const t = q.get('t');
    const c = q.get('c');
    const ff = num(q.get('ff'));
    const fb = num(q.get('fb'));
    return {
      ringLngLat: ring,
      frontageEdge: f !== null && Number.isInteger(f) && f >= 0 ? f : null,
      roadWidthM: num(q.get('w')),
      type: t === 'office' ? 'office' : 'condo',
      chosenClass: c === 'low' || c === 'high' ? c : 'auto',
      withinStation500m: q.get('s') === '1',
      options: {
        parkingCountsInFar: q.has('pk') ? q.get('pk') === '1' : DEFAULT_OPTIONS.parkingCountsInFar,
        floorToFloorM: ff !== null && ff > 0 ? ff : DEFAULT_OPTIONS.floorToFloorM,
        disabledRules: (q.get('off') ?? '').split(',').filter((id) => RULE_IDS.has(id)),
        permeableBase: q.get('pb') === 'required' ? 'required' : DEFAULT_OPTIONS.permeableBase,
        openingsOnAllSides: q.has('op') ? q.get('op') === '1' : DEFAULT_OPTIONS.openingsOnAllSides,
        farBonusPct: fb !== null && fb >= 0 ? fb : DEFAULT_OPTIONS.farBonusPct,
      },
    };
  } catch {
    return null;
  }
}
