// The Answer tab's model (M7.1): plain labels, and numbers that agree with "why this number".
// Worked example: 40 x 60 m, road edge 40 m, condo.
import { describe, expect, it } from 'vitest';
import { compute, type AppInput } from '../../src/compute';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';
import { changedInMore, groups, hero, plural, verdict, verdictLine } from '../../src/ui/panel/model';

const O: [number, number] = [100.5724, 13.7363];
const KX = 111320 * Math.cos((O[1] * Math.PI) / 180);
const ring = ([[0, 0], [40, 0], [40, 60], [0, 60]] as [number, number][]).map(([x, y]) => [O[0] + x / KX, O[1] + y / 110574] as [number, number]);
const at = (w: number, extra: Partial<AppInput> = {}): AppInput => ({
  ringLngLat: ring, frontageEdge: 0, roadWidthM: w, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto', ...extra,
});
const all = (i: AppInput) => { const r = compute(i); return { v: verdict(r, i), line: verdictLine(r, i), hero: hero(r, i), groups: groups(r, i) }; };
const row = (i: AppInput, label: string) => all(i).groups.flatMap((g) => g.rows).find((x) => x.label === label)!;

describe('plural', () => {
  it('1 floor, 2 floors, 1 storey', () => {
    expect([plural(1, 'floor'), plural(2, 'floor'), plural(1, 'storey'), plural(1_200, 'space')]).toEqual(['1 floor', '2 floors', '1 storey', '1,200 spaces']);
  });
});

describe('worked example at 16 m', () => {
  const x = all(at(16));
  it('the verdict is a plain label, the line names form, limit and the low-rise option', () => {
    expect(x.v).toBe('Up to 18 storeys, 57.6 m');
    expect(x.line).toMatch(/^A condo tower\. The limit is the floor area: zone ย\.10 allows 8 times the plot\. A low-rise under 23 m would have \d+ storeys\.$/);
  });
  it('sellable and units: 50 % of 19,200 m², 9,600 / 35 = 274', () => {
    expect(x.hero).toEqual([
      { id: 'sellable', label: 'Sellable area', value: '9,600 m²', sub: 'We assume half of the floor area can be sold; the rest is corridors, lifts and parking. Half of 19,200 m² is 9,600 m².' },
      { id: 'units', label: 'Units', value: '274', sub: '9,600 m² in flats of about 35 m² each (our assumption) is 274 flats.' },
    ]);
  });
  it('three groups, in order', () => {
    expect(x.groups.map((g) => g.title)).toEqual(['Building', 'Open space and setbacks', 'Bonus options']);
  });
  it('floor area: 8 × 2,400 m², the limit, 100 % of allowed', () => {
    expect(row(at(16), 'Floor area')).toMatchObject({ calc: 'Zone ย.10 lets you build 8 times the plot: 8 × 2,400 = 19,200 m².', value: '19,200 m²', limit: true, bar: { used: 19200, of: 19200, note: "100% of what's allowed" } });
  });
  it('floors: 19,200 − 4,800 m² parking below ground = 14,400 m² of homes ÷ 840 m² tower plate = 17.1, so 18 floors', () => {
    expect(row(at(16), 'Floors')).toMatchObject({ calc: 'Take away 4,800 m² of underground parking and 14,400 m² is left above ground. At about 840 m² a floor (we assume 35% of the plot), that\'s 18 floors.', value: '18 floors' });
  });
  it('height: 18 floors × 3.2 m = 57.6 m against the sky plane at the rear, 2 × (54 + 16) = 140 m', () => {
    expect(row(at(16), 'Height')).toMatchObject({ calc: '18 floors at 3.2 m each (our assumption) is 57.6 m.', value: '57.6 m', limit: false, bar: { used: 57.6, of: 140, note: 'the sky plane allows 140 m at the back' } });
  });
  it('parking: 1 per 120 m², 160 spaces; open space 4 % of 19,200 = 768 m² against 2,400 − 840 = 1,560 m² provided', () => {
    expect(row(at(16), 'Parking')).toMatchObject({ calc: 'The law asks for 1 space per 120 m² of floor area: 19,200 ÷ 120 = 160 spaces. They go underground.', value: '160 spaces' });
    expect(row(at(16), 'Open space')).toMatchObject({ calc: 'Zone ย.10 asks for open space of at least 4% of the floor area: 4% of 19,200 m² is 768 m².', value: '768 m²', bar: { used: 768, of: 1560, note: 'this design leaves 1,560 m² open' } });
  });
  it('one setback row when every edge is the same: 6 m, high-rise', () => {
    expect(row(at(16), 'Setback')).toMatchObject({ calc: 'The law keeps a high-rise 6 m back from every edge.', value: '6 m' });
  });
  it('the bonus row offers the largest tank: 2,400 × 4 / 50 = 192 m³ for +3,840 m²', () => {
    expect(row(at(16), 'Rainwater tank, 192 m³')).toMatchObject({ calc: 'Zone ย.10 gives 5% more floor area for each 1 m³ of tank per 50 m² of plot, up to 20%. A 192 m³ tank earns the full 20%: 20% of 19,200 m² is 3,840 m².', value: '+3,840 m²', action: 'try', tryRetentionM3: 192 });
  });
  it('with 120 m³ set, the row shows what it adds: +12.5 %, +2,400 m²', () => {
    expect(row(at(16, { options: { ...DEFAULT_OPTIONS, retentionM3: 120 } }), 'Rainwater tank, 120 m³')).toMatchObject({ calc: 'The 120 m³ tank you entered earns 12.5% in zone ย.10: 12.5% of 19,200 m² is 2,400 m².', value: '+2,400 m²', action: 'why' });
  });
});

describe('8 m road', () => {
  it('low-rise block: the road limit, the cap in the calculation, split setbacks, the 23 m bar', () => {
    const x = all(at(8));
    expect(x.v).toBe('Up to 5 storeys, 16 m');
    expect(x.line).toBe('A condo low-rise block. The limit is your road: under 10 m wide, the law only allows a building under 23 m high and under 10,000 m².');
    expect(row(at(8), 'Floor area')).toMatchObject({ calc: 'Zone ย.10 lets you build 8 times the plot: 8 × 2,400 = 19,200 m². The law makes 10,000 m² and over an extra-large building, so it stops at 9,999 m².', value: '9,999 m²', limit: true });
    expect(row(at(8), 'Height').bar).toMatchObject({ of: 23, note: 'the low-rise limit is 23 m' });
    expect(row(at(8), 'Setback from the road')).toMatchObject({ calc: "The law wants the building 6 m from the road's centre line. Half the 8 m road is 4 m, so it stands 2 m from your edge.", value: '2 m' });
    expect(row(at(8), 'Setback from other edges')).toMatchObject({ calc: 'The law keeps walls with windows 3 m from the other edges once a building is over 9 m high.', value: '3 m' });
    expect(row(at(8), 'Rainwater tank, 192 m³')).toMatchObject({ value: '+0 m²', calc: 'Zone ย.10 gives 5% more floor area for each 1 m³ of tank per 50 m² of plot, up to 20%. A 192 m³ tank earns the full 20%: 20% of 19,200 m² is 3,840 m². The law makes 10,000 m² and over an extra-large building, so it stops at 9,999 m². So it adds 0 m².' });
  });
});

describe('what-ifs and the More note', () => {
  it('parking not counted: all 19,200 m² is homes on 840 m² plates (23 floors, 73.6 m); sellable is a share of all that is built', () => {
    const i = at(16, { options: { ...DEFAULT_OPTIONS, parkingCountsInFar: false } });
    const x = all(i);
    expect(x.v).toBe('What-if: up to 23 storeys, 73.6 m');
    expect(x.line).toMatch(/^Parking not counted\. A condo tower\./);
    expect(x.hero[0]).toMatchObject({ value: '12,000 m²', sub: 'We assume half of all that is built, parking included, can be sold; the rest is corridors, lifts and parking. Half of 24,000 m² is 12,000 m².' });
  });
  it('names every option off its default', () => {
    expect(changedInMore(at(16), false)).toEqual([]);
    expect(changedInMore(at(16, { plannedWidthM: 16, options: { ...DEFAULT_OPTIONS, retentionM3: 120, parkingCountsInFar: false, disabledRules: ['mr33.setback6'] }, landPriceBahtPerSqWah: 2e6 }), true))
      .toEqual(['planned width 16 m (preset)', 'rainwater 120 m³', 'parking not counted', 'land price', '1 rule off']);
  });
  it('no building: the plain label and the reason with its clause', () => {
    const tiny: AppInput = { ...at(16), ringLngLat: ring.map((_, k) => [ring[0]![0] + (k === 1 || k === 2 ? 5 / KX : 0), ring[0]![1] + (k >= 2 ? 8 / 110574 : 0)] as [number, number]) };
    const r = compute(tiny);
    expect(verdict(r, tiny)).toBe('No building fits on this plot.');
    expect(verdictLine(r, tiny)).toBe('The setbacks, 1.6 m from the road and 3 m from the other edges, leave no ground to build on. (BMA ข้อ 54)');
  });
});
