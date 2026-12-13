// The 3D labels as small HTML pills over the map (plan M7 step 1): crisp text with a plate behind it, upright,
// never under the 3D. A priority pass hides a pill that would overlap one that matters more (the road edge first,
// then the other edges in ring order), and every pill hides below LABEL_MIN_ZOOM.
import * as maplibregl from 'maplibre-gl';
import { LABEL_MIN_ZOOM } from './finder';
import type { LabelKind, PlotLabels } from './labels';

const PRIORITY: Record<LabelKind, number> = { road: 0, edge: 1 };
const GAP_PX = 4;

interface Pill { marker: maplibregl.Marker; el: HTMLElement; kind: LabelKind; w: number; h: number; lngLat: [number, number]; shown: boolean }

export function attachLabelPills(map: maplibregl.Map) {
  let pills: Pill[] = [];

  const layout = () => {
    const zoomOk = map.getZoom() >= LABEL_MIN_ZOOM;
    const placed: { x0: number; y0: number; x1: number; y1: number }[] = [];
    for (const p of pills) {
      let show = zoomOk;
      if (show) {
        const q = map.project(p.lngLat);
        const box = { x0: q.x - p.w / 2 - GAP_PX, y0: q.y - p.h / 2 - GAP_PX, x1: q.x + p.w / 2 + GAP_PX, y1: q.y + p.h / 2 + GAP_PX };
        show = !placed.some((b) => box.x0 < b.x1 && box.x1 > b.x0 && box.y0 < b.y1 && box.y1 > b.y0);
        if (show) placed.push(box);
      }
      if (show !== p.shown) { p.el.style.visibility = show ? 'visible' : 'hidden'; p.shown = show; }
    }
  };

  const set = (data: PlotLabels) => {
    for (const p of pills) p.marker.remove();
    pills = data.features
      .map((f) => {
        const el = document.createElement('div');
        el.className = `plot-label plot-label-${f.properties.kind}`;
        el.setAttribute('aria-hidden', 'true'); // the same numbers are in the memo, as text a screen reader reads
        const [first, ...rest] = f.properties.text.split('\n');
        el.append(Object.assign(document.createElement('span'), { className: 'plot-label-main', textContent: first }));
        for (const line of rest) el.append(Object.assign(document.createElement('span'), { className: 'plot-label-sub', textContent: line }));
        const lngLat = f.geometry.coordinates as [number, number];
        const marker = new maplibregl.Marker({ element: el, anchor: 'center', pitchAlignment: 'viewport', rotationAlignment: 'viewport' }).setLngLat(lngLat).addTo(map);
        return { marker, el, kind: f.properties.kind, w: el.offsetWidth, h: el.offsetHeight, lngLat, shown: true };
      })
      .sort((a, b) => PRIORITY[a.kind] - PRIORITY[b.kind]);
    layout();
  };

  map.on('move', layout);
  map.on('resize', layout);
  return { set, destroy: () => { map.off('move', layout); map.off('resize', layout); for (const p of pills) p.marker.remove(); pills = []; } };
}
