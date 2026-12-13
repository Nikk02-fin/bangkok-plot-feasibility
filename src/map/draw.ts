// Drawing and editing the plot on the map.
//   Draw a plot: click to place each corner; click the first corner, double-click or press Enter to finish;
//   Backspace removes the last corner; Esc cancels and brings the previous plot back.
//   Edit: drag a corner to move it; click an edge to make it the side that faces the road.
// The outline goes to the store on every pointer move; the store computes at most once per frame.
import type { GeoJSONSource, Map as MlMap, MapMouseEvent } from 'maplibre-gl';
import type { Feature, FeatureCollection } from 'geojson';
import { app, ui } from '../state/app';
import { guideBack, pickRoadSide, stepFor } from './guide';
import type { MapTokens } from '../ui/tokens';

type LngLat = [number, number];
const SRC = { plot: 'plot', edges: 'plot-edges', vertices: 'plot-vertices', draft: 'draft' } as const;
export const DRAW_LAYERS = {
  fill: 'plot-fill', line: 'plot-line', frontage: 'plot-frontage',
  vertices: 'plot-vertices', draftLine: 'draft-line', draftPoints: 'draft-points',
} as const;
/** A click this close to the first corner (screen pixels) closes the outline. */
const CLOSE_PX = 12;
/** A click this close to the last corner is the second half of a double-click, not a new corner. */
const SAME_PX = 4;

const fc = (features: Feature[]): FeatureCollection => ({ type: 'FeatureCollection', features });

/** One line feature per edge, edge i from point i to point i + 1, flagged when it is the frontage. */
export function edgeFeatures(ring: LngLat[], frontage: number | null): FeatureCollection {
  if (ring.length < 2) return fc([]);
  return fc(ring.map((p, i) => ({
    type: 'Feature', properties: { i, front: i === frontage },
    geometry: { type: 'LineString', coordinates: [p, ring[(i + 1) % ring.length]!] },
  })));
}
export function vertexFeatures(ring: LngLat[]): FeatureCollection {
  return fc(ring.map((p, i) => ({ type: 'Feature', properties: { i }, geometry: { type: 'Point', coordinates: p } })));
}
export function moveVertex(ring: LngLat[], i: number, p: LngLat): LngLat[] {
  return ring.map((q, k) => (k === i ? p : q));
}

/** Grab radius of a corner and of an edge, in screen pixels. */
const VERTEX_PX = 10;
const EDGE_PX = 9;
type XY = { x: number; y: number };
export type Hit = { kind: 'vertex' | 'edge'; i: number } | null;

/**
 * What is under the pointer: the nearest corner within VERTEX_PX, else the nearest edge within EDGE_PX.
 * Geometric, on the outline's screen positions, so it works the moment the outline changes (a rendered-
 * feature query would miss until MapLibre's worker has drawn the new data).
 */
export function hitTest(pts: XY[], p: XY): Hit {
  let best: { i: number; d: number } | null = null;
  pts.forEach((q, i) => { const d = Math.hypot(q.x - p.x, q.y - p.y); if (d <= VERTEX_PX && (!best || d < best.d)) best = { i, d }; });
  if (best) return { kind: 'vertex', i: (best as { i: number }).i };
  if (pts.length < 2) return null;
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length]!;
    const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy;
    const t = L ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / L)) : 0;
    const d = Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
    if (d <= EDGE_PX && (!best || d < best.d)) best = { i, d };
  });
  return best ? { kind: 'edge', i: (best as { i: number }).i } : null;
}

export function attachDraw(map: MlMap, t: MapTokens, before: string | undefined, onEdgeHover?: (i: number | null) => void): () => void {
  const empty = fc([]);
  map.addSource(SRC.plot, { type: 'geojson', data: empty });
  map.addSource(SRC.edges, { type: 'geojson', data: empty });
  map.addSource(SRC.vertices, { type: 'geojson', data: empty });
  map.addSource(SRC.draft, { type: 'geojson', data: empty });
  map.addLayer({ id: DRAW_LAYERS.fill, type: 'fill', source: SRC.plot, paint: { 'fill-color': t.plotLine, 'fill-opacity': t.plotFillOpacity } }, before);
  // Handles and edges go on top of everything, the 3D layer included, so they can always be grabbed.
  map.addLayer({ id: DRAW_LAYERS.line, type: 'line', source: SRC.edges, paint: { 'line-color': t.plotLine, 'line-width': 2 } });
  map.addLayer({
    id: DRAW_LAYERS.frontage, type: 'line', source: SRC.edges, filter: ['==', ['get', 'front'], true],
    layout: { 'line-cap': 'round' }, paint: { 'line-color': t.envelopeEdge, 'line-width': 6 },
  });
  // Step 2: the edge under the pointer (or picked with the step card's arrows), lit before it is chosen.
  map.addSource('edge-hover', { type: 'geojson', data: empty });
  map.addLayer({ id: 'edge-hover', type: 'line', source: 'edge-hover', layout: { 'line-cap': 'round' }, paint: { 'line-color': t.envelopeEdge, 'line-width': 7, 'line-opacity': 0.75 } });
  map.addLayer({
    id: DRAW_LAYERS.vertices, type: 'circle', source: SRC.vertices,
    paint: { 'circle-radius': 6, 'circle-color': '#ffffff', 'circle-stroke-color': t.plotLine, 'circle-stroke-width': 2, 'circle-pitch-alignment': 'viewport' },
  });
  map.addLayer({ id: DRAW_LAYERS.draftLine, type: 'line', source: SRC.draft, filter: ['==', ['geometry-type'], 'LineString'], paint: { 'line-color': t.plotLine, 'line-width': 2, 'line-dasharray': [2, 1.5] } });
  map.addLayer({
    id: DRAW_LAYERS.draftPoints, type: 'circle', source: SRC.draft, filter: ['==', ['geometry-type'], 'Point'],
    paint: { 'circle-radius': ['case', ['get', 'first'], 8, 5], 'circle-color': ['case', ['get', 'first'], t.plotLine, '#ffffff'], 'circle-stroke-color': t.plotLine, 'circle-stroke-width': 2, 'circle-pitch-alignment': 'viewport' },
  });

  const src = (id: string) => map.getSource(id) as GeoJSONSource | undefined;
  const canvas = map.getCanvasContainer();
  let cursor: LngLat | null = null;
  let dragging: number | null = null;
  let ringShown: LngLat[] | null = null;
  let frontShown: number | null | undefined;

  function renderPlot() {
    const { input } = app.getState();
    const { mode } = ui.getState();
    const ring = mode === 'drawing' ? [] : input.ringLngLat;
    const front = mode === 'drawing' ? null : input.frontageEdge;
    if (ring === ringShown && front === frontShown) return;
    ringShown = ring; frontShown = front;
    src(SRC.plot)?.setData(ring.length >= 3 ? { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[...ring, ring[0]!]] } } : empty);
    src(SRC.edges)?.setData(edgeFeatures(ring, front));
    src(SRC.vertices)?.setData(vertexFeatures(ring));
  }
  function renderDraft() {
    const { mode, draft } = ui.getState();
    if (mode !== 'drawing') { src(SRC.draft)?.setData(empty); return; }
    const line = cursor ? [...draft, cursor] : draft;
    const features: Feature[] = draft.map((p, k) => ({ type: 'Feature', properties: { first: k === 0 && draft.length >= 3 }, geometry: { type: 'Point', coordinates: p } }));
    if (line.length >= 2) features.unshift({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: line } });
    src(SRC.draft)?.setData(fc(features));
  }
  const setCursor = (c: string) => { canvas.style.cursor = c; };

  const px = (p: LngLat) => map.project(p);
  const near = (a: LngLat, e: MapMouseEvent, limit: number) => { const q = px(a); return Math.hypot(q.x - e.point.x, q.y - e.point.y) <= limit; };
  const under = (e: MapMouseEvent): Hit => (ui.getState().mode === 'drawing' ? null : hitTest(app.getState().input.ringLngLat.map(px), e.point));

  const finish = () => { cursor = null; finishDrawing(); };
  const cancel = () => { cursor = null; cancelDrawing(); };

  const onClick = (e: MapMouseEvent) => {
    const s = ui.getState();
    if (s.mode === 'drawing') {
      const { draft } = s;
      if (draft.length >= 3 && near(draft[0]!, e, CLOSE_PX)) { finish(); return; }
      const last = draft[draft.length - 1];
      if (last && near(last, e, SAME_PX)) return;
      ui.setState({ draft: [...draft, [e.lngLat.lng, e.lngLat.lat]] });
      return;
    }
    if (dragging !== null) return;
    const hit = under(e);
    if (hit?.kind === 'edge') {
      if (s.mode === 'frontage' || s.mode === 'width') pickRoadSide(hit.i);
      else app.getState().setInput({ frontageEdge: hit.i });
    }
  };
  const onDblClick = (e: MapMouseEvent) => {
    if (ui.getState().mode !== 'drawing') return;
    e.preventDefault();
    finish();
  };
  const onMove = (e: MapMouseEvent) => {
    const s = ui.getState();
    if (s.mode === 'drawing') { cursor = [e.lngLat.lng, e.lngLat.lat]; renderDraft(); return; }
    if (dragging !== null) {
      const ring = app.getState().input.ringLngLat;
      app.getState().setInput({ ringLngLat: moveVertex(ring, dragging, [e.lngLat.lng, e.lngLat.lat]) });
      ui.setState({ presetId: null });
      return;
    }
    const hit = under(e);
    setCursor(hit?.kind === 'vertex' ? 'grab' : hit ? 'pointer' : '');
    onEdgeHover?.(hit?.kind === 'edge' ? hit.i : null);
    // Step 2: the edge under the pointer lights up.
    if (s.mode === 'frontage') {
      const h = hit?.kind === 'edge' ? hit.i : null;
      if (h !== s.highlightEdge) ui.setState({ highlightEdge: h });
    }
  };
  const onDown = (e: MapMouseEvent) => {
    const hit = under(e);
    if (hit?.kind !== 'vertex') return;
    e.preventDefault(); // no map pan while a corner is held
    dragging = hit.i;
    setCursor('grabbing');
    map.getContainer().classList.add('is-dragging-corner'); // the 3D labels fade (labelPills.ts)
  };
  const onUp = () => { if (dragging !== null) { dragging = null; setCursor('grab'); map.getContainer().classList.remove('is-dragging-corner'); } };
  const onKey = (e: KeyboardEvent) => {
    const s = ui.getState();
    if ((s.mode === 'frontage' || s.mode === 'width') && e.key === 'Escape' && !e.defaultPrevented) { guideBack(); return; }
    if (s.mode !== 'drawing') return;
    if (e.key === 'Escape') cancel();
    else if (e.key === 'Enter') finish();
    else if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); undoCorner(); }
  };

  map.on('click', onClick);
  map.on('dblclick', onDblClick);
  map.on('mousemove', onMove);
  map.on('mousedown', onDown);
  map.on('mouseup', onUp);
  window.addEventListener('mouseup', onUp);
  window.addEventListener('keydown', onKey);

  let lit: string | null = null;
  const renderHighlight = () => {
    const { mode, highlightEdge: h } = ui.getState();
    const ring = app.getState().input.ringLngLat;
    const on = mode === 'frontage' && h !== null && h < ring.length;
    const key = on ? `${h}:${ring.length}:${ring[h]!.join()}` : '';
    if (key === lit) return;
    lit = key;
    src('edge-hover')?.setData(on ? fc([{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [ring[h]!, ring[(h + 1) % ring.length]!] } }]) : empty);
  };
  const unsubApp = app.subscribe(() => { renderPlot(); renderHighlight(); });
  const unsubUi = ui.subscribe((s, prev) => {
    if (s.mode !== prev.mode) {
      if (s.mode === 'drawing') { map.doubleClickZoom.disable(); setCursor('crosshair'); } else { map.doubleClickZoom.enable(); setCursor(''); cursor = null; }
    }
    renderPlot();
    renderDraft();
    renderHighlight();
  });
  renderPlot();

  return () => {
    unsubApp(); unsubUi();
    window.removeEventListener('mouseup', onUp);
    window.removeEventListener('keydown', onKey);
  };
}

/** Start drawing a new plot. The current plot stays in the store until the new one is finished. */
export function startDrawing() {
  ui.setState({ mode: 'drawing', draft: [] });
}

/** Close the outline: it becomes the plot, and the user is asked for the road edge. Needs 3 corners. */
export function finishDrawing() {
  const s = ui.getState();
  if (s.mode !== 'drawing' || s.draft.length < 3) return;
  const input = app.getState().input;
  ui.setState({ plannedSource: null, plannedMatch: null, designId: null });
  // A new plot asks for its own road side and road width (steps 2 and 3, on the map): nothing carries over, so the
  // panel never shows the previous plot's numbers.
  app.getState().replaceInput({ ...input, ringLngLat: s.draft, frontageEdge: null, roadWidthM: null, plannedWidthM: null, waterEdges: [], chosenClass: 'auto' });
  ui.setState({ mode: 'frontage', draft: [], presetId: null, roadEstimated: false, roadAssumed: false, highlightEdge: null });
}

/** Stop drawing; the previous plot comes back as it was, and with it the step it was waiting on, if any. */
export function cancelDrawing() {
  ui.setState({ mode: stepFor(app.getState().input), draft: [] });
}

export function undoCorner() {
  const s = ui.getState();
  if (s.mode === 'drawing') ui.setState({ draft: s.draft.slice(0, -1) });
}
