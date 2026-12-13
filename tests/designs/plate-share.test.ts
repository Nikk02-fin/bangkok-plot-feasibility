// The tower's floor plate is the 35 % of the plot the Floors line says it is: 35 % of 5,018 m² is 1,756.3, so 1,756 m²,
// not 1,755 (the candidate's hand check on a 5,018 m² plot at 15 m). Where the plate is smaller, the line says why.
import { describe, expect, it } from 'vitest';
import { compute, type AppInput } from '../../src/compute';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';
import { TOWER_PLATE_SHARE } from '../../src/designs/generate';
import { groups } from '../../src/ui/panel/model';

const O: [number, number] = [100.5724, 13.7363];
const KX = 111320 * Math.cos((O[1] * Math.PI) / 180);
const rect = (w: number, d: number) => ([[0, 0], [w, 0], [w, d], [0, d]] as [number, number][]).map(([x, y]) => [O[0] + x / KX, O[1] + y / 110574] as [number, number]);
const input = (w: number, d: number, road: number): AppInput => ({
  ringLngLat: rect(w, d), frontageEdge: 0, roadWidthM: road, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto',
});

describe('tower plate: 35 % of the plot, rounded to the square metre', () => {
  for (const [w, d, road] of [[58, 86.52, 15], [61, 73.3, 30], [47.3, 91.1, 24], [40, 60, 16]] as const) {
    it(`${w} × ${d} m on a ${road} m road`, () => {
      const i = input(w, d, road);
      const r = compute(i);
      const tower = r.designs.find((x) => x.id === 'tower')!;
      const plate = Math.max(...tower.floors.filter((f) => f.level > 0 && f.use !== 'parking').map((f) => f.areaM2));
      const share = Math.round(r.ratioPlotAreaM2 * TOWER_PLATE_SHARE);
      const floors = groups(r, i).flatMap((g) => g.rows).find((x) => x.label === 'Floors')!.calc;
      if (plate === share) expect(floors).toContain(`${share.toLocaleString('en-US')} m² a floor (we assume 35% of the plot)`);
      else expect(floors, `plate ${plate}, 35 % is ${share}`).toMatch(/open space|sky plane/);
      expect(plate).toBeLessThanOrEqual(share);
    });
  }
  it('on 58 × 86.52 m at 15 m the plate is exactly 35 % of the plot', () => {
    const r = compute(input(58, 86.52, 15));
    const tower = r.designs.find((x) => x.id === 'tower')!;
    expect(Math.max(...tower.floors.filter((f) => f.level > 1).map((f) => f.areaM2))).toBe(Math.round(r.ratioPlotAreaM2 * 0.35));
  });
});
