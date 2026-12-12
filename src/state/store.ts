// App state (Zustand). The input changes on every pointer move; the result is computed at most once per
// animation frame, so a drag costs one compute() per frame however many events arrive.
import { createStore } from 'zustand/vanilla';
import { compute, type AppInput, type Result } from '../compute';

/** Problems with the outline itself: the last valid envelope stays on screen while one of these is showing. */
const BROKEN_OUTLINE = new Set(['self-intersecting', 'zero-area']);

/** Keep the previous envelope while the outline is broken (Review Focus 1). Pure. */
export function carryOver(prev: Result | null, next: Result): Result {
  const broken = next.problems.some((p) => BROKEN_OUTLINE.has(p));
  if (!broken || !prev?.envelope || !prev.mesh) return next;
  return { ...next, envelope: prev.envelope, mesh: prev.mesh, meshes: prev.meshes, envelopes: prev.envelopes, plot: prev.plot, origin: prev.origin, chosen: prev.chosen, lastValid: true };
}

export interface AppState {
  input: AppInput;
  result: Result;
  /** Results computed so far (for tests and the perf hook). */
  computed: number;
  setInput(patch: Partial<AppInput>): void;
  /** Replace the whole input and forget the last valid result (a new plot, an example, a pasted link). */
  replaceInput(input: AppInput): void;
}

type Schedule = (run: () => void) => void;
const nextFrame: Schedule = (run) => {
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => run());
  else queueMicrotask(run);
};

export function createAppStore(initial: AppInput, schedule: Schedule = nextFrame) {
  let pending = false;
  let forget = false;
  const store = createStore<AppState>()((set, get) => {
    const flush = () => {
      pending = false;
      const prev = forget ? null : get().result;
      forget = false;
      set({ result: carryOver(prev, compute(get().input)), computed: get().computed + 1 });
    };
    const request = () => { if (!pending) { pending = true; schedule(flush); } };
    return {
      input: initial,
      result: compute(initial),
      computed: 1,
      setInput(patch) { set({ input: { ...get().input, ...patch } }); request(); },
      replaceInput(input) { forget = true; set({ input }); request(); },
    };
  });
  return store;
}
export type AppStore = ReturnType<typeof createAppStore>;
