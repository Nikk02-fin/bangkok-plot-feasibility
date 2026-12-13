// M8 reviewer findings, each pinned before its fix.
import { describe, expect, it } from 'vitest';
import { compute, type AppInput } from '../../src/compute';
import { checkDesign } from '../../src/designs/check';
import { derivations } from '../../src/derive';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';
import { isOn, parkingMin } from '../../src/engine/limits';
import { encodeHash, readLink } from '../../src/state/url';

const O: [number, number] = [100.5724, 13.7363];
const KX = 111320 * Math.cos((O[1] * Math.PI) / 180);
const ll = (pts: [number, number][]): [number, number][] => pts.map(([x, y]) => [O[0] + x / KX, O[1] + y / 110574]);
const at = (w: number, pts: [number, number][], extra: Partial<AppInput> = {}): AppInput => ({
  ringLngLat: ll(pts), frontageEdge: 0, roadWidthM: w, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto', ...extra,
});
const WORKED: [number, number][] = [[0, 0], [40, 0], [40, 60], [0, 60]];
const eng = { plotAreaM2: 400, roadWidthM: 8, frontageM: 20, type: 'condo' as const, withinStation500m: false, options: DEFAULT_OPTIONS };

describe('1. the floor-area check counts the rainwater bonus (Plan ข้อ 55, ข้อ 57)', () => {
  it('192 m³ on the worked example: the lead design at 23,040 m² passes, against 8 : 1 + 20 %', () => {
    const i = at(16, WORKED, { options: { ...DEFAULT_OPTIONS, retentionM3: 192 } });
    const r = compute(i);
    const item = checkDesign(r.designs[0]!, r, i).find((c) => c.rule === 'plan.far')!;
    expect(r.designs[0]!.gfaM2).toBe(23040);
    expect(item).toMatchObject({ status: 'pass', required: '≤ 8 : 1 + 20 % bonus (23,040 m²)' });
  });
});

describe('2. a large building by height (BMA ข้อ 5 (101)): 15 m and higher with over 1,000 m² takes 1 space per 120 m²', () => {
  it('parkingMin counts the height limb', () => {
    expect(parkingMin(eng, 1453, 0, 22.4)).toMatchObject({ spaces: 13, binding: 'bma.park120' });
    expect(parkingMin(eng, 1453, 0, 12.8).spaces).toBe(0);
    expect(parkingMin(eng, 1000, 0, 22.4).spaces).toBe(0);
    expect(parkingMin(eng, 2001, 0, 3.2).spaces).toBe(17);
  });
  it('20 × 20 m on an 8 m road: the low-rise reaches 15 m or more, so it parks, and passes its own checklist', () => {
    const i = at(8, [[0, 0], [20, 0], [20, 20], [0, 20]]);
    const r = compute(i);
    const d = r.designs[0]!;
    expect(d.heightM).toBeGreaterThanOrEqual(15);
    expect(d.parking.spaces).toBe(Math.ceil(d.gfaM2 / 120));
    expect(checkDesign(d, r, i).filter((c) => c.status === 'fail')).toEqual([]);
  });
});

describe('4. the sky plane switch works (candidate\'s call: unlocked, drawn flat up to the tallest design)', () => {
  it('off: the switch is offered, the space has no top of its own and is drawn flat and dashed at the tallest design', async () => {
    const { plotLabels } = await import('../../src/map/labels');
    const on = at(16, WORKED);
    expect(Object.values(derivations(compute(on), on)).flatMap((x) => x!.toggles)).toContain('bma.skyplane');
    const i = at(16, WORKED, { options: { ...DEFAULT_OPTIONS, disabledRules: ['bma.skyplane'] } });
    const r = compute(i);
    expect(isOn(r.engine, 'bma.skyplane')).toBe(false);
    expect(r.limits[1].skyPlane).toBe(false);
    const tallest = Math.max(...r.designs.filter((d) => d.sizeClass === 'high').map((d) => d.heightM));
    expect(r.mesh!.flatTopM).toBe(tallest);
    expect(Math.max(...Array.from(r.mesh!.positions).filter((_, k) => k % 3 === 2))).toBeCloseTo(tallest, 3); // Float32 vertex buffer
    expect(compute(on).mesh!.flatTopM).toBeUndefined();
    expect(plotLabels(r, i).features[0]!.properties.details.join(' ')).toContain(`No height rule: shown up to ${tallest} m`);
    for (const d of r.designs) expect(checkDesign(d, r, i).filter((c) => c.status === 'fail')).toEqual([]);
  });
});

describe('5. a cleared planned width travels in the link', () => {
  it('"No planned road" is written as pw=none and reads back as none chosen', () => {
    const i = at(10, WORKED, { plannedWidthM: null });
    const h = encodeHash(i, 'answer', true);
    expect(h).toContain('pw=none');
    const back = readLink(h);
    expect(back.kind === 'ok' && back.input.plannedWidthM).toBeNull();
    expect(back.kind === 'ok' && back.plannedTyped).toBe(true);
    expect(encodeHash(i)).not.toContain('pw=');
  });
});

describe('3. within 500 m of a station can be set, and Answer says so', () => {
  it('an office on a 10 m road: 10,000 m² without, the full 19,200 m² within 500 m of a station (Plan ข้อ 17 para 2 (10), ข้อ 37)', async () => {
    const { changedInMore } = await import('../../src/ui/panel/model');
    const office = at(10, WORKED, { type: 'office' });
    expect(compute(office).designs[0]!.gfaM2).toBeLessThanOrEqual(10000);
    const near = { ...office, withinStation500m: true };
    expect(compute(near).designs[0]!.gfaM2).toBe(19200);
    expect(changedInMore(near, false)).toContain('within 500 m of a station');
  });
});
