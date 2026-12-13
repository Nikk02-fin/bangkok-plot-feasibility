// The whole input as a URL hash, so a plot can be shared as a link. Version 1:
//   v=1  p=lng,lat;lng,lat;...  (7 decimals)  f=road edge  w=road width  t=condo|office  c=auto|low|high
//   s=1 (within 500 m of a station)  and the options that differ from the defaults: pk, ff, off (rules
//   switched off), pb, op, rt (rainwater retention m³), sp (strip in plot area); pw (planned road width);
//   wt (water edges: 2w,3n); rf (rooftop m); the sale assumptions the user set: eh and el (sellable % of gross,
//   high-rise and low-rise), au (unit m2); lp (land price, baht per sq wah); m (2d: the plan view); tab (the open panel tab when it is not
//   Answer: designs, rules or more).
// readLink parses with a schema and never throws. Anything it cannot read in full is 'bad': the app then
// shows the example plot with a note. A link is never half-applied.
import * as z from 'zod/mini';
import type { AppInput } from '../compute';
import { DEFAULT_OPTIONS } from '../engine/assumptions';
import { RULES } from '../engine/rules';

const VERSION = '1';
/** Longer than any honest link: 200 points at about 22 characters each, plus the options. */
export const MAX_HASH_CHARS = 6000;
export const MAX_POINTS = 200;
/** Bangkok, generously: a point outside this box is a tampered link, not a plot. */
const LNG = [100.3, 100.95] as const;
const LAT = [13.45, 14.0] as const;

const RULE_IDS = RULES.map((r) => r.id) as [string, ...string[]];
const flag = z.optional(z.enum(['0', '1']));
const LinkSchema = z.strictObject({
  v: z.literal(VERSION),
  p: z.array(z.tuple([z.number().check(z.gte(LNG[0]), z.lte(LNG[1])), z.number().check(z.gte(LAT[0]), z.lte(LAT[1]))]))
    .check(z.minLength(3), z.maxLength(MAX_POINTS)),
  f: z.optional(z.int().check(z.gte(0), z.lt(MAX_POINTS))),
  w: z.optional(z.number().check(z.gte(0), z.lte(1000))),
  t: z.enum(['condo', 'office']),
  c: z.enum(['auto', 'low', 'high']),
  s: z.optional(z.literal('1')),
  pk: flag,
  ff: z.optional(z.number().check(z.gt(0), z.lte(10))),
  off: z.optional(z.array(z.enum(RULE_IDS)).check(z.maxLength(RULE_IDS.length))),
  pb: z.optional(z.enum(['left-open', 'required'])),
  op: flag,
  rt: z.optional(z.number().check(z.gte(0), z.lte(1_000_000))),
  eh: z.optional(z.number().check(z.gt(0), z.lte(100))),
  el: z.optional(z.number().check(z.gt(0), z.lte(100))),
  lp: z.optional(z.number().check(z.gt(0), z.lte(1_000_000_000))),
  pw: z.optional(z.union([z.number().check(z.gt(0), z.lte(1000)), z.literal('none')])),
  wt: z.optional(z.array(z.tuple([z.int().check(z.gte(0), z.lt(MAX_POINTS)), z.enum(['w', 'n'])])).check(z.maxLength(MAX_POINTS))),
  sp: flag,
  rf: z.optional(z.number().check(z.gte(0), z.lte(12))),
  au: z.optional(z.number().check(z.gte(10), z.lte(1000))),
  tab: z.optional(z.enum(['designs', 'rules', 'more'])),
  m: z.optional(z.literal('2d')),
});

export const TABS = ['answer', 'designs', 'rules', 'more'] as const;
export type TabId = (typeof TABS)[number];
/** The map's view: the 3D model, or a true plan view from straight above. */
export type ViewMode = '3d' | '2d';

/** plannedTyped: the link fixes the planned width (a number, or "none" for "No planned road"), so the preset does not refill it. */
export type LinkRead = { kind: 'none' } | { kind: 'ok'; input: AppInput; tab: TabId; plannedTyped: boolean; view: ViewMode } | { kind: 'bad' };

const coord = (n: number) => String(Number(n.toFixed(7)));

export function encodeHash(i: AppInput, tab: TabId = 'answer', plannedTyped = false, view: ViewMode = '3d'): string {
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
  if (o.retentionM3 !== d.retentionM3) q.set('rt', String(o.retentionM3));
  if (o.stripInPlotArea !== d.stripInPlotArea) q.set('sp', o.stripInPlotArea ? '1' : '0');
  if (i.plannedWidthM !== undefined && i.plannedWidthM !== null) q.set('pw', String(i.plannedWidthM));
  else if (plannedTyped) q.set('pw', 'none');
  if (i.rooftopM !== undefined) q.set('rf', String(i.rooftopM));
  if (i.waterEdges?.length) q.set('wt', i.waterEdges.map((w) => `${w.edge}${w.wide ? 'w' : 'n'}`).join(','));
  if (i.sale?.highRisePct !== undefined) q.set('eh', String(i.sale.highRisePct));
  if (i.sale?.lowRisePct !== undefined) q.set('el', String(i.sale.lowRisePct));
  if (i.sale?.avgUnitM2 !== undefined) q.set('au', String(i.sale.avgUnitM2));
  if (i.landPriceBahtPerSqWah !== undefined && i.landPriceBahtPerSqWah !== null) q.set('lp', String(i.landPriceBahtPerSqWah));
  if (tab !== 'answer') q.set('tab', tab);
  if (view === '2d') q.set('m', '2d');
  return `#${q.toString().replaceAll('%2C', ',').replaceAll('%3B', ';')}`;
}

/** A plain decimal only: no exponents, hex, Infinity or blanks (Number('') is 0). */
const DECIMAL = /^-?\d{1,12}(?:\.\d{1,12})?$/;
const num = (s: string | undefined) => (s === undefined ? undefined : DECIMAL.test(s) ? Number(s) : Number.NaN);

export function readLink(hash: string): LinkRead {
  const raw = hash.replace(/^#/, '');
  if (raw === '') return { kind: 'none' };
  if (raw.length > MAX_HASH_CHARS) return { kind: 'bad' };
  try {
    if (/%(?![0-9a-f]{2})/i.test(raw)) return { kind: 'bad' };
    const q = new URLSearchParams(raw);
    const fields: Record<string, unknown> = {};
    for (const key of new Set(q.keys())) {
      const all = q.getAll(key);
      if (all.length !== 1) return { kind: 'bad' }; // a repeated key is tampering
      const v = all[0]!;
      if (key === 'p') fields.p = v.split(';').map((pair) => pair.split(',').map((x) => num(x)));
      else if (key === 'off') fields.off = v.split(',');
      else if (key === 'wt') fields.wt = v.split(',').map((e) => { const m = /^(\d{1,3})([wn])$/.exec(e); return m ? [Number(m[1]), m[2]] : [Number.NaN, e]; });
      else if (key === 'pw') fields.pw = v === 'none' ? 'none' : num(v);
      else if (['f', 'w', 'ff', 'rt', 'eh', 'el', 'au', 'lp', 'rf'].includes(key)) fields[key] = num(v);
      else fields[key] = v;
    }
    const parsed = LinkSchema.safeParse(fields);
    if (!parsed.success) return { kind: 'bad' };
    const l = parsed.data;
    if (l.f !== undefined && l.f >= l.p.length) return { kind: 'bad' };
    return {
      kind: 'ok',
      tab: l.tab ?? 'answer',
      view: l.m ?? '3d',
      plannedTyped: l.pw !== undefined,
      input: {
        ringLngLat: l.p.map(([lng, lat]) => [lng, lat]),
        frontageEdge: l.f ?? null,
        roadWidthM: l.w ?? null,
        type: l.t,
        chosenClass: l.c,
        withinStation500m: l.s === '1',
        options: {
          parkingCountsInFar: l.pk === undefined ? DEFAULT_OPTIONS.parkingCountsInFar : l.pk === '1',
          floorToFloorM: l.ff ?? DEFAULT_OPTIONS.floorToFloorM,
          disabledRules: l.off ?? [],
          permeableBase: l.pb ?? DEFAULT_OPTIONS.permeableBase,
          openingsOnAllSides: l.op === undefined ? DEFAULT_OPTIONS.openingsOnAllSides : l.op === '1',
          retentionM3: l.rt ?? DEFAULT_OPTIONS.retentionM3,
          stripInPlotArea: l.sp === undefined ? DEFAULT_OPTIONS.stripInPlotArea : l.sp === '1',
        },
        ...(l.pw !== undefined ? { plannedWidthM: l.pw === 'none' ? null : l.pw } : {}),
        ...(l.rf !== undefined ? { rooftopM: l.rf } : {}),
        ...(l.wt !== undefined ? { waterEdges: l.wt.map(([edge, k]) => ({ edge, wide: k === 'w' })) } : {}),
        ...(l.eh !== undefined || l.el !== undefined || l.au !== undefined
          ? { sale: { ...(l.eh !== undefined ? { highRisePct: l.eh } : {}), ...(l.el !== undefined ? { lowRisePct: l.el } : {}), ...(l.au !== undefined ? { avgUnitM2: l.au } : {}) } }
          : {}),
        ...(l.lp !== undefined ? { landPriceBahtPerSqWah: l.lp } : {}),
      },
    };
  } catch {
    return { kind: 'bad' };
  }
}
