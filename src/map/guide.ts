// The three steps of a new plot, guided on the map where the user is looking (candidate's call, 13 Dec): 1 draw the
// outline, 2 click the side that faces the road, 3 pick the road width. Esc or Back goes one step back. Until both
// the road side and the width are set, the panel asks for them instead of showing numbers.
import type { AppInput } from '../compute';
import { app, ui, type DrawMode } from '../state/app';

/** "I don't know": the width used when the user does not know it, named in the results as assumed. */
export const UNKNOWN_ROAD_M = 4;
/** The common widths offered in step 3, as in the panel's road width list. */
export const GUIDE_WIDTHS = [4, 6, 8, 10, 12, 16, 18, 20, 24, 30, 40];

/** The step a plot is waiting on: its road side, its road width, or none. */
export function stepFor(i: AppInput): DrawMode {
  if (i.ringLngLat.length < 3) return 'idle';
  if (i.frontageEdge === null) return 'frontage';
  if (i.roadWidthM === null) return 'width';
  return 'idle';
}

/** Step 2: this side faces the road. Step 3 follows unless the width is already set. */
export function pickRoadSide(edge: number) {
  app.getState().setInput({ frontageEdge: edge });
  ui.setState({ mode: stepFor(app.getState().input), highlightEdge: null });
}

/** Step 3: the road width; `unknown` when the user did not know it and took UNKNOWN_ROAD_M. */
export function pickRoadWidth(w: number, unknown = false) {
  app.getState().setInput({ roadWidthM: w });
  ui.setState({ mode: stepFor(app.getState().input), roadEstimated: false, roadAssumed: unknown });
}

/** One step back: from the width to the road side, from the road side to the outline, still open for editing. */
export function guideBack() {
  const { mode } = ui.getState();
  if (mode === 'width') {
    app.getState().setInput({ frontageEdge: null });
    ui.setState({ mode: 'frontage', highlightEdge: null });
  } else if (mode === 'frontage') {
    ui.setState({ mode: 'drawing', draft: app.getState().input.ringLngLat.map((p) => [p[0], p[1]] as [number, number]), highlightEdge: null });
  }
}
