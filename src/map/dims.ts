// Places the dimensions (labels.ts) on screen, the way a drawing is dimensioned: each edge's text along the edge,
// rotated with it and kept upright, just outside the line, small, with a light halo, no box and no leader. Text
// that would reach a corner handle, another text or the screen edge drops to the length only, then hides; edges
// shorter than MIN_EDGE_PX on screen get none, and nothing shows below MIN_ZOOM. The setback is written once, on the
// longest clear stretch of the dashed building line. Hover an edge (or its text) for the detail; click the text to
// keep it open. Texts fade while a corner is dragged (the map container carries .is-dragging-corner).
import type { Map as MapLibreMap } from 'maplibre-gl';
import type { EdgeDim, PlotDims } from './labels';

export const MIN_ZOOM = 16;
export const MIN_EDGE_PX = 60;
/** A corner handle's drawn radius (6 px circle, 2 px stroke) plus a little air. */
const HANDLE_PX = 8, AIR_PX = 3;
const TEXT_H = 14;
/** The text's centre sits this far off its edge, on the outside. */
const OFF_PX = TEXT_H / 2 + 3;

type XY = { x: number; y: number };
interface Obb { c: XY; ux: XY; hw: number; hh: number }

let ctx2d: CanvasRenderingContext2D | null = null;
function textWidth(text: string, font: string): number {
  ctx2d ??= document.createElement('canvas').getContext('2d');
  if (!ctx2d) return text.length * 6;
  ctx2d.font = font;
  return ctx2d.measureText(text).width;
}

/** Separating axes: do two oriented boxes overlap? */
function obbHit(a: Obb, b: Obb): boolean {
  const axes = [a.ux, { x: -a.ux.y, y: a.ux.x }, b.ux, { x: -b.ux.y, y: b.ux.x }];
  const d = { x: b.c.x - a.c.x, y: b.c.y - a.c.y };
  for (const ax of axes) {
    const r = (o: Obb) => o.hw * Math.abs(o.ux.x * ax.x + o.ux.y * ax.y) + o.hh * Math.abs(-o.ux.y * ax.x + o.ux.x * ax.y);
    if (Math.abs(d.x * ax.x + d.y * ax.y) > r(a) + r(b)) return false;
  }
  return true;
}
/** Does a circle reach an oriented box? */
function circleHit(o: Obb, p: XY, rad: number): boolean {
  const dx = p.x - o.c.x, dy = p.y - o.c.y;
  const lx = dx * o.ux.x + dy * o.ux.y, ly = -dx * o.ux.y + dy * o.ux.x;
  const cx = Math.max(-o.hw, Math.min(o.hw, lx)), cy = Math.max(-o.hh, Math.min(o.hh, ly));
  return Math.hypot(lx - cx, ly - cy) < rad;
}

interface Item { el: HTMLElement; dim: EdgeDim | null; full: string; short: string; wFull: number; wShort: number }

export function attachDims(map: MapLibreMap) {
  const layer = Object.assign(document.createElement('div'), { className: 'dims' });
  layer.setAttribute('aria-hidden', 'true'); // the same numbers are in the panel, as text a screen reader reads
  map.getContainer().append(layer);
  const detail = Object.assign(document.createElement('div'), { className: 'dim-detail' });
  detail.hidden = true;
  map.getContainer().append(detail);

  let dims: PlotDims = { edges: [], buildingLine: null };
  const edges: Item[] = [];
  // The setback on the building line: once, or twice when the road side's differs from the rest.
  const setbacks = [0, 1].map(() => {
    const el = Object.assign(document.createElement('span'), { className: 'dim dim-setback' });
    layer.append(el);
    return { el, text: '', w: 0, side: 'any' as 'road' | 'rest' | 'any' };
  });
  let pinned: number | null = null;
  let hovered: number | null = null;
  const font = () => `500 11px ${getComputedStyle(document.documentElement).getPropertyValue('--font-sans') || 'sans-serif'}`;

  const place = (el: HTMLElement, c: XY, deg: number, text: string) => {
    if (el.textContent !== text) el.textContent = text;
    el.style.transform = `translate(${c.x}px, ${c.y}px) rotate(${deg}deg) translate(-50%, -50%)`;
    el.dataset.angle = String(deg);
    el.style.visibility = 'visible';
  };
  const hide = (el: HTMLElement) => { el.style.visibility = 'hidden'; };

  const showDetail = () => {
    const i = pinned ?? hovered;
    const d = i === null ? undefined : dims.edges.find((e) => e.i === i);
    if (!d || map.getZoom() < MIN_ZOOM) { detail.hidden = true; return; }
    detail.replaceChildren(...d.details.map((t, k) => Object.assign(document.createElement('span'), { className: k === 0 ? 'dim-detail-head' : '', textContent: t })));
    const p = map.project(d.a), q = map.project(d.b), o = map.project(d.out);
    const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
    const nx = o.x - mx, ny = o.y - my, nl = Math.hypot(nx, ny) || 1;
    detail.style.left = `${mx + (nx / nl) * 28}px`;
    detail.style.top = `${my + (ny / nl) * 28}px`;
    detail.hidden = false;
  };

  const layout = () => {
    const { clientWidth: W, clientHeight: H } = map.getCanvas();
    const zoomOk = map.getZoom() >= MIN_ZOOM;
    const handles: XY[] = dims.edges.map((e) => map.project(e.a));
    const placed: Obb[] = [];
    const fits = (o: Obb) => {
      const corners = [-1, 1].flatMap((sx) => [-1, 1].map((sy) => ({ x: o.c.x + sx * o.hw * o.ux.x - sy * o.hh * o.ux.y, y: o.c.y + sx * o.hw * o.ux.y + sy * o.hh * o.ux.x })));
      if (corners.some((k) => k.x < 0 || k.y < 0 || k.x > W || k.y > H)) return false;
      if (handles.some((h) => circleHit(o, h, HANDLE_PX + AIR_PX))) return false;
      return !placed.some((b) => obbHit(o, b));
    };
    // The road edge first, then the longest edges on screen.
    const order = edges.map((it) => {
      const d = it.dim!;
      const p = map.project(d.a), q = map.project(d.b);
      return { it, d, p, q, len: Math.hypot(q.x - p.x, q.y - p.y) };
    }).sort((x, y) => Number(y.d.road) - Number(x.d.road) || y.len - x.len);
    for (const { it, d, p, q, len } of order) {
      if (!zoomOk || len < MIN_EDGE_PX) { hide(it.el); continue; }
      let ux = { x: (q.x - p.x) / len, y: (q.y - p.y) / len };
      if (ux.x < 0 || (ux.x === 0 && ux.y < 0)) ux = { x: -ux.x, y: -ux.y }; // kept upright
      const mid = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
      const o = map.project(d.out);
      let nx = -ux.y, ny = ux.x;
      if (nx * (o.x - mid.x) + ny * (o.y - mid.y) < 0) { nx = -nx; ny = -ny; }
      const c = { x: mid.x + nx * OFF_PX, y: mid.y + ny * OFF_PX };
      const deg = (Math.atan2(ux.y, ux.x) * 180) / Math.PI;
      let done = false;
      for (const [text, w] of [[it.full, it.wFull], [it.short, it.wShort]] as const) {
        if (w > len - 2 * (HANDLE_PX + AIR_PX)) continue;
        const box: Obb = { c, ux, hw: w / 2, hh: TEXT_H / 2 };
        if (!fits(box)) continue;
        placed.push(box);
        place(it.el, c, deg, text);
        done = true;
        break;
      }
      if (!done) hide(it.el);
    }

    // The setback on the longest clear stretch of the building line: on its road side or off it when they differ.
    const bl = dims.buildingLine;
    for (const sb of setbacks) {
      let shown = false;
      if (zoomOk && bl && sb.text) {
        const segs = bl.segments.filter((x) => sb.side === 'any' || x.nearRoad === (sb.side === 'road')).map((x) => {
          const p = map.project(x.a), q = map.project(x.b);
          return { p, q, len: Math.hypot(q.x - p.x, q.y - p.y) };
        }).filter((x) => x.len >= sb.w).sort((x, y) => y.len - x.len);
        for (const { p, q, len } of segs) {
          let ux = { x: (q.x - p.x) / len, y: (q.y - p.y) / len };
          if (ux.x < 0 || (ux.x === 0 && ux.y < 0)) ux = { x: -ux.x, y: -ux.y };
          const c = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
          const box: Obb = { c, ux, hw: sb.w / 2, hh: TEXT_H / 2 };
          if (!fits(box)) continue;
          placed.push(box);
          place(sb.el, c, (Math.atan2(ux.y, ux.x) * 180) / Math.PI, sb.text);
          shown = true;
          break;
        }
      }
      if (!shown) hide(sb.el);
    }
    if (pinned !== null || hovered !== null) showDetail();
  };

  const set = (next: PlotDims) => {
    // A new plot (no dimensions before): an edge hovered earlier is not this plot's.
    if (dims.edges.length === 0 && next.edges.length > 0) { hovered = null; pinned = null; }
    dims = next;
    const f0 = font();
    while (edges.length > next.edges.length) edges.pop()!.el.remove();
    next.edges.forEach((d, k) => {
      let it = edges[k];
      if (!it) {
        const el = Object.assign(document.createElement('span'), { className: 'dim' });
        el.addEventListener('mouseenter', () => { hovered = it!.dim!.i; showDetail(); });
        el.addEventListener('mouseleave', () => { hovered = null; showDetail(); });
        el.addEventListener('click', (e) => { e.stopPropagation(); pinned = pinned === it!.dim!.i ? null : it!.dim!.i; showDetail(); });
        layer.append(el);
        it = { el, dim: d, full: '', short: '', wFull: 0, wShort: 0 };
        edges.push(it);
      }
      it.dim = d;
      it.el.classList.toggle('dim-road', d.road);
      if (it.full !== d.text || it.short !== d.short) {
        it.full = d.text; it.short = d.short;
        it.wFull = Math.ceil(textWidth(d.text, f0)) + 2;
        it.wShort = Math.ceil(textWidth(d.short, f0)) + 2;
      }
    });
    setbacks.forEach((sb, k) => {
      const l = next.buildingLine?.labels[k];
      sb.side = l?.side ?? 'any';
      if ((l?.text ?? '') !== sb.text) { sb.text = l?.text ?? ''; sb.w = Math.ceil(textWidth(sb.text, f0)) + 2; }
    });
    if (pinned !== null && !next.edges.some((e) => e.i === pinned)) pinned = null;
    layout();
  };

  // Widths are measured on a canvas; once the web font has loaded, measure again (a fallback font measures wrong).
  const remeasure = () => {
    const f0 = font();
    for (const it of edges) { it.wFull = Math.ceil(textWidth(it.full, f0)) + 2; it.wShort = Math.ceil(textWidth(it.short, f0)) + 2; }
    for (const sb of setbacks) sb.w = Math.ceil(textWidth(sb.text, f0)) + 2;
    layout();
  };
  document.fonts?.addEventListener('loadingdone', remeasure);
  void document.fonts?.ready.then(remeasure);

  /** Hovering an edge line (draw.ts) shows its detail too. */
  const hoverEdge = (i: number | null) => { if (i !== hovered) { hovered = i; showDetail(); } };

  map.on('move', layout);
  map.on('resize', layout);
  return { set, layout, hoverEdge, destroy: () => { map.off('move', layout); map.off('resize', layout); document.fonts?.removeEventListener('loadingdone', remeasure); layer.remove(); detail.remove(); } };
}
