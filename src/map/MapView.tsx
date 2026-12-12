import 'maplibre-gl/dist/maplibre-gl.css';
import * as maplibregl from 'maplibre-gl';
import { useEffect, useRef } from 'react';
import { BASEMAP_SOURCE, basemapStyle, dataUrl, registerPmtiles } from './basemap';
import type { EnvelopeMesh } from './mesh-types';
import { createThreeLayer, type ThreeLayer } from './threeLayer';

export const MAP_CENTER: [number, number] = [100.5724, 13.7363];
const SITE_SOURCE = 'site';

export interface MapHandle { map: maplibregl.Map; three: ThreeLayer }

declare global {
  interface Window {
    __feasibility?: MapHandle & { ready: boolean };
    /** Perf and e2e hook: the M2 wedge for a road width. */
    __wedge?: (roadWidthM: number) => EnvelopeMesh;
  }
}

interface Props {
  envelope: EnvelopeMesh | null;
  onSiteError(): void;
}

export function MapView({ envelope, onSiteError }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const handle = useRef<MapHandle | null>(null);
  const envRef = useRef(envelope);
  envRef.current = envelope;
  const errRef = useRef(onSiteError);
  errRef.current = onSiteError;

  useEffect(() => {
    if (!el.current) return;
    registerPmtiles();
    const map = new maplibregl.Map({
      container: el.current, style: basemapStyle(), center: MAP_CENTER, zoom: 16.4, pitch: 60, bearing: -20,
      maxPitch: 75, canvasContextAttributes: { antialias: true },
    });
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
    const three = createThreeLayer('envelope');
    handle.current = { map, three };
    let failed = false;
    const fail = () => { if (!failed) { failed = true; errRef.current(); } };

    map.on('error', (e) => {
      const src = (e as unknown as { sourceId?: string }).sourceId;
      if (src === BASEMAP_SOURCE || src === SITE_SOURCE) fail();
    });
    map.on('load', () => {
      map.addSource(SITE_SOURCE, { type: 'geojson', data: { type: 'FeatureCollection', features: [] }, attribution: '© OpenStreetMap contributors' });
      map.addLayer({
        id: 'site-buildings', type: 'fill-extrusion', source: SITE_SOURCE, filter: ['==', ['get', 'kind'], 'building'],
        paint: {
          'fill-extrusion-color': ['match', ['get', 'height_source'], 'estimate', '#d9d6cf', '#c9c4ba'],
          'fill-extrusion-height': ['get', 'height_m'], 'fill-extrusion-opacity': 0.85,
        },
      });
      map.addLayer(three);
      three.setEnvelope(envRef.current);
      fetch(dataUrl('site.geojson'))
        .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
        .then((g) => (map.getSource(SITE_SOURCE) as maplibregl.GeoJSONSource).setData(g))
        .catch(fail);
      window.__feasibility = { map, three, ready: true };
    });
    return () => { map.remove(); handle.current = null; };
  }, []);

  useEffect(() => { handle.current?.three.setEnvelope(envelope); }, [envelope]);

  return <div ref={el} className="map" data-testid="map" />;
}
