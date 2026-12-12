// The one app store, its starting input (from the link, else the first example) and the link writer.
// UI-only state (drawing mode, whether the road width is still an estimate) lives in `ui`, not in the input.
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import type { AppInput } from '../compute';
import { DEFAULT_OPTIONS } from '../engine/assumptions';
import type { DesignId } from '../designs/types';
import { PRESETS, type Preset } from '../site/presets';
import { createAppStore, type AppState } from './store';
import { encodeHash, readLink } from './url';

export function presetInput(p: Preset, keep?: Pick<AppInput, 'type' | 'options' | 'withinStation500m'>): AppInput {
  return {
    ringLngLat: p.ring.map(([a, b]) => [a, b]), frontageEdge: p.frontageEdge, roadWidthM: p.roadEstimateM,
    type: keep?.type ?? 'condo', withinStation500m: keep?.withinStation500m ?? false,
    options: keep?.options ?? DEFAULT_OPTIONS, chosenClass: 'auto',
  };
}

const link = typeof location === 'undefined' ? ({ kind: 'none' } as const) : readLink(location.hash);
const fromLink = link.kind === 'ok' ? link.input : null;
const first = PRESETS[0]!;

export const app = createAppStore(fromLink ?? presetInput(first));

export type DrawMode = 'idle' | 'drawing' | 'frontage';
export interface UiState {
  mode: DrawMode;
  /** Corners placed so far while drawing a new plot. */
  draft: [number, number][];
  /** True while the road width is the example's estimate and the user has not set it. */
  roadEstimated: boolean;
  /** Example on screen, until the user edits the outline. */
  presetId: string | null;
  /** Context massing: 3D-GloBFP modelled heights instead of the 9 m default (off by default, see decisions). */
  modelledHeights: boolean;
  /** Bumped when the camera should frame the plot (an example picked, a link opened). */
  frameRequest: number;
  /** The page was opened with a link that could not be read; the example plot is shown instead. */
  linkNote: boolean;
  /** The plot is off screen or the map is zoomed out past 15: offer "Back to my plot". */
  needBack: boolean;
  /** The design drawn in 3D and detailed in the memo; null: the first that fits. */
  designId: DesignId | null;
}
export const ui = createStore<UiState>()(() => ({
  mode: 'idle', draft: [], roadEstimated: fromLink === null, presetId: fromLink === null ? first.id : null,
  modelledHeights: false, frameRequest: 1, linkNote: link.kind === 'bad', needBack: false, designId: null,

}));

/** Fly the camera back to the plot, framed, pitch 60. */
export function backToPlot() {
  ui.setState((s) => ({ frameRequest: s.frameRequest + 1 }));
}

export function pickPreset(p: Preset) {
  const i = app.getState().input;
  app.getState().replaceInput(presetInput(p, i));
  ui.setState((s) => ({ mode: 'idle', draft: [], roadEstimated: true, presetId: p.id, frameRequest: s.frameRequest + 1 }));
}

export const useApp = <T,>(select: (s: AppState) => T): T => useStore(app, select);
export const useUi = <T,>(select: (s: UiState) => T): T => useStore(ui, select);

/**
 * Keep the link in step with the input. history.replaceState, so no navigation and no history entry; at most
 * every 400 ms, because Safari throws after 100 replaceState calls in 30 s and a drag makes 60 a second.
 */
export function syncLink(): () => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const write = () => {
    timer = null;
    const h = encodeHash(app.getState().input);
    if (h !== location.hash) history.replaceState(null, '', h);
  };
  if (ui.getState().linkNote) write(); // an unreadable link is replaced, so a reload or a copy does not repeat it
  const unsub = app.subscribe((s, prev) => { if (s.input !== prev.input && timer === null) timer = setTimeout(write, 400); });
  return () => { unsub(); if (timer) clearTimeout(timer); };
}
