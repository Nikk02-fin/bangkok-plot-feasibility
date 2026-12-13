// Steps 2 and 3 of a new plot, on the map where the user is looking (candidate's call, 13 Dec). One small card:
// step 2 sits beside the plot and asks for the side that faces the road (click it, or step through the sides with
// the arrows); step 3 sits at that edge and asks for the road width (a common width, one typed in, or "I don't
// know"). Focus moves into each card; Esc or Back goes one step back. It moves with the camera and keeps clear of
// the drawing card and the camera pad.
import type { Map as MapLibreMap } from 'maplibre-gl';
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { toLocal } from '../geo/project';
import { app, ui, useApp, useUi } from '../state/app';
import { GUIDE_WIDTHS, guideBack, pickRoadSide, pickRoadWidth, UNKNOWN_ROAD_M } from './guide';

const GAP = 16;
const m = (x: number) => `${(Math.round(x * 10) / 10).toLocaleString('en-US')} m`;
type Box = { x0: number; y0: number; x1: number; y1: number };
const hits = (a: Box, b: Box) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

/** Where the card goes, in the stage's pixels: beside the plot (step 2) or off the road edge (step 3). */
function place(map: MapLibreMap, card: HTMLElement, step: 'frontage' | 'width'): { left: number; top: number } | null {
  const stage = card.offsetParent as HTMLElement | null;
  if (!stage) return null;
  const sr = stage.getBoundingClientRect(), cr = map.getCanvas().getBoundingClientRect();
  const ox = cr.left - sr.left, oy = cr.top - sr.top;
  const W = cr.width, H = cr.height, w = card.offsetWidth, h = card.offsetHeight;
  const { ringLngLat: ring, frontageEdge: f } = app.getState().input;
  if (ring.length < 3) return null;
  const pts = ring.map((p) => map.project(p));
  const box = { x0: Math.min(...pts.map((p) => p.x)), y0: Math.min(...pts.map((p) => p.y)), x1: Math.max(...pts.map((p) => p.x)), y1: Math.max(...pts.map((p) => p.y)) };
  // The map's own overlays, in canvas pixels: the card keeps off them.
  const obstacles: Box[] = [...stage.querySelectorAll<HTMLElement>('.toolbar, .nav-pad, .legend-corner')].map((e) => {
    const r = e.getBoundingClientRect();
    return { x0: r.left - cr.left - 8, y0: r.top - cr.top - 8, x1: r.right - cr.left + 8, y1: r.bottom - cr.top + 8 };
  });
  const inside = (x: number, y: number) => x >= 8 && y >= 8 && x + w <= W - 8 && y + h <= H - 8;
  const blocked = (b: Box) => obstacles.some((o) => hits(b, o));
  const overlap = (b: Box, c: Box) => Math.max(0, Math.min(b.x1, c.x1) - Math.max(b.x0, c.x0)) * Math.max(0, Math.min(b.y1, c.y1) - Math.max(b.y0, c.y0));
  const cy = (box.y0 + box.y1) / 2 - h / 2, cx = (box.x0 + box.x1) / 2 - w / 2;
  const tries: [number, number][] = [[box.x1 + GAP, cy], [box.x0 - GAP - w, cy], [cx, box.y1 + GAP], [cx, box.y0 - GAP - h]];
  let score = (_b: Box) => 0;
  if (step === 'width' && f !== null) {
    // Around the road edge's midpoint, in 8 directions; never over the road edge itself, as little over the plot
    // as can be, as close to the edge as can be.
    const a = pts[f]!, b = pts[(f + 1) % pts.length]!;
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    for (let k = 0; k < 8; k++) {
      const t = (k * Math.PI) / 4, dx = Math.cos(t), dy = Math.sin(t);
      const ax = mx + dx * GAP, ay = my + dy * GAP;
      tries.unshift([ax - w / 2 + dx * (w / 2), ay - h / 2 + dy * (h / 2)]);
    }
    // Just past either end of the road edge, level with it.
    const [lo, hi] = a.x <= b.x ? [a, b] : [b, a];
    tries.unshift([hi.x + GAP, hi.y - h / 2], [lo.x - GAP - w, lo.y - h / 2]);
    const crossesRoad = (r: Box) => {
      let t0 = 0, t1 = 1;
      const ddx = b.x - a.x, ddy = b.y - a.y;
      for (const [p, q] of [[-ddx, a.x - r.x0], [ddx, r.x1 - a.x], [-ddy, a.y - r.y0], [ddy, r.y1 - a.y]] as const) {
        if (p === 0) { if (q < 0) return false; continue; }
        const tt = q / p;
        if (p < 0) { if (tt > t1) return false; if (tt > t0) t0 = tt; } else { if (tt < t0) return false; if (tt < t1) t1 = tt; }
      }
      return true;
    };
    // Distance from the card to the road edge: its nearest corner or side to the segment.
    const toRoad = (r: Box) => {
      if (crossesRoad(r)) return 0;
      const seg = (px: number, py: number) => {
        const ddx = b.x - a.x, ddy = b.y - a.y, L = ddx * ddx + ddy * ddy || 1;
        const t = Math.max(0, Math.min(1, ((px - a.x) * ddx + (py - a.y) * ddy) / L));
        return Math.hypot(px - (a.x + t * ddx), py - (a.y + t * ddy));
      };
      const box2 = (px: number, py: number) => Math.hypot(Math.max(r.x0 - px, 0, px - r.x1), Math.max(r.y0 - py, 0, py - r.y1));
      return Math.min(seg(r.x0, r.y0), seg(r.x1, r.y0), seg(r.x0, r.y1), seg(r.x1, r.y1), box2(a.x, a.y), box2(b.x, b.y), box2(mx, my));
    };
    score = (r) => (crossesRoad(r) ? 10_000 : 0) + overlap(r, box) / 40 + toRoad(r);
  } else {
    score = (r) => overlap(r, box) / 40;
  }
  const ranked = tries.map(([x, y]) => ({ x, y, r: { x0: x, y0: y, x1: x + w, y1: y + h } }))
    .filter((c) => inside(c.x, c.y) && !blocked(c.r))
    .sort((p, q) => score(p.r) - score(q.r));
  const pick = ranked[0] ? [ranked[0].x, ranked[0].y] : tries[tries.length - 4]!;
  const left = Math.min(Math.max(8, pick[0]!), W - w - 8), top = Math.min(Math.max(8, pick[1]!), H - h - 8);
  return { left: ox + left, top: oy + top };
}

function SideStep() {
  const ring = useApp((s) => s.input.ringLngLat);
  const lit = useUi((s) => s.highlightEdge);
  const local = toLocal(ring).ring;
  const lengths = local.map((p, k) => { const q = local[(k + 1) % local.length]!; return Math.hypot(q[0] - p[0], q[1] - p[1]); });
  const n = lengths.length;
  const step = (d: 1 | -1) => ui.setState({ highlightEdge: lit === null ? (d === 1 ? 0 : n - 1) : (lit + d + n) % n });
  const key = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); step(-1); }
  };
  return (
    <div>
      <p className="guide-step">Step 2 of 3</p>
      <h2 className="guide-title" id="guide-title">Click the side that faces the road</h2>
      <fieldset className="guide-sides">
        <legend className="sr-only">The plot's sides: the arrow keys step through them</legend>
        <button data-autofocus type="button" className="btn guide-arrow" aria-label="Previous side" onKeyDown={key} onClick={() => step(-1)}>‹</button>
        <output className="guide-side" aria-live="polite">{lit === null ? 'Or step through the sides' : `Side ${lit + 1} of ${n} · ${m(lengths[lit] ?? 0)}`}</output>
        <button type="button" className="btn guide-arrow" aria-label="Next side" onKeyDown={key} onClick={() => step(1)}>›</button>
      </fieldset>
      <div className="guide-actions">
        <button type="button" className="btn btn-primary" disabled={lit === null} onKeyDown={key} onClick={() => { if (lit !== null) pickRoadSide(lit); }}>Use this side</button>
        <button type="button" className="btn" onClick={guideBack}>Back</button>
      </div>
    </div>
  );
}

function WidthStep() {
  const [typed, setTyped] = useState('');
  const [bad, setBad] = useState(false);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const v = Number(typed.trim().replace(',', '.'));
    if (typed.trim() === '' || !Number.isFinite(v) || v <= 0 || v > 120) { setBad(true); return; }
    pickRoadWidth(v);
  };
  return (
    <div>
      <p className="guide-step">Step 3 of 3</p>
      <h2 className="guide-title" id="guide-title">How wide is the road?</h2>
      <fieldset className="guide-widths">
        <legend className="sr-only">Common road widths</legend>
        {GUIDE_WIDTHS.map((w) => <button key={w} type="button" className="btn guide-width" onClick={() => pickRoadWidth(w)}>{w} m</button>)}
      </fieldset>
      <form className="guide-own" onSubmit={submit} noValidate>
        <label htmlFor="guide-width-own">Or type it</label>
        <span className="guide-own-field">
          <input data-autofocus id="guide-width-own" inputMode="decimal" autoComplete="off" value={typed} aria-invalid={bad || undefined} aria-describedby={bad ? 'guide-width-error' : undefined}
            onChange={(e) => { setTyped(e.target.value); setBad(false); }} />
          <span className="u" aria-hidden="true">m</span>
        </span>
        <button type="submit" className="btn">Use</button>
      </form>
      {bad && <p className="guide-error" id="guide-width-error">A number of metres, up to 120.</p>}
      <button type="button" className="btn btn-quiet guide-unknown" onClick={() => pickRoadWidth(UNKNOWN_ROAD_M, true)}>I don&apos;t know: use {UNKNOWN_ROAD_M} m (the strictest case)</button>
      <div className="guide-actions">
        <button type="button" className="btn" onClick={guideBack}>Back</button>
      </div>
    </div>
  );
}

export function MapGuide({ map }: { map: MapLibreMap }) {
  const mode = useUi((s) => s.mode);
  const step = mode === 'frontage' || mode === 'width' ? mode : null;
  const card = useRef<HTMLElement>(null);
  const [at, setAt] = useState<{ left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    if (!step) return;
    const update = () => { if (card.current) setAt(place(map, card.current, step)); };
    update();
    map.on('move', update);
    map.on('resize', update);
    const unsub = app.subscribe(update);
    return () => { map.off('move', update); map.off('resize', update); unsub(); };
  }, [map, step]);
  // Focus moves into each step's card once it has a place on screen (a hidden card cannot take focus).
  const focusedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!step) { focusedFor.current = null; return; }
    if (!at || focusedFor.current === step) return;
    focusedFor.current = step;
    // preventScroll: focusing would scroll the map's container to the card and shift the whole map under the user.
    card.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true });
  }, [step, at]);
  if (!step) return null;
  return (
    <section ref={card} className="guide" aria-labelledby="guide-title" data-testid="guide"
      style={at ? { left: at.left, top: at.top } : { visibility: 'hidden' }}>
      {step === 'frontage' ? <SideStep /> : <WidthStep />}
    </section>
  );
}
