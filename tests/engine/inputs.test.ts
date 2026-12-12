import { describe, expect, it } from 'vitest';
import { DEFAULT_OPTIONS as defaults } from '../../src/engine/assumptions';
import { classLimits, inputProblems, openSpaceMin, parkingMin, ruleRows } from '../../src/engine/limits';
import type { EngineInput } from '../../src/engine/types';

const base: EngineInput = { plotAreaM2: 2400, roadWidthM: 16, frontageM: 40, type: 'condo', withinStation500m: false, options: defaults };

function noNaN(x: unknown): void {
  JSON.stringify(x, (_k, v) => {
    if (typeof v === 'number') expect(Number.isNaN(v)).toBe(false);
    return v;
  });
}

describe('input problems (Review Focus 2)', () => {
  it('null road width', () => {
    expect(inputProblems({ ...base, roadWidthM: null })).toEqual(['no-road-width']);
  });
  it.each([0, 200, -4, Number.NaN])('bad road width %s', (w) => {
    expect(inputProblems({ ...base, roadWidthM: w })).toEqual(['bad-road-width']);
  });
  it('frontage 9 m blocks only the high class', () => {
    const i = { ...base, frontageM: 9 };
    expect(inputProblems(i)).toEqual(['frontage-under-12']);
    const [low, high] = classLimits(i);
    expect(low.allowed).toBe(true);
    expect(high.allowed).toBe(false);
    expect(high.blockedBy).toBe('mr33.road10');
  });
  it('missing frontage', () => {
    expect(inputProblems({ ...base, frontageM: null })).toEqual(['no-frontage']);
  });
  it.each([
    ['null road', { roadWidthM: null }], ['zero road', { roadWidthM: 0 }], ['200 m road', { roadWidthM: 200 }],
    ['NaN road', { roadWidthM: Number.NaN }], ['frontage 9', { frontageM: 9 }], ['no frontage', { frontageM: null }],
    ['zero plot', { plotAreaM2: 0 }], ['NaN plot', { plotAreaM2: Number.NaN }],
  ] as const)('never NaN: %s', (_n, patch) => {
    const i = { ...base, ...patch } as EngineInput;
    noNaN(classLimits(i));
    noNaN(openSpaceMin(i, 19200));
    noNaN(parkingMin(i, 19200, 0));
    noNaN(ruleRows(i));
  });
  it('unknown road: high class blocked, low class keeps the strictest road setback', () => {
    const [low, high] = classLimits({ ...base, roadWidthM: null });
    expect(high.allowed).toBe(false);
    expect(low.setbackRoadM).toBe(6);
  });
});

describe('a switched-off rule is skipped wherever it would bind', () => {
  it('mr33.setback6 off: high-class setbacks fall back to the ordinance', () => {
    const [, high] = classLimits({ ...base, options: { ...defaults, disabledRules: ['mr33.setback6'] } });
    expect(high.setbackRoadM).toBeCloseTo(1.6, 9);
    expect(high.setbackRoadRule).toBe('bma.road10pct');
    expect(high.setbackNeighbourM).toBe(3);
  });
  it('plan.far off: the MR 33 10 : 1 cap binds next', () => {
    const [, high] = classLimits({ ...base, options: { ...defaults, disabledRules: ['plan.far'] } });
    expect(high.maxGfaM2).toBe(24000);
    expect(high.gfaBinding).toBe('mr33.far10');
  });
  it('mr33.road10 off: high class allowed on an 8 m road', () => {
    const [, high] = classLimits({ ...base, roadWidthM: 8, options: { ...defaults, disabledRules: ['mr33.road10'] } });
    expect(high.allowed).toBe(true);
  });
  it('class definitions cannot be switched off', () => {
    const [low] = classLimits({ ...base, roadWidthM: 8, options: { ...defaults, disabledRules: ['bma.xl', 'bma.highrise'] } });
    expect(low.maxGfaM2).toBe(9999);
    expect(low.heightCapM).toBe(23);
  });
});
