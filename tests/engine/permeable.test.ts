import { describe, expect, it } from 'vitest';
import { DEFAULT_OPTIONS as defaults } from '../../src/engine/assumptions';
import { permeableMin } from '../../src/engine/limits';
import { rule } from '../../src/engine/rules';
import type { EngineInput } from '../../src/engine/types';

const i: EngineInput = { plotAreaM2: 2400, roadWidthM: 16, frontageM: 40, type: 'condo', withinStation500m: false, options: defaults };

describe('permeable ground: half of whatever ground you leave open (candidate call, stricter)', () => {
  it('default base is the ground the design leaves open', () => {
    expect(defaults.permeableBase).toBe('left-open');
    // worked example: 1,344 m2 footprint on 2,400 m2 leaves 1,056 m2 open
    expect(permeableMin(i, 1056, 19200)).toEqual({ m2: 528, base: 'left-open' });
  });
  it('lenient toggle: half of the required open space only', () => {
    const lenient = { ...i, options: { ...defaults, permeableBase: 'required' as const } };
    expect(permeableMin(lenient, 1056, 19200)).toEqual({ m2: 384, base: 'required' });
  });
  it('switched off: zero', () => {
    const off = { ...i, options: { ...defaults, disabledRules: ['plan.permeable'] } };
    expect(permeableMin(off, 1056, 19200).m2).toBe(0);
  });
  it('panel wording', () => {
    expect(rule('plan.permeable').display).toBe('Half of whatever ground you leave open');
  });
});
