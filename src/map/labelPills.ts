// The 3D labels as small HTML pills over the map (plan M7 step 1): crisp text with a plate behind it, upright,
// never under the 3D. A priority pass hides a pill that would overlap one that matters more (the road edge first,
// then the other edges in ring order), and every pill hides below LABEL_MIN_ZOOM.
import * as maplibregl from 'maplibre-gl';
import { LABEL_MIN_ZOOM } from './finder';
import type { LabelKind, PlotLabels } from './labels';

const PRIORITY: Record<LabelKind, number> = { road: 0, edge: 1 };
const GAP_PX = 4;
/** Pill metrics at 11 px Geist (app.css .plot-label): average character width, line height, padding and border. */
const CHAR_PX = 6.1, LINE_PX = 14.3, PAD_X_PX = 16, PAD_Y_PX = 6;

interface Pill { marker: maplibregl.Marker; el: HTMLElement; kind: LabelKind; text: string; w: number; h: number; lngLat: [number, number]; shown: boolean }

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

  /** Size from the text, not from layout: reading offsetWidth on every drag frame forced a reflow per frame. */
  const sizeOf = (lines: string[]) => ({ w: Math.max(...lines.map((l) => l.length)) * CHAR_PX + PAD_X_PX, h: lines.length * LINE_PX + PAD_Y_PX });

  const fill = (el: HTMLElement, lines: string[]) => {
    el.replaceChildren(...lines.map((line, k) => Object.assign(document.createElement('span'), { className: k === 0 ? 'plot-label-main' : 'plot-label-sub', textContent: line })));
  };

  /** Update the pills in place: a corner drag changes the text and position every frame, never the set of pills. */
  const set = (data: PlotLabels) => {
    const feats = [...data.features].sort((a, b) => PRIORITY[a.properties.kind] - PRIORITY[b.properties.kind]);
    while (pills.length > feats.length) pills.pop()!.marker.remove();
    feats.forEach((f, k) => {
      const lines = f.properties.text.split('\n');
      const lngLat = f.geometry.coordinates as [number, number];
      let p = pills[k];
      if (!p) {
        const el = document.createElement('div');
        el.setAttribute('aria-hidden', 'true'); // the same numbers are in the memo, as text a screen reader reads
        const marker = new maplibregl.Marker({ element: el, anchor: 'center', pitchAlignment: 'viewport', rotationAlignment: 'viewport' }).setLngLat(lngLat).addTo(map);
        p = { marker, el, kind: f.properties.kind, text: '', w: 0, h: 0, lngLat, shown: true };
        pills.push(p);
      }
      if (p.kind !== f.properties.kind || !p.el.className) { p.kind = f.properties.kind; p.el.className = `plot-label plot-label-${p.kind}`; }
      if (p.text !== f.properties.text) { fill(p.el, lines); p.text = f.properties.text; Object.assign(p, sizeOf(lines)); }
      if (p.lngLat[0] !== lngLat[0] || p.lngLat[1] !== lngLat[1]) { p.marker.setLngLat(lngLat); p.lngLat = lngLat; }
    });
    layout();
  };

  map.on('move', layout);
  map.on('resize', layout);
  return { set, destroy: () => { map.off('move', layout); map.off('resize', layout); for (const p of pills) p.marker.remove(); pills = []; } };
}
