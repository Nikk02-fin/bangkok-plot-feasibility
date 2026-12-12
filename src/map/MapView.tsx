import 'maplibre-gl/dist/maplibre-gl.css';
import * as maplibregl from 'maplibre-gl';
import type { Feature, FeatureCollection } from 'geojson';
import { useEffect, useRef } from 'react';
import type { MapTokens } from '../ui/tokens';
import { BASEMAP_SOURCE, basemapStyle, dataUrl, registerPmtiles } from './basemap';
import type { EnvelopeMesh } from './mesh-types';
import { createThreeLayer, type ThreeLayer } from './threeLayer';

const SITE_SOURCE = 'site';
const PLOT_SOURCE = 'plot';

export interface MapHandle { map: maplibregl.Map; three: ThreeLayer }

declare global {
  interface Window {
    __feasibility?: MapHandle & { ready: boolean };
    /** Perf and e2e hook: the M2 wedge for a road width. */
    __wedge?: (roadWidthM: number) => EnvelopeMesh;
    /** The opening camera, for screenshots. */
    __camera?: Camera;
  }
}

export interface Camera { center: [number, number]; zoom: number; pitch: number; bearing: number }

interface Props {
  tokens: MapTokens;
  envelope: EnvelopeMesh | null;
  /** Plot outline, lng/lat, open ring. Existing buildings that touch it are cleared from the context. */
  plot: [number, number][];
  camera: Camera;
  onSiteError(): void;
}

type Ring = [number, number][];
function bbox(r: Ring) {
  let a = Infinity; let b = Infinity; let c = -Infinity; let d = -Infinity;
  for (const [x, y] of r) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
  return [a, b, c, d] as const;
}
function overlaps(f: Feature, box: readonly [number, number, number, number]) {
  if (f.geometry.type !== 'Polygon') return false;
  const [a, b, c, d] = bbox(f.geometry.coordinates[0] as Ring);
  return a < box[2] && c > box[0] && b < box[3] && d > box[1];
}

export function MapView({ tokens, envelope, plot, camera, onSiteError }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const handle = useRef<MapHandle | null>(null);
  const envRef = useRef(envelope);
  const errRef = useRef(onSiteError);
  useEffect(() => { envRef.current = envelope; errRef.current = onSiteError; });

  useEffect(() => {
    if (!el.current) return;
    registerPmtiles();
    const t = tokens;
    const map = new maplibregl.Map({
      container: el.current, style: basemapStyle(t), ...camera,
      maxPitch: 75, canvasContextAttributes: { antialias: true }, attributionControl: { compact: true },
    });
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-left');
    const three = createThreeLayer('envelope', {
      envelope: t.envelope, envelopeOpacity: t.envelopeOpacity, envelopeEdge: t.envelopeEdge, design: t.measured,
      lightAzimuth: t.light.azimuth, lightPolar: t.light.polar,
    });
    handle.current = { map, three };
    let failed = false;
    const fail = () => { if (!failed) { failed = true; errRef.current(); } };

    map.on('error', (e) => {
      const src = (e as unknown as { sourceId?: string }).sourceId;
      if (src === BASEMAP_SOURCE || src === SITE_SOURCE) fail();
    });
    map.on('load', () => {
      const firstLabel = map.getStyle().layers.find((l) => l.type === 'symbol')?.id;
      const ring = [...plot, plot[0]!];
      map.addSource(PLOT_SOURCE, { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } } });
      map.addLayer({ id: 'plot-fill', type: 'fill', source: PLOT_SOURCE, paint: { 'fill-color': t.plotLine, 'fill-opacity': t.plotFillOpacity } }, firstLabel);
      map.addLayer({ id: 'plot-line', type: 'line', source: PLOT_SOURCE, paint: { 'line-color': t.plotLine, 'line-width': 2 } }, firstLabel);
      map.addSource(SITE_SOURCE, { type: 'geojson', data: { type: 'FeatureCollection', features: [] }, attribution: '© OpenStreetMap contributors' });
      const building = ['==', ['get', 'kind'], 'building'];
      map.addLayer({
        id: 'site-estimated', type: 'fill-extrusion', source: SITE_SOURCE,
        filter: ['all', building, ['==', ['get', 'height_source'], 'estimate']] as never,
        paint: { 'fill-extrusion-color': t.estimated, 'fill-extrusion-height': ['get', 'height_m'], 'fill-extrusion-opacity': t.estimatedOpacity, 'fill-extrusion-vertical-gradient': true },
      }, firstLabel);
      map.addLayer({
        id: 'site-measured', type: 'fill-extrusion', source: SITE_SOURCE,
        filter: ['all', building, ['!=', ['get', 'height_source'], 'estimate']] as never,
        paint: { 'fill-extrusion-color': t.measured, 'fill-extrusion-height': ['get', 'height_m'], 'fill-extrusion-opacity': t.measuredOpacity, 'fill-extrusion-vertical-gradient': true },
      }, firstLabel);
      map.addLayer(three); // the subject draws over the labels; context massing stays under them
      three.setEnvelope(envRef.current);
      const box = bbox(plot);
      fetch(dataUrl('site.geojson'))
        .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<FeatureCollection>; })
        .then((g) => {
          g.features = g.features.filter((f: Feature) => !(f.properties?.kind === 'building' && overlaps(f, box)));
          (map.getSource(SITE_SOURCE) as maplibregl.GeoJSONSource).setData(g);
        })
        .catch(fail);
      window.__feasibility = { map, three, ready: true };
    });
    return () => { map.remove(); handle.current = null; };
    // The map is built once; later inputs reach it through the effects below.
    // oxlint-disable-next-line react-hooks/exhaustive-deps, react/exhaustive-effect-dependencies
  }, []);

  useEffect(() => { handle.current?.three.setEnvelope(envelope); }, [envelope]);

  return <div ref={el} className="map" data-testid="map" />;
}
