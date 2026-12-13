// The 3D labels as small HTML pills over the map (plan M7 step 1; placement reworked 13 Dec). Each pill is anchored
// at its edge's midpoint and pushed out from the plot, square to the edge on screen, with a short leader line back
// to the midpoint. It never sits on the plot, on a corner handle (or within grab reach of an edge), or on another
// pill: in priority order (the road edge first), each pill takes the first clear spot along its push; if there is
// none it drops to the length only, then hides. One compact line by default; the rest shows on hover or click.
// Pills fade while a corner is dragged (the map container carries .is-dragging-corner). Below LABEL_MIN_ZOOM none show.
import * as maplibregl from 'maplibre-gl';
import { LABEL_MIN_ZOOM } from './finder';
import type { LabelKind, LabelProps, PlotLabels } from './labels';

const PRIORITY: Record<LabelKind, number> = { road: 0, edge: 1 };
/** Space kept between a pill and anything it must not touch. */
const GAP_PX = 4;
/** A corner handle's drawn radius (6 px circle, 2 px stroke) plus its grab reach (draw.ts VERTEX_PX = 10). */
const HANDLE_PX = 10;
/** Pills stay this far off the outline, so a click on an edge never lands on a pill (draw.ts EDGE_PX = 9). */
const EDGE_CLEAR_PX = 9;
/** The leader is at least this long, and a pill is pushed out at most this far. */
const PUSH_MIN_PX = 12, PUSH_MAX_PX = 140, PUSH_STEP_PX = 6;
const PAD_X = 16, HEIGHT_PX = 20;

type XY = { x: number; y: number };
type Box = { x0: number; y0: number; x1: number; y1: number };
type State = 'full' | 'short' | 'hidden';
interface Pill {
  marker: maplibregl.Marker; el: HTMLElement; main: HTMLElement; leader: HTMLElement; details: HTMLElement;
  props: LabelProps; mid: [number, number]; wFull: number; wShort: number; state: State; key: string;
}

let ctx: CanvasRenderingContext2D | null = null;
/** Text width without a layout pass: a corner drag changes every label's text on every frame. */
function textWidth(text: string, font: string): number {
  ctx ??= document.createElement('canvas').getContext('2d');
  if (!ctx) return text.length * 6.5;
  ctx.font = font;
  return ctx.measureText(text).width;
}

const hits = (a: Box, b: Box) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
const grow = (b: Box, d: number): Box => ({ x0: b.x0 - d, y0: b.y0 - d, x1: b.x1 + d, y1: b.y1 + d });

function inside(p: XY, poly: XY[]): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]!, b = poly[j]!;
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) c = !c;
  }
  return c;
}
/** Does the segment a-b cross the box (Liang-Barsky)? */
function segHits(a: XY, b: XY, r: Box): boolean {
  let t0 = 0, t1 = 1;
  const dx = b.x - a.x, dy = b.y - a.y;
  for (const [p, q] of [[-dx, a.x - r.x0], [dx, r.x1 - a.x], [-dy, a.y - r.y0], [dy, r.y1 - a.y]] as const) {
    if (p === 0) { if (q < 0) return false; continue; }
    const t = q / p;
    if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
  }
  return true;
}
function hitsPoly(b: Box, poly: XY[]): boolean {
  if (inside({ x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 }, poly)) return true;
  for (let i = 0; i < poly.length; i++) if (segHits(poly[i]!, poly[(i + 1) % poly.length]!, b)) return true;
  return false;
}

/** The map's own overlays (the drawing toolbar, the camera pad, the legend, the attribution): pills keep off them. */
const OVERLAYS = '.toolbar, .nav, .legend-corner, .problems, .maplibregl-ctrl-bottom-right, .maplibregl-ctrl-bottom-left';

export function attachLabelPills(map: maplibregl.Map, ringOf: () => [number, number][]) {
  let pills: Pill[] = [];
  const font = () => `500 11px ${getComputedStyle(document.documentElement).getPropertyValue('--font-sans') || 'sans-serif'}`;

  const show = (p: Pill, state: State) => {
    if (state === p.state) return;
    if (state === 'hidden') p.el.style.visibility = 'hidden';
    else {
      p.el.style.visibility = 'visible';
      p.main.textContent = state === 'full' ? p.props.text : p.props.short;
    }
    p.state = state;
  };

  const layout = () => {
    const ring = ringOf();
    const canvas = map.getCanvas();
    const W = canvas.clientWidth, H = canvas.clientHeight;
    if (map.getZoom() < LABEL_MIN_ZOOM || ring.length < 3) { for (const p of pills) show(p, 'hidden'); return; }
    const poly = ring.map((q) => map.project(q));
    const handles = poly.map((q): Box => ({ x0: q.x - HANDLE_PX, y0: q.y - HANDLE_PX, x1: q.x + HANDLE_PX, y1: q.y + HANDLE_PX }));
    const cx = poly.reduce((s, q) => s + q.x, 0) / poly.length, cy = poly.reduce((s, q) => s + q.y, 0) / poly.length;
    const origin = canvas.getBoundingClientRect();
    const scope = map.getContainer().parentElement ?? map.getContainer();
    const placed: Box[] = [...scope.querySelectorAll<HTMLElement>(OVERLAYS)].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0)
      .map((r) => ({ x0: r.left - origin.left, y0: r.top - origin.top, x1: r.right - origin.left, y1: r.bottom - origin.top }));

    for (const p of pills) {
      const m = map.project(p.mid);
      const o = map.project(p.props.out);
      let dx = o.x - m.x, dy = o.y - m.y;
      let len = Math.hypot(dx, dy);
      if (len < 1) { dx = m.x - cx; dy = m.y - cy; len = Math.hypot(dx, dy) || 1; }
      dx /= len; dy /= len;
      let done = false;
      for (const state of ['full', 'short'] as const) {
        const w = (state === 'full' ? p.wFull : p.wShort), h = HEIGHT_PX;
        const reach = Math.abs(dx) * (w / 2) + Math.abs(dy) * (h / 2);
        for (let t = PUSH_MIN_PX; t <= PUSH_MAX_PX; t += PUSH_STEP_PX) {
          const c = { x: m.x + dx * (t + reach), y: m.y + dy * (t + reach) };
          const box: Box = { x0: c.x - w / 2, y0: c.y - h / 2, x1: c.x + w / 2, y1: c.y + h / 2 };
          if (box.x0 < 0 || box.y0 < 0 || box.x1 > W || box.y1 > H) continue;
          const pad = grow(box, GAP_PX);
          if (hitsPoly(grow(box, EDGE_CLEAR_PX), poly) || handles.some((b) => hits(pad, b)) || placed.some((b) => hits(pad, b))) continue;
          placed.push(box);
          show(p, state);
          p.marker.setOffset([c.x - m.x, c.y - m.y]);
          // The leader runs from the pill's border back to the edge midpoint.
          Object.assign(p.leader.style, { left: `${w / 2 - dx * reach}px`, top: `${h / 2 - dy * reach}px`, width: `${t}px`, transform: `rotate(${Math.atan2(-dy, -dx)}rad)` });
          p.el.style.width = `${w}px`;
          done = true;
          break;
        }
        if (done) break;
      }
      if (!done) show(p, 'hidden');
    }
  };

  /** Update the pills in place: a corner drag changes the text and position every frame, never the set of pills. */
  const set = (data: PlotLabels) => {
    const feats = [...data.features].sort((a, b) => PRIORITY[a.properties.kind] - PRIORITY[b.properties.kind]);
    while (pills.length > feats.length) pills.pop()!.marker.remove();
    const f0 = font();
    feats.forEach((f, k) => {
      const mid = f.geometry.coordinates as [number, number];
      let p = pills[k];
      if (!p) {
        const el = document.createElement('div');
        el.classList.add('plot-label', `plot-label-${f.properties.kind}`);
        el.setAttribute('aria-hidden', 'true'); // the same numbers are in the panel, as text a screen reader reads
        const main = Object.assign(document.createElement('span'), { className: 'plot-label-main' });
        const leader = Object.assign(document.createElement('span'), { className: 'plot-label-leader' });
        const details = Object.assign(document.createElement('span'), { className: 'plot-label-details' });
        el.append(leader, main, details);
        el.addEventListener('mouseenter', () => el.classList.add('is-open'));
        el.addEventListener('mouseleave', () => { if (!el.classList.contains('is-pinned')) el.classList.remove('is-open'); });
        el.addEventListener('click', (e) => { e.stopPropagation(); el.classList.toggle('is-pinned'); el.classList.toggle('is-open', el.classList.contains('is-pinned')); });
        const marker = new maplibregl.Marker({ element: el, anchor: 'center', pitchAlignment: 'viewport', rotationAlignment: 'viewport' }).setLngLat(mid).addTo(map);
        p = { marker, el, main, leader, details, props: f.properties, mid, wFull: 0, wShort: 0, state: 'hidden', key: '' };
        el.style.visibility = 'hidden';
        pills.push(p);
      }
      // MapLibre puts its own classes on the element, so swap only ours.
      if (p.props.kind !== f.properties.kind) p.el.classList.replace(`plot-label-${p.props.kind}`, `plot-label-${f.properties.kind}`);
      const key = `${f.properties.text}|${f.properties.short}|${f.properties.details.join('|')}`;
      p.props = f.properties;
      if (key !== p.key) {
        p.key = key;
        p.wFull = Math.ceil(textWidth(f.properties.text, f0)) + PAD_X;
        p.wShort = Math.ceil(textWidth(f.properties.short, f0)) + PAD_X;
        p.details.replaceChildren(...f.properties.details.map((t) => Object.assign(document.createElement('span'), { textContent: t })));
        if (p.state !== 'hidden') p.main.textContent = p.state === 'full' ? f.properties.text : f.properties.short;
        else p.main.textContent = f.properties.text;
      }
      if (p.mid[0] !== mid[0] || p.mid[1] !== mid[1]) { p.marker.setLngLat(mid); p.mid = mid; }
    });
    layout();
  };

  map.on('move', layout);
  map.on('resize', layout);
  return { set, layout, destroy: () => { map.off('move', layout); map.off('resize', layout); for (const p of pills) p.marker.remove(); pills = []; } };
}
