// Keyless basemap: a Protomaps PMTiles extract served from this site (scripts/build_basemap.sh).
import { layers, namedFlavor, type Flavor } from '@protomaps/basemaps';
import type { LayerSpecification, StyleSpecification } from 'maplibre-gl';
import type { MapTokens } from '../ui/tokens';
import * as maplibregl from 'maplibre-gl';
import { PMTiles, Protocol, type RangeResponse, type Source } from 'pmtiles';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';

export const BASEMAP_SOURCE = 'protomaps';
// Glyphs and sprites: Protomaps' public assets on GitHub Pages (fonts and icons only, no tiles, no key).
const ASSETS = 'https://protomaps.github.io/basemaps-assets';

/**
 * Reads the whole archive once and serves byte ranges from memory. GitHub Pages gzips range responses for
 * clients that accept gzip and applies the range to the compressed bytes (content-range total 1,892,970
 * for a 1,892,426-byte file, weak ETag), so HTTP range requests cannot be trusted there. The extract is
 * 1.9 MB, the same order as site.geojson.
 */
class WholeFileSource implements Source {
  private buf: Promise<ArrayBuffer> | null = null;
  constructor(private readonly url: string) {}
  getKey(): string { return this.url; }
  async getBytes(offset: number, length: number): Promise<RangeResponse> {
    this.buf ??= fetch(this.url).then((r) => {
      if (!r.ok) throw new Error(`basemap ${r.status}`);
      return r.arrayBuffer();
    });
    const b = await this.buf.catch((e: unknown) => { this.buf = null; throw e; });
    return { data: b.slice(offset, offset + length) };
  }
}

let registered = false;
export function registerPmtiles(): void {
  if (registered) return;
  maplibregl.setWorkerUrl(workerUrl);
  const protocol = new Protocol();
  protocol.add(new PMTiles(new WholeFileSource(dataUrl('basemap.pmtiles'))));
  maplibregl.addProtocol('pmtiles', protocol.tile);
  registered = true;
}

export function dataUrl(path: string): string {
  return new URL(`data/${path}`, document.baseURI).href;
}

/** Labels kept: road names, canals and area names. POIs, house numbers, shields and one-way arrows go. */
const KEEP_SYMBOLS = new Set(['roads_labels_minor', 'roads_labels_major', 'water_waterway_label', 'places_subplace', 'places_locality']);
/** One language: the English name where OSM has one, else the local name. */
const ONE_NAME = ['coalesce', ['get', 'name:en'], ['get', 'name']];


export function basemapStyle(t: MapTokens): StyleSpecification {
  const flavor = { ...namedFlavor('light'), ...t.flavor } as Flavor;
  const base = layers(BASEMAP_SOURCE, flavor, { lang: 'en' })
    .filter((l) => !l.id.startsWith('buildings') && (l.type !== 'symbol' || KEEP_SYMBOLS.has(l.id)))
    .map((l): LayerSpecification => {
      if (l.type !== 'symbol') return l;
      const roadsLabel = l.id.startsWith('roads_labels');
      return {
        ...l,
        layout: {
          ...l.layout,
          'text-field': ONE_NAME as never,
          ...(roadsLabel ? { 'text-transform': 'uppercase', 'text-letter-spacing': 0.08, 'text-size': 10.5 } : {}),
          // Upright to the viewer, so names read over the 3D massing instead of lying on roofs.
          'text-pitch-alignment': 'viewport',
        },
      } as LayerSpecification;
    });
  // Labels last, so they draw over the extrusions the app inserts before the first symbol layer.
  const ordered = [...base.filter((l) => l.type !== 'symbol'), ...base.filter((l) => l.type === 'symbol')];
  return {
    version: 8,
    glyphs: `${ASSETS}/fonts/{fontstack}/{range}.pbf`,
    sprite: `${ASSETS}/sprites/v4/light`,
    light: { anchor: 'map', color: t.light.color, intensity: t.light.intensity, position: [1.15, t.light.azimuth, t.light.polar] },
    sources: {
      [BASEMAP_SOURCE]: {
        type: 'vector',
        url: `pmtiles://${dataUrl('basemap.pmtiles')}`,
        attribution: '<a href="https://protomaps.com">Protomaps</a> © <a href="https://openstreetmap.org/copyright">OpenStreetMap</a>',
      },
    },
    layers: ordered,
  };
}
