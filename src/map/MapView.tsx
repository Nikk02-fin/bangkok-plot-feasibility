import 'maplibre-gl/dist/maplibre-gl.css';
import * as maplibregl from 'maplibre-gl';
import type { Feature, FeatureCollection, Polygon } from 'geojson';
import { useEffect, useRef, useState } from 'react';
import { BLOCK_RING } from '../site/zone';
import { app, backToPlot, ui, type UiState } from '../state/app';
import type { AppState } from '../state/store';
import type { MapTokens } from '../ui/tokens';
import { BASEMAP_SOURCE, basemapStyle, dataUrl, registerPmtiles } from './basemap';
import { attachDraw } from './draw';
import { needsBack, PIN_BELOW_ZOOM, pinAt } from './finder';
import { attachDims } from './dims';
import { NO_DIMS, plotDims } from './labels';
import { PITCH_MAX, RESET_BEARING, RESET_PITCH } from './nav';
import { toLngLat } from '../compute';
import { areaM2 } from '../geo/project';
import { MapGuide } from './MapGuide';
import { NavControls } from './NavControls';
import { registerMap } from './snapshot';
import { designMesh } from '../geo/mesh';
import type { EnvelopeMesh } from './mesh-types';
import { createThreeLayer, type ThreeLayer } from './threeLayer';

const SITE_SOURCE = 'site';
const BLOCK_SOURCE = 'zone-block';

export interface MapHandle { map: maplibregl.Map; three: ThreeLayer }

declare global {
  interface Window {
    /** Test and perf hooks: the map, the 3D layer, the app store, and lng/lat to page pixels. */
    __feasibility?: MapHandle & {
      ready: boolean;
      app: { getState(): AppState };
      screen(p: [number, number]): [number, number];
    };
    /** Perf hook: the M2 wedge for a road width. */
    __wedge?: (roadWidthM: number) => EnvelopeMesh;
  }
}

type LngLat = [number, number];
type Box = readonly [number, number, number, number];
function bbox(r: LngLat[]): Box {
  let a = Infinity; let b = Infinity; let c = -Infinity; let d = -Infinity;
  for (const [x, y] of r) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
  return [a, b, c, d];
}
function inside([x, y]: LngLat, poly: LngLat[]): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!; const [xj, yj] = poly[j]!;
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

/** Existing buildings the plot would replace: any corner inside the plot, or the plot's first corner inside them. */
export function clearedBuildings(buildings: { i: number; ring: LngLat[]; box: Box }[], plot: LngLat[]): number[] {
  if (plot.length < 3) return [];
  const pb = bbox(plot);
  const out: number[] = [];
  for (const b of buildings) {
    if (b.box[0] > pb[2] || b.box[2] < pb[0] || b.box[1] > pb[3] || b.box[3] < pb[1]) continue;
    if (b.ring.some((p) => inside(p, plot)) || inside(plot[0]!, b.ring)) out.push(b.i);
  }
  return out;
}

/** Envelopes taller than this get extra room when the camera frames the plot. */
const TALL_M = 50;
function envelopeTopM(mesh: EnvelopeMesh | null): number {
  if (!mesh) return 0;
  let top = 0;
  for (let k = 2; k < mesh.positions.length; k += 3) top = Math.max(top, mesh.positions[k]!);
  return top;
}

const HEIGHT_DEFAULT: maplibregl.ExpressionSpecification = ['get', 'height_m'];
const HEIGHT_MODELLED: maplibregl.ExpressionSpecification = ['coalesce', ['get', 'height_model'], ['get', 'height_m']];

/** Where the plot sits when framed: headroom above it as a share of the map's height, room below it in pixels. */
const FRAMING = { headroom: 0.5, bottomPx: 0 };

function hasWebGl(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') ?? c.getContext('webgl'));
  } catch {
    return false;
  }
}

export function MapView({ tokens, onSiteError }: { tokens: MapTokens; onSiteError(): void }) {
  const framing = FRAMING;
  const el = useRef<HTMLDivElement>(null);
  const [mapRef, setMapRef] = useState<maplibregl.Map | null>(null);
  // No WebGL (switched off, blocked, a very old device): the panel still answers; the map says why it is empty.
  const [noGl] = useState(() => !hasWebGl());
  const resetRef = useRef<() => void>(() => {});
  const errRef = useRef(onSiteError);
  useEffect(() => { errRef.current = onSiteError; });

  useEffect(() => {
    if (!el.current || noGl) return;
    registerPmtiles();
    const t = tokens;
    // Any other failure to start the map reaches MapBoundary (src/ui/ErrorBoundary.tsx), which keeps the panel.
    const map = new maplibregl.Map({
      container: el.current, style: basemapStyle(t), center: [100.5724, 13.7363], zoom: 16.5, pitch: RESET_PITCH, bearing: RESET_BEARING,
      maxPitch: 75, canvasContextAttributes: { antialias: true }, attributionControl: { compact: true },
    });
    setMapRef(map);
    registerMap(map);
    map.getCanvas().setAttribute('aria-label', '3D map of the plot and the space the law allows. Arrow keys move, Shift and arrow keys rotate and tilt, plus and minus zoom.');
    const three = createThreeLayer('envelope', {
      envelope: t.envelope, envelopeOpacity: t.envelopeOpacity, envelopeEdge: t.envelopeEdge, design: t.measured,
      lightAzimuth: t.light.azimuth, lightPolar: t.light.polar,
    });
    let failed = false;
    const fail = () => { if (!failed) { failed = true; errRef.current(); } };
    const cleanups: (() => void)[] = [];

    map.on('error', (e) => {
      const src = (e as unknown as { sourceId?: string }).sourceId;
      if (src === BASEMAP_SOURCE || src === SITE_SOURCE) fail();
    });

    map.on('load', () => {
      const firstLabel = map.getStyle().layers.find((l) => l.type === 'symbol')?.id;
      // The traced block, so a user can see where the rules apply.
      map.addSource(BLOCK_SOURCE, { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [...BLOCK_RING, BLOCK_RING[0]!] } } });
      map.addLayer({ id: 'zone-block', type: 'line', source: BLOCK_SOURCE, paint: { 'line-color': t.plotLine, 'line-width': 1.5, 'line-opacity': 0.55, 'line-dasharray': [3, 2] } }, firstLabel);

      map.addSource(SITE_SOURCE, { type: 'geojson', data: { type: 'FeatureCollection', features: [] }, attribution: '© OpenStreetMap contributors · heights: OSM, 3D-GloBFP (CC BY 4.0)' });
      const building = ['==', ['get', 'kind'], 'building'];
      map.addLayer({
        id: 'site-estimated', type: 'fill-extrusion', source: SITE_SOURCE,
        filter: ['all', building, ['==', ['get', 'height_source'], 'estimate']] as never,
        paint: { 'fill-extrusion-color': t.estimated, 'fill-extrusion-height': HEIGHT_DEFAULT, 'fill-extrusion-opacity': t.estimatedOpacity, 'fill-extrusion-vertical-gradient': true },
      }, firstLabel);
      map.addLayer({
        id: 'site-measured', type: 'fill-extrusion', source: SITE_SOURCE,
        filter: ['all', building, ['!=', ['get', 'height_source'], 'estimate']] as never,
        paint: { 'fill-extrusion-color': t.measured, 'fill-extrusion-height': ['get', 'height_m'], 'fill-extrusion-opacity': t.measuredOpacity, 'fill-extrusion-vertical-gradient': true },
      }, firstLabel);
      // The 2D plan view: the same buildings as flat footprints.
      map.addLayer({
        id: 'site-flat', type: 'fill', source: SITE_SOURCE, filter: building as never, layout: { visibility: 'none' },
        paint: { 'fill-color': t.measured, 'fill-opacity': 0.9, 'fill-outline-color': t.estimated },
      }, firstLabel);
      // The planned road strip: closed to building (Plan ข้อ 45).
      map.addSource('plan-strip', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'plan-strip-fill', type: 'fill', source: 'plan-strip', paint: { 'fill-color': '#a15c00', 'fill-opacity': 0.22 } }, firstLabel);
      map.addLayer({ id: 'plan-strip-line', type: 'line', source: 'plan-strip', paint: { 'line-color': '#a15c00', 'line-width': 1.5, 'line-dasharray': [2, 1.5] } }, firstLabel);
      let stripShown: unknown = undefined;
      const showStrip = () => {
        const rings = ui.getState().mode === 'drawing' ? [] : app.getState().result.stripLngLat;
        if (rings === stripShown) return;
        stripShown = rings;
        (map.getSource('plan-strip') as maplibregl.GeoJSONSource).setData({ type: 'FeatureCollection', features: rings.map((r) => ({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[...r, r[0]!]] } })) });
      };
      cleanups.push(app.subscribe(showStrip));
      showStrip();
      map.addLayer(three); // the subject draws over the labels; context massing stays under them
      // 2D: the design picked, as its footprint (under the building line and the plot's own lines).
      map.addSource('design-footprint', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'design-footprint', type: 'fill', source: 'design-footprint', layout: { visibility: 'none' }, paint: { 'fill-color': t.envelope, 'fill-opacity': 0.5 } });
      // The building line: where the allowed space meets the ground, dashed, in both views.
      map.addSource('building-line', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'building-line', type: 'line', source: 'building-line', paint: { 'line-color': t.envelopeEdge, 'line-width': 1.5, 'line-dasharray': [3, 2] } });
      // Dimensions along the edges and the setback written once (labels.ts, dims.ts).
      const dims = attachDims(map);
      cleanups.push(dims.destroy);
      const showLabels = () => {
        const { result, input } = app.getState();
        const { mode, designId } = ui.getState();
        const picked = result.designs.find((x) => x.id === designId) ?? result.designs[0];
        const d = mode === 'drawing' ? NO_DIMS : plotDims(result, input, picked?.sizeClass);
        dims.set(d);
        (map.getSource('building-line') as maplibregl.GeoJSONSource).setData({
          type: 'FeatureCollection',
          features: (d.buildingLine?.rings ?? []).map((r) => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [...r, r[0]!] } })),
        });
      };
      cleanups.push(attachDraw(map, t, firstLabel, dims.hoverEdge));

      // Envelope: a new mesh per result. Hidden while a new outline is being drawn.
      let shown: EnvelopeMesh | null | undefined;
      const showEnvelope = () => {
        const { result } = app.getState();
        const { mode, designId } = ui.getState();
        // The allowed space of the class of the design on screen (the verdict's class by default).
        const picked = result.designs.find((x) => x.id === designId) ?? result.designs[0];
        const classMesh = picked && !result.lastValid ? result.meshes[picked.sizeClass === 'low' ? 0 : 1] : null;
        const mesh = mode === 'drawing' ? null : classMesh ?? result.mesh;
        if (mesh !== shown) { shown = mesh; three.setEnvelope(mesh); }
      };

      // Context buildings under the plot are cleared: the plot is redeveloped.
      let buildings: { i: number; ring: LngLat[]; box: Box }[] = [];
      let cleared = '';
      const clearUnderPlot = () => {
        const ids = ui.getState().mode === 'drawing' ? [] : clearedBuildings(buildings, app.getState().input.ringLngLat);
        const key = ids.join(',');
        if (key === cleared) return;
        cleared = key;
        const keep = ['!', ['in', ['get', 'i'], ['literal', ids]]];
        map.setFilter('site-estimated', ['all', building, ['==', ['get', 'height_source'], 'estimate'], keep] as never);
        map.setFilter('site-measured', ['all', building, ['!=', ['get', 'height_source'], 'estimate'], keep] as never);
        map.setFilter('site-flat', ['all', building, keep] as never);
      };
      const frame = (duration: number, bearing = map.getBearing(), pitch = ui.getState().view === '2d' ? 0 : RESET_PITCH) => {
        const ring = app.getState().input.ringLngLat;
        if (ring.length < 2) return;
        const [a, b, c, d] = bbox(ring);
        // The plot sits low in the view, leaving headroom for the allowed space above it, and the camera backs
        // off further for a tall envelope (a 130 m sky plane at the back would leave the frame otherwise).
        const { clientWidth: w, clientHeight: h } = map.getContainer();
        const cam = map.cameraForBounds([[a, b], [c, d]], {
          padding: { top: Math.round(h * framing.headroom), bottom: Math.round(h * 0.14) + framing.bottomPx, left: Math.round(w * 0.3), right: Math.round(w * 0.18) },
          pitch, bearing, maxZoom: 17.6,
        });
        if (!cam) return;
        const top = envelopeTopM(app.getState().result.mesh);
        const zoom = (cam.zoom ?? 16) - (top > TALL_M ? Math.log2(top / TALL_M) * 0.4 : 0);
        const target = { center: cam.center, zoom, pitch, bearing };
        // Reduced motion: the camera cuts to the plot instead of flying (the state change is the same).
        const still = duration === 0 || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
        if (still) map.jumpTo(target); else map.flyTo({ ...target, duration, essential: true });
      };
      // Never lose the plot: a pin when zoomed out, and the back button whenever the plot is out of view.
      const pinEl = document.createElement('button');
      pinEl.type = 'button';
      pinEl.className = 'plot-pin';
      pinEl.setAttribute('aria-label', 'Your plot');
      pinEl.append(Object.assign(document.createElement('span'), { className: 'plot-pin-shape' })); // MapLibre owns the button's transform
      pinEl.addEventListener('click', backToPlot);
      const pin = new maplibregl.Marker({ element: pinEl, anchor: 'bottom' });
      let pinShown = false;
      const updateFinder = () => {
        const ring = ui.getState().mode === 'drawing' ? [] : app.getState().input.ringLngLat;
        const zoom = map.getZoom();
        const at = pinAt(ring);
        const wantPin = at !== null && zoom < PIN_BELOW_ZOOM;
        if (wantPin) pin.setLngLat(at);
        if (wantPin !== pinShown) { if (wantPin) pin.addTo(map); else pin.remove(); pinShown = wantPin; }
        const { clientWidth: w, clientHeight: h } = map.getContainer();
        const onScreen = ring.filter((p) => { const q = map.project(p); return q.x >= 0 && q.y >= 0 && q.x <= w && q.y <= h; }).length;
        const need = ring.length >= 3 && needsBack(zoom, onScreen);
        if (ui.getState().needBack !== need) ui.setState({ needBack: need });
      };
      map.on('move', updateFinder);

      // The picked design, drawn inside the allowed space.
      let designShown: unknown = undefined;
      const showDesign = () => {
        const { result } = app.getState();
        const { mode, designId } = ui.getState();
        const d = mode === 'drawing' || result.lastValid ? null : result.designs.find((x) => x.id === designId) ?? result.designs[0] ?? null;
        if (d === designShown) return;
        designShown = d;
        three.setDesign(d && result.origin ? [designMesh(d.floors, result.origin)] : null);
        // Its footprint for the 2D view: the largest floor above ground.
        const above = d ? d.floors.filter((f) => f.level > 0) : [];
        const plate = above.length && result.origin ? above.reduce((x, y) => (areaM2(y.plate) > areaM2(x.plate) ? y : x)).plate : [];
        (map.getSource('design-footprint') as maplibregl.GeoJSONSource).setData({
          type: 'FeatureCollection',
          features: plate.map((poly) => ({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: poly.map((r) => { const ll = toLngLat(r, result.origin!); return [...ll, ll[0]!]; }) } })),
        });
      };
      const onResult = (s: AppState, prev: AppState) => {
        if (s.result !== prev.result) { showEnvelope(); clearUnderPlot(); showDesign(); showLabels(); }
        if (s.input.ringLngLat !== prev.input.ringLngLat) updateFinder();
      };
      const onUi = (s: UiState, prev: UiState) => {
        if (s.mode !== prev.mode) { showEnvelope(); clearUnderPlot(); updateFinder(); showDesign(); showLabels(); }
        if (s.designId !== prev.designId) { showDesign(); showEnvelope(); showLabels(); }
        if (s.frameRequest !== prev.frameRequest) frame(1200);
        if (s.modelledHeights !== prev.modelledHeights) map.setPaintProperty('site-estimated', 'fill-extrusion-height', s.modelledHeights ? HEIGHT_MODELLED : HEIGHT_DEFAULT);
      };
      // 2D / 3D (candidate's call, 13 Dec). 2D is a true plan view: pitch 0 and the pitch locked at 0, so no gesture,
      // key or button can tilt it (rotation still works); buildings and the design lie flat, the envelope is hidden.
      // 3D brings back the last 3D camera.
      // A switch keeps the centre, zoom and bearing; only the pitch changes (3D: the last 3D pitch, or 60; 2D: 0).
      // The plot is framed only when it is not fully on screen after the switch (candidate's rule, 13 Dec).
      let last3dPitch = RESET_PITCH;
      const plotOnScreen = () => {
        const ring = app.getState().input.ringLngLat;
        const { clientWidth: w, clientHeight: h } = map.getCanvas();
        return ring.length < 3 || ring.every((p) => { const q = map.project(p); return q.x >= 0 && q.y >= 0 && q.x <= w && q.y <= h; });
      };
      const applyView = (view: '2d' | '3d', initial = false) => {
        const flat = view === '2d';
        for (const id of ['site-estimated', 'site-measured', three.id]) map.setLayoutProperty(id, 'visibility', flat ? 'none' : 'visible');
        for (const id of ['site-flat', 'design-footprint']) map.setLayoutProperty(id, 'visibility', flat ? 'visible' : 'none');
        if (flat) {
          if (map.getMaxPitch() > 0 && !initial) last3dPitch = map.getPitch();
          map.stop();
          map.setMaxPitch(0);
        } else {
          map.setMaxPitch(PITCH_MAX);
          map.jumpTo({ pitch: last3dPitch });
        }
        map.getContainer().classList.toggle('is-plan', flat);
        if (!initial && !plotOnScreen()) frame(600, map.getBearing(), flat ? 0 : last3dPitch);
      };
      const onView = (s: UiState, prev: UiState) => { if (s.view !== prev.view) applyView(s.view); };
      cleanups.push(app.subscribe(onResult), ui.subscribe(onUi), ui.subscribe(onView));
      resetRef.current = () => frame(900, RESET_BEARING);
      showEnvelope();
      showDesign();
      showLabels();
      if (ui.getState().view === '2d') applyView('2d', true); // a 2D link opens flat, framed flat
      frame(0);
      updateFinder();

      fetch(dataUrl('site.geojson'))
        .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<FeatureCollection>; })
        .then((g) => {
          g.features.forEach((f: Feature, i) => { f.properties = { ...f.properties, i }; });
          buildings = g.features.filter((f) => f.properties?.kind === 'building' && f.geometry.type === 'Polygon').map((f) => {
            const ring = (f.geometry as Polygon).coordinates[0] as LngLat[];
            return { i: f.properties!.i as number, ring, box: bbox(ring) };
          });
          cleared = 'reset';
          clearUnderPlot();
          (map.getSource(SITE_SOURCE) as maplibregl.GeoJSONSource).setData(g);
        })
        .catch(fail);

      window.__feasibility = {
        map, three, ready: true, app: { getState: app.getState },
        screen: (p) => { const q = map.project(p); const r = map.getCanvas().getBoundingClientRect(); return [r.left + q.x, r.top + q.y]; },
      };
    });
    return () => { cleanups.forEach((c) => c()); registerMap(null); map.remove(); };
    // The map is built once; later state reaches it through the store subscriptions above.
    // oxlint-disable-next-line react-hooks/exhaustive-deps, react/exhaustive-effect-dependencies
  }, []);

  return (
    <>
      <div ref={el} className="map" data-testid="map">
        {noGl && <output className="map-off">3D map unavailable: this browser has WebGL switched off. Every number in the panel still works.</output>}
      </div>
      {mapRef && <NavControls map={mapRef} onReset={() => resetRef.current()} />}
      {mapRef && <MapGuide map={mapRef} />}
    </>
  );
}

