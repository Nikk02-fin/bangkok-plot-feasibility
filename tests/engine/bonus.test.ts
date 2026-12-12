// Plan M6 step 4: rainwater retention bonus (Plan ข้อ 55, cap ข้อ 57; docs/research/followup-research.md
// section 2). 1 m³ per 50 m² of plot earns 5 %, more earns in proportion (straight line), at most 20 % in all.
// The share is taken on the title area, the extra on the base allowance. Worked example: 40 x 60 m, 16 m road.
import { describe, expect, it } from 'vitest';
import { compute, type AppInput } from '../../src/compute';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';
import { bonusM2, retentionBonus, shownPct } from '../../src/engine/bonus';
import { openSpaceMin } from '../../src/engine/limits';

const O: [number, number] = [100.5724, 13.7363];
const KX = 111320 * Math.cos((O[1] * Math.PI) / 180);
const ring = ([[0, 0], [40, 0], [40, 60], [0, 60]] as [number, number][]).map(([x, y]) => [O[0] + x / KX, O[1] + y / 110574] as [number, number]);
const at = (retentionM3: number, extra: Partial<AppInput> = {}): AppInput => ({
  ringLngLat: ring, frontageEdge: 0, roadWidthM: 16, type: 'condo', withinStation500m: false, chosenClass: 'high',
  options: { ...DEFAULT_OPTIONS, retentionM3 }, ...extra,
});
const high = (i: AppInput) => compute(i).limits[1];

describe('retention bonus share', () => {
  it.each([
    [0, 0, false], [47, 0, false], [48, 5, false], [120, 12.5, false], [192, 20, false], [500, 20, true],
  ])('%d m³ on 2,400 m² earns %d %%', (m3, pct, capped) => {
    expect(retentionBonus(m3, 2400)).toEqual({ pct, capped });
  });
  it('nothing for a blank, negative or non-finite volume', () => {
    for (const v of [Number.NaN, -5, Number.POSITIVE_INFINITY]) expect(retentionBonus(v, 2400).pct).toBe(0);
  });
});

describe('the bonus on the floor area', () => {
  it.each([[0, 19200], [47, 19200], [48, 20160], [120, 21600], [192, 23040], [500, 23040]])('%d m³ gives %d m²', (m3, gfa) => {
    expect(high(at(m3)).maxGfaM2).toBe(gfa);
    expect(high(at(m3)).gfaBinding).toBe('plan.far');
  });
  it('at 192 m³ the OSR open space is 4 % of 23,040 = 921.6 m², required as 922 (required areas round up)', () => {
    const r = compute(at(192));
    const eng = { plotAreaM2: r.ratioPlotAreaM2, roadWidthM: 16, frontageM: 40, type: 'condo' as const, withinStation500m: false, options: { ...DEFAULT_OPTIONS, retentionM3: 192 } };
    expect(openSpaceMin(eng, 23040)).toMatchObject({ m2: 922, binding: 'plan.osr' });
  });
  it('with the planned road strip (T1: W 10, planned 16) the share is on the title area: 192 m³ gives 18,240 + 20 % = 21,888', () => {
    expect(high(at(192, { roadWidthM: 10, plannedWidthM: 16 })).maxGfaM2).toBe(21888);
  });
  it('the cap switched off lets the share run past 20 %, up to MR 33\'s national FAR 10 (rule toggle)', () => {
    const c = high(at(500, { options: { ...DEFAULT_OPTIONS, retentionM3: 500, disabledRules: ['plan.bonus.cap'] } }));
    expect(c).toMatchObject({ maxGfaM2: 24000, gfaBinding: 'mr33.far10' });
    expect(high(at(240, { options: { ...DEFAULT_OPTIONS, retentionM3: 240, disabledRules: ['plan.bonus.cap'] } })).maxGfaM2).toBe(19200 + 4800);
  });
  it('the bonus rule switched off earns nothing', () => {
    expect(high(at(192, { options: { ...DEFAULT_OPTIONS, retentionM3: 192, disabledRules: ['plan.bonus.retention'] } })).maxGfaM2).toBe(19200);
  });
});

describe('the share as shown reproduces the extra floor area by hand', () => {
  it('15.0875... % of 66,280 m² shows as 15.088 % (15.09 % would give 10,001 m², not 10,000)', () => {
    const pct = retentionBonus(500, 8285).pct;
    expect(bonusM2(66280, pct)).toBe(10000);
    expect(shownPct(66280, pct)).toBe(15.088);
    expect(bonusM2(66280, 15.088)).toBe(10000);
  });
  it('round shares stay round', () => {
    expect(shownPct(19200, 20)).toBe(20);
    expect(shownPct(19200, 12.5)).toBe(12.5);
  });
});
