// Plan M4.1: the whole input round-trips through the link (v=1); a bad, tampered or oversized link is
// read as 'bad' (the app then shows the example plot with a note), never a throw.
import { describe, expect, it } from 'vitest';
import type { AppInput } from '../../src/compute';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';
import { encodeHash, MAX_HASH_CHARS, readLink } from '../../src/state/url';

const input: AppInput = {
  ringLngLat: [[100.5724001, 13.7363002], [100.5727702, 13.7363], [100.5727702, 13.7368426], [100.5724, 13.7368426]],
  frontageEdge: 0, roadWidthM: 16, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto',
};
const ok = (h: string) => { const r = readLink(h); if (r.kind !== 'ok') throw new Error(`not ok: ${h}`); return r.input; };

describe('share link', () => {
  it('round-trips every field, rule toggles included', () => {
    const changed: AppInput = {
      ...input, frontageEdge: 2, roadWidthM: 9.5, type: 'office', withinStation500m: true, chosenClass: 'low',
      options: { ...DEFAULT_OPTIONS, parkingCountsInFar: false, floorToFloorM: 3.5, disabledRules: ['mr33.setback6', 'plan.osr'], permeableBase: 'required', openingsOnAllSides: false, retentionM3: 120 },
      sale: { highRisePct: 58, lowRisePct: 66, avgUnitM2: 42.5 }, landPriceBahtPerSqWah: 2_600_000,
    };
    expect(ok(encodeHash(input))).toEqual(input);
    expect(ok(encodeHash(changed))).toEqual(changed);
  });
  it('keeps no road width and no frontage as null, and a road width the engine will flag (200 m) as typed', () => {
    const blank = { ...input, roadWidthM: null, frontageEdge: null };
    expect(ok(encodeHash(blank))).toEqual(blank);
    expect(ok(encodeHash({ ...input, roadWidthM: 200 })).roadWidthM).toBe(200);
  });
  it('a 12-point plot stays under 400 characters', () => {
    const ring = Array.from({ length: 12 }, (_, k) => [100.57 + k * 1e-4, 13.73 + k * 1e-4] as [number, number]);
    expect(encodeHash({ ...input, ringLngLat: ring }).length).toBeLessThan(400);
  });
  it('no hash is not a link', () => {
    expect(readLink('')).toEqual({ kind: 'none' });
    expect(readLink('#')).toEqual({ kind: 'none' });
  });
  const good = encodeHash(input);
  const bad: [string, string][] = [
    ['another version', good.replace('v=1', 'v=2')],
    ['coordinates that are not numbers', good.replace(/p=[^&]+/, 'p=abc,def;1,2;3,4')],
    ['two points', good.replace(/p=[^&]+/, 'p=100.5724,13.7363;100.5727,13.7363')],
    ['oversized', `${good}&x=${'9'.repeat(MAX_HASH_CHARS)}`],
    ['a point outside Bangkok', good.replace('100.5724001', '120')],
    ['an unknown building type', good.replace('t=condo', 't=house')],
    ['an unknown rule id', `${good}&off=mr33.setback6,drop.tables`],
    ['a fractional road edge', good.replace('f=0', 'f=0.5')],
    ['a foreign hash', '#section-2'],
    ['broken percent encoding', '#v=1&p=%E0%A4%A'],
    ['201 points', good.replace(/p=[^&]+/, `p=${Array.from({ length: 201 }, (_, k) => `${100.5 + k * 1e-5},13.73`).join(';')}`)],
  ];
  for (const [what, h] of bad) {
    it(`${what}: read as bad, no throw`, () => {
      expect(() => readLink(h)).not.toThrow();
      expect(readLink(h)).toEqual({ kind: 'bad' });
    });
  }
});

describe('the open tab in the link', () => {
  it('Answer is the default and is left out; the other tabs round-trip', async () => {
    const { encodeHash: enc, readLink: read } = await import('../../src/state/url');
    const i = ok(enc(ok('#v=1&p=100.57,13.73;100.571,13.73;100.571,13.731&f=0&w=16&t=condo&c=auto')));
    expect(enc(i)).not.toContain('tab=');
    for (const tab of ['designs', 'rules', 'more'] as const) {
      const h = enc(i, tab);
      expect(h).toContain(`tab=${tab}`);
      const r = read(h);
      expect(r.kind === 'ok' && r.tab).toBe(tab);
    }
    expect(read('#v=1&p=100.57,13.73;100.571,13.73;100.571,13.731&f=0&w=16&t=condo&c=auto&tab=answer').kind).toBe('bad');
    expect(read('#v=1&p=100.57,13.73;100.571,13.73;100.571,13.731&f=0&w=16&t=condo&c=auto&tab=nope').kind).toBe('bad');
  });
});

describe('the view mode in the link', () => {
  it('2D writes m=2d and reads back; 3D writes nothing', () => {
    const h2 = encodeHash(input, 'answer', false, '2d');
    expect(h2).toContain('m=2d');
    const r = readLink(h2);
    expect(r.kind === 'ok' && r.view).toBe('2d');
    expect(encodeHash(input)).not.toContain('m=');
    const r3 = readLink(encodeHash(input));
    expect(r3.kind === 'ok' && r3.view).toBe('3d');
    expect(readLink(`${h2.replace('m=2d', 'm=3d')}`).kind).toBe('bad');
  });
});
