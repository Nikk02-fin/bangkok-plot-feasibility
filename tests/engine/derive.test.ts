// Plan M6 step 2: every headline figure on screen has a derivation with the real numbers, its clause and source page, and
// whether its rule binds. Worked example: 40 x 60 m, condo, 16 m road.
import { describe, expect, it } from 'vitest';
import { compute, type AppInput } from '../../src/compute';
import { derivations, sourceUrl } from '../../src/derive';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';
import { PRESETS } from '../../src/site/presets';

const O: [number, number] = [100.5724, 13.7363];
const KX = 111320 * Math.cos((O[1] * Math.PI) / 180);
const ring = ([[0, 0], [40, 0], [40, 60], [0, 60]] as [number, number][]).map(([x, y]) => [O[0] + x / KX, O[1] + y / 110574] as [number, number]);
const at = (w: number, extra: Partial<AppInput> = {}): AppInput => ({
  ringLngLat: ring, frontageEdge: 0, roadWidthM: w, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto', ...extra,
});
const d = (i: AppInput) => derivations(compute(i), i);

describe('the floor-area derivation', () => {
  it('worked example at 16 m: "FAR 8 (zone ย.10) × 2,400 m² plot = 19,200 m²", Plan ข้อ 17 para 3 (1), binds, the plan PDF at page 37', () => {
    const f = d(at(16)).floorArea!;
    expect(f.formula).toBe('Zone ย.10 lets you build 8 times the plot: 8 × 2,400 = 19,200 m².');
    expect(f).toMatchObject({ value: 19200, ruleId: 'plan.far', clause: 'Plan ข้อ 17 para 3 (1)', binds: true });
    expect(f.sourceUrl).toBe('https://download.asa.or.th/03media/04law/cpa/mr56-bma.pdf#page=37');
  });
  it('8 m road: the low-rise block is capped by the extra-large threshold, and says so', () => {
    const f = d(at(8)).floorArea!;
    expect(f.formula).toContain('Zone ย.10 lets you build 8 times the plot: 8 × 2,400 = 19,200 m². The law makes 10,000 m² and over an extra-large building, so it stops at 9,999 m².');
    expect(f.ruleId).toBe('bma.xl');
  });
  it('the retention bonus at 192 m³: + 20 % (3,840 m²) = 23,040 m², with its own derivation', () => {
    const x = d(at(16, { options: { ...DEFAULT_OPTIONS, retentionM3: 192 } }));
    expect(x.floorArea!.formula).toContain('Zone ย.10 lets you build 8 times the plot: 8 × 2,400 = 19,200 m². The rainwater tank adds 20%: 19,200 + 3,840 = 23,040 m².');
    expect(x.bonus).toMatchObject({ value: 20, ruleId: 'plan.bonus.retention', clause: 'Plan ข้อ 55' });
    expect(x.bonus!.formula).toBe('Zone ย.10 counts the tank in steps of 1 m³ per 50 m² of plot. The 192 m³ tank you entered is 4 steps: 192 × 50 ÷ 2,400. Each step earns 5%, so 20%. 20% of 19,200 m² is 3,840 m².');
  });
});

describe('the parking what-if', () => {
  it('names the switch in the floor-area derivation and tags what it moves', () => {
    const x = d(at(16, { options: { ...DEFAULT_OPTIONS, parkingCountsInFar: false } }));
    expect(x.floorArea!.note).toContain('"If parking didn\'t count" is on');
    expect(x.sellable!.tag).toBe('What-if');
    expect(x.units!.tag).toBe('What-if');
    expect(d(at(16)).sellable!.tag).toBe('Assumption');
  });
});

describe('the sellable split', () => {
  it('sellable, parking and the rest add up to the built floor area', () => {
    expect(d(at(16)).sellable!.formula).toBe('We assume half of the 19,200 m² built can be sold: 9,600 m². The rest is 4,800 m² of parking and 4,800 m² of corridors, lifts and plant.');
  });
  it('land cost: 2,000,000 / 4 = 500,000 baht per m², x 2,400 m² / 9,600 m² = 125,000 baht', () => {
    expect(d(at(16, { landPriceBahtPerSqWah: 2_000_000 })).landCost!.formula)
      .toBe('You entered 2,000,000 baht per square wah, which is 500,000 baht per m², as a square wah is 4 m². The 2,400 m² plot costs 1,200,000,000 baht: 1,200,000,000 ÷ 9,600 = 125,000 baht for each m² you can sell.');
  });
});

describe('every headline figure the screen shows', () => {
  const ids = ['plot', 'frontage', 'setback', 'open', 'floorArea', 'sellable', 'units', 'parking', 'height', 'footprint'] as const;
  for (const p of PRESETS) {
    for (const w of [5, 8, 16, 30]) {
      it(`${p.id} on a ${w} m road: a derivation each, no NaN, a clause and source wherever a rule is named`, () => {
        const i: AppInput = { ringLngLat: p.ring, frontageEdge: p.frontageEdge, roadWidthM: w, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto' };
        const x = d(i);
        for (const id of ids) {
          const f = x[id]!;
          expect(`${f.formula} ${f.note ?? ''}`, id).not.toMatch(/fits here|is what stops it|stops it|reaches .* before|it has it/);
          expect(f, id).toBeDefined();
          expect(Number.isFinite(f.value), id).toBe(true);
          expect(f.formula, id).not.toMatch(/NaN|undefined|Infinity|null/);
          if (f.ruleId) {
            expect(f.clause, id).toBeTruthy();
            expect(f.sourceUrl, id).toMatch(/^https:\/\/download\.asa\.or\.th\/.+\.pdf#page=\d+$/);
          }
        }
      });
    }
  }
  it('every rule has a source link', () => {
    for (const id of ['plan.far', 'bma.xl', 'mr33.setback6', 'mr55.water', 'bma.park15road6']) expect(sourceUrl(id)).toMatch(/#page=\d+$/);
  });
});
