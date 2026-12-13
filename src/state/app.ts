// The one app store, its starting input (from the link, else the first example) and the link writer.
// UI-only state (drawing mode, whether the road width is still an estimate) lives in `ui`, not in the input.
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import type { AppInput } from '../compute';
import { DEFAULT_OPTIONS } from '../engine/assumptions';
import type { DesignId } from '../designs/types';
import type { FigureId } from '../derive';
import plannedRoads from '../../data/site/planned-roads.json';
import { plannedRoadFor, type PlannedMatch, type PlannedRoad } from '../site/planned';
import { PRESETS, type Preset } from '../site/presets';
import { createAppStore, type AppState } from './store';
import { encodeHash, readLink, type TabId, type ViewMode } from './url';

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

/** idle; drawing (step 1 of a new plot); frontage and width: steps 2 and 3, the road side and its width (map/guide.ts). */
export type DrawMode = 'idle' | 'drawing' | 'frontage' | 'width';
export interface UiState {
  mode: DrawMode;
  /** Corners placed so far while drawing a new plot. */
  draft: [number, number][];
  /** True while the road width is the example's estimate and the user has not set it. */
  roadEstimated: boolean;
  /** True while the road width is the "I don't know" width (map/guide.ts UNKNOWN_ROAD_M). */
  roadAssumed: boolean;
  /** The edge highlighted while the road side is being picked (hover, or the step card's arrows). */
  highlightEdge: number | null;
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
  /** Where the planned width came from: the preset for the road edge, the user (typed or cleared), or none. */
  plannedSource: 'preset' | 'typed' | null;
  /** The planned road the road edge lies on, while the preset is in use. */
  plannedMatch: PlannedMatch | null;
  /** The figure whose "why this number" popover is open. */
  why: FigureId | null;
  /** The panel tab on screen (in the share link when it is not Answer). */
  tab: TabId;
  /** The map's view: 3D, or the 2D plan view (in the share link when 2D). */
  view: ViewMode;
  /** The printed report while it is being printed: when it was asked for, and the 3D picture (null: none). */
  report: { at: number; img: string | null } | null;
}
export const ui = createStore<UiState>()(() => ({
  mode: 'idle', draft: [], roadEstimated: fromLink === null, roadAssumed: false, highlightEdge: null, presetId: fromLink === null ? first.id : null,
  modelledHeights: false, frameRequest: 1, linkNote: link.kind === 'bad', needBack: false, designId: null,
  plannedSource: link.kind === 'ok' && link.plannedTyped ? 'typed' : null, plannedMatch: null,
  why: null, tab: link.kind === 'ok' ? link.tab : 'answer', view: link.kind === 'ok' ? link.view : '3d', report: null,
}));

/** Fly the camera back to the plot, framed, pitch 60. */
export function backToPlot() {
  ui.setState((s) => ({ frameRequest: s.frameRequest + 1 }));
}

export function pickPreset(p: Preset) {
  const i = app.getState().input;
  ui.setState({ plannedSource: null, plannedMatch: null, designId: null });
  app.getState().replaceInput(presetInput(p, i));
  ui.setState((s) => ({ mode: 'idle', draft: [], roadEstimated: true, roadAssumed: false, highlightEdge: null, presetId: p.id, frameRequest: s.frameRequest + 1 }));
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
    const h = encodeHash(app.getState().input, ui.getState().tab, ui.getState().plannedSource === 'typed', ui.getState().view);
    if (h !== location.hash) history.replaceState(null, '', h);
  };
  if (ui.getState().linkNote) write(); // an unreadable link is replaced, so a reload or a copy does not repeat it
  const unsub = app.subscribe((s, prev) => { if (s.input !== prev.input && timer === null) timer = setTimeout(write, 400); });
  const unsubUi = ui.subscribe((s, prev) => { if ((s.tab !== prev.tab || s.view !== prev.view || s.plannedSource !== prev.plannedSource) && timer === null) timer = setTimeout(write, 400); });
  return () => { unsub(); unsubUi(); if (timer) clearTimeout(timer); };
}

/**
 * Planned-width preset (plan M5 step 5): when the road edge is set or changes and the user has not typed a
 * value, a road edge on a planned road fills its planned width; moving off it clears the preset again.
 */
export function syncPlannedPreset(): () => void {
  const apply = () => {
    const { input } = app.getState();
    const s = ui.getState();
    if (s.plannedSource === 'typed') return;
    const match = plannedRoadFor(input.ringLngLat, input.frontageEdge, plannedRoads.roads as PlannedRoad[]);
    if (match && input.plannedWidthM !== match.plannedWidthM) app.getState().setInput({ plannedWidthM: match.plannedWidthM });
    if (!match && s.plannedSource === 'preset') app.getState().setInput({ plannedWidthM: null });
    if (match !== null || s.plannedSource !== null) ui.setState({ plannedSource: match ? 'preset' : null, plannedMatch: match });
  };
  apply();
  return app.subscribe((st, prev) => {
    if (st.input.frontageEdge !== prev.input.frontageEdge || st.input.ringLngLat !== prev.input.ringLngLat) apply();
  });
}

/** The user typed or cleared the planned width: never overwritten by the preset after this. */
export function setPlannedWidth(w: number | null) {
  app.getState().setInput({ plannedWidthM: w });
  ui.setState({ plannedSource: 'typed', plannedMatch: null });
}

/**
 * Steps 2 and 3 end however the road side and width get set (the map, the step card, or the panel's road width
 * field): when the plot is waiting on neither, the guide closes.
 */
app.subscribe((s, prev) => {
  if (s.input === prev.input) return;
  const { mode } = ui.getState();
  if (mode !== 'frontage' && mode !== 'width') return;
  const i = s.input;
  const next = i.ringLngLat.length < 3 ? 'idle' : i.frontageEdge === null ? 'frontage' : i.roadWidthM === null ? 'width' : 'idle';
  if (next !== mode) ui.setState({ mode: next, highlightEdge: null });
});
