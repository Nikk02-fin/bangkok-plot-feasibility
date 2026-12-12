// Keyless basemap: a Protomaps PMTiles extract served from this site (scripts/build_basemap.sh).
import { layers, namedFlavor } from '@protomaps/basemaps';
import type { StyleSpecification } from 'maplibre-gl';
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
