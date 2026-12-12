// Keyless basemap: a Protomaps PMTiles extract served from this site (scripts/build_basemap.sh).
import { layers, namedFlavor } from '@protomaps/basemaps';
import type { StyleSpecification } from 'maplibre-gl';
import * as maplibregl from 'maplibre-gl';
import { Protocol } from 'pmtiles';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';

export const BASEMAP_SOURCE = 'protomaps';
// Glyphs and sprites: Protomaps' public assets on GitHub Pages (fonts and icons only, no tiles, no key).
const ASSETS = 'https://protomaps.github.io/basemaps-assets';

let registered = false;
export function registerPmtiles(): void {
  if (registered) return;
  maplibregl.setWorkerUrl(workerUrl);
  maplibregl.addProtocol('pmtiles', new Protocol().tile);
  registered = true;
}

export function dataUrl(path: string): string {
  return new URL(`data/${path}`, document.baseURI).href;
}

export function basemapStyle(): StyleSpecification {
  return {
    version: 8,
    glyphs: `${ASSETS}/fonts/{fontstack}/{range}.pbf`,
    sprite: `${ASSETS}/sprites/v4/light`,
    sources: {
      [BASEMAP_SOURCE]: {
        type: 'vector',
        url: `pmtiles://${dataUrl('basemap.pmtiles')}`,
        attribution: '<a href="https://protomaps.com">Protomaps</a> © <a href="https://openstreetmap.org/copyright">OpenStreetMap</a>',
      },
    },
    // The basemap's own building layer is dropped: buildings come from site.geojson with labelled heights.
    layers: layers(BASEMAP_SOURCE, namedFlavor('light'), { lang: 'en' }).filter((l) => !l.id.startsWith('buildings')),
  };
}
