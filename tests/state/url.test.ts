// Plan M4 step 2: the input round-trips through the URL hash; a bad hash never throws.
import { describe, expect, it } from 'vitest';
import type { AppInput } from '../../src/compute';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';
import { decodeHash, encodeHash } from '../../src/state/url';

const input: AppInput = {
  ringLngLat: [[100.5724001, 13.7363002], [100.5727702, 13.7363], [100.5727702, 13.7368426], [100.5724, 13.7368426]],
  frontageEdge: 0, roadWidthM: 16, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto',
};

describe('url hash', () => {
  it('round-trips every field', () => {
    const changed: AppInput = {
      ...input, frontageEdge: 2, roadWidthM: 9.5, type: 'office', withinStation500m: true, chosenClass: 'low',
      options: { ...DEFAULT_OPTIONS, parkingCountsInFar: false, floorToFloorM: 3.5, disabledRules: ['mr33.setback6', 'plan.osr'], permeableBase: 'required', openingsOnAllSides: false, farBonusPct: 5 },
    };
    expect(decodeHash(encodeHash(input))).toEqual(input);
    expect(decodeHash(encodeHash(changed))).toEqual(changed);
  });
  it('keeps no road width and no frontage as null', () => {
    const blank = { ...input, roadWidthM: null, frontageEdge: null };
    expect(decodeHash(encodeHash(blank))).toEqual(blank);
  });
  it('is short enough to share: a 12-point plot stays under 400 characters', () => {
    const ring = Array.from({ length: 12 }, (_, k) => [100.57 + k * 1e-4, 13.73 + k * 1e-4] as [number, number]);
    expect(encodeHash({ ...input, ringLngLat: ring }).length).toBeLessThan(400);
  });
  it('a missing, foreign or damaged hash gives null, never a throw', () => {
    for (const h of ['', '#', '#foo=bar', '#v=1&p=abc', '#v=1&p=1,2;3', '#v=1&p=1,2;3,4;5,6&w=x&t=house', '#v=1&p=1e999,2;3,4;5,6', '#%E0%A4%A']) {
      expect(() => decodeHash(h)).not.toThrow();
    }
    expect(decodeHash('')).toBeNull();
    expect(decodeHash('#foo=bar')).toBeNull();
    expect(decodeHash('#v=1&p=1e999,2;3,4;5,6')).toBeNull();
  });
  it('an unknown type or class falls back to the default, a bad road width to none', () => {
    const h = encodeHash(input).replace('t=condo', 't=house').replace('c=auto', 'c=mega').replace('w=16', 'w=abc');
    const d = decodeHash(h)!;
    expect(d.type).toBe('condo');
    expect(d.chosenClass).toBe('auto');
    expect(d.roadWidthM).toBeNull();
  });
});
