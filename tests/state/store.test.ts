// The store keeps the last valid envelope on screen while the outline is broken (Review Focus 1).
import { describe, expect, it } from 'vitest';
import { compute, type AppInput } from '../../src/compute';
import { DEFAULT_OPTIONS } from '../../src/engine/assumptions';
import { carryOver } from '../../src/state/store';

const KX = 111320 * Math.cos((13.7363 * Math.PI) / 180);
const ll = (pts: [number, number][]): [number, number][] => pts.map(([x, y]) => [100.5724 + x / KX, 13.7363 + y / 110574]);
const ok: AppInput = { ringLngLat: ll([[0, 0], [40, 0], [40, 60], [0, 60]]), frontageEdge: 0, roadWidthM: 16, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS, chosenClass: 'auto' };
const crossed: AppInput = { ...ok, ringLngLat: ll([[0, 0], [40, 60], [40, 0], [0, 60]]) };

describe('carryOver', () => {
  it('a crossed outline keeps the last valid envelope and mesh, marked lastValid', () => {
    const prev = compute(ok);
    const next = carryOver(prev, compute(crossed));
    expect(next.problems).toContain('self-intersecting');
    expect(next.lastValid).toBe(true);
    expect(next.envelope).toBe(prev.envelope);
    expect(next.mesh).toBe(prev.mesh);
  });
  it('a valid outline replaces it, and a missing road clears it (that is an answer, not a broken outline)', () => {
    const prev = carryOver(compute(ok), compute(crossed));
    const back = carryOver(prev, compute(ok));
    expect(back.lastValid).toBe(false);
    expect(back.envelope).not.toBeNull();
    const noRoad = carryOver(back, compute({ ...ok, roadWidthM: null }));
    expect(noRoad.lastValid).toBe(false);
    expect(noRoad.envelope).toBeNull();
  });
  it('with nothing valid before, a crossed outline shows nothing', () => {
    const r = carryOver(null, compute(crossed));
    expect(r.lastValid).toBe(false);
    expect(r.envelope).toBeNull();
  });
});

describe('createAppStore', () => {
  it('computes once per frame however many inputs arrive, and forgets the last valid plot on replace', async () => {
    const { createAppStore } = await import('../../src/state/store');
    const frames: (() => void)[] = [];
    const s = createAppStore(ok, (run) => frames.push(run));
    for (let w = 10; w <= 30; w++) s.getState().setInput({ roadWidthM: w });
    expect(frames.length).toBe(1);
    frames.shift()!();
    expect(s.getState().computed).toBe(2);
    expect(s.getState().result.chosen?.sizeClass).toBe('high');
    s.getState().setInput({ ringLngLat: crossed.ringLngLat });
    frames.shift()!();
    expect(s.getState().result.lastValid).toBe(true);
    s.getState().replaceInput(crossed);
    frames.shift()!();
    expect(s.getState().result.lastValid).toBe(false);
    expect(s.getState().result.envelope).toBeNull();
  });
});
